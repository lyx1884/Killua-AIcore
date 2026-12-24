// ============================================================
//  Sesión dedicada del WhatsApp personal del owner — Mini-Bot
//  Killua-AIcore
//
//  - Carpeta de auth propia: sessions/minibot-owner
//  - NUNCA se registra en global.conns (no es un subbot público)
//  - NUNCA ejecuta comandos normales de Killua-AIcore
//  - Solo atiende: comandos .mb escritos por el owner (fromMe) en cualquier chat, grupos incluidos
//    y la auto-respuesta de ausencia a privados de otras personas.
// ============================================================
import fs from 'fs'
import path from 'path'
import {
    makeWASocket,
    useMultiFileAuthState,
    fetchLatestWaWebVersion,
    DisconnectReason,
    makeCacheableSignalKeyStore
} from '@whiskeysockets/baileys'
import P from 'pino'
import { Boom } from '@hapi/boom'
import {
    PROJECT_ROOT,
    DEFAULT_AUTO_AWAY_MINUTES,
    normalizeJid,
    extractBody,
    parseMiniCommand,
    runMiniCommand,
    handlePersonalAwayAutoReply,
    getMiniState,
    isAutoAwayActive,
    setAutoAwayActive,
    awaySummaryLabel,
    trackMiniBotSentMessage,
    isMiniBotSentMessage
} from './minibot.js'

export const PERSONAL_SESSION_DIR = path.join(PROJECT_ROOT, 'sessions', 'minibot-owner')

const PAIRING_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTVWXYZ' // sin caracteres ambiguos (0,O,I,U)
const BASE_BACKOFF_MS = 3000
const MAX_BACKOFF_MS = 60000
const PAIRING_TIMEOUT_MS = 60000
const PAIRING_WINDOW_MS = 3 * 60 * 1000

const state = {
    sock: null,
    status: 'idle', // idle | connecting | pairing | open | reconnecting | closed | loggedOut
    mode: null, // 'code' | 'auto'
    phone: '',
    openedAt: null,
    attempts: 0,
    reconnectTimer: null,
    manualStop: false,
    pairingRequested: false,
    pairingStartedAt: 0,
    pairingCode: null,
    notify: null, // async (text) => {}
    notifyConn: null,
    notifyJid: null,
    generation: 0,
    offlineTimer: null,
    lastPresence: null
}

// Permite inyectar dependencias en pruebas
const deps = {
    makeWASocket,
    useMultiFileAuthState,
    fetchLatestWaWebVersion,
    sessionDir: PERSONAL_SESSION_DIR,
    autoAwayDelayMs: null
}
export function setPersonalSessionDeps(opts = {}) {
    Object.assign(deps, opts)
}

function credsPath() {
    return path.join(deps.sessionDir, 'creds.json')
}

export function personalSessionHasCreds() {
    try {
        if (!fs.existsSync(credsPath())) return false
        const c = JSON.parse(fs.readFileSync(credsPath(), 'utf8'))
        // Solo reconectar si la vinculación llegó a completarse
        return !!(c && (c.registered || c.account || c.me?.id) && c.registered !== false)
    } catch {
        return false
    }
}

function clearSessionDir() {
    try {
        if (fs.existsSync(deps.sessionDir)) fs.rmSync(deps.sessionDir, { recursive: true, force: true })
    } catch (e) {
        console.error('[ MINI-BOT PERSONAL ] No se pudo borrar la sesión:', e?.message)
    }
}

function clearReconnectTimer() {
    if (state.reconnectTimer) {
        clearTimeout(state.reconnectTimer)
        state.reconnectTimer = null
    }
}

export function clearAutoAwayTimer() {
    if (state.offlineTimer) {
        clearTimeout(state.offlineTimer)
        state.offlineTimer = null
    }
}

function getAutoAwayDelayMs(s) {
    if (Number.isFinite(deps.autoAwayDelayMs) && deps.autoAwayDelayMs >= 0) return deps.autoAwayDelayMs
    return Math.max(1, Number(s.away.autoMinutes) || DEFAULT_AUTO_AWAY_MINUTES) * 60 * 1000
}

