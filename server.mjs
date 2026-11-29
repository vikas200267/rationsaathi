import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
};
const files = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/style.css', 'style.css'],
  ['/app.js', 'app.js'],
  ['/guide.js', 'guide.js'],
  ['/speech.js', 'speech.js'],
  ['/assets/grain.webp', 'assets/grain.webp'],
  ['/assets/sans.woff2', 'assets/sans.woff2'],
  ['/assets/serif.woff2', 'assets/serif.woff2'],
  ['/assets/serif-italic.woff2', 'assets/serif-italic.woff2'],
  ['/assets/hindi.woff2', 'assets/hindi.woff2'],
  ['/assets/icons.woff2', 'assets/icons.woff2'],
  ['/assets/favicon.png', 'assets/favicon.png'],
]);

createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('Content-Security-Policy', "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  const send = (status, type, body) => {
    response.writeHead(status, { 'Content-Type': type });
    response.end(request.method === 'HEAD' ? undefined : body);
  };

  if (!['GET', 'HEAD'].includes(request.method)) {
    response.setHeader('Allow', 'GET, HEAD');
    return send(405, 'text/plain', 'Method not allowed');
  }

  const path = request.url.split('?')[0];
  if (path === '/health') return send(200, 'application/json', '{"status":"ok"}');

  const file = files.get(path);
  if (!file) return send(404, 'text/plain', 'Not found');

  try {
    const body = await readFile(new URL(`./public/${file}`, import.meta.url));
    response.setHeader('Cache-Control', file.startsWith('assets/') ? 'public, max-age=86400' : 'no-cache');
    send(200, types[extname(file)], body);
  } catch (error) {
    console.error(`Could not read ${file}:`, error.message);
    send(500, 'text/plain', 'Could not load this file');
  }
}).listen(3000, '0.0.0.0', () => {
  console.log('RationSaathi is ready at http://localhost:3000');
});
