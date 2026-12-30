// Node-only capabilities. Programs cannot choose destinations, credentials or paths.
import { lstat, open, readFile, rename, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parse, check } from './kern.mjs';

const MAX_BYTES = 1_000_000;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const id = key => typeof key === 'string' && /^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(key)
  && key !== 'constructor' && key !== 'prototype';
class HostError extends Error {
  constructor(code, path, message) {
    super(message);
    this.name = 'KernHostError';
    this.code = code;
    this.path = path;
  }
}
function requireConfig(ok, path) {
  if (!ok) throw new HostError('SERVICE_CONFIG', path, 'Ungültige Dienstkonfiguration');
}

function fixedURL(text, path) {
  const match = typeof text === 'string' && /^https?:\/\/([^/?#]+)/i.exec(text);
  requireConfig(match && !/[\s\\#\x00-\x1f\x7f]/u.test(text) && !match[1].includes('@'), path);
  let url;
  try { url = new URL(text); }
  catch { throw new HostError('SERVICE_CONFIG', path, 'Ungültige absolute URL'); }
  // Check the original authority too. URL normalizes shorthand addresses such as 127.1.
  const local = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(match[1]);
  requireConfig(url.protocol === 'https:' || (url.protocol === 'http:' && local), path);
  return url.href;
}

async function responseJSON(response, path) {
  if (!response.ok) {
    await response.body?.cancel();
    throw new HostError('SERVICE_HTTP', path, 'HTTP ' + response.status);
  }
  // Count delivered bytes, including decompression and chunked responses.
  const chunks = [];
  let length = 0;
  if (response.body) {
    for await (const chunk of response.body) {
      length += chunk.byteLength;
      if (length > MAX_BYTES)
        throw new HostError('SERVICE_LIMIT', path, 'Antwort größer als 1.000.000 Bytes');
      chunks.push(chunk);
    }
  }
  try {
    return parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, length)));
  } catch {
    // Parser diagnostics may contain text from the response.
    throw new HostError('SERVICE_JSON', path, 'Ungültige JSON-Antwort');
  }
}

function serviceSpec(name, config) {
  requireConfig(id(name), '/services');
  const path = '/services/' + name;
  const allowed = ['url', 'method', 'timeoutMs', 'tokenEnv', 'fields'];
  requireConfig(object(config) && Object.keys(config).every(k => allowed.includes(k)), path);
  const target = fixedURL(config.url, path + '/url');
  const { method = 'GET', timeoutMs = 5000, tokenEnv, fields = [] } = config;
  requireConfig(method === 'GET' || method === 'POST', path + '/method');
  requireConfig(Number.isInteger(timeoutMs) && timeoutMs > 0 && timeoutMs <= 60_000, path + '/timeoutMs');
  requireConfig(tokenEnv === undefined || (typeof tokenEnv === 'string' && /^[a-zA-Z_][a-zA-Z_0-9]*$/.test(tokenEnv)), path + '/tokenEnv');
  requireConfig(Array.isArray(fields) && fields.every(id) && new Set(fields).size === fields.length, path + '/fields');
  return {path,target,method,timeoutMs,tokenEnv,selected:[...fields]};
}

export function planServices(shape, config) {
  requireConfig(object(config), '/services');
  const specs = new Map(Object.entries(config).map(([k,v]) => [k,serviceSpec(k,v)]));
  return Object.keys(shape.api).map(name => {
    const spec = specs.get(name);
    if (!spec) throw new HostError('SERVICE', '/api/'+name, 'Dienst nicht freigegeben');
    const {target,method,selected,path} = spec;
    requireConfig(selected.every(k => Object.hasOwn(shape.inputs,k)), path+'/fields');
    return {name,method,origin:new URL(target).origin,fields:selected};
  });
}

function bindService(name, config) {
  const {path,target,method,timeoutMs,tokenEnv,selected}=serviceSpec(name,config);

  return async function request(input, { signal } = {}) {
    const url = new URL(target);
    const headers = { accept: 'application/json' };
    if (tokenEnv) {
      const token = process.env[tokenEnv];
      if (typeof token !== 'string' || !/^[\x21-\x7e]+$/.test(token))
        throw new HostError('SERVICE_AUTH', path, 'Bearer-Token fehlt oder ist ungültig');
      headers.authorization = 'Bearer ' + token;
    }
    const data = {};
    for (const key of selected) {
      if (!object(input) || !Object.hasOwn(input, key) || input[key] === undefined)
        throw new HostError('SERVICE_INPUT', path + '/fields', 'Freigegebenes Eingabefeld fehlt');
      data[key] = input[key];
    }
    let body;
    try {
      if (method === 'POST') {
        headers['content-type'] = 'application/json';
        body = JSON.stringify(data);
      } else {
        for (const [key, value] of Object.entries(data)) {
          url.searchParams.set(key, typeof value === 'string' ? value : JSON.stringify(value));
        }
      }
    } catch {
      throw new HostError('SERVICE_INPUT', path, 'Ungültige Eingabedaten');
    }

    const controller = new AbortController();
    const abort = () => controller.abort();
    if (signal?.aborted) abort();
    else signal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(abort, timeoutMs);
    try {
      const response = await fetch(url, { method, headers, body, redirect: 'manual', signal: controller.signal });
      return await responseJSON(response, path);
    } catch (error) {
      if (signal?.aborted) throw new HostError('SERVICE_ABORT', path, 'Dienstaufruf abgebrochen');
      if (controller.signal.aborted) throw new HostError('SERVICE_TIMEOUT', path, 'Zeitlimit überschritten');
      if (error instanceof HostError) throw error;
      throw new HostError('SERVICE_NETWORK', path, 'Dienst nicht erreichbar oder Verbindung unterbrochen');
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
    }
  };
}

export function createServices(config) {
  requireConfig(object(config), '/services');
  return Object.fromEntries(Object.entries(config).map(([name, value]) => [name, bindService(name, value)]));
}

// The lock doubles as a private staging file. A successful rename releases it
// atomically, so a later writer's lock cannot be deleted by the previous writer.
const stateError = (code, message) => new HostError(code, '/state', message);
async function readState(file) {
  let info;
  try { info = await lstat(file); }
  catch (error) {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  }
  if (!info.isFile() || info.size > MAX_BYTES)
    throw stateError('STATE_FORMAT', 'Reguläre Zustandsdatei bis 1.000.000 Bytes erwartet');
  return readFile(file);
}
function validateState(value, schema) {
  try {
    check({kern:1,in:schema,let:{},out:{valid:true},tests:[{in:value,out:{valid:true}}]});
  } catch {
    throw stateError('STATE_SCHEMA', 'Felder oder Typen passen nicht zum Programm');
  }
}
function binding(options) {
  if (!options) return undefined;
  const {instance,shape}=options;
  if (!id(instance) || !shape?.state || !Object.keys(shape.state).length)
    throw stateError('STATE_CONFIG', 'Instanz-ID und Zustandsfelder erwartet');
  const schema=Object.fromEntries(Object.entries(shape.state).map(([k,v])=>[k,v.type]));
  return {instance,schema};
}

function decodeState(bytes) {
  if (bytes === undefined) return undefined;
  try {
    const doc = parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (object(doc) && object(doc.value)) {
      if (doc.kernState === 1 && Object.keys(doc).length === 2) return doc;
      if (doc.kernState === 2 && Object.keys(doc).length === 4 && id(doc.instance) && object(doc.schema)) return doc;
    }
  } catch { /* Do not expose private state through parser errors. */ }
  throw stateError('STATE_FORMAT', 'Keine gültige Kern-Zustandsdatei');
}
function verifyState(doc, expected, allowLegacy=false) {
  if (!doc) return;
  if (doc.kernState===2) {
    if (doc.instance!==expected?.instance) throw stateError('STATE_INSTANCE','Instanz fehlt oder stimmt nicht überein');
    const schema=expected.schema;
    if (Object.keys(doc.schema).length!==Object.keys(schema).length ||
      Object.keys(schema).some(k=>!Object.hasOwn(doc.schema,k)||doc.schema[k]!==schema[k]))
      throw stateError('STATE_SCHEMA','Gespeichertes Schema weicht ab');
  } else if (expected && !allowLegacy) {
    throw stateError('STATE_LEGACY','Version 1 zuerst in eine neue Datei migrieren');
  }
  if (expected) validateState(doc.value,expected.schema);
  return doc.value;
}

// Without a destination this is strictly a read-only check.
export async function inspectState(file, options, destination) {
  const expected=binding(options);
  if (!expected) throw stateError('STATE_CONFIG','Instanz fehlt');
  const doc=decodeState(await readState(resolve(file)));
  if (!doc) throw stateError('STATE_IO','Zustandsdatei fehlt');
  const value=verifyState(doc,expected,true);
  if (destination!==undefined) {
    await withState(destination,previous=>{
      if(previous!==undefined)throw stateError('STATE_EXISTS','Zieldatei existiert bereits');
      return {state:value};
    },options);
  }
  return {sourceVersion:doc.kernState,bound:doc.kernState===2,compatible:true,copied:destination!==undefined};
}
function encodeState(value, expected) {
  if (!object(value)) throw stateError('STATE_FORMAT', 'Zustand muss ein JSON-Objekt sein');
  let bytes;
  try {
    const doc=expected?{kernState:2,...expected,value}:{kernState:1,value};
    bytes = Buffer.from(JSON.stringify(doc, (_, item) => {
      if (['undefined', 'function', 'symbol'].includes(typeof item)
        || (typeof item === 'number' && !Number.isFinite(item))) throw new TypeError();
      return item;
    }));
  } catch {
    throw stateError('STATE_FORMAT', 'Zustand ist nicht als JSON darstellbar');
  }
  if (bytes.length > MAX_BYTES) throw stateError('STATE_LIMIT', 'Zustand größer als 1.000.000 Bytes');
  verifyState(decodeState(bytes),expected); // Verify the exact bytes can be loaded on the next run.
  return bytes;
}

export async function withState(file, operation, options) {
  const expected=binding(options);
  if (typeof file !== 'string' || !file || typeof operation !== 'function')
    throw stateError('STATE_CONFIG', 'Dateipfad und Funktion erwartet');
  const target = resolve(file);
  const lock = target + '.lock';
  let handle;
  try { handle = await open(lock, 'wx', 0o600); }
  catch (error) {
    if (error.code === 'EEXIST') throw stateError('STATE_LOCKED', 'Zustandsdatei gesperrt');
    throw stateError('STATE_IO', 'Sperrdatei konnte nicht angelegt werden');
  }
  let committed = false;
  try {
    const original = await readState(target);
    const previous = verifyState(decodeState(original),expected);
    let result;
    try { result = await operation(previous); }
    catch (error) {
      if (error?.code && typeof error.path === 'string') throw error;
      throw stateError('STATE_OPERATION', 'Ausführung fehlgeschlagen');
    }
    await handle.writeFile(encodeState(result?.state,expected));
    await handle.sync();
    await handle.close();
    const current = await readState(target);
    if (original === undefined ? current !== undefined : !current?.equals(original))
      throw stateError('STATE_CHANGED', 'Zustandsdatei wurde während der Ausführung geändert');
    if (options?.signal?.aborted) throw stateError('ABORT','Speichern abgebrochen');
    await rename(lock, target);
    committed = true;
    return result;
  } catch (error) {
    if (error instanceof HostError || (error?.code && typeof error.path === 'string' && !error.syscall))
      throw error;
    throw stateError('STATE_IO', 'Zustandsdatei konnte nicht gelesen oder geschrieben werden');
  } finally {
    if (!committed) {
      try { await handle.close(); await unlink(lock); }
      catch { throw stateError('STATE_IO', 'Sperrdatei konnte nicht entfernt werden'); }
    }
  }
}