function markOwnerOnline(reason = '') {
    state.lastPresence = 'available'
    clearAutoAwayTimer()
    if (isAutoAwayActive()) {
        setAutoAwayActive(false)
        console.log('[ MINI-BOT PERSONAL ] Owner activo (' + reason + '); ausencia automática desactivada.')
    }
}

async function activateAutoAway(sock) {
    const s = getMiniState()
    if (!s.away.autoEnabled) return false
    if (isAutoAwayActive()) return false
    setAutoAwayActive(true)
    console.log('[ MINI-BOT PERSONAL ] Ausencia automática activada tras inactividad.')
    const notifyGroup = String(s.away.notifyGroup || '').trim()
    if (notifyGroup && notifyGroup.toLowerCase() !== 'off' && notifyGroup.endsWith('@g.us')) {
        const targetSock = sock || state.sock
        if (typeof targetSock?.sendMessage === 'function') {
            try {
                const noticeText = '🌙 *Modo ausente activado*\n\nLeo no está activo en WhatsApp en este momento. Si lo mencionas o le respondes, su asistente responderá por él.'
                const sentRes = await targetSock.sendMessage(notifyGroup, { text: noticeText })
                trackMiniBotSentMessage(sentRes)
            } catch (e) {
                console.error('[ MINI-BOT PERSONAL ] Error avisando ausencia al grupo:', e?.message || e)
            }
        }
    }
    return true
}

function scheduleAutoAway(sock) {
    const s = getMiniState()
    if (!s.away.autoEnabled) return
    if (isAutoAwayActive()) return
    if (state.offlineTimer) return
    const delay = getAutoAwayDelayMs(s)
    state.offlineTimer = setTimeout(() => {
        state.offlineTimer = null
        activateAutoAway(sock).catch(e => console.error('[ MINI-BOT PERSONAL ] auto-away:', e?.message || e))
    }, delay)
    state.offlineTimer.unref?.()
}

async function ownerPresenceIds(sock) {
    const self = new Set()
    const add = (j) => { const n = normalizeJid(j); if (n) self.add(n) }
    add(sock?.user?.id)
    add(sock?.user?.lid)
    add(sock?.authState?.creds?.me?.id)
    add(sock?.authState?.creds?.me?.lid)
    const map = sock?.signalRepository?.lidMapping
    if (map) {
        for (const s of [...self]) {
            try {
                if (s.endsWith('@s.whatsapp.net')) {
                    const lid = await map.getLIDForPN?.(s)
                    if (lid) add(lid)
                } else if (s.endsWith('@lid')) {
                    const pn = await map.getPNForLID?.(s)
                    if (pn) add(pn)
                }
            } catch {}
        }
    }
    return self
}

export async function handlePersonalPresenceUpdate(sock, update) {
    if (!update || typeof update !== 'object') return false
    const presences = update.presences && typeof update.presences === 'object' ? update.presences : {}
    const selfIds = await ownerPresenceIds(sock)
    if (!selfIds.size) return false

    let matched = null
    for (const [jid, info] of Object.entries(presences)) {
        const norm = normalizeJid(jid)
        if (norm && selfIds.has(norm)) {
            matched = info
            break
        }
    }
    if (!matched && update.id && selfIds.has(normalizeJid(update.id))) {
        const first = Object.values(presences)[0]
        if (first) matched = first
    }
    if (!matched) return false

    const p = String(matched.lastKnownPresence || '').toLowerCase()
    if (p === 'available' || p === 'composing' || p === 'recording') {
        markOwnerOnline('presence:' + p)
        return true
    }
    if (p === 'unavailable') {
        state.lastPresence = 'unavailable'
        scheduleAutoAway(sock)
        return true
    }
    return false
}

function randomPairingCode() {
    let out = ''
    for (let i = 0; i < 8; i++) out += PAIRING_ALPHABET[Math.floor(Math.random() * PAIRING_ALPHABET.length)]
    return out
}

