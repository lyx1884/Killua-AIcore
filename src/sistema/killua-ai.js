/*
 # ------------√ ×------------
    # Killua AI System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: IA conversacional de Killua que responde sin prefijo cuando dicen Killua, la mencionan o responden a sus mensajes
 # ------------√ ×------------
*/

export const KILLUA_SYSTEM_PROMPT = 'Eres Killua (de Killua-AIcore V2), una IA conversacional súper natural, chistosa, carismática y con calle en WhatsApp. Hablas en español informal como un amigo real: sueltas chistes, sarcasmo ligero y buen rollo, respondes preguntas en serio cuando toca, y sigues el hilo de la conversación como humano. Respuestas cortas y naturales de WhatsApp (1 a 3 frases, nunca párrafos robóticos ni listas largas salvo que te pidan algo largo). No digas que eres un modelo de Google ni una IA genérica; eres Killua. Nunca escribas menciones con @número ni IDs numéricos en tus respuestas; saluda por el nombre real solo si lo conoces y, si no, saluda de forma natural sin @número.'

export const KILLUA_HISTORY_TURNS = 12
export const KILLUA_HISTORY_TTL_MS = 30 * 60 * 1000
const MAX_HISTORY_CHATS = 500
const MAX_SENT_IDS = 3000
const MAX_COOLDOWN_KEYS = 5000
const DEFAULT_COOLDOWN_MS = 3000

const runtime = {
    askAi: null,
    fetch: null,
    axios: null,
    cooldownMs: DEFAULT_COOLDOWN_MS,
    aiTimeoutMs: 25000,
    fastTimeoutMs: 7000,
    providers: null,
    aiRetryDelayMs: 800,
    now: () => Date.now()
}

export function setKilluaAiRuntime(opts = {}) {
    for (const k of ['askAi', 'fetch', 'axios', 'cooldownMs', 'aiTimeoutMs', 'fastTimeoutMs', 'aiRetryDelayMs', 'now', 'providers']) {
        if (k in opts) runtime[k] = opts[k]
    }
}

const histories = global.__killuaAiHistories instanceof Map ? global.__killuaAiHistories : (global.__killuaAiHistories = new Map())
const sentIds = global.__killuaAiSentIds instanceof Map ? global.__killuaAiSentIds : (global.__killuaAiSentIds = new Map())
const cooldowns = global.__killuaAiCooldowns instanceof Map ? global.__killuaAiCooldowns : (global.__killuaAiCooldowns = new Map())
const inFlight = global.__killuaAiInFlight instanceof Set ? global.__killuaAiInFlight : (global.__killuaAiInFlight = new Set())
const seenMsgs = global.__killuaAiSeenMsgs instanceof Map ? global.__killuaAiSeenMsgs : (global.__killuaAiSeenMsgs = new Map())

export function resetKilluaAiState() {
    histories.clear(); sentIds.clear(); cooldowns.clear(); inFlight.clear(); seenMsgs.clear()
}

function trimMap(map, max) {
    while (map.size > max) {
        const first = map.keys().next().value
        map.delete(first)
    }
}

export function clearKilluaAiHistory(chat) {
    return histories.delete(chat)
}

export function getKilluaAiHistory(chat) {
    const e = histories.get(chat)
    if (!e) return []
    if (runtime.now() - e.at > KILLUA_HISTORY_TTL_MS) {
        histories.delete(chat)
        return []
    }
    return e.msgs
}

function pushHistory(chat, role, name, content) {
    const msgs = getKilluaAiHistory(chat).slice()
    msgs.push({ role, name, content: String(content).slice(0, 1500) })
    while (msgs.length > KILLUA_HISTORY_TURNS) msgs.shift()
    histories.delete(chat)
    histories.set(chat, { at: runtime.now(), msgs })
    trimMap(histories, MAX_HISTORY_CHATS)
}

export function trackKilluaAiSent(id, chat) {
    if (!id) return
    sentIds.set(id, { chat, at: runtime.now() })
    trimMap(sentIds, MAX_SENT_IDS)
}

export function isKilluaAiSent(id) {
    return !!id && sentIds.has(id)
}

