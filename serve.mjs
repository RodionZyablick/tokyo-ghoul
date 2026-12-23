// Preview the built files on the local machine using Node alone.
import { createServer } from 'node:http'
import { readdir, readFile } from 'node:fs/promises'
import { extname, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('./dist/', import.meta.url))
const paths = new Map(
  (await readdir(root, { recursive: true, withFileTypes: true }))
    .filter((item) => item.isFile())
    .map((item) => {
      const path = join(item.parentPath ?? item.path, item.name)
      return ['/' + path.slice(root.length).split(sep).join('/'), path]
    }),
)
paths.set('/', paths.get('/index.html'))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
}
const port = Number(process.env.PORT || 3000)
createServer(async (req, res) => {
  const file = paths.get(req.url.split('?')[0])
  if (!file || !['GET', 'HEAD'].includes(req.method)) return res.writeHead(404).end()
  try {
    const data = await readFile(file)
    res.writeHead(200, {
      'Content-Type': types[extname(file)],
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    })
    res.end(req.method === 'HEAD' ? undefined : data)
  } catch {
    res.writeHead(404).end()
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