export function formatPairingCode(code) {
    const c = String(code || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
    return c.length === 8 ? c.slice(0, 4) + '-' + c.slice(4) : c
}

async function notifyOwner(text) {
    try {
        if (state.notifyConn && state.notifyJid) {
            return await state.notifyConn.sendMessage(state.notifyJid, { text })
        }
        if (typeof state.notify === 'function') return await state.notify(text)
    } catch {}
}

function selfNumber(sock) {
    return normalizeJid(sock?.user?.id || '').split('@')[0] || state.phone || ''
}

function fmtDuration(ms) {
    if (!Number.isFinite(ms) || ms < 0) ms = 0
    let s = Math.floor(ms / 1000)
    const d = Math.floor(s / 86400); s %= 86400
    const h = Math.floor(s / 3600); s %= 3600
    const m = Math.floor(s / 60); s %= 60
    const out = []
    if (d) out.push(d + 'd')
    if (h) out.push(h + 'h')
    if (m) out.push(m + 'm')
    out.push(s + 's')
    return out.join(' ')
}

// ------------------------------------------------------------
// Arranque de la sesión
// ------------------------------------------------------------
async function createSocket(gen) {
    const logger = P({ level: 'silent' })
    if (!fs.existsSync(deps.sessionDir)) fs.mkdirSync(deps.sessionDir, { recursive: true })
    const { state: authState, saveCreds } = await deps.useMultiFileAuthState(deps.sessionDir)
    let version
    try {
        const waVer = await deps.fetchLatestWaWebVersion()
        if (waVer?.version) version = waVer.version
    } catch {}

    const sock = deps.makeWASocket({
        ...(version ? { version } : {}),
        logger,
        auth: {
            creds: authState.creds,
            keys: makeCacheableSignalKeyStore(authState.keys, logger)
        },
        browser: ['Ubuntu', 'Chrome', '121.0.6167.160'],
        syncFullHistory: false,
        shouldSyncHistoryMessage: () => false,
        markOnlineOnConnect: false,
        printQRInTerminal: false,
        connectTimeoutMs: 60000,
        keepAliveIntervalMs: 30000,
        defaultQueryTimeoutMs: 0,
        getMessage: async () => undefined
    })

    sock.isPersonalMiniBot = true
    state.sock = sock
    sock.ev.on('creds.update', saveCreds)

    sock.ev.on('connection.update', (u) => {
        handleConnectionUpdate(sock, gen, u).catch(e => console.error('[ MINI-BOT PERSONAL ]', e?.message))
    })

    sock.ev.on('messages.upsert', (m) => {
        handlePersonalUpsert(sock, m).catch(e => console.error('[ MINI-BOT PERSONAL ] mensaje:', e?.message))
    })

    sock.ev.on('presence.update', (u) => {
        handlePersonalPresenceUpdate(sock, u).catch(e => console.error('[ MINI-BOT PERSONAL ] presence:', e?.message))
    })

    return sock
}

async function handleConnectionUpdate(sock, gen, u) {
    if (gen !== state.generation || sock !== state.sock) return
    const { connection, lastDisconnect, qr } = u

    if (qr && state.mode === 'code' && !state.pairingRequested && !sock.authState?.creds?.registered) {
        // Solo vinculación por código de número: nunca se envía QR
        requestPairing(sock, gen).catch(() => {})
    }

    if (connection === 'open') {
        state.status = 'open'
        state.openedAt = Date.now()
        state.attempts = 0
        state.pairingRequested = false
        const num = selfNumber(sock)
        console.log('[ MINI-BOT PERSONAL ] WhatsApp personal conectado: ' + num)
        const ownJid = normalizeJid(sock?.user?.id || sock?.authState?.creds?.me?.id)
        if (ownJid && typeof sock.presenceSubscribe === 'function') {
            sock.presenceSubscribe(ownJid).catch(() => {})
        }
        if (state.mode === 'code') {
            await notifyOwner('✅ *Tu WhatsApp personal quedó vinculado al mini-bot* (' + num + ').\n\n> Escríbete a ti mismo (chat contigo) *' + ((global.prefix && global.prefix[0]) || '.') + 'mb* para abrir el panel.')
        }
        state.mode = 'auto'
        return
    }

    if (connection === 'close') {
        const reason = new Boom(lastDisconnect?.error)?.output?.statusCode
        state.openedAt = null
        const loggedOut = reason === DisconnectReason.loggedOut || reason === DisconnectReason.badSession || reason === 401 || reason === 403 || reason === 405
        const restartRequired = reason === DisconnectReason.restartRequired || reason === 515

        if (state.manualStop) {
            state.status = 'closed'
            return
        }

        if (loggedOut) {
            state.status = 'loggedOut'
            state.sock = null
            clearSessionDir()
            console.log('[ MINI-BOT PERSONAL ] Sesión cerrada (logged out). Carpeta de sesión eliminada.')
            if (state.mode === 'code') {
                await notifyOwner('⚠️ *No se pudo vincular tu WhatsApp personal* (sesión rechazada o cerrada).\n> Vuelve a intentarlo con *.mb conectar*.')
            } else {
                await notifyOwner('⚠️ *Tu WhatsApp personal fue desvinculado.*\n> Usa *.mb conectar* para vincularlo otra vez.')
            }
            return
        }

        // Vinculación por código que nunca se completó: no reintentar indefinidamente
        const registered = !!sock.authState?.creds?.registered
        if (!registered && state.mode === 'code' && Date.now() - state.pairingStartedAt > PAIRING_WINDOW_MS) {
            state.status = 'closed'
            state.sock = null
            clearSessionDir()
            await notifyOwner('⌛ *La vinculación del WhatsApp personal expiró.*\n> Envía *.mb conectar* para pedir un código nuevo.')
            return
        }

        state.status = 'reconnecting'
        state.attempts++
        const delay = restartRequired ? 1000 : Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * Math.pow(2, Math.min(state.attempts - 1, 5)))
        clearReconnectTimer()
        const currentGen = state.generation
        state.reconnectTimer = setTimeout(() => {
            state.reconnectTimer = null
            if (currentGen !== state.generation || state.manualStop) return
            createSocket(currentGen).catch(e => console.error('[ MINI-BOT PERSONAL ] reconexión:', e?.message))
        }, delay)
    }
}