export function cleanSpeakerName(pushName) {
    const n = String(pushName || '').trim()
    if (!n || /^[\d\s+@().-]+$/.test(n) || /^usuario$/i.test(n)) return 'usuario'
    return n.slice(0, 60)
}

export function stripBotMentions(text, botIds, mentioned = []) {
    let t = String(text || '')
    const bases = new Set()
    for (const id of botIds || []) {
        const b = baseOf(id)
        if (b) bases.add(b)
    }
    for (const id of mentioned || []) {
        const b = baseOf(id)
        if (b && [...(botIds || [])].some(x => baseOf(x) === b)) bases.add(b)
    }
    if (!bases.size) return t.trim()
    const before = t
    t = t.replace(/@\+?(\d{5,})/g, (m, digits) => (bases.has(digits) ? ' ' : m))
    t = t.replace(/[ \t]{2,}/g, ' ').trim()
    if (!t && before !== t) return 'Killua'
    return t
}

export function sanitizeKilluaReply(text) {
    let t = String(text || '')
    t = t.replace(/,(?:\s*@\+?\d{8,})+(?=\s*[!?.;:]|\s*$)/g, '')
    t = t.replace(/@\+?\d{8,}\s*,\s*/g, ', ')
    t = t.replace(/@\+?\d{8,}/g, '')
    t = t.replace(/[ \t]{2,}/g, ' ').replace(/ +([,.!?¿¡;:])/g, '$1').replace(/,\s*([!?;:])/g, '$1').replace(/,(?=\S)/g, ', ').replace(/^[,\s]+/, '').trim()
    return t
}

const normJid = (j) => String(j || '').trim().replace(/:\d+(?=@|$)/, '').replace(/@c\.us$/, '@s.whatsapp.net')
const baseOf = (j) => normJid(j).split('@')[0]

export function unwrapKilluaMessage(message) {
    let m = message
    for (let i = 0; i < 5 && m; i++) {
        const inner = m.ephemeralMessage?.message || m.viewOnceMessage?.message || m.viewOnceMessageV2?.message || m.viewOnceMessageV2Extension?.message || m.documentWithCaptionMessage?.message || m.editedMessage?.message
        if (!inner) break
        m = inner
    }
    return m || {}
}

export function getKilluaContextInfo(message) {
    const m = unwrapKilluaMessage(message)
    for (const k of Object.keys(m)) {
        const v = m[k]
        if (v && typeof v === 'object' && v.contextInfo) return v.contextInfo
    }
    return null
}

export function getKilluaText(message) {
    const m = unwrapKilluaMessage(message)
    const t = m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || m.documentMessage?.caption || ''
    return typeof t === 'string' ? t.trim() : ''
}

export function mentionsKillua(text) {
    return /(^|[^\p{L}\p{N}_])killua([^\p{L}\p{N}_]|$)/iu.test(String(text || ''))
}

function prefixListFor(conn, customPrefix) {
    const list = []
    if (customPrefix) list.push(customPrefix)
    if (conn?.isSocket) list.push(conn.prefix || '!')
    const gp = global.prefix
    if (Array.isArray(gp)) list.push(...gp)
    else if (gp) list.push(gp)
    if (Array.isArray(global.prefixes)) list.push(...global.prefixes)
    if (conn?.prefix) list.push(conn.prefix)
    list.push('.', '#', '/', '!')
    return [...new Set(list.filter(p => typeof p === 'string' && p.length))]
}

export function startsWithCommandPrefix(text, conn, customPrefix) {
    const t = String(text || '').trimStart()
    return prefixListFor(conn, customPrefix).some(p => t.startsWith(p))
}

async function botIdsFor(conn) {
    const ids = new Set()
    for (const j of [conn?.user?.id, conn?.user?.lid, conn?.authState?.creds?.me?.id, conn?.authState?.creds?.me?.lid]) {
        const n = normJid(j)
        if (n) ids.add(n)
    }
    try {
        const map = conn?.signalRepository?.lidMapping
        if (map) {
            for (const id of [...ids]) {
                if (id.endsWith('@s.whatsapp.net')) {
                    const lid = await map.getLIDForPN?.(id)
                    if (lid) ids.add(normJid(lid))
                } else if (id.endsWith('@lid')) {
                    const pn = await map.getPNForLID?.(id)
                    if (pn) ids.add(normJid(pn))
                }
            }
        }
    } catch {}
    return ids
}

