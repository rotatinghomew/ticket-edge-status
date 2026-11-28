import { createServer as httpServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';

export async function readRecords() {
  return JSON.parse(await readFile(new URL('../data/records.json', import.meta.url), 'utf8'));
}

async function bodyOf(request) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > 65536) throw new Error('观察请求超过 64 KiB');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export async function startPeer({ port = 0 } = {}) {
  const observations = [];
  const server = httpServer(async (request, response) => {
    const path = new URL(request.url, 'http://127.0.0.1').pathname;
    try {
      if (path === '/observations' && request.method === 'GET') {
        response.writeHead(200, { 'content-type': 'application/json' });
        response.end(JSON.stringify(observations));
      } else if (path === '/observe' && request.method === 'POST') {
        const body = await bodyOf(request);
        observations.push({ path, body: body.toString('base64') });
        response.writeHead(202).end();
      } else {
        response.writeHead(404).end();
      }
    } catch {
      if (!response.destroyed) response.writeHead(400).end();
    }
  });
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  return {
    base: 'http://127.0.0.1:' + server.address().port,
    async close() {
      await new Promise((resolve, reject) => {
        server.close(error => error ? reject(error) : resolve());
        server.closeAllConnections();
      });
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = process.argv[2] === undefined ? 0 : Number(process.argv[2]);
  const endpoint = await startPeer({ port });
  console.log(JSON.stringify({ 地址: endpoint.base }));
  process.once('SIGINT', async () => {
    await endpoint.close();
  });
}