async function requestPairing(sock, gen) {
    if (state.pairingRequested) return
    state.pairingRequested = true
    try {
        await new Promise(r => setTimeout(r, 2500))
        if (gen !== state.generation || sock !== state.sock) return
        if (sock.authState?.creds?.registered) return
        const custom = randomPairingCode()
        let code
        try {
            code = await sock.requestPairingCode(state.phone, custom)
        } catch (e) {
            // Si el servidor rechaza el código personalizado, intentar sin él
            code = await sock.requestPairingCode(state.phone)
        }
        state.pairingCode = formatPairingCode(code || custom)
        state.status = 'pairing'
        const p = (global.prefix && global.prefix[0]) || '.'
        await notifyOwner(
            '🔗 *Código de vinculación de tu WhatsApp personal:*\n\n*' + state.pairingCode + '*\n\n' +
            '> 1. Abre WhatsApp en tu teléfono (' + state.phone + ')\n' +
            '> 2. Ve a *Dispositivos vinculados* → *Vincular un dispositivo*\n' +
            '> 3. Toca *Vincular con el número de teléfono* e ingresa el código\n\n' +
            '_Cuando quede vinculado te aviso aquí. Luego escríbete a ti mismo_ *' + p + 'mb*'
        )
    } catch (e) {
        state.pairingRequested = false
        await notifyOwner('❌ *No pude generar el código de vinculación:* ' + (e?.message || e))
    }
}

// ------------------------------------------------------------
// API pública
// ------------------------------------------------------------
export function getPersonalSessionInfo() {
    const sock = state.sock
    const connected = state.status === 'open' && !!sock?.user
    return {
        status: state.status,
        connected,
        number: connected ? selfNumber(sock) : (state.phone || ''),
        uptimeMs: connected && state.openedAt ? Date.now() - state.openedAt : 0,
        hasCreds: personalSessionHasCreds(),
        pairingCode: state.pairingCode,
        mode: state.mode
    }
}

