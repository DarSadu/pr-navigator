const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const host = '127.0.0.1';
const port = Number(process.env.PR_NAVIGATOR_PORT || 4173);
http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = path.resolve(__dirname, '.' + (pathname === '/' ? '/index.html' : pathname));
    const type = types[path.extname(file)];
    if (path.dirname(file) !== __dirname || !type) throw new Error('Not found');
    const body = await fs.readFile(file);
    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' }).end(body);
  } catch {
    if (!response.headersSent) response.writeHead(404);
    response.end('Not found');
  }
}).listen(port, host, () => console.log('PR Navigator: http://' + host + ':' + port + '/'));
