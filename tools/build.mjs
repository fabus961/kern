import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {check, test, run, parse, compile, load} from '../src/kern.mjs';
import assert from 'node:assert/strict';

export const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
export const editorExamples = ['sync', 'upload', 'batch', 'latency', 'monitor'];

export function readExample(name) {
  const p = parse(read('examples/' + name + '.kern.json'));
  const input = parse(read('examples/' + name + '.input.json'));
  const mock = p.api && Object.keys(p.api).length ? parse(read('examples/' + name + '.mock.json')) : undefined;
  check(p);
  assert.deepEqual(run(p, input, {mock}), load(compile(p)).run(input, {mock}));
  if (test(p).failed) throw Error(name + ' · Tests fehlgeschlagen');
  return {p, input, mock};
}

export function renderEditor(prompt = read('AI.md')) {
  const {version}=JSON.parse(read('package.json'));
  const examples = Object.fromEntries(editorExamples.map(name => [name, readExample(name)]));
  const moduleText = (read('src/codec.mjs') + '\n' + read('src/kern.mjs'))
    .replace(/^import .* from '\.\/codec\.mjs';$/gm, '').replace(/^export /gm, '');
  const html = read('web/index.html')
    .replace('<!doctype html>', () => '<!doctype html>\n<!--\n' + read('LICENSE') + '-->')
    .replace('<!-- VERSION -->',()=>version)
    .replace('/* STYLE */', () => read('web/style.css'))
    .replace('/* RUNTIME */', () => moduleText)
    .replace('/* DATA */', () => JSON.stringify({examples, lessons:parse(read('web/lessons.json')), prompt, version, en:JSON.parse(read('web/en.json')), operations:parse(read('examples/operations.json'))}).replaceAll('<', '\\u003c'))
    .replace('/* REFERENCE */', () => read('web/reference.js'))
    .replace('/* APP */', () => read('web/app.js'))
    .replace('/* WORKSPACE */', () => read('web/workspace.js'))
    .replace('/* LEDGER */', () => read('src/ledger-core.mjs').replace('export function ledgerEngine','function ledgerEngine')+'\n'+read('web/ledger.js'))
    .replace('/* LAUNCH */', () => read('web/launch.js'));
  // The standalone editor has one executable script, shared verbatim with the website.
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,1);
  const digest=createHash('sha256').update(scripts[0][1],'utf8').digest('base64');
  return html.replace('<!-- SCRIPT_DIGEST -->',digest);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(process.argv[2] || new URL('../Kern.html', import.meta.url), renderEditor());
}
