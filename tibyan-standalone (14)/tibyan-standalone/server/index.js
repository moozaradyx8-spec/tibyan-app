import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import crypto from 'node:crypto'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const DATA_DIR = path.join(__dirname, 'data')
const DIST_DIR = path.join(ROOT_DIR, 'dist')

// Load .env if present (zero-dependency)
function loadEnv() {
  const envPath = path.join(ROOT_DIR, '.env')
  if (!fs.existsSync(envPath)) return
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq <= 0) continue
    const key = trimmed.slice(0, eq).trim()
    let val = trimmed.slice(eq + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!(key in process.env)) process.env[key] = val
  }
}
loadEnv()

const PORT = Number(process.env.PORT || 3001)
fs.mkdirSync(DATA_DIR, { recursive: true })

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-User-Id',
  })
  res.end(body)
}

function readBody(req, maxBytes = 15 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    req.on('data', (chunk) => {
      total += chunk.length
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      if (!raw) return resolve({})
      try {
        resolve(JSON.parse(raw))
      } catch {
        reject(new Error('INVALID_JSON'))
      }
    })
    req.on('error', reject)
  })
}

function safeCollection(name) {
  const clean = String(name || '').replace(/[^a-zA-Z0-9_-]/g, '')
  if (!clean) throw new Error('INVALID_COLLECTION')
  return clean
}

function collectionFile(col) {
  return path.join(DATA_DIR, `${safeCollection(col)}.json`)
}

function readCollection(col) {
  const file = collectionFile(col)
  if (!fs.existsSync(file)) return []
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'))
    return Array.isArray(raw) ? raw : []
  } catch {
    return []
  }
}

function writeCollection(col, rows) {
  const file = collectionFile(col)
  fs.writeFileSync(file, JSON.stringify(rows, null, 2), 'utf8')
}

function flattenRow(row) {
  if (!row || typeof row !== 'object') return row
  if (row.data && typeof row.data === 'object' && !Array.isArray(row.data)) {
    const { data, ...rest } = row
    return { ...rest, ...data }
  }
  return row
}

function sortRows(rows, order) {
  if (!order) return rows
  const desc = order.startsWith('-')
  const field = desc ? order.slice(1) : order
  return [...rows].sort((a, b) => {
    const av = a?.[field] ?? ''
    const bv = b?.[field] ?? ''
    if (av < bv) return desc ? 1 : -1
    if (av > bv) return desc ? -1 : 1
    return 0
  })
}