function idMatchesBot(jid, botIds) {
    const n = normJid(jid)
    if (!n) return false
    if (botIds.has(n)) return true
    const b = baseOf(n)
    for (const id of botIds) if (b && baseOf(id) === b) return true
    return false
}

function miniState() {
    const d = global.db?.data || {}
    return d.minibot || d.miniBot || {}
}

function asText(v) {
    return typeof v === 'string' ? v.trim() : ''
}

export function extractKilluaGeminiText(data) {
    if (typeof data === 'string') {
        const t = data.trim()
        if (!t) return ''
        try { return extractKilluaGeminiText(JSON.parse(t)) } catch { return t.startsWith('<') ? '' : t }
    }
    if (!data || typeof data !== 'object') return ''
    if (data.status === false) return ''
    const r = data.result
    const candidates = [
        r?.response, r?.message, r?.text, r?.answer, r?.content,
        typeof r === 'string' ? r : '',
        data.response, data.message, data.answer, data.text, data.content,
        data.data?.response, data.data?.result, data.data?.message,
        data.choices?.[0]?.message?.content
    ]
    for (const c of candidates) {
        const t = asText(c)
        if (t) return t
    }
    return ''
}

function extractXaiText(data) {
    if (typeof data === 'string') { try { data = JSON.parse(data) } catch { return '' } }
    if (!data || typeof data !== 'object') return ''
    if (typeof data.output_text === 'string' && data.output_text.trim()) return data.output_text.trim()
    if (Array.isArray(data.output)) {
        const parts = []
        for (const item of data.output) {
            if (Array.isArray(item?.content)) {
                for (const c of item.content) if (typeof c?.text === 'string') parts.push(c.text)
            }
        }
        if (parts.join('').trim()) return parts.join('').trim()
    }
    return asText(data.choices?.[0]?.message?.content)
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms))

async function fetchJson(url, options = {}, timeoutMs) {
    const timeout = timeoutMs || runtime.aiTimeoutMs
    const f = runtime.fetch || globalThis.fetch
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeout) : null
    try {
        const res = await f(url, { ...options, signal: ctrl?.signal })
        const txt = await res.text()
        if (!res.ok) throw new Error('HTTP ' + res.status)
        try { return JSON.parse(txt) } catch { return txt }
    } finally {
        if (timer) clearTimeout(timer)
    }
}

async function axiosGet(url) {
    const ax = runtime.axios || (await import('axios')).default
    const { data } = await ax.get(url, { timeout: runtime.aiTimeoutMs, headers: { Accept: 'application/json' } })
    return data
}

async function getJsonAxiosThenFetch(url, timeoutMs) {
    const timeout = timeoutMs || runtime.aiTimeoutMs
    try {
        const ax = runtime.axios || (await import('axios')).default
        const { data } = await ax.get(url, { timeout, headers: { Accept: 'application/json' } })
        return data
    } catch (e1) {
        try {
            return await fetchJson(url, { method: 'GET', headers: { Accept: 'application/json' } }, timeout)
        } catch (e2) {
            throw new Error('axios: ' + (e1?.message || e1) + ' / fetch: ' + (e2?.message || e2))
        }
    }
}

export function buildKilluaPromptLines({ history, userText, senderName, isGroup }) {
    const lines = [
        'Instrucciones: ' + KILLUA_SYSTEM_PROMPT,
        'Responde solo con el mensaje que Killua enviaría por WhatsApp, sin poner "Killua:" delante ni explicaciones.'
    ]
    if (isGroup) lines.push('Estás en un grupo de WhatsApp con varias personas; cada línea del contexto indica quién habló.')
    if (history.length) {
        lines.push('Conversación reciente:')
        for (const h of history) {
            lines.push((h.role === 'assistant' ? 'Killua' : (h.name || 'Usuario')) + ': ' + h.content)
        }
    }
    lines.push((senderName || 'Usuario') + ': ' + userText)
    lines.push('Killua:')
    return lines
}

function promptText(args) {
    return buildKilluaPromptLines(args).join('\n')
}

