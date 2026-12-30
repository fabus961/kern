import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

// Serve the very same payload used by the offline example.
export function createDemoServer() {
  const mockFile = new URL('../examples/monitor.mock.json', import.meta.url);
  const payload = JSON.stringify(JSON.parse(readFileSync(mockFile, 'utf8')).samples);
  return createServer((request, response) => {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    if (request.url !== '/samples') {
      response.writeHead(404).end('{"error":"Not found"}');
    } else if (request.method !== 'GET') {
      response.writeHead(405, { Allow: 'GET' }).end('{"error":"GET required"}');
    } else {
      response.writeHead(200).end(payload);
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = process.env.PORT ?? '4387';
  if (!/^\d+$/.test(port) || Number(port) > 65535) {
    console.error('PORT muss eine Ganzzahl von 0 bis 65535 sein.');
    process.exitCode = 1;
  } else {
    const server = createDemoServer();
    server.on('error', error => {
      console.error('Demo-Server konnte nicht starten. ' + error.message);
      process.exitCode = 1;
    });
    server.listen(Number(port), '127.0.0.1', () => {
      console.log('GET http://127.0.0.1:' + server.address().port + '/samples');
    });
  }
}