async function handleAiChat(body) {
  const system = body?.system || ''
  const messages = Array.isArray(body?.messages) ? body.messages : []

  // 1. Google Gemini API
  if (process.env.GEMINI_API_KEY) {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`
    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || '') }],
    }))
    const payload = {
      contents,
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
    }
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const json = await r.json()
    if (!r.ok) throw new Error(json?.error?.message || `Gemini HTTP ${r.status}`)
    const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || ''
    return { text }
  }

  // 2. OpenAI / Groq / Custom OpenAI-compatible API
  const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY
  if (apiKey) {
    const isGroq = !process.env.AI_API_KEY && !process.env.OPENAI_API_KEY && !!process.env.GROQ_API_KEY
    const baseUrl = (process.env.AI_BASE_URL || (isGroq ? 'https://api.groq.com/openai/v1' : 'https://api.openai.com/v1')).replace(/\/+$/, '')
    const model = process.env.AI_MODEL || (isGroq ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini')
    const chatMessages = [
      ...(system ? [{ role: 'system', content: system }] : []),
      ...messages.map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '') })),
    ]
    const r = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, messages: chatMessages }),
    })
    const json = await r.json()
    if (!r.ok) throw new Error(json?.error?.message || `AI HTTP ${r.status}`)
    const text = json?.choices?.[0]?.message?.content || ''
    return { text }
  }

  // 3. Built-in local Islamic Q&A fallback when no API key is configured yet
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || ''
  const q = String(lastUser).trim()
  const localFaq = [
    {
      keys: ['أركان الإسلام', 'اركان الاسلام'],
      ans: [
        'أركان الإسلام خمسة:',
        '1. شهادة أن لا إله إلا الله وأن محمداً رسول الله.',
        '2. إقام الصلاة.',
        '3. إيتاء الزكاة.',
        '4. صوم رمضان.',
        '5. حج البيت لمن استطاع إليه سبيلاً.',
        '(متفق عليه).'
      ].join('\n')
    },
    {
      keys: ['الوتر', 'صلاة الوتر'],
      ans: 'صلاة الوتر سنة مؤكدة، وقتها من بعد صلاة العشاء إلى طلوع الفجر. أقلها ركعة واحدة، وأدنى الكمال ثلاث ركعات، ويُقرأ فيها الفاتحة وسورة، ويستحب القنوت.'
    },
    {
      keys: ['الصباح', 'المساء', 'أذكار', 'اذكار'],
      ans: 'من أعظم أذكار الصباح والمساء: آية الكرسي، المعوذات (الإخلاص والفلق والناس ثلاثاً)، وسيد الاستغفار، و«سبحان الله وبحمده مائة مرة». يمكنك قراءتها كاملة من قسم «الأذكار» في تبيان.'
    },
    {
      keys: ['الزكاة', 'زكاة'],
      ans: 'الزكاة واجبة في المال إذا بلغ النصاب وحال عليه الحول الهجري، ومقدارها في النقود والذهب والفضة وعروض التجارة ربع العُشر (2.5%).'
    },
    {
      keys: ['تسميع', 'حفظ', 'سورة'],
      ans: 'أحسنت على حرصك على مراجعة كتاب الله! استمر في التكرار والمراجعة اليومية في قسم «المصحف» و«اختبر حفظك».'
    }
  ]

  // Search saved qas.json pairs as well
  const qas = readCollection('qas').map(flattenRow)
  for (let i = 0; i < qas.length - 1; i++) {
    if (qas[i].role === 'user' && qas[i + 1]?.role === 'assistant') {
      const savedQ = String(qas[i].content || '')
      if (savedQ && (q.includes(savedQ) || savedQ.includes(q))) {
        return { text: qas[i + 1].content }
      }
    }
  }

  for (const item of localFaq) {
    if (item.keys.some((k) => q.includes(k))) {
      return {
        text: item.ans + '\n\n*(إجابة محلية سريعة — أضف GEMINI_API_KEY المجاني في ملف .env للحصول على إجابات ذكاء اصطناعي كاملة لأي سؤال)*'
      }
    }
  }

  return {
    text: 'أهلاً بك في تبيان! الخادم المحلي يعمل بنجاح.\n\nللإجابة عن جميع الأسئلة الدينية المتنوعة بالذكاء الاصطناعي الكامل، أضف مفتاحاً مجانياً مثل `GEMINI_API_KEY` (من Google AI Studio) أو `GROQ_API_KEY` داخل ملف `.env` ثم أعد تشغيل التطبيق.'
  }
}

async function handleTranscribe(body) {
  const apiKey = process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY
  if (!apiKey) {
    const err = new Error('TRANSCRIBE_NOT_CONFIGURED')
    err.status = 503
    err.say = 'لتفعيل التفريغ الصوتي للتسميع، أضف OPENAI_API_KEY أو GROQ_API_KEY في ملف .env (أو استخدم متصفح Chrome للتعرف الصوتي المحلي).'
    throw err
  }
  const isGroq = !process.env.OPENAI_API_KEY && !!process.env.GROQ_API_KEY
  const baseUrl = isGroq ? 'https://api.groq.com/openai/v1' : 'https://api.openai.com/v1'
  const model = isGroq ? 'whisper-large-v3-turbo' : 'whisper-1'

  const buf = Buffer.from(String(body.audioBase64 || ''), 'base64')
  const mime = body.mimeType || 'audio/webm'
  const ext = mime.includes('mp4') ? 'mp4' : mime.includes('wav') ? 'wav' : 'webm'

  const form = new FormData()
  form.append('file', new Blob([buf], { type: mime }), `recitation.${ext}`)
  form.append('model', model)
  form.append('language', body.language || 'ar')

  const r = await fetch(`${baseUrl}/audio/transcriptions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  })
  const json = await r.json()
  if (!r.ok) throw new Error(json?.error?.message || `Transcribe HTTP ${r.status}`)
  return { text: json?.text || '' }
}

