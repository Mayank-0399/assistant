import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import reply from './api/reply.js'
import { parseEnv } from 'node:util'

try {
  const env = parseEnv(await readFile(new URL('./.env',import.meta.url),'utf8'))
  if ('OPENAI_API_KEY' in env) process.env.OPENAI_API_KEY = env.OPENAI_API_KEY
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}

const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream' }
createServer(async (req, res) => {
  if (req.url === '/api/reply') return reply(req, res)
  const path = req.url === '/' ? '/index.html' : req.url
  if (!/^\/[\w-]+\.(html|css|js|svg|png|jpg|bin)$/.test(path)) return res.writeHead(404).end()
  try {
    const data = await readFile(new URL('./public' + path, import.meta.url))
    res.writeHead(200, { 'Content-Type': types[extname(path)] + '; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(data)
  } catch {
    res.writeHead(404).end()
  }
}).listen(4180, '127.0.0.1', () => console.log('http://127.0.0.1:4180'))
