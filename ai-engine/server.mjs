#!/usr/bin/env node
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'

const __dir = dirname(fileURLToPath(import.meta.url))
const PORT = parseInt(process.env.POCKETAI_PORT || '3737')
const OLLAMA = (process.env.OLLAMA_HOST || 'http://127.0.0.1:11434').replace(/\/$/, '')
const DATA_DIR = process.env.POCKETAI_DATA || join(__dir, 'data')

mkdirSync(DATA_DIR, { recursive: true })
const HIST_FILE = join(DATA_DIR, 'history.json')

function load() {
  if (!existsSync(HIST_FILE)) return { sessions: {}, messages: {} }
  try { return JSON.parse(readFileSync(HIST_FILE, 'utf8')) } catch { return { sessions: {}, messages: {} } }
}
function save(h) {
  writeFileSync(HIST_FILE, JSON.stringify(h, null, 2), 'utf8')
}

const UI = readFileSync(join(__dir, 'ui.html'), 'utf8')

async function readBody(req) {
  let b = ''
  for await (const c of req) b += c
  return JSON.parse(b)
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')

  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return }

  // Serve UI
  if (url.pathname === '/' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(UI)
    return
  }

  // List Ollama models
  if (url.pathname === '/api/models' && req.method === 'GET') {
    try {
      const r = await fetch(`${OLLAMA}/api/tags`)
      const data = await r.json()
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify((data.models || []).map(m => m.name)))
    } catch {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify([]))
    }
    return
  }

  // Streaming chat
  if (url.pathname === '/api/chat' && req.method === 'POST') {
    const { session_id, model, messages, system } = await readBody(req)
    const sid = session_id || randomUUID()
    const payload = {
      model,
      messages: system ? [{ role: 'system', content: system }, ...messages] : messages,
      stream: true
    }
    try {
      const upstream = await fetch(`${OLLAMA}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!upstream.ok) throw new Error(`Ollama ${upstream.status}`)

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'X-Accel-Buffering': 'no',
        'X-Session-Id': sid
      })

      let full = ''
      const reader = upstream.body.getReader()
      const dec = new TextDecoder()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        for (const line of dec.decode(value).split('\n')) {
          if (!line.trim()) continue
          try {
            const obj = JSON.parse(line)
            if (obj.message?.content) {
              full += obj.message.content
              res.write(`data: ${JSON.stringify({ t: obj.message.content })}\n\n`)
            }
            if (obj.done) {
              const h = load()
              const userMsg = messages[messages.length - 1]
              if (!h.messages[sid]) h.messages[sid] = []
              if (userMsg?.role === 'user') {
                h.messages[sid].push({ role: 'user', content: userMsg.content, ts: Date.now() })
              }
              h.messages[sid].push({ role: 'assistant', content: full, model, ts: Date.now() })
              const title = (messages[0]?.content || 'Chat').slice(0, 60)
              if (!h.sessions[sid]) {
                h.sessions[sid] = { id: sid, title, model, created: Date.now(), updated: Date.now() }
              } else {
                h.sessions[sid].updated = Date.now()
                h.sessions[sid].model = model
              }
              save(h)
              res.write(`data: [DONE]\n\n`)
            }
          } catch { /* partial JSON line */ }
        }
      }
      res.end()
    } catch (e) {
      if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Ollama error: ' + e.message }))
    }
    return
  }

  // List sessions
  if (url.pathname === '/api/sessions' && req.method === 'GET') {
    const h = load()
    const list = Object.values(h.sessions).sort((a, b) => b.updated - a.updated).slice(0, 100)
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(list))
    return
  }

  // Get or delete specific session
  const m = url.pathname.match(/^\/api\/sessions\/([^/]+)$/)
  if (m) {
    const sid = m[1]
    if (req.method === 'GET') {
      const h = load()
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(h.messages[sid] || []))
    } else if (req.method === 'DELETE') {
      const h = load()
      delete h.sessions[sid]
      delete h.messages[sid]
      save(h)
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ ok: true }))
    }
    return
  }

  res.writeHead(404)
  res.end('Not found')
})

server.listen(PORT, '127.0.0.1', () => {
  const line = '─'.repeat(40)
  console.log(`\n  ${line}`)
  console.log(`  ⚡ PocketAI is running`)
  console.log(`     http://127.0.0.1:${PORT}`)
  console.log(`  ${line}`)
  console.log(`  Ollama : ${OLLAMA}`)
  console.log(`  Data   : ${DATA_DIR}`)
  console.log(`  Press Ctrl+C to stop\n`)
})
