/*
 # ------------√ ×------------
    # Comandos IA De MayAPI
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Consulta las APIs de IA de bigfrog.giize.com que responden y prepara el texto o el tablero de ajedrez para enviarlos por WhatsApp
 # ------------√ ×------------
*/

const BASE = 'https://bigfrog.giize.com'

export const MAYAPI_COMMANDS = {
    deepseek: { endpoint: '/deepseek', param: 'q', kind: 'text', label: 'DeepSeek' },
    novalite: { endpoint: '/ai-nova-lite', param: 'q', kind: 'text', label: 'Amazon Nova Lite' },
    novamicro: { endpoint: '/ai-nova-micro', param: 'q', kind: 'text', label: 'Amazon Nova Micro' },
    tinyllama: { endpoint: '/tinyllama', param: 'q', kind: 'text', label: 'TinyLlama' },
    chess: { endpoint: '/chess', kind: 'chess', label: 'Ajedrez con IA' }
}

function apiKey() {
    return String(global.mayApiKey || process.env.MAY_API_KEY || '')
}

export function redactKey(text) {
    let out = String(text ?? '')
    const key = apiKey()
    if (key) out = out.split(key).join('[oculto]')
    return out.replace(/apikey=[^&\s"']+/gi, 'apikey=[oculto]')
}

async function fetchJson(path, params, timeoutMs) {
    const url = new URL(BASE + path)
    url.searchParams.set('apikey', apiKey())
    for (const [k, v] of Object.entries(params || {})) {
        if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
    }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    let res
    try {
        res = await fetch(url, { signal: controller.signal, headers: { accept: 'application/json' } })
    } catch (e) {
        clearTimeout(timer)
        if (e?.name === 'AbortError') throw new Error('La IA tardó demasiado en responder')
        throw new Error(redactKey(e?.message || 'No se pudo conectar con MayAPI'))
    }
    clearTimeout(timer)
    const raw = await res.text()
    let data
    try {
        data = JSON.parse(raw)
    } catch {
        throw new Error('MayAPI devolvió una respuesta no válida')
    }
    if (!res.ok || data?.status === false) {
        const msg = data?.message || data?.error || ('HTTP ' + res.status)
        throw new Error(redactKey(typeof msg === 'string' ? msg : JSON.stringify(msg)))
    }
    return data
}

function firstString(...values) {
    for (const v of values) {
        if (typeof v === 'string' && v.trim()) return v.trim()
    }
    return ''
}

function extractText(data) {
    const r = data?.result
    if (typeof r === 'string' && r.trim()) return r.trim()
    if (r && typeof r === 'object') {
        const t = firstString(r.response, r.message, r.text, r.answer, r.content, r.reply, r.output)
        if (t) return t
    }
    return firstString(data?.response, data?.message, data?.text, data?.answer, data?.reply, data?.content)
}

export async function downloadMediaBuffer(url, timeoutMs = 20000) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
        const res = await fetch(url, { signal: controller.signal, headers: { 'user-agent': 'Mozilla/5.0' } })
        if (!res.ok) throw new Error('No se pudo descargar el archivo generado')
        const buffer = Buffer.from(await res.arrayBuffer())
        const type = (res.headers.get('content-type') || '').toLowerCase()
        return { buffer, type }
    } finally {
        clearTimeout(timer)
    }
}

export async function runMayApiCommand(command, input) {
    const spec = MAYAPI_COMMANDS[command]
    if (!spec) throw new Error('Comando de IA no disponible')
    if (spec.kind !== 'chess' && !apiKey()) throw new Error('MAY_API_KEY no está configurada en .env')

    if (spec.kind === 'chess') {
        const data = await fetchJson(spec.endpoint, { sessionId: input.sessionId, move: input.move, level: input.level }, 20000)
        const url = typeof data?.url === 'string' && /^https?:\/\//i.test(data.url) ? data.url : ''
        return { type: 'chess', text: firstString(data?.message, extractText(data)), fen: data?.fen || '', url, gameOver: Boolean(data?.gameOver) }
    }

    const data = await fetchJson(spec.endpoint, { [spec.param]: input.prompt }, 30000)
    const text = extractText(data)
    if (!text) throw new Error('La IA no devolvió una respuesta')
    return { type: 'text', text }
}