export function personalSessionStatusText() {
    const info = getPersonalSessionInfo()
    const s = getMiniState()
    const labels = {
        idle: '⚪ Sin vincular',
        connecting: '🟡 Conectando',
        pairing: '🟡 Esperando que ingreses el código',
        open: '🟢 Conectado',
        reconnecting: '🟠 Reconectando',
        closed: '🔴 Desconectado',
        loggedOut: '🔴 Desvinculado'
    }
    const p = (global.prefix && global.prefix[0]) || '.'
    return [
        '˚.⋆ֹ　 ꒰  `𝐒𝐄𝐒𝐈𝐎𝐍 𝐏𝐄𝐑𝐒𝐎𝐍𝐀𝐋` ꒱',
        '',
        '*📱 WhatsApp personal del mini-bot:* ' + (labels[info.status] || info.status),
        '*🔢 Número vinculado:* ' + (info.number ? info.number : (info.hasCreds ? 'guardado' : '—')),
        '*⏱️ Activo desde:* ' + (info.connected ? fmtDuration(info.uptimeMs) : '—'),
        '*💾 Sesión guardada:* ' + (info.hasCreds ? 'Sí' : 'No'),
        '*🌙 Ausente:* ' + awaySummaryLabel(s),
        '',
        '> ' + p + 'mb conectar [número] · ' + p + 'mb desconectar'
    ].join('\n')
}

/**
 * Inicia la vinculación por código de número (requestPairingCode).
 */
export async function startPersonalPairing({ phone, notifyConn, notifyJid }) {
    const info = getPersonalSessionInfo()
    if (info.connected) {
        return { ok: false, message: '✅ Tu WhatsApp personal ya está vinculado (' + info.number + ').\n> Usa *.mb desconectar* si quieres vincular otro número.' }
    }
    {
        const digits = String(phone || '').replace(/\D/g, '')
        if (!digits || digits.length < 7) return { ok: false, message: '> `Número inválido.` Usa *.mb conectar <número con código de país>*' }
        state.phone = digits
    }

    // Cerrar cualquier intento previo
    await closePersonalSocket(false)
    clearReconnectTimer()
    if (!personalSessionHasCreds()) clearSessionDir()

    state.generation++
    const gen = state.generation
    state.manualStop = false
    state.mode = 'code'
    state.status = 'connecting'
    state.pairingRequested = false
    state.pairingStartedAt = Date.now()
    state.pairingCode = null
    state.notifyConn = notifyConn || null
    state.notifyJid = notifyJid || null
    state.attempts = 0

    let sock
    try {
        sock = await createSocket(gen)
    } catch (e) {
        state.status = 'closed'
        return { ok: false, message: '❌ No pude iniciar la sesión personal: ' + (e?.message || e) }
    }

    if (personalSessionHasCreds()) {
        return { ok: true, message: '🔄 Ya había una sesión guardada de tu WhatsApp personal; reconectando...' }
    }

    {
        requestPairing(sock, gen).catch(() => {})
        setTimeout(() => {
            if (gen === state.generation && state.status !== 'open' && !state.pairingCode) {
                notifyOwner('⌛ No recibí el código de vinculación a tiempo. Intenta otra vez con *.mb conectar*.')
            }
        }, PAIRING_TIMEOUT_MS).unref?.()
    }
    return { ok: true, pending: true }
}

async function closePersonalSocket(logout) {
    const sock = state.sock
    if (!sock) return
    state.sock = null
    try {
        if (logout && typeof sock.logout === 'function') {
            await Promise.race([sock.logout(), new Promise(r => setTimeout(r, 5000))])
        }
    } catch {}
    try { sock.end?.(undefined) } catch {}
    try { sock.ws?.close?.() } catch {}
}

export async function disconnectPersonalSession() {
    state.manualStop = true
    state.generation++
    clearReconnectTimer()
    clearAutoAwayTimer()
    setAutoAwayActive(false)
    const had = !!state.sock || fs.existsSync(deps.sessionDir)
    await closePersonalSocket(true)
    clearSessionDir()
    state.status = 'idle'
    state.mode = null
    state.phone = ''
    state.openedAt = null
    state.pairingCode = null
    state.pairingRequested = false
    return had
}

// Cierre limpio sin borrar credenciales (reinicio / apagado del bot principal)
export async function closePersonalSessionForExit() {
    state.manualStop = true
    state.generation++
    clearReconnectTimer()
    clearAutoAwayTimer()
    setAutoAwayActive(false)
    await closePersonalSocket(false)
    state.status = 'closed'
}