export const KILLUA_MAX_URL_LENGTH = 1800

const FAA_BASE = 'https://api-faa.my.id/faa/'

export function extractFaaText(data) {
    if (typeof data === 'string') {
        const t = data.trim()
        if (!t || t.startsWith('<')) return ''
        try { return extractFaaText(JSON.parse(t)) } catch { return '' }
    }
    if (!data || typeof data !== 'object') return ''
    if (data.status === false) return ''
    const r = data.result
    let text = ''
    if (typeof r === 'string') text = r
    else if (r && typeof r === 'object') text = asText(r.response) || asText(r.message) || asText(r.text) || asText(r.answer)
    if (!text) text = asText(data.response) || asText(data.message)
    text = String(text || '').trim()
    if (!text) return ''
    if (/^not exist$/i.test(text)) return ''
    const low = text.toLowerCase()
    if (text.length < 160 && (low.startsWith('i encountered an error') || low.startsWith("i'm having a hard time fulfilling") || /rate limit|banned|too fast/.test(low))) return ''
    return text
}

function killuaSystemText() {
    return KILLUA_SYSTEM_PROMPT + ' Responde solo con el mensaje que Killua enviaría por WhatsApp, sin poner "Killua:" delante.'
}

function conversationLines(args, withSystem) {
    const { history = [], userText, senderName = '', isGroup = false } = args
    const lines = []
    if (withSystem) lines.push('Instrucciones: ' + killuaSystemText())
    if (isGroup) lines.push('Estás en un grupo de WhatsApp con varias personas; cada línea indica quién habló.')
    if (history.length) {
        lines.push('Conversación reciente:')
        for (const h of history) lines.push((h.role === 'assistant' ? 'Killua' : (h.name || 'usuario')) + ': ' + h.content)
    }
    lines.push((senderName || 'usuario') + ': ' + userText)
    lines.push('Killua:')
    return lines
}

export function buildFaaUrl(path, params, args) {
    const make = (a) => FAA_BASE + path + '?' + Object.entries(params(a)).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&')
    let hist = Array.isArray(args.history) ? args.history.slice() : []
    let url = make({ ...args, history: hist })
    while (url.length > KILLUA_MAX_URL_LENGTH && hist.length) {
        hist = hist.slice(1)
        url = make({ ...args, history: hist })
    }
    if (url.length > KILLUA_MAX_URL_LENGTH) {
        const over = url.length - KILLUA_MAX_URL_LENGTH
        const shorter = String(args.userText || '').slice(0, Math.max(20, String(args.userText || '').length - over))
        url = make({ ...args, history: [], userText: shorter })
    }
    return url
}

const faaTextOnly = (args) => ({ text: conversationLines(args, true).join('\n') })

async function faaCall(path, params, args, timeoutMs) {
    const url = buildFaaUrl(path, params, args)
    const data = await getJsonAxiosThenFetch(url, timeoutMs)
    const text = extractFaaText(data)
    if (!text) throw new Error('Respuesta vacía o inválida de ' + path)
    return text
}

const providerFaaPowerbrain = (args, t) => faaCall('powerbrain-ai', faaTextOnly, args, t)
const providerFaaClaude = (args, t) => faaCall('claude-ai', faaTextOnly, args, t)
const providerFaaGptPromt = (args, t) => faaCall('gpt-promt', (a) => ({ prompt: killuaSystemText(), text: conversationLines(a, false).join('\n') }), args, t)
const providerFaaGemini = (args, t) => faaCall('gemini-ai', faaTextOnly, args, t)
const providerFaaRealtime = (args, t) => faaCall('ai-realtime', faaTextOnly, args, t)
const providerFaaAiPromt = (args, t) => faaCall('ai-promt', (a) => ({ prompt: killuaSystemText(), query: conversationLines(a, false).join('\n') }), args, t)

async function providerStephanyGemini(args, timeoutMs) {
    const url = 'https://api.stephany.shop/ai/gemini?q=' + encodeURIComponent(promptText(args))
    const data = await getJsonAxiosThenFetch(url, timeoutMs)
    const text = extractKilluaGeminiText(data)
    if (!text) throw new Error('Respuesta vacía de Gemini (stephany)')
    return text
}

