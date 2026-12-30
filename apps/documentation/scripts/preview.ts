import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import handler from 'serve-handler';
import { blogRedirects } from './blog-redirects.ts';

const directory = fileURLToPath(new URL('../out/', import.meta.url));
const { values } = parseArgs({ options: { port: { type: 'string', short: 'p' } } });
const port = Number(values.port ?? process.env.PORT ?? 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('Preview port must be an integer between 1 and 65535.');
}
if (!existsSync(`${directory}/index.html`)) {
  throw new Error('Run pnpm build before previewing the documentation.');
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const destination = blogRedirects.get(url.pathname.replace(/\/$/, '').replace(/\.html$/, ''));
  if (!destination) return handler(request, response, {
    public: directory,
    cleanUrls: true,
    directoryListing: false,
    trailingSlash: false,
  });
  const target = new URL(destination);
  if (!url.pathname.startsWith('/social/')) target.search = url.search;
  response.writeHead(301, { Location: target.href });
  response.end();
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Documentation preview: http://127.0.0.1:${port}`);
});
