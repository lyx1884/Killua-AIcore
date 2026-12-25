/*
 # ------------√ ×------------
    # Comandos IA De MayAPI
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Consulta las APIs de IA de mayapi.ooguy.com y prepara texto, imagenes, videos y audios para enviarlos por WhatsApp
 # ------------√ ×------------
*/

const BASE = 'https://mayapi.ooguy.com'

export const MAYAPI_COMMANDS = {
    chatgpt: { endpoint: '/ai-chatgpt', param: 'q', kind: 'text', imageParam: 'url', label: 'ChatGPT' },
    claude: { endpoint: '/ai-claude', param: 'q', kind: 'text', label: 'Claude Opus 4.5' },
    codestral: { endpoint: '/ai-codestral', param: 'q', kind: 'text', label: 'Codestral' },
    cohere: { endpoint: '/ai-cohere', param: 'q', kind: 'text', label: 'Cohere' },
    felo: { endpoint: '/ai-felo', param: 'query', kind: 'text', label: 'Felo AI' },
    geminiflash: { endpoint: '/ai-gemini-flash', param: 'q', kind: 'text', label: 'Gemini 2.0 Flash' },
    gemini: { endpoint: '/ai-gemini', param: 'q', kind: 'auto', label: 'Gemini 3 Pro' },
    gpt35: { endpoint: '/ai-gpt3.5', param: 'q', kind: 'text', label: 'GPT-3.5 Turbo' },
    grok: { endpoint: '/ai-grok-3', param: 'q', kind: 'text', label: 'Grok 3' },
    kimi: { endpoint: '/ai-kimi-2', param: 'q', kind: 'text', label: 'Kimi 2' },
    lamda: { endpoint: '/ai-lamda', param: 'q', kind: 'text', label: 'LaMDA' },
    liner: { endpoint: '/ai-liner', param: 'q', kind: 'text', label: 'Liner AI' },
    llama: { endpoint: '/ai-llama-3.3-70b', param: 'q', kind: 'text', label: 'Llama 3.3 70B' },
    novalite: { endpoint: '/ai-nova-lite', param: 'q', kind: 'text', label: 'Amazon Nova Lite' },
    novamicro: { endpoint: '/ai-nova-micro', param: 'q', kind: 'text', label: 'Amazon Nova Micro' },
    phi4: { endpoint: '/ai-phi4', param: 'q', kind: 'text', label: 'Phi 4' },
    pukamind: { endpoint: '/ai-pukamind', param: 'q', kind: 'text', label: 'PukaMind-B2' },
    venice: { endpoint: '/ai-venice', param: 'q', kind: 'text', label: 'Venice AI' },
    youai: { endpoint: '/ai-you', param: 'text', kind: 'text', label: 'YouAI' },
    copilot: { endpoint: '/copilot', param: 'q', kind: 'text', label: 'Microsoft Copilot' },
    deepseek: { endpoint: '/deepseek', param: 'q', kind: 'text', label: 'DeepSeek' },
    metaai: { endpoint: '/metaai', param: 'query', kind: 'text', label: 'MetaAI' },
    simsimi: { endpoint: '/simsimi', param: 'text', kind: 'text', extra: { lang: 'es' }, label: 'SimSimi' },
    tinyllama: { endpoint: '/tinyllama', param: 'q', kind: 'text', label: 'TinyLlama' },
    cai: { endpoint: '/cai', kind: 'character', label: 'Character.AI' },
    polybuzz: { endpoint: '/polybuzz', kind: 'polybuzz', label: 'PolyBuzz' },
    imagen: { endpoint: '/ai-image', param: 'q', kind: 'image', timeout: 90000, label: 'Generador de imágenes' },
    geminivision: { endpoint: '/geminivision', kind: 'vision', extra: { lang: 'es' }, label: 'Gemini Vision' },
    nanobanana: { endpoint: '/nanobanana', kind: 'edit', imageParam: 'imageUrl', timeout: 90000, label: 'Nano-Banana' },
    photoeditor: { endpoint: '/photoeditor', kind: 'edit', imageParam: 'image', timeout: 90000, label: 'Editor de fotos' },
    pixverse: { endpoint: '/ai-pixverse', param: 'q', kind: 'video', timeout: 240000, label: 'PixVerse v4.5' },
    qwen: { kind: 'qwen', timeout: 60000, label: 'Qwen Video' },
    sora2: { kind: 'sora2', timeout: 60000, label: 'Sora 2' },
    veo3: { endpoint: '/ai-veo3', param: 'q', kind: 'video', timeout: 660000, label: 'Veo 3.1' },
    txt2video: { endpoint: '/txt2video', param: 'q', kind: 'video', timeout: 240000, label: 'Text2Video' },
    suno: { endpoint: '/sunoai', param: 'prompt', kind: 'audio', timeout: 240000, label: 'Suno AI' },
    sentiment: { endpoint: '/sentiment', param: 'q', kind: 'text', label: 'Análisis de sentimiento' },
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

function findMediaUrl(data) {
    const pools = [data, data?.result, data?.data, data?.output]
    const keys = ['url', 'image', 'imageUrl', 'image_url', 'video', 'videoUrl', 'video_url', 'audio', 'audioUrl', 'audio_url', 'download', 'link']
    for (const pool of pools) {
        if (typeof pool === 'string' && /^https?:\/\//i.test(pool)) return pool
        if (!pool || typeof pool !== 'object') continue
        for (const k of keys) {
            const v = pool[k]
            if (typeof v === 'string' && /^https?:\/\//i.test(v)) return v
            if (Array.isArray(v)) {
                const hit = v.find(x => typeof x === 'string' && /^https?:\/\//i.test(x)) || v.find(x => x && typeof x.url === 'string')?.url
                if (hit) return hit
            }
        }
    }
    if (Array.isArray(data?.images)) {
        const hit = data.images.find(x => typeof x === 'string' && /^https?:\/\//i.test(x)) || data.images.find(x => x && typeof x.url === 'string')?.url
        if (hit) return hit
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

function findTaskId(data) {
    const pools = [data, data?.result, data?.data]
    for (const pool of pools) {
        if (!pool || typeof pool !== 'object') continue
        for (const k of ['taskId', 'task_id', 'id', 'task']) {
            const v = pool[k]
            if ((typeof v === 'string' && v.trim()) || typeof v === 'number') return String(v)
        }
    }
    return ''
}

export async function downloadMediaBuffer(url, timeoutMs = 90000) {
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

export async function uploadImageBuffer(buffer, mimetype = 'image/jpeg') {
    const ext = mimetype.includes('png') ? 'png' : mimetype.includes('webp') ? 'webp' : 'jpg'
    const form = new FormData()
    form.append('reqtype', 'fileupload')
    form.append('fileToUpload', new Blob([buffer], { type: mimetype }), 'imagen.' + ext)
    const res = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: form })
    const text = (await res.text()).trim()
    if (!res.ok || !/^https?:\/\//i.test(text)) throw new Error('No se pudo subir la imagen')
    return text
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
}

async function pollTask(path, param, id, maxMs) {
    const started = Date.now()
    let wait = 1500
    let first = true
    while (Date.now() - started < maxMs) {
        if (!first) {
            await sleep(wait)
            wait = Math.min(wait + 500, 4000)
        }
        first = false
        let data
        try {
            data = await fetchJson(path, { [param]: id }, 30000)
        } catch (e) {
            if (/tardó demasiado/.test(e.message)) continue
            throw e
        }
        const media = findMediaUrl(data)
        if (media) return media
        const status = String(data?.status_task || data?.state || data?.result?.status || data?.result?.state || '').toLowerCase()
        if (['failed', 'error', 'fail'].includes(status)) throw new Error('La generación del video falló')
    }
    throw new Error('El video tardó demasiado en generarse')
}

export async function runMayApiCommand(command, input) {
    const spec = MAYAPI_COMMANDS[command]
    if (!spec) throw new Error('Comando de IA no disponible')
    const timeout = spec.timeout || 30000

    if (spec.kind === 'character') {
        const data = await fetchJson(spec.endpoint, { character: input.character, message: input.message, lang: 'es' }, timeout)
        const text = extractText(data)
        if (!text) throw new Error('La IA no devolvió una respuesta')
        return { type: 'text', text }
    }

    if (spec.kind === 'polybuzz') {
        const data = await fetchJson(spec.endpoint, { url: input.url, prompt: input.prompt }, timeout)
        const text = extractText(data)
        if (!text) throw new Error('La IA no devolvió una respuesta')
        return { type: 'text', text }
    }

    if (spec.kind === 'chess') {
        const data = await fetchJson(spec.endpoint, { sessionId: input.sessionId, move: input.move, level: input.level }, 20000)
        return { type: 'chess', text: firstString(data?.message, extractText(data)), fen: data?.fen || '', url: findMediaUrl(data), gameOver: Boolean(data?.gameOver) }
    }

    if (spec.kind === 'vision') {
        const data = await fetchJson(spec.endpoint, { image: input.imageUrl, ...(spec.extra || {}) }, 60000)
        const text = extractText(data)
        if (!text) throw new Error('La IA no devolvió una descripción')
        return { type: 'text', text }
    }

    if (spec.kind === 'edit') {
        const params = { [spec.imageParam]: input.imageUrl }
        if (spec.imageParam === 'imageUrl') params.prompt = input.prompt
        else params.q = input.prompt
        const data = await fetchJson(spec.endpoint, params, timeout)
        const media = findMediaUrl(data)
        if (!media) throw new Error('La IA no devolvió una imagen')
        return { type: 'image', url: media }
    }

    if (spec.kind === 'qwen') {
        const task = await fetchJson('/ai-qwen-task', { q: input.prompt, aspect_ratio: input.aspect || '16:9' }, timeout)
        const direct = findMediaUrl(task)
        if (direct) return { type: 'video', url: direct }
        const id = findTaskId(task)
        if (!id) throw new Error('MayAPI no devolvió la tarea del video')
        const media = await pollTask('/ai-qwen-result', 'taskId', id, 300000)
        return { type: 'video', url: media }
    }

    if (spec.kind === 'sora2') {
        const task = await fetchJson('/ai-sora2-create', { q: input.prompt }, timeout)
        const direct = findMediaUrl(task)
        if (direct) return { type: 'video', url: direct }
        const id = findTaskId(task)
        if (!id) throw new Error('MayAPI no devolvió la tarea del video')
        const media = await pollTask('/ai-sora2-task', 'id', id, 420000)
        return { type: 'video', url: media }
    }

    const params = { [spec.param]: input.prompt, ...(spec.extra || {}) }
    if (spec.imageParam && input.imageUrl) params[spec.imageParam] = input.imageUrl
    if (command === 'suno' && input.tags) params.tags = input.tags
    const data = await fetchJson(spec.endpoint, params, timeout)

    if (spec.kind === 'image' || spec.kind === 'video' || spec.kind === 'audio') {
        const media = findMediaUrl(data)
        if (!media) throw new Error('La IA no devolvió el archivo generado')
        return { type: spec.kind, url: media }
    }

    const media = spec.kind === 'auto' ? findMediaUrl(data) : ''
    const text = extractText(data)
    if (media && spec.kind === 'auto') return { type: 'image', url: media, text }
    if (!text) throw new Error('La IA no devolvió una respuesta')
    return { type: 'text', text }
}