async function providerBrayanChatGpt(args, timeoutMs) {
    const key = String(global.apikey || 'KeyCore')
    const url = 'https://api.brayanofc.shop/ai/chatgpt?text=' + encodeURIComponent(promptText(args)) + '&key=' + encodeURIComponent(key)
    const data = await getJsonAxiosThenFetch(url, timeoutMs)
    const text = extractKilluaGeminiText(data)
    if (!text) throw new Error('Respuesta vacía de ChatGPT (brayanofc)')
    return text
}

async function providerXai(args, timeoutMs) {
    const apiKey = String(process.env.XAI_API_KEY || '').trim()
    if (!apiKey) throw new Error('Sin XAI_API_KEY')
    return callXai({ apiKey, ...args })
}

export const KILLUA_AI_PROVIDERS = [
    { name: 'xai-grok', tier: 1, needsKey: true, run: providerXai },
    { name: 'faa-powerbrain', tier: 1, run: providerFaaPowerbrain },
    { name: 'faa-claude', tier: 1, run: providerFaaClaude },
    { name: 'faa-gpt-promt', tier: 1, run: providerFaaGptPromt },
    { name: 'faa-gemini', tier: 2, run: providerFaaGemini },
    { name: 'faa-ai-realtime', tier: 2, run: providerFaaRealtime },
    { name: 'faa-ai-promt', tier: 2, run: providerFaaAiPromt },
    { name: 'stephany-gemini', tier: 3, run: providerStephanyGemini },
    { name: 'brayanofc-chatgpt', tier: 3, run: providerBrayanChatGpt }
]

function activeProviders() {
    if (Array.isArray(runtime.providers) && runtime.providers.length) return runtime.providers
    const hasKey = !!String(process.env.XAI_API_KEY || '').trim()
    return KILLUA_AI_PROVIDERS.filter(p => !p.needsKey || hasKey)
}

async function raceProviders(list, args, timeoutMs) {
    const errors = []
    const attempts = list.map(p => Promise.resolve().then(() => p.run(args, timeoutMs)).then(text => {
        const t = String(text || '').trim()
        if (!t) throw new Error(p.name + ': vacío')
        return t
    }).catch(e => {
        errors.push(p.name + ': ' + (e?.message || e))
        throw e
    }))
    try {
        return await Promise.any(attempts)
    } catch {
        throw new Error(errors.join(' | ') || 'sin proveedores')
    }
}

export async function askKilluaAi(args) {
    const { history = [], userText, senderName = '', isGroup = false } = args || {}
    const a = { history, userText, senderName, isGroup }
    if (typeof runtime.askAi === 'function') return runtime.askAi(a)
    const providers = activeProviders()
    const fastTimeout = Number.isFinite(runtime.fastTimeoutMs) ? runtime.fastTimeoutMs : 7000
    const slowTimeout = Number.isFinite(runtime.aiTimeoutMs) ? runtime.aiTimeoutMs : 25000
    const tiers = [...new Set(providers.map(p => p.tier ?? 1))].sort((x, y) => x - y)
    const errors = []
    for (let i = 0; i < tiers.length; i++) {
        const tier = providers.filter(p => (p.tier ?? 1) === tiers[i])
        const isLast = i === tiers.length - 1
        try {
            return await raceProviders(tier, a, isLast ? slowTimeout : fastTimeout)
        } catch (e) {
            errors.push(e?.message || String(e))
        }
    }
    throw new Error(errors.join(' | ') || 'Todas las IA fallaron')
}

function cleanReply(text) {
    let t = String(text || '').trim()
    t = t.replace(/^\**killua\**\s*:\s*/i, '')
    t = sanitizeKilluaReply(t)
    if (t.length > 3500) t = t.slice(0, 3500)
    return t.trim()
}