// Auto-conexión al iniciar index.js
export async function autoStartPersonalSession() {
    try {
        if (!personalSessionHasCreds()) return false
        if (state.sock) return true
        state.generation++
        state.manualStop = false
        state.mode = 'auto'
        state.status = 'connecting'
        state.attempts = 0
        await createSocket(state.generation)
        console.log('[ MINI-BOT PERSONAL ] Reconectando WhatsApp personal del owner...')
        return true
    } catch (e) {
        console.error('[ MINI-BOT PERSONAL ] No se pudo auto-conectar:', e?.message)
        return false
    }
}

// ------------------------------------------------------------
// Mensajes entrantes en el WhatsApp personal
// ------------------------------------------------------------
function mainPrefixes() {
    const p = global.prefix
    return Array.isArray(p) ? p : [p || '.']
}

async function isSelfChat(sock, key) {
    const self = new Set()
    const add = (j) => { const n = normalizeJid(j); if (n) self.add(n) }
    add(sock?.user?.id)
    add(sock?.user?.lid)
    add(sock?.authState?.creds?.me?.id)
    add(sock?.authState?.creds?.me?.lid)
    const chat = [key.remoteJid, key.remoteJidAlt].map(normalizeJid).filter(Boolean)
    for (const c of chat) if (self.has(c)) return true
    // Intentar mapear LID <-> PN
    const map = sock?.signalRepository?.lidMapping
    for (const c of chat) {
        try {
            if (c.endsWith('@lid')) {
                const pn = normalizeJid(await map?.getPNForLID?.(c))
                if (pn && self.has(pn)) return true
            } else if (c.endsWith('@s.whatsapp.net')) {
                const lid = normalizeJid(await map?.getLIDForPN?.(c))
                if (lid && self.has(lid)) return true
            }
        } catch {}
    }
    // Comparar también contra los IDs propios mapeados
    for (const s of [...self]) {
        try {
            if (s.endsWith('@s.whatsapp.net')) {
                const lid = normalizeJid(await map?.getLIDForPN?.(s))
                if (lid && chat.includes(lid)) return true
            } else if (s.endsWith('@lid')) {
                const pn = normalizeJid(await map?.getPNForLID?.(s))
                if (pn && chat.includes(pn)) return true
            }
        } catch {}
    }
    return false
}

export async function handlePersonalMessage(sock, msg) {
    const key = msg?.key || {}
    const from = key.remoteJid
    if (!from || typeof from !== 'string' || !msg?.message) return 'ignored'
    if (from === 'status@broadcast' || from.endsWith('@broadcast') || from.endsWith('@newsletter')) return 'ignored'
    const isGroup = from.endsWith('@g.us')

    if (key.fromMe) {
        // Ignorar eco de mensajes enviados por el propio mini-bot
        if (isMiniBotSentMessage(key.id)) return 'ignored'

        // Mensaje genuino del owner desde su teléfono -> owner activo
        markOwnerOnline('fromMe')

        // Mensajes escritos por el propio owner desde su WhatsApp personal:
        // valen en el chat contigo mismo, en cualquier privado y en cualquier grupo.
        const body = extractBody(msg)
        const parsed = parseMiniCommand(body, mainPrefixes())
        if (!parsed) return 'ignored'
        const reply = async (text) => {
            if (!text) return
            const sentRes = await sock.sendMessage(from, { text: String(text) }, { quoted: msg })
            trackMiniBotSentMessage(sentRes)
            return sentRes
        }
        try {
            await runMiniCommand({ conn: sock, from, reply, prefix: parsed.prefix, personal: true, msg }, parsed)
        } catch (e) {
            console.error('[ MINI-BOT PERSONAL ] comando:', e)
            await reply('❌ Error en el mini-bot: ' + (e?.message || e))
        }
        return 'command'
    }

    // Mensajes de otras personas: nunca ejecutan el mini-bot.
    // Privados y grupos (si mencionan o responden al owner) -> ausencia
    const replied = await handlePersonalAwayAutoReply({ conn: sock, msg, from })
    return replied ? 'away' : 'ignored'
}

async function handlePersonalUpsert(sock, m) {
    if (!m || m.type !== 'notify' || !Array.isArray(m.messages)) return
    for (const msg of m.messages) {
        try {
            await handlePersonalMessage(sock, msg)
        } catch (e) {
            console.error('[ MINI-BOT PERSONAL ]', e?.message)
        }
    }
}