function serveStatic(reqPath, res) {
  if (!fs.existsSync(DIST_DIR)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Frontend not built yet. Run "npm run build" or use Vite dev server ("npm run dev").')
    return
  }
  const cleanPath = reqPath.split('?')[0]
  let filePath = path.join(DIST_DIR, cleanPath === '/' ? 'index.html' : cleanPath)
  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html')
  }
  const ext = path.extname(filePath).toLowerCase()
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
  fs.createReadStream(filePath).pipe(res)
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-User-Id',
    })
    res.end()
    return
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
  const pathname = url.pathname
  const userId = String(req.headers['x-user-id'] || 'default').slice(0, 80)

  try {
    if (pathname === '/api/health' && req.method === 'GET') {
      const aiProvider = process.env.GEMINI_API_KEY
        ? 'gemini'
        : process.env.OPENAI_API_KEY
          ? 'openai'
          : process.env.GROQ_API_KEY
            ? 'groq'
            : process.env.AI_API_KEY
              ? 'custom'
              : 'none'
      return sendJson(res, 200, { ok: true, aiProvider, storage: 'json-file' })
    }

    if (pathname === '/api/ai/chat' && req.method === 'POST') {
      const body = await readBody(req)
      const out = await handleAiChat(body)
      return sendJson(res, 200, out)
    }

    if (pathname === '/api/audio/transcribe' && req.method === 'POST') {
      const body = await readBody(req, 25 * 1024 * 1024)
      const out = await handleTranscribe(body)
      return sendJson(res, 200, out)
    }

    if (pathname === '/api/geocode' && req.method === 'GET') {
      const lat = url.searchParams.get('lat')
      const lon = url.searchParams.get('lon')
      if (!lat || !lon) return sendJson(res, 400, { error: 'Missing lat/lon' })
      const geoUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&accept-language=ar`
      const r = await fetch(geoUrl, { headers: { 'User-Agent': 'TibyanApp/1.0' } })
      const json = await r.json()
      return sendJson(res, 200, { address: json.display_name || '', details: json.address || {} })
    }

    if (pathname === '/api/proxy' && req.method === 'GET') {
      const target = url.searchParams.get('url') || ''
      const parsed = new URL(target)
      const allowed = ['api.alquran.cloud', 'www.mp3quran.net', 'mp3quran.net']
      if (!allowed.includes(parsed.hostname)) {
        return sendJson(res, 403, { error: 'Host not allowed' })
      }
      const r = await fetch(target)
      const data = await r.json()
      return sendJson(res, r.status, data)
    }

    // Data CRUD: /api/data/:collection or /api/data/:collection/:id
    const dataMatch = pathname.match(/^\/api\/data\/([^/]+)(?:\/([^/]+))?$/)
    if (dataMatch) {
      const col = safeCollection(decodeURIComponent(dataMatch[1]))
      const recordId = dataMatch[2] ? decodeURIComponent(dataMatch[2]) : null
      const rows = readCollection(col)

      if (req.method === 'GET' && !recordId) {
        const order = url.searchParams.get('order')
        const userRows = rows.filter((r) => !r.ownerId || r.ownerId === userId).map(flattenRow)
        return sendJson(res, 200, sortRows(userRows, order))
      }

      if (req.method === 'GET' && recordId) {
        const found = rows.find((r) => r.id === recordId && (!r.ownerId || r.ownerId === userId))
          || rows.find((r) => r.id === recordId)
        if (!found) return sendJson(res, 404, { error: 'Not found' })
        return sendJson(res, 200, flattenRow(found))
      }

      if (req.method === 'POST' && !recordId) {
        const body = await readBody(req)
        const now = new Date().toISOString()
        const doc = {
          id: body.id || crypto.randomUUID(),
          createdAt: body.createdAt || now,
          updatedAt: now,
          ownerId: userId,
          ...body,
        }
        rows.push(doc)
        writeCollection(col, rows)
        return sendJson(res, 201, flattenRow(doc))
      }

      if (req.method === 'PUT' && recordId) {
        const patch = await readBody(req)
        const now = new Date().toISOString()
        const idx = rows.findIndex((r) => r.id === recordId && (r.ownerId === userId || !r.ownerId))
        let saved
        if (idx >= 0) {
          const existing = flattenRow(rows[idx])
          saved = { ...existing, ...patch, id: recordId, ownerId: userId, updatedAt: now }
          rows[idx] = saved
        } else {
          saved = { id: recordId, createdAt: now, updatedAt: now, ownerId: userId, ...patch }
          rows.push(saved)
        }
        writeCollection(col, rows)
        return sendJson(res, 200, flattenRow(saved))
      }

      if (req.method === 'DELETE' && recordId) {
        const next = rows.filter((r) => !(r.id === recordId && (r.ownerId === userId || !r.ownerId)))
        writeCollection(col, next)
        return sendJson(res, 200, { deleted: true, id: recordId })
      }
    }

    // Serve built frontend or 404 for unknown API paths
    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'API route not found' })
    }
    serveStatic(pathname, res)
  } catch (err) {
    const status = err.status || (err.message === 'INVALID_JSON' ? 400 : 500)
    sendJson(res, status, { error: err.message || 'Server error', say: err.say })
  }
})

server.listen(PORT, () => {
  console.log(`Tibyan standalone server running on http://localhost:${PORT}`)
})