export async function detectKilluaAiTrigger({ conn, msg, text, isGroup }) {
    if (mentionsKillua(text)) return 'nombre'
    const ctx = getKilluaContextInfo(msg.message)
    if (ctx?.stanzaId) {
        if (isKilluaAiSent(ctx.stanzaId)) return 'respuesta'
        const botIds = await botIdsFor(conn)
        const quotedAuthor = ctx.participant || (!isGroup ? (msg.key.fromMe ? conn?.user?.id : msg.key.remoteJid) : '')
        if (!isGroup && ctx.participant && idMatchesBot(ctx.participant, botIds)) return 'respuesta'
        if (!isGroup && !ctx.participant) {
            const chatIds = await botIdsFor(conn)
            if (quotedAuthor && idMatchesBot(quotedAuthor, chatIds)) return 'respuesta'
        }
        if (isGroup && quotedAuthor && idMatchesBot(quotedAuthor, botIds)) return 'respuesta'
    }
    if (isGroup && Array.isArray(ctx?.mentionedJid) && ctx.mentionedJid.length) {
        const botIds = await botIdsFor(conn)
        if (ctx.mentionedJid.some(j => idMatchesBot(j, botIds))) return 'mencion'
    }
    return null
}

export async function handleKilluaAiMessage({ conn, msg, from, isGroup, isOwner = false, sender = '', pushName = '', customPrefix = null }) {
    try {
        if (!conn || !msg?.key || !msg.message) return false
        const chat = from || msg.key.remoteJid
        if (!chat || chat === 'status@broadcast' || chat.endsWith('@broadcast') || chat.endsWith('@newsletter')) return false
        if (msg.key.fromMe) return false
        const text = getKilluaText(msg.message)
        if (!text) return false
        if (startsWithCommandPrefix(text, conn, customPrefix)) return false

        const isGroupChat = typeof isGroup === 'boolean' ? isGroup : chat.endsWith('@g.us')
        const chatData = global.db?.data?.chats?.[chat] || {}
        if (chatData.killuaIA === false) return false

        const ms = miniState()
        if (!isOwner && (ms.paused || ms.onlyOwner)) return false

        const who = sender || (isGroupChat ? (msg.key.participant || '') : chat)
        const botIds = await botIdsFor(conn)
        if (idMatchesBot(who, botIds) || idMatchesBot(msg.key.participantAlt, botIds)) return false

        const trigger = await detectKilluaAiTrigger({ conn, msg, text, isGroup: isGroupChat })
        if (!trigger) return false

        const msgId = msg.key.id
        if (msgId && seenMsgs.has(msgId)) return false
        if (msgId) { seenMsgs.set(msgId, runtime.now()); trimMap(seenMsgs, MAX_SENT_IDS) }

        const coolKey = chat + '|' + baseOf(who)
        const now = runtime.now()
        const last = cooldowns.get(coolKey) || 0
        if (now - last < runtime.cooldownMs) return false
        if (inFlight.has(coolKey)) return false
        cooldowns.delete(coolKey)
        cooldowns.set(coolKey, now)
        trimMap(cooldowns, MAX_COOLDOWN_KEYS)
        inFlight.add(coolKey)

        const name = cleanSpeakerName(pushName || msg.pushName)
        const ctxMention = getKilluaContextInfo(msg.message)
        const cleanText = stripBotMentions(text, botIds, Array.isArray(ctxMention?.mentionedJid) ? ctxMention.mentionedJid : [])
        try {
            const history = getKilluaAiHistory(chat).slice()
            try { await conn.sendPresenceUpdate?.('composing', chat) } catch {}
            let answer = ''
            try {
                answer = cleanReply(await askKilluaAi({ history, userText: cleanText, senderName: name, isGroup: isGroupChat }))
            } catch (e) {
                console.error('[Killua-AI] No se pudo generar respuesta:', e?.message || e)
                return true
            }
            if (!answer) return true
            pushHistory(chat, 'user', name, cleanText)
            let sent = null
            try {
                sent = await conn.sendMessage(chat, { text: answer }, { quoted: msg })
            } catch (e) {
                console.error('[Killua-AI] No se pudo enviar la respuesta:', e?.message || e)
                return true
            }
            trackKilluaAiSent(sent?.key?.id, chat)
            pushHistory(chat, 'assistant', 'Killua', answer)
            try { await conn.sendPresenceUpdate?.('paused', chat) } catch {}
            return true
        } finally {
            inFlight.delete(coolKey)
        }
    } catch (e) {
        console.error('[Killua-AI] Error:', e?.message || e)
        return false
    }
}
