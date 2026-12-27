import { createServer } from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const directory = new URL('./dist/', import.meta.url);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg'
};
const assets = new Map();
for (const file of await readdir(directory, { withFileTypes: true })) {
  const type = types[extname(file.name)];
  if (file.isFile() && type) {
    assets.set('/' + file.name, { type, body: await readFile(new URL(file.name, directory)) });
  }
}
if (!assets.has('/index.html')) throw new Error('Missing portfolio homepage');
assets.set('/', assets.get('/index.html'));

createServer((request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const asset = assets.get(request.url.split('?')[0]);
  if (!asset) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, {
    'Content-Type': asset.type,
    'Content-Length': asset.body.length,
    'Cache-Control': 'no-cache'
  });
  response.end(request.method === 'HEAD' ? undefined : asset.body);
}).listen(Number(process.env.PORT || 3000), '0.0.0.0');
