// ============================================================
//  Mini-Bot Privado del Owner  —  Killua-AIcore
//  Solo responde al número personal del owner y SOLO en chat
//  privado (o en el chat contigo mismo si el bot está vinculado
//  al propio WhatsApp del owner).
// ============================================================
import fs from 'fs'
import os from 'os'
import path from 'path'
import { exec, execFile } from 'child_process'
import { promisify } from 'util'
import { fileURLToPath } from 'url'

const execPromise = promisify(exec)
const execFilePromise = promisify(execFile)

const __filename = fileURLToPath(import.meta.url)
// src/sistema/minibot.js -> raíz del proyecto
export const PROJECT_ROOT = path.resolve(path.dirname(__filename), '..', '..')

export const DEFAULT_AWAY_MESSAGE = 'Hola, en este momento no me encuentro disponible. Te responderé en cuanto pueda.'
export const DEFAULT_AWAY_PROMPT = 'Eres el asistente personal de Leo en WhatsApp. Leo no está disponible en este momento. Responde por él de forma natural, amable, breve y en español (máximo 2-3 frases). Ayuda con lo que puedas si es algo sencillo o toma nota del recado para avisarle cuando regrese. No inventes datos privados ni compromisos por él.'
export const DEFAULT_XAI_MODEL = 'grok-4.7'
export const AWAY_COOLDOWN_MS = 12 * 60 * 1000 // 12 minutos (modo mensaje fijo)
export const AWAY_AI_COOLDOWN_MS = 6 * 1000 // 6 segundos (modo IA)

let envLoaded = false
export function loadEnvFile(force = false) {
    if (envLoaded && !force) return
    envLoaded = true
    try {
        const envPath = path.join(PROJECT_ROOT, '.env')
        if (!fs.existsSync(envPath)) return
        const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
        for (const raw of lines) {
            const line = raw.trim()
            if (!line || line.startsWith('#')) continue
            const eq = line.indexOf('=')
            if (eq <= 0) continue
            const k = line.slice(0, eq).trim()
            let v = line.slice(eq + 1).trim()
            if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
                v = v.slice(1, -1)
            }
            if (k && !process.env[k]) process.env[k] = v
        }
    } catch {}
}
loadEnvFile()

export function getXaiApiKey() {
    loadEnvFile()
    return String(process.env.XAI_API_KEY || '').trim()
}

export function activeAiProvider(s = getMiniState()) {
    if (!s.away.aiEnabled) return 'Fijo'
    return getXaiApiKey() ? 'Grok' : 'Gemini'
}

const MENU_COMMANDS = new Set(['minibot', 'mb', 'panel'])

// ------------------------------------------------------------
// Utilidades JID / owner
// ------------------------------------------------------------
export function normalizeJid(jid) {
    if (!jid || typeof jid !== 'string') return ''
    let j = jid.trim()
    j = j.replace(/:\d+(?=@|$)/, '')
    if (!j.includes('@')) j = j.replace(/\D/g, '') + '@s.whatsapp.net'
    j = j.replace(/@c\.us$/, '@s.whatsapp.net')
    return j
}

export function getOwnerEntries() {
    const list = Array.isArray(global.owner) ? global.owner : (global.owner ? [global.owner] : [])
    return list
        .map(o => (Array.isArray(o) ? o[0] : o))
        .filter(Boolean)
        .map(o => String(o).trim())
        .filter(Boolean)
}

export function idsMatchOwner(idSet) {
    const owners = getOwnerEntries()
    if (!owners.length || !idSet) return false
    const ownerFull = new Set()
    const ownerPhones = new Set()
    const ownerLids = new Set()
    for (const o of owners) {
        const n = normalizeJid(o)
        ownerFull.add(n)
        const user = n.split('@')[0]
        const server = n.split('@')[1]
        if (server === 'lid') ownerLids.add(user)
        else ownerPhones.add(user.replace(/\D/g, ''))
    }
    for (const raw of idSet) {
        if (!raw || typeof raw !== 'string') continue
        const n = normalizeJid(raw)
        if (ownerFull.has(n)) return true
        const user = n.split('@')[0]
        const server = n.split('@')[1]
        if (server === 'lid') {
            if (ownerLids.has(user)) return true
        } else {
            const digits = user.replace(/\D/g, '')
            if (digits && ownerPhones.has(digits)) return true
        }
    }
    return false
}

async function collectIds(conn, jids) {
    const ids = new Set()
    const add = (j) => {
        const n = normalizeJid(j)
        if (n) ids.add(n)
    }
    for (const j of jids) add(j)
    for (const j of [...ids]) {
        try {
            const map = conn?.signalRepository?.lidMapping
            if (!map) break
            if (j.endsWith('@lid')) {
                const pn = await map.getPNForLID?.(j)
                if (pn) add(pn)
            } else if (j.endsWith('@s.whatsapp.net')) {
                const lid = await map.getLIDForPN?.(j)
                if (lid) add(lid)
            }
        } catch {}
    }
    return ids
}

function botSelfIds(conn) {
    const ids = new Set()
    for (const j of [conn?.user?.id, conn?.user?.lid, conn?.authState?.creds?.me?.id, conn?.authState?.creds?.me?.lid]) {
        const n = normalizeJid(j)
        if (n) ids.add(n)
    }
    return ids
}

function sameIdentity(aSet, bSet) {
    for (const a of aSet) {
        if (bSet.has(a)) return true
        for (const b of bSet) {
            if (a.split('@')[1] === b.split('@')[1] && a.split('@')[0] && a.split('@')[0] === b.split('@')[0]) return true
        }
    }
    return false
}

// ------------------------------------------------------------
// Estado persistente en global.db.data.minibot
// ------------------------------------------------------------
export function getMiniState() {
    if (!global.db) global.db = { data: {} }
    if (!global.db.data) global.db.data = {}
    const d = global.db.data
    if (!d.minibot || typeof d.minibot !== 'object') d.minibot = {}
    const s = d.minibot
    if (typeof s.paused !== 'boolean') s.paused = false
    if (typeof s.onlyOwner !== 'boolean') s.onlyOwner = false
    if (!s.away || typeof s.away !== 'object') s.away = {}
    if (typeof s.away.enabled !== 'boolean') s.away.enabled = false
    if (typeof s.away.message !== 'string' || !s.away.message.trim()) s.away.message = DEFAULT_AWAY_MESSAGE
    if (typeof s.away.aiEnabled !== 'boolean') s.away.aiEnabled = true
    if (typeof s.away.aiPrompt !== 'string' || !s.away.aiPrompt.trim()) s.away.aiPrompt = DEFAULT_AWAY_PROMPT
    if (typeof s.away.aiModel !== 'string' || !s.away.aiModel.trim()) s.away.aiModel = DEFAULT_XAI_MODEL
    if (typeof s.away.replyPrivate !== 'boolean') s.away.replyPrivate = true
    if (typeof s.away.replyGroups !== 'boolean') s.away.replyGroups = true
    return s
}

// El modo ausente es 100% manual: solo cambia con .mb ausente on/off
export function isAwayActive(s = getMiniState()) {
    return Boolean(s.away.enabled)
}

// IDs de mensajes enviados por el propio mini-bot (para no confundirlos con actividad del owner)
const sentBotMsgIds = new Set()

export function trackMiniBotSentMessage(res) {
    const id = typeof res === 'string' ? res : res?.key?.id
    if (!id) return
    sentBotMsgIds.add(id)
    if (sentBotMsgIds.size > 2000) {
        const first = sentBotMsgIds.values().next().value
        if (first) sentBotMsgIds.delete(first)
    }
}

export function isMiniBotSentMessage(id) {
    return Boolean(id && sentBotMsgIds.has(id))
}

export function clearTrackedMiniBotMessages() {
    sentBotMsgIds.clear()
}

function saveDb() {
    try {
        if (typeof global.db?.write === 'function') return global.db.write()
    } catch {}
    return false
}

// ------------------------------------------------------------
// ¿Este mensaje viene del chat privado del owner?
// ------------------------------------------------------------
export async function detectOwnerPrivateChat(conn, msg) {
    const key = msg?.key || {}
    const from = key.remoteJid
    if (!from || typeof from !== 'string') return { ok: false }
    if (from.endsWith('@g.us') || from === 'status@broadcast' || from.endsWith('@broadcast') || from.endsWith('@newsletter')) {
        return { ok: false }
    }

    const chatIds = await collectIds(conn, [from, key.remoteJidAlt])
    const selfIds = await collectIds(conn, [...botSelfIds(conn)])
    const chatIsBotSelf = sameIdentity(chatIds, selfIds)

    if (key.fromMe) {
        // Escrito por la propia cuenta vinculada: solo vale en el chat con uno mismo
        // (bot vinculado al WhatsApp del owner) si esa cuenta es un owner.
        if (!chatIsBotSelf) return { ok: false }
        if (!idsMatchOwner(selfIds) && !idsMatchOwner(chatIds)) return { ok: false }
        return { ok: true, isSelfChat: true, chatIds }
    }

    if (chatIsBotSelf) return { ok: false }
    if (!idsMatchOwner(chatIds)) return { ok: false }
    return { ok: true, isSelfChat: false, chatIds }
}

// ------------------------------------------------------------
// Parseo
// ------------------------------------------------------------
function prefixesFor(conn, customPrefix) {
    if (customPrefix) return [customPrefix]
    if (conn?.isSocket) return [conn.prefix || '#']
    const p = global.prefix
    return Array.isArray(p) ? p : [p || '.']
}

const MESSAGE_WRAPPERS = ['ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension', 'documentWithCaptionMessage', 'editedMessage', 'groupMentionedMessage', 'botInvokeMessage', 'associatedChildMessage', 'lottieStickerMessage']

// Abre envoltorios anidados (mensajes temporales, ver una vez, editados, etc.)
export function unwrapMessageContent(message) {
    let inner = message
    for (let depth = 0; depth < 10 && inner && typeof inner === 'object'; depth++) {
        let next = null
        for (const wrap of MESSAGE_WRAPPERS) {
            const w = inner[wrap]
            if (w && typeof w === 'object') {
                next = w.message || (wrap === 'editedMessage' ? w.editedMessage : null)
                if (next) break
            }
        }
        if (!next || next === inner) break
        inner = next
    }
    return inner
}

export function extractBody(msg) {
    const inner = unwrapMessageContent(msg?.message)
    if (!inner) return ''
    const body = inner.conversation ||
        inner.extendedTextMessage?.text ||
        inner.imageMessage?.caption ||
        inner.videoMessage?.caption ||
        inner.documentMessage?.caption ||
        ''
    return typeof body === 'string' ? body.trim() : ''
}

export function extractContextInfo(msg) {
    const inner = unwrapMessageContent(msg?.message)
    if (!inner || typeof inner !== 'object') return null
    const merged = {}
    const mentioned = []
    const take = (ci) => {
        if (!ci || typeof ci !== 'object') return
        for (const [k, v] of Object.entries(ci)) {
            if (k === 'mentionedJid') {
                if (Array.isArray(v)) mentioned.push(...v)
            } else if (merged[k] === undefined || merged[k] === null || merged[k] === '') {
                merged[k] = v
            }
        }
    }
    take(inner.messageContextInfo)
    for (const v of Object.values(inner)) {
        if (v && typeof v === 'object') {
            take(v.contextInfo)
            if (v.contextInfo === undefined) {
                for (const vv of Object.values(v)) {
                    if (vv && typeof vv === 'object' && vv.contextInfo) take(vv.contextInfo)
                }
            }
        }
    }
    if (mentioned.length) merged.mentionedJid = [...new Set(mentioned.filter(Boolean))]
    return Object.keys(merged).length ? merged : null
}

export function parseMiniCommand(body, prefixes) {
    if (!body) return null
    const p = prefixes.find(px => px && body.startsWith(px))
    if (!p) return null
    const rest = body.slice(p.length).trim()
    if (!rest) return null
    const parts = rest.split(/\s+/)
    const head = parts.shift().toLowerCase()
    if (!MENU_COMMANDS.has(head)) return null
    const sub = (parts.shift() || '').toLowerCase()
    return { prefix: p, head, sub, args: parts, text: parts.join(' '), body }
}

// Texto libre después de los primeros `skipTokens` tokens del comando, conservando
// saltos de línea, líneas en blanco e indentación tal como los escribió el owner.
// Solo se quitan los espacios/tabs que separan el comando del texto y, si el texto
// empieza en la línea siguiente, ese único salto de línea.
export function rawTailText(body, skipTokens) {
    if (!body) return ''
    const re = /\S+/g
    let end = 0
    for (let k = 0; k < skipTokens; k++) {
        const m = re.exec(body)
        if (!m) return ''
        end = m.index + m[0].length
    }
    let rest = body.slice(end)
    rest = rest.replace(/^[ \t]+/, '')
    if (rest.startsWith('\r\n')) rest = rest.slice(2)
    else if (rest.startsWith('\n')) rest = rest.slice(1)
    return rest.replace(/\s+$/, '')
}

// Tokens antes del texto libre: prefijo + comando + subcomando + argumentos previos
function tailAfter(parsed, tokensBeforeText) {
    if (typeof parsed?.body !== 'string') return null
    return rawTailText(parsed.body, tokensBeforeText)
}

// ------------------------------------------------------------
// Formato
// ------------------------------------------------------------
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

function fmtBytes(b) {
    if (!Number.isFinite(b)) return 'N/D'
    const u = ['B', 'KB', 'MB', 'GB', 'TB']
    let i = 0
    while (b >= 1024 && i < u.length - 1) { b /= 1024; i++ }
    return b.toFixed(i ? 2 : 0) + ' ' + u[i]
}

function modeLabel(s) {
    if (s.paused) return '⏸️ Pausado (solo owner)'
    if (s.onlyOwner) return '🔒 Privado (solo owner)'
    return '🌐 Público'
}

function activeSubbots() {
    return (global.conns || []).filter(c => c && c.user && c.isConnected !== false)
}

function botNumber(c) {
    return normalizeJid(c?.user?.id || '').split('@')[0] || 'desconocido'
}

function groupEntries() {
    const chats = global.db?.data?.chats || {}
    return Object.keys(chats).filter(k => k.endsWith('@g.us')).sort()
}

async function groupName(conn, jid) {
    const c = global.db?.data?.chats?.[jid] || {}
    if (c.name || c.subject) return c.name || c.subject
    try {
        const meta = await Promise.race([
            conn.groupMetadata(jid),
            new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))
        ])
        if (meta?.subject) return meta.subject
    } catch {}
    return jid.split('@')[0]
}

function ensureChat(jid) {
    const chats = global.db.data.chats || (global.db.data.chats = {})
    if (!chats[jid]) {
        chats[jid] = { welcome: false, bye: false, antilink: false, economy: true, modoadmin: false, sWelcome: '', sBye: '' }
    }
    return chats[jid]
}

function parseOnOff(v) {
    const x = String(v || '').toLowerCase()
    if (['on', 'activar', 'si', 'sí', '1', 'encender'].includes(x)) return true
    if (['off', 'desactivar', 'no', '0', 'apagar'].includes(x)) return false
    return null
}

function mainBotCommands() {
    const names = new Set()
    for (const src of Object.values(global.plugins || {})) {
        if (typeof src !== 'string') continue
        const re = /case\s+['"]([^'"]+)['"]\s*:/g
        let m
        while ((m = re.exec(src))) names.add(m[1])
    }
    return [...names].sort((a, b) => a.localeCompare(b))
}

// ------------------------------------------------------------
// Navegación segura de carpetas (solo dentro de la raíz)
// ------------------------------------------------------------
const HIDDEN_ENTRIES = new Set(['node_modules', '.git'])

export function safeResolve(root, rel) {
    let base
    try { base = fs.realpathSync(root) } catch { return { ok: false, reason: 'No se pudo leer la raíz' } }
    let requested = String(rel || '.').trim() || '.'
    if (requested.includes('\0')) return { ok: false, reason: 'Ruta inválida' }
    // Una ruta absoluta solo se acepta si está dentro de la raíz
    const target = path.isAbsolute(requested) ? path.resolve(requested) : path.resolve(base, requested)
    const inside = (x) => x === base || x.startsWith(base + path.sep)
    if (!inside(target)) return { ok: false, reason: 'No puedes salir de la carpeta raíz del bot' }
    if (!fs.existsSync(target)) return { ok: false, reason: 'La ruta no existe' }
    let real
    try { real = fs.realpathSync(target) } catch { return { ok: false, reason: 'No se pudo leer la ruta' } }
    if (!inside(real)) return { ok: false, reason: 'No puedes salir de la carpeta raíz del bot' }
    return { ok: true, base, real, rel: path.relative(base, real) || '.' }
}

export function listDirectory(root, rel) {
    const r = safeResolve(root, rel)
    if (!r.ok) return '⛔ ' + r.reason + '.'
    const st = fs.statSync(r.real)
    if (!st.isDirectory()) {
        return '📄 */' + r.rel + '*\n┃ Tamaño: ' + fmtBytes(st.size) + '\n┃ Modificado: ' + st.mtime.toLocaleString('es-DO')
    }
    const items = fs.readdirSync(r.real, { withFileTypes: true })
        .filter(d => !HIDDEN_ENTRIES.has(d.name))
        .sort((a, b) => ((b.isDirectory() ? 1 : 0) - (a.isDirectory() ? 1 : 0)) || a.name.localeCompare(b.name))
    const lines = items.slice(0, 80).map(d => {
        let size = ''
        try { if (!d.isDirectory()) size = ' (' + fmtBytes(fs.statSync(path.join(r.real, d.name)).size) + ')' } catch {}
        return (d.isDirectory() ? '📁 ' : '📄 ') + d.name + (d.isDirectory() ? '/' : '') + size
    })
    const more = items.length > 80 ? '\n… y ' + (items.length - 80) + ' más' : ''
    let parent = ''
    if (r.rel !== '.') {
        const up = path.dirname(r.rel)
        parent = '\n\n> Subir: *carpetas' + (up === '.' ? '' : ' ' + up) + '*'
    }
    return '📂 *Carpeta:* /' + (r.rel === '.' ? '' : r.rel) + '\n\n' + (lines.join('\n') || '(vacía)') + more + parent
}

// ------------------------------------------------------------
// Métricas del servidor
// ------------------------------------------------------------
function cpuTimes() {
    let idle = 0, total = 0
    for (const c of os.cpus() || []) {
        for (const [k, v] of Object.entries(c.times)) {
            total += v
            if (k === 'idle') idle += v
        }
    }
    return { idle, total }
}

export async function cpuUsagePercent(waitMs = 250) {
    const a = cpuTimes()
    await new Promise(r => setTimeout(r, waitMs))
    const b = cpuTimes()
    const dt = b.total - a.total
    const di = b.idle - a.idle
    if (dt <= 0) return 0
    return Math.max(0, Math.min(100, (1 - di / dt) * 100))
}

export function diskUsage(target = PROJECT_ROOT) {
    try {
        if (typeof fs.statfsSync === 'function') {
            const s = fs.statfsSync(target)
            const total = s.blocks * s.bsize
            const free = s.bavail * s.bsize
            return { total, free, used: total - s.bfree * s.bsize }
        }
    } catch {}
    return null
}

async function diskUsageDf(target = PROJECT_ROOT) {
    const d = diskUsage(target)
    if (d) return d
    try {
        const { stdout } = await execFilePromise('df', ['-kP', target])
        const line = stdout.trim().split('\n').pop().trim().split(/\s+/)
        return { total: Number(line[1]) * 1024, used: Number(line[2]) * 1024, free: Number(line[3]) * 1024 }
    } catch {
        return null
    }
}

export async function serverMetricsText() {
    const cpus = os.cpus() || []
    const usage = await cpuUsagePercent()
    const load = os.loadavg()
    const totalMem = os.totalmem()
    const freeMem = os.freemem()
    const usedMem = totalMem - freeMem
    const mu = process.memoryUsage()
    const disk = await diskUsageDf()
    const pct = (a, b) => (b > 0 ? ((a / b) * 100).toFixed(1) + '%' : 'N/D')
    return [
        '˚.⋆ֹ　 ꒰  `𝐌𝐄𝐓𝐑𝐈𝐂𝐀𝐒 𝐃𝐄𝐋 𝐒𝐄𝐑𝐕𝐈𝐃𝐎𝐑` ꒱',
        '',
        '*🧠 CPU*',
        '┃ Modelo: ' + (cpus[0]?.model?.trim() || 'N/D'),
        '┃ Núcleos: ' + cpus.length,
        '┃ Uso actual: ' + usage.toFixed(1) + '%',
        '┃ Carga (1/5/15 min): ' + load.map(n => n.toFixed(2)).join(' / '),
        '',
        '*💾 RAM*',
        '┃ Usada: ' + fmtBytes(usedMem) + ' / ' + fmtBytes(totalMem) + ' (' + pct(usedMem, totalMem) + ')',
        '┃ Libre: ' + fmtBytes(freeMem),
        '┃ Proceso del bot: ' + fmtBytes(mu.rss) + ' (heap ' + fmtBytes(mu.heapUsed) + ')',
        '',
        '*🗄️ Disco*',
        disk ? '┃ Usado: ' + fmtBytes(disk.used) + ' / ' + fmtBytes(disk.total) + ' (' + pct(disk.used, disk.total) + ')\n┃ Libre: ' + fmtBytes(disk.free) : '┃ N/D',
        '',
        '*⏱️ Uptime*',
        '┃ Sistema: ' + fmtDuration(os.uptime() * 1000),
        '┃ Proceso del bot: ' + fmtDuration(process.uptime() * 1000),
        '┃ Plataforma: ' + os.type() + ' ' + os.release() + ' (' + os.arch() + ') · Node ' + process.version
    ].join('\n')
}

// ------------------------------------------------------------
// Reinicio / apagado / actualización
// ------------------------------------------------------------
const defaultFetch = (...args) => fetch(...args)
const runtime = {
    restart: () => process.exit(0),
    shutdown: () => process.exit(0),
    restartDelay: 1500,
    shutdownDelay: 1500,
    broadcastDelay: 350,
    fetch: defaultFetch,
    aiTimeoutMs: 25000,
    aiCooldownMs: AWAY_AI_COOLDOWN_MS,
    awayCooldownMs: AWAY_COOLDOWN_MS
}
export function setMiniBotRuntime(opts = {}) {
    Object.assign(runtime, opts)
}

async function closePersonalQuietly() {
    try {
        const mod = await import('./minibot-session.js')
        await mod.closePersonalSessionForExit()
    } catch {}
}

async function doRestart(reply, from) {
    try { if (global.db?.write) await global.db.write() } catch {}
    await closePersonalQuietly()
    fs.writeFileSync(path.join(PROJECT_ROOT, 'restart.json'), JSON.stringify({ from }))
    await reply('*🔄 Reiniciando El* `Sistema...`\n\n> _Espera unos segundos, te aviso cuando esté en línea._')
    setTimeout(() => runtime.restart(0), runtime.restartDelay)
}

async function doShutdown(reply) {
    try { if (global.db?.write) await global.db.write() } catch {}
    await closePersonalQuietly()
    try {
        for (const c of activeSubbots()) {
            try { c.end?.(new Error('Apagado desde mini-bot')) } catch {}
        }
    } catch {}
    try { global.mainConn?.end?.(new Error('Apagado desde mini-bot')) } catch {}
    await reply('*🛑 Apagando El* `Sistema...`\n\n> _Base de datos guardada. Para volver a encenderlo hay que iniciarlo desde el servidor/panel._')
    setTimeout(() => runtime.shutdown(0), runtime.shutdownDelay)
}

// Devuelve el remoto/rama a usar cuando la rama actual no tiene upstream configurado
async function pullTargetFallback(runCmd) {
    try {
        await runCmd('git rev-parse --abbrev-ref --symbolic-full-name @{u}')
        return ''
    } catch {}
    try {
        const branch = await runCmd('git rev-parse --abbrev-ref HEAD')
        const remotes = (await runCmd('git remote')).split(/\r?\n/).filter(Boolean)
        const remote = remotes.includes('origin') ? 'origin' : remotes[0]
        if (remote && branch && branch !== 'HEAD') return remote + ' ' + branch
    } catch {}
    return ''
}

async function doUpdate(reply, from) {
    const runCmd = async (cmd) => {
        try {
            const { stdout } = await execPromise(cmd, { cwd: PROJECT_ROOT })
            return String(stdout || '').trim()
        } catch (e) {
            throw new Error(String(e.stderr || e.stdout || e.message).trim())
        }
    }
    try {
        const beforeHash = await runCmd('git rev-parse HEAD')
        const fallback = await pullTargetFallback(runCmd)
        const pullOutput = await runCmd('git pull' + (fallback ? ' ' + fallback : ''))
        if (/Already up to date|Ya está actualizado/i.test(pullOutput)) {
            return reply('ℹ️ *Killua* ya está actualizado.')
        }
        const afterHash = await runCmd('git rev-parse HEAD')
        const diffOutput = await runCmd('git diff --name-status ' + beforeHash + ' ' + afterHash)
        const changedLines = diffOutput ? diffOutput.split(/\r?\n/).filter(Boolean) : []
        const statusLabels = { A: '`Agregado`', M: '`Editado`', D: '`Eliminado`', R: '`Renombrado`', C: '`Copiado`' }
        const isPluginPath = (f) => { const n = f.replace(/\\/g, '/'); return n.startsWith('commands/') && n.endsWith('.js') }
        let needsRestart = false
        const formatted = []
        for (const line of changedLines) {
            const parts = line.split('\t')
            const k = (parts[0] || 'M')[0]
            const label = statusLabels[k] || 'Modificado'
            if (k === 'R' && parts.length >= 3) {
                const a = parts[1].replace(/\\/g, '/'), b = parts[2].replace(/\\/g, '/')
                if (!isPluginPath(a) || !isPluginPath(b)) needsRestart = true
                formatted.push('• [' + label + '] ' + a + ' -> ' + b)
            } else {
                const f = (parts[1] || '').replace(/\\/g, '/')
                if (!f) continue
                if (!isPluginPath(f)) needsRestart = true
                formatted.push('• [' + label + '] ' + f)
            }
        }
        if (typeof global.loadPlugins === 'function') global.loadPlugins()
        const fileList = formatted.length ? formatted.join('\n') : '• Sin detalles de archivos'
        if (needsRestart) {
            try { if (global.db?.write) await global.db.write() } catch {}
            await closePersonalQuietly()
            fs.writeFileSync(path.join(PROJECT_ROOT, 'restart.json'), JSON.stringify({ from }))
            await reply('❇️ *Actualización realizada*\n\n 📂*Archivos modificados:*\n' + fileList + '\n\n *🔄 Reiniciando El* `Sistema...`')
            setTimeout(() => runtime.restart(0), 1000)
        } else {
            await reply('✅ *Actualización realizada*\n\n📂 *Archivos modificados:*\n' + fileList)
        }
    } catch (e) {
        await reply('❌ *Tengo Un Error al Actualizar:*\n' + e.message)
    }
}

async function checkUpdates(reply) {
    try {
        await execPromise('git fetch', { cwd: PROJECT_ROOT })
        let upstream = '@{u}'
        try {
            await execPromise('git rev-parse --abbrev-ref --symbolic-full-name @{u}', { cwd: PROJECT_ROOT })
        } catch {
            const { stdout: b } = await execPromise('git rev-parse --abbrev-ref HEAD', { cwd: PROJECT_ROOT })
            upstream = 'origin/' + String(b).trim()
        }
        const { stdout } = await execPromise('git rev-list --count HEAD..' + upstream, { cwd: PROJECT_ROOT })
        const n = Number(String(stdout).trim()) || 0
        if (!n) return reply('ℹ️ *Killua* ya está actualizado.')
        const log = await execPromise('git log --oneline HEAD..@{u}', { cwd: PROJECT_ROOT })
        return reply('🆕 *Hay ' + n + ' actualización(es) disponible(s):*\n\n' + String(log.stdout).trim() + '\n\n> Usa *actualizar* dentro del mini-bot para instalarlas.')
    } catch (e) {
        return reply('❌ *No pude comprobar actualizaciones:*\n' + String(e.message).trim())
    }
}

// ------------------------------------------------------------
// Menú
// ------------------------------------------------------------
// Decoración igual a la del menú oficial (src/sistema/menu.js)
const MINI_MENU_SECTIONS = [
    ['𝐏𝐀𝐍𝐄𝐋 / 𝐄𝐒𝐓𝐀𝐃𝐎', '> *_✐Estado, estadísticas y comandos del mini-bot._*', [
        ['mb', 'Este menú ({p}minibot / {p}panel)'],
        ['mb estado', 'Estado y salud del bot'],
        ['mb stats', 'Estadísticas del bot'],
        ['mb metricas', 'Métricas reales del servidor'],
        ['mb comandos', 'Comandos del bot principal']
    ]],
    ['𝐂𝐎𝐍𝐓𝐑𝐎𝐋 𝐃𝐄𝐋 𝐁𝐎𝐓', '> *_✐Pausa y modo público/privado del bot principal._*', [
        ['mb pausar', 'Pausa el bot (solo owner)'],
        ['mb reanudar', 'Reanuda el bot'],
        ['mb modo privado', 'Modo privado (solo owner)'],
        ['mb modo publico', 'Modo público'],
        ['mb modo', 'Ver modo actual']
    ]],
    ['𝐌𝐎𝐃𝐎 𝐀𝐔𝐒𝐄𝐍𝐓𝐄', '> *_✐Auto-respuesta IA manual (privados y menciones/respuestas en grupos)._*', [
        ['mb ausente on/off', 'Activar o desactivar modo ausente manual'],
        ['mb ausencia on/off privado', 'Responder o no en chats privados ({p}mb privado on/off)'],
        ['mb ausencia on/off grupos', 'Responder o no a menciones/respuestas en grupos ({p}mb grupos on/off)'],
        ['mb ausente ia on/off', 'Activar o desactivar respuestas con IA'],
        ['mb ausente prompt <texto>', 'Personalidad de la IA ausente'],
        ['mb ausente modelo <modelo>', 'Cambiar modelo de xAI (ej. grok-4.7)'],
        ['mb ausente msg <texto>', 'Mensaje fijo de respaldo'],
        ['mb ausente', 'Ver estado completo de ausencia']
    ]],
    ['𝐒𝐔𝐁𝐁𝐎𝐓𝐒 & 𝐆𝐑𝐔𝐏𝐎𝐒', '> *_✐Control remoto de subbots y grupos._*', [
        ['mb subbots', 'Lista de subbots'],
        ['mb subbots off <nº|todos>', 'Desconectar subbot(s)'],
        ['mb grupos', 'Lista de grupos'],
        ['mb grupo <nº> welcome on/off', 'Activar o desactivar bienvenida'],
        ['mb grupo <nº> bye on/off', 'Activar o desactivar despedida'],
        ['mb grupo <nº> primary on/off', 'Bot primario del grupo'],
        ['mb aviso <nº|jid@g.us> <texto>', 'Enviar aviso a un grupo'],
        ['mb aviso all <texto>', 'Enviar aviso a todos los grupos'],
        ['mb grupos all <texto>', 'Enviar aviso a todos los grupos']
    ]],
    ['𝐒𝐈𝐒𝐓𝐄𝐌𝐀 & 𝐂𝐀𝐑𝐏𝐄𝐓𝐀𝐒', '> *_✐Archivos, reinicio, apagado y actualización._*', [
        ['mb carpetas [ruta]', 'Explorar carpetas del bot'],
        ['mb reiniciar', 'Reiniciar bot principal'],
        ['mb apagar confirmar', 'Apagar bot principal'],
        ['mb actualizaciones', 'Buscar actualizaciones'],
        ['mb actualizar', 'Actualizar (git pull)']
    ]],
    ['𝐒𝐄𝐒𝐈𝐎𝐍 𝐏𝐄𝐑𝐒𝐎𝐍𝐀𝐋', '> *_✐Sesión dedicada de tu WhatsApp personal._*', [
        ['mb conectar [número]', 'Vincular tu WhatsApp personal (código)'],
        ['mb sesion', 'Estado de tu WhatsApp personal'],
        ['mb desconectar', 'Desvincular tu WhatsApp personal']
    ]]
]

export function awaySummaryLabel(s = getMiniState()) {
    const ai = activeAiProvider(s)
    return s.away.enabled ? '🟢 Activo (' + ai + ')' : '🔴 Desactivado (' + ai + ')'
}

export function awayStatusText(s = getMiniState(), p = '.') {
    const active = isAwayActive(s)
    const model = process.env.XAI_MODEL || s.away.aiModel || DEFAULT_XAI_MODEL
    const hasKey = !!getXaiApiKey()
    const aiLabel = !s.away.aiEnabled
        ? '🔴 Desactivada (mensaje fijo)'
        : (hasKey ? '🟢 Activada (Grok · respaldo Gemini)' : '🟢 Activada (Gemini · configura XAI_API_KEY para Grok)')
    return [
        '˚.⋆ֹ　 ꒰  `𝐌𝐎𝐃𝐎 𝐀𝐔𝐒𝐄𝐍𝐓𝐄` ꒱',
        '',
        '*🌙 Estado actual:* ' + (active ? '🟢 Activo (manual, hasta que uses ' + p + 'mb ausente off)' : '🔴 Inactivo'),
        '*💬 Responder en privados:* ' + (s.away.replyPrivate ? '🟢 Sí' : '🔴 No'),
        '*👥 Responder en grupos (menciones/respuestas):* ' + (s.away.replyGroups ? '🟢 Sí' : '🔴 No'),
        '*🤖 IA:* ' + aiLabel,
        '*🧠 Modelo xAI:* `' + model + '`',
        '*💬 Mensaje fijo:* ' + s.away.message,
        '',
        '> ' + p + 'mb ausente on/off · ' + p + 'mb ausente ia on/off',
        '> ' + p + 'mb ausente prompt <texto> · ' + p + 'mb ausente modelo <modelo>',
        '> ' + p + 'mb ausencia on/off privado · ' + p + 'mb ausencia on/off grupos'
    ].join('\n')
}

// Indicador en vivo 🟢/🔴 para cada opción activable del menú
function menuItemStatus(cmd, s) {
    const on = (v) => v ? '🟢' : '🔴'
    switch (cmd) {
        case 'mb pausar':
        case 'mb reanudar':
            return s.paused ? '🔴 Pausado' : '🟢 Activo'
        case 'mb modo privado':
        case 'mb modo publico':
            return s.onlyOwner ? '🔴 Solo owner' : '🟢 Público'
        case 'mb ausente on/off':
            return isAwayActive(s) ? '🟢 Activo' : '🔴 Inactivo'
        case 'mb ausencia on/off privado':
            return on(s.away.replyPrivate)
        case 'mb ausencia on/off grupos':
            return on(s.away.replyGroups)
        case 'mb ausente ia on/off':
            return on(s.away.aiEnabled) + (s.away.aiEnabled ? ' ' + activeAiProvider(s) : '')
        default:
            return ''
    }
}

export function miniMenuText(p) {
    const s = getMiniState()
    const dev = global.dev || 'Dev'
    const uptime = fmtDuration(process.uptime() * 1000)
    const hora = new Date().toLocaleString('es-DO', { timeZone: 'America/Santo_Domingo', hour: '2-digit', minute: '2-digit' })

    const titulo = '👋🏻 *Hola Owner* *Soy el 𝗠𝗶𝗻𝗶-𝗕𝗼𝘁 de 𝗞𝗶𝗹𝗹𝘂𝗮-AI*\n\n'

    const encabezado = [
        '*┏━━━━❏*',
        '┃ *Tipo* » `Mini-Bot Owner`',
        '┃ *Prefijo* » `' + p + '`',
        '┃ *Creador* » `' + dev + '`',
        '┃ *Bot* » ' + (s.paused ? '🔴 `Pausado`' : '🟢 `Activo`'),
        '┃ *Modo* » ' + (s.onlyOwner ? '🔴 `Solo owner`' : '🟢 `Público`'),
        '┃ *Ausente* » ' + (isAwayActive(s) ? '🟢' : '🔴') + ' `' + awaySummaryLabel(s).replace(/[🟢🔴]/g, '').trim() + '`',
        '┃ *Upt* » `' + uptime + '`',
        '┃ *Hora* » `' + hora + '`',
        '*┗━━━━❏*'
    ].join('\n') + '\n\n'

    const secciones = MINI_MENU_SECTIONS.map(([nombre, desc, items]) => {
        const lineas = [desc]
        for (const [cmd, d] of items) {
            const estado = menuItemStatus(cmd, s)
            lineas.push('*ര* `' + p + cmd.replace(/\{p\}/g, p) + '` » *' + d.replace(/\{p\}/g, p) + '*' + (estado ? ' ' + estado : ''))
        }
        return '˚.⋆ֹ　 ꒰  ' + nombre + ' ꒱\n' + lineas.join('\n') + '\n\n'
    }).join('')

    const pie = '> *Echo Por :* ' + dev
    return titulo + encabezado + secciones + pie
}

// ------------------------------------------------------------
// Ejecución de comandos del mini-bot
// ------------------------------------------------------------
// Número por defecto para vincular: el del chat privado del owner que envía el comando,
// o el primer owner numérico de global.owner.
async function defaultOwnerNumber(conn, ctx) {
    const candidates = []
    if (!ctx?.personal && ctx?.from) candidates.push(ctx.from)
    for (const c of candidates) {
        const n = normalizeJid(c)
        if (n.endsWith('@s.whatsapp.net')) return n.split('@')[0].replace(/\D/g, '')
        if (n.endsWith('@lid')) {
            try {
                const pn = normalizeJid(await conn?.signalRepository?.lidMapping?.getPNForLID?.(n))
                if (pn && pn.endsWith('@s.whatsapp.net')) return pn.split('@')[0].replace(/\D/g, '')
            } catch {}
        }
    }
    for (const o of getOwnerEntries()) {
        const n = normalizeJid(o)
        if (!n.endsWith('@lid')) {
            const d = n.split('@')[0].replace(/\D/g, '')
            if (d) return d
        }
    }
    return ''
}

// ------------------------------------------------------------
// Grupos: lista EN VIVO del bot principal (groupFetchAllParticipating).
// database.json guarda grupos históricos (incluidos los que el bot ya dejó),
// así que solo se usa como respaldo si la consulta en vivo no está disponible o falla.
// ------------------------------------------------------------
function dbGroupName(jid) {
    const c = global.db?.data?.chats?.[jid] || {}
    return c.name || c.subject || ''
}

function dbGroupList() {
    return groupEntries().map(id => {
        const c = global.db?.data?.chats?.[id] || {}
        return {
            id,
            subject: c.name || c.subject || '',
            announce: !!c.announce,
            participants: Array.isArray(c.participants) ? c.participants : null,
            live: false
        }
    }).sort((a, b) => a.id.localeCompare(b.id))
}

export async function fetchLiveGroups(mainConn = global.mainConn) {
    const main = mainConn
    if (typeof main?.groupFetchAllParticipating === 'function') {
        try {
            const live = await Promise.race([
                main.groupFetchAllParticipating(),
                new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000))
            ])
            if (live && typeof live === 'object') {
                const list = []
                const seen = new Set()
                for (const [key, meta] of Object.entries(live)) {
                    const id = String((meta && typeof meta === 'object' && meta.id) || key)
                    if (!id.endsWith('@g.us') || seen.has(id)) continue
                    seen.add(id)
                    const m = meta && typeof meta === 'object' ? meta : {}
                    list.push({
                        id,
                        subject: m.subject || dbGroupName(id) || '',
                        announce: !!m.announce,
                        participants: Array.isArray(m.participants) ? m.participants : null,
                        live: true
                    })
                }
                list.sort((a, b) => a.id.localeCompare(b.id))
                return list
            }
        } catch {}
    }
    return dbGroupList()
}

// ¿El bot principal es admin (o superadmin) del grupo según sus participantes?
// Devuelve true / false, o null si no se puede saber (sin lista de participantes).
async function botAdminState(main, participants) {
    if (!Array.isArray(participants) || !participants.length) return null
    const self = await collectIds(main, [...botSelfIds(main)])
    if (!self.size) return null
    const selfUsers = new Set([...self].map(x => x.split('@')[0]).filter(Boolean))
    for (const p of participants) {
        if (!p) continue
        const ids = (typeof p === 'string' ? [p] : [p.id, p.lid, p.phoneNumber, p.jid, p.participant]).filter(Boolean).map(normalizeJid)
        const mine = ids.some(x => self.has(x) || selfUsers.has(x.split('@')[0]))
        if (!mine) continue
        if (typeof p === 'string') return false
        return p.admin === 'admin' || p.admin === 'superadmin' || p.isAdmin === true || p.isSuperAdmin === true
    }
    return false
}

function isForbiddenError(e) {
    const msg = String(e?.message || e || '')
    const code = e?.output?.statusCode ?? e?.statusCode ?? e?.data
    return /forbidden/i.test(msg) || code === 403 || /\b403\b/.test(msg)
}

function groupLabel(g) {
    return (g && (g.subject || dbGroupName(g.id))) || (g?.id ? g.id : 'grupo desconocido')
}

// Motivo claro cuando falla el envío a un grupo
async function sendFailureReason(main, g, e) {
    if (!isForbiddenError(e)) return String(e?.message || e)
    let announce = !!g.announce
    let participants = g.participants
    if ((!announce || !participants) && typeof main?.groupMetadata === 'function') {
        try {
            const meta = await Promise.race([
                main.groupMetadata(g.id),
                new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))
            ])
            if (meta) {
                announce = announce || !!meta.announce
                if (!participants && Array.isArray(meta.participants)) participants = meta.participants
                if (!g.subject && meta.subject) g.subject = meta.subject
            }
        } catch {}
    }
    if (announce) {
        const admin = await botAdminState(main, participants)
        if (admin !== true) return 'cerrado (solo admins, el bot no es admin)'
    }
    return 'sin permiso / solo admins'
}

async function broadcastNotice(reply, text, p) {
    if (!text) return reply('> Escribe el aviso: *' + p + 'mb grupos all <texto>* o *' + p + 'mb aviso all <texto>*')
    const sender = global.mainConn?.user ? global.mainConn : null
    if (!sender) return reply('> `El bot principal no está conectado.`')
    const targets = await fetchLiveGroups(sender)
    if (!targets.length) return reply('> `No hay grupos para enviar el aviso.`')
    const delay = Number.isFinite(runtime.broadcastDelay) ? Math.max(0, runtime.broadcastDelay) : 350
    let okCount = 0
    const failed = []
    for (let k = 0; k < targets.length; k++) {
        const g = targets[k]
        // Grupo cerrado (solo admins) donde el bot no es admin: no se intenta, se informa con el nombre
        if (g.announce && (await botAdminState(sender, g.participants)) === false) {
            failed.push(groupLabel(g) + ' (cerrado (solo admins, el bot no es admin))')
            continue
        }
        try {
            await sender.sendMessage(g.id, { text: '📢 *AVISO DEL OWNER*\n\n' + text })
            okCount++
        } catch (e) {
            const reason = await sendFailureReason(sender, g, e)
            failed.push(groupLabel(g) + ' (' + reason + ')')
        }
        if (delay > 0 && k < targets.length - 1) await new Promise(r => setTimeout(r, delay))
    }
    let out = '📢 *Aviso enviado a ' + okCount + ' de ' + targets.length + ' grupo(s).*'
    if (failed.length) out += '\n❌ Fallaron ' + failed.length + ':\n' + failed.slice(0, 15).map(f => '┃ ' + f).join('\n') + (failed.length > 15 ? '\n… y ' + (failed.length - 15) + ' más' : '')
    return reply(out)
}

function isAllToken(v) {
    return ['all', 'todos', 'todas'].includes(String(v || '').toLowerCase())
}

// Alcance de la auto-respuesta de ausencia: privados / grupos
function awayScopeFromToken(t) {
    const x = String(t || '').toLowerCase()
    if (['privado', 'privados', 'private', 'priv'].includes(x)) return 'private'
    if (['grupos', 'groups', 'grupo', 'group'].includes(x)) return 'groups'
    return null
}

// 'on privado', 'privado on', 'off grupos', 'grupos off'... (exactamente 2 tokens)
function parseAwayScopeToggle(a, b) {
    const ta = String(a || '').toLowerCase()
    const tb = String(b || '').toLowerCase()
    if (!ta || !tb) return null
    const onA = parseOnOff(ta)
    const scopeB = awayScopeFromToken(tb)
    if (onA !== null && scopeB) return { scope: scopeB, onoff: onA }
    const scopeA = awayScopeFromToken(ta)
    const onB = parseOnOff(tb)
    // 'grupo off' se reserva para el grupo de aviso automático
    if (scopeA && onB !== null && !(scopeA === 'groups' && ['grupo', 'group'].includes(ta) && onB === false)) return { scope: scopeA, onoff: onB }
    return null
}

function applyAwayScopeToggle(s, t, p) {
    if (t.scope === 'private') {
        s.away.replyPrivate = t.onoff; saveDb()
        return (t.onoff ? '💬 *Ausencia en privados activada.* Responderé en los chats privados.' : '🔕 *Ausencia en privados desactivada.* No responderé en los chats privados.')
            + '\n> ' + p + 'mb ausencia ' + (t.onoff ? 'off' : 'on') + ' privado'
    }
    s.away.replyGroups = t.onoff; saveDb()
    return (t.onoff ? '👥 *Ausencia en grupos activada.* Responderé cuando te mencionen o respondan en grupos.' : '🔕 *Ausencia en grupos desactivada.* No responderé a menciones ni respuestas en grupos.')
        + '\n> ' + p + 'mb ausencia ' + (t.onoff ? 'off' : 'on') + ' grupos'
}

// ------------------------------------------------------------
// Reacciones de WhatsApp (🕓 procesando, ✅ éxito, ❌ error)
// ------------------------------------------------------------
export async function reactToMessage(conn, from, msg, emoji) {
    try {
        const key = msg?.key
        if (!key || typeof conn?.sendMessage !== 'function') return false
        const res = await conn.sendMessage(key.remoteJid || from, { react: { text: emoji, key } })
        trackMiniBotSentMessage(res)
        return true
    } catch {
        return false
    }
}

// ¿La respuesta del mini-bot indica error, uso inválido o subcomando desconocido?
export function isMiniBotErrorReply(text) {
    const t = String(text || '').trim()
    if (!t) return false
    if (/^(❌|⚠️|❓)/.test(t)) return true
    if (/^>/.test(t) && /(inválid|Usa \*|Escribe |demasiado|No hay|No se encontr|no está conectado|No existe|no existe|fuera|no permitid)/i.test(t)) return true
    if (/Fallaron \d+/.test(t)) return true
    return false
}

export async function runMiniCommand(ctx, parsed) {
    const react = (emoji) => reactToMessage(ctx?.conn, ctx?.from, ctx?.msg, emoji)
    await react('🕓')
    let sawError = false
    const origReply = ctx.reply
    const reply = async (text) => {
        if (isMiniBotErrorReply(text)) sawError = true
        return origReply(text)
    }
    try {
        const result = await runMiniCommandCore({ ...ctx, reply }, parsed)
        await react(sawError ? '❌' : '✅')
        return result
    } catch (e) {
        await react('❌')
        throw e
    }
}

async function runMiniCommandCore(ctx, parsed) {
    const { conn, from, reply, prefix } = ctx
    const s = getMiniState()
    const p = prefix
    const { sub, args } = parsed
    if (!sub || ['menu', 'help', 'ayuda'].includes(sub)) return reply(miniMenuText(p))

    switch (sub) {
        case 'estado': case 'status': case 'salud': {
            const main = global.mainConn
            return reply([
                '˚.⋆ֹ　 ꒰  `𝐄𝐒𝐓𝐀𝐃𝐎 𝐃𝐄𝐋 𝐁𝐎𝐓` ꒱',
                '',
                '*🤖 Bot principal:* ' + (main?.user ? '🟢 Conectado (' + botNumber(main) + ')' : '🔴 Desconectado'),
                '*⏱️ Uptime:* ' + fmtDuration(process.uptime() * 1000),
                '*💾 RAM proceso:* ' + fmtBytes(process.memoryUsage().rss),
                '*🧩 Subbots activos:* ' + activeSubbots().length,
                '*👥 Grupos registrados:* ' + groupEntries().length,
                '*⚙️ Modo:* ' + modeLabel(s),
                '*🌙 Ausente:* ' + awaySummaryLabel(s)
            ].join('\n'))
        }

        case 'stats': case 'estadisticas': case 'estadísticas': {
            const users = Object.keys(global.db.data.users || {}).length
            const groups = groupEntries()
            const chats = global.db.data.chats || {}
            const cmds = Object.values(global.db.data.users || {}).reduce((a, u) => a + (Number(u?.totalCommands) || 0), 0)
            return reply([
                '˚.⋆ֹ　 ꒰  `𝐄𝐒𝐓𝐀𝐃𝐈𝐒𝐓𝐈𝐂𝐀𝐒 𝐃𝐄𝐋 𝐁𝐎𝐓` ꒱',
                '',
                '*👥 Grupos:* ' + groups.length,
                '┃ Welcome activo: ' + groups.filter(g => chats[g]?.welcome).length,
                '┃ Bye activo: ' + groups.filter(g => chats[g]?.bye).length,
                '┃ Con bot primario: ' + groups.filter(g => chats[g]?.primaryBot).length,
                '*👤 Usuarios registrados:* ' + users,
                '*📈 Comandos ejecutados:* ' + cmds,
                '*🤖 Subbots:* ' + activeSubbots().length + ' activos / ' + (global.conns || []).length + ' en memoria',
                '*📦 Comandos cargados:* ' + mainBotCommands().length,
                '*⚙️ Modo:* ' + modeLabel(s),
                '*🌙 Ausente:* ' + awaySummaryLabel(s),
                '*⏱️ Uptime:* ' + fmtDuration(process.uptime() * 1000),
                '*💾 RAM:* ' + fmtBytes(process.memoryUsage().rss)
            ].join('\n'))
        }

        case 'metricas': case 'métricas': case 'servidor': case 'server':
            return reply(await serverMetricsText())

        case 'comandos': case 'commands': {
            const list = mainBotCommands()
            if (!list.length) return reply('> `No se encontraron comandos cargados.`')
            return reply('📋 *Comandos del bot principal (' + list.length + '):*\n\n' + list.map(c => '┃ ✐ ' + p + c).join('\n'))
        }

        case 'pausar': case 'pausa': case 'pause': {
            if (s.paused) return reply('⏸️ El bot ya estaba *pausado*.')
            s.paused = true; saveDb()
            return reply('⏸️ *Bot pausado.*\n> Solo tú (owner) puedes usar el bot. Usa *' + p + 'mb reanudar* para volver.')
        }
        case 'reanudar': case 'resume': case 'despausar': {
            if (!s.paused) return reply('▶️ El bot no estaba pausado.')
            s.paused = false; saveDb()
            return reply('▶️ *Bot reanudado.* Todos pueden usarlo de nuevo.')
        }
        case 'on': case 'off': {
            const scope = awayScopeFromToken(args[0])
            if (!scope || args.length !== 1) return reply('❓ Subcomando desconocido: `' + sub + '`\n> Usa *' + p + 'mb ausencia on/off privado* o *' + p + 'mb ausencia on/off grupos*.')
            return reply(applyAwayScopeToggle(s, { scope, onoff: sub === 'on' }, p))
        }

        case 'privado': case 'private': case 'self': {
            // Nunca activa el modo solo-owners del bot principal (eso es '.mb modo privado')
            if (args.length === 1 && ['on', 'off', 'activar', 'desactivar', 'si', 'sí', 'no', '1', '0'].includes(String(args[0]).toLowerCase())) {
                return reply(applyAwayScopeToggle(s, { scope: 'private', onoff: parseOnOff(args[0]) }, p))
            }
            return reply([
                '🔒 *Modo solo-owners del bot principal:* usa *' + p + 'mb modo privado* (y *' + p + 'mb modo publico* para volver a público).',
                '💬 *Ausencia en privados:* usa *' + p + 'mb privado on* / *' + p + 'mb privado off* (o *' + p + 'mb ausencia on/off privado*).'
            ].join('\n'))
        }
        case 'publico': case 'público': case 'public': {
            s.onlyOwner = false; saveDb()
            return reply('🌐 *Modo público activado.* Todos pueden usar el bot.')
        }
        case 'modo': {
            const v = (args[0] || '').toLowerCase()
            if (['privado', 'private', 'self'].includes(v)) { s.onlyOwner = true; saveDb(); return reply('🔒 *Modo privado activado.*') }
            if (['publico', 'público', 'public'].includes(v)) { s.onlyOwner = false; saveDb(); return reply('🌐 *Modo público activado.*') }
            return reply('*⚙️ Modo actual:* ' + modeLabel(s) + '\n\n> ' + p + 'mb modo privado | ' + p + 'mb modo publico')
        }

        case 'ausente': case 'ausencia': case 'afk': case 'away': {
            const v = (args[0] || '').toLowerCase()
            const scopeToggle = parseAwayScopeToggle(v, args[1])
            if (scopeToggle) return reply(applyAwayScopeToggle(s, scopeToggle, p))
            if (!v) {
                return reply(awayStatusText(s, p))
            }
            if (['msg', 'mensaje', 'texto'].includes(v)) {
                const t = tailAfter(parsed, 3) ?? args.slice(1).join(' ').trim()
                if (!t) {
                    s.away.message = DEFAULT_AWAY_MESSAGE; saveDb()
                    return reply('💬 Mensaje de ausencia restablecido al predeterminado:\n\n' + s.away.message)
                }
                if (t.length > 1000) return reply('> `El mensaje es demasiado largo (máx. 1000 caracteres).`')
                s.away.message = t; saveDb()
                return reply('💬 *Mensaje de ausencia actualizado:*\n\n' + t)
            }
            if (['ia', 'ai'].includes(v)) {
                const onoff = parseOnOff(args[1])
                if (onoff === null) return reply('> Usa *' + p + 'mb ausente ia on* o *' + p + 'mb ausente ia off*')
                s.away.aiEnabled = onoff; saveDb()
                const prov = getXaiApiKey() ? 'Grok (respaldo Gemini)' : 'Gemini (configura XAI_API_KEY para Grok)'
                return reply(onoff
                    ? '🤖 *IA de ausencia activada.* Proveedor: *' + prov + '*.'
                    : '💬 *IA de ausencia desactivada.* Se usará el mensaje fijo.')
            }
            if (['prompt', 'personalidad', 'instrucciones'].includes(v)) {
                const t = tailAfter(parsed, 3) ?? args.slice(1).join(' ').trim()
                if (!t) {
                    s.away.aiPrompt = DEFAULT_AWAY_PROMPT; saveDb()
                    return reply('🧠 *Prompt de IA restablecido al predeterminado:*\n\n' + s.away.aiPrompt)
                }
                if (t.length > 2000) return reply('> `El prompt es demasiado largo (máx. 2000 caracteres).`')
                s.away.aiPrompt = t; saveDb()
                return reply('🧠 *Prompt de IA actualizado:*\n\n' + t)
            }
            if (['modelo', 'model'].includes(v)) {
                const m = args.slice(1).join(' ').trim()
                if (!m) {
                    s.away.aiModel = DEFAULT_XAI_MODEL; saveDb()
                    return reply('🧠 Modelo xAI restablecido a `' + s.away.aiModel + '`.')
                }
                if (m.length > 80) return reply('> `Nombre de modelo demasiado largo.`')
                s.away.aiModel = m; saveDb()
                return reply('🧠 *Modelo xAI actualizado:* `' + m + '`')
            }
            if (['auto', 'automatico', 'automático'].includes(v)) {
                return reply('ℹ️ La ausencia automática fue eliminada. Ahora el modo ausente es solo manual: *' + p + 'mb ausente on* para activarlo y *' + p + 'mb ausente off* para desactivarlo.')
            }
            if (['grupo', 'group', 'aviso'].includes(v) && args[1] && parseOnOff(args[1]) !== null) {
                return reply(applyAwayScopeToggle(s, { scope: 'groups', onoff: parseOnOff(args[1]) }, p))
            }
            const onoff = parseOnOff(v)
            if (onoff === null) return reply('> Usa *' + p + 'mb ausente on/off*, *ia*, *prompt*, *modelo* o *msg*.')
            s.away.enabled = onoff
            saveDb()
            return reply(onoff
                ? [
                    '🌙 *Modo ausente activado* (manual).',
                    '> Se queda activo hasta que uses *' + p + 'mb ausente off*.',
                    '',
                    '*🤖 IA:* ' + (s.away.aiEnabled ? '🟢 Activada (' + activeAiProvider(s) + ')' : '🔴 Desactivada (mensaje fijo)'),
                    '*💬 Privados:* ' + (s.away.replyPrivate ? '🟢' : '🔴'),
                    '*👥 Grupos (menciones/respuestas):* ' + (s.away.replyGroups ? '🟢' : '🔴')
                ].join('\n')
                : '☀️ *Modo ausente desactivado.*')
        }

        case 'subbots': case 'sockets': {
            const subs = activeSubbots()
            const action = (args[0] || '').toLowerCase()
            if (['off', 'desconectar', 'apagar'].includes(action)) {
                const which = (args[1] || '').toLowerCase()
                if (!subs.length) return reply('🌱 No hay subbots activos.')
                if (!which) return reply('> Usa *' + p + 'mb subbots off <nº>* o *' + p + 'mb subbots off todos*')
                let targets = []
                if (['todos', 'all'].includes(which)) targets = subs
                else {
                    const i = Number(which)
                    if (!Number.isInteger(i) || i < 1 || i > subs.length) return reply('> `Número de subbot inválido.`')
                    targets = [subs[i - 1]]
                }
                const done = []
                for (const c of targets) {
                    done.push(botNumber(c))
                    try { c.end?.(new Error('Desconectado desde mini-bot')) } catch {}
                    try { c.ws?.close?.() } catch {}
                    c.isConnected = false
                }
                global.conns = (global.conns || []).filter(c => !targets.includes(c))
                return reply('🔌 *Subbot(s) desconectado(s):*\n' + done.map(n => '┃ wa.me/' + n).join('\n') + '\n\n> _Si su sesión sigue guardada, podrían reconectarse al reiniciar el bot principal._')
            }
            if (!subs.length) return reply('🌱 *No hay* `SUB-BOTS` *activos en este momento.*')
            return reply('🤖 *Subbots activos (' + subs.length + '):*\n\n' + subs.map((c, i) =>
                '*[ ' + (i + 1) + ' ]* wa.me/' + botNumber(c) + '\n┃ Prefijo: ' + (c.prefix || '#') + '\n┃ Activo: ' + (c.uptime ? fmtDuration(Date.now() - c.uptime) : 'En línea')
            ).join('\n') + '\n\n> ' + p + 'mb subbots off <nº|todos>')
        }

        case 'grupos': case 'groups': {
            if (args.length === 1 && ['on', 'off', 'activar', 'desactivar'].includes(String(args[0]).toLowerCase())) {
                return reply(applyAwayScopeToggle(s, { scope: 'groups', onoff: parseOnOff(args[0]) }, p))
            }
            if (isAllToken(args[0])) {
                return broadcastNotice(reply, tailAfter(parsed, 3) ?? args.slice(1).join(' ').trim(), p)
            }
            const groupList = await fetchLiveGroups()
            const groups = groupList.map(x => x.id)
            if (!groups.length) return reply('> `No hay grupos todavía.`')
            const chats = global.db.data.chats
            const lines = []
            for (let i = 0; i < Math.min(groups.length, 60); i++) {
                const g = groups[i]
                const c = chats[g] || {}
                lines.push('*[ ' + (i + 1) + ' ]* ' + (groupList[i].subject || await groupName(conn, g)) + '\n┃ ' + g + '\n┃ Welcome: ' + (c.welcome ? '🟢' : '🔴') + ' · Bye: ' + (c.bye ? '🟢' : '🔴') + ' · Primario: ' + (c.primaryBot ? String(c.primaryBot).split('@')[0] : '—'))
            }
            const more = groups.length > 60 ? '\n… y ' + (groups.length - 60) + ' más' : ''
            return reply('👥 *Grupos (' + groups.length + '):*\n\n' + lines.join('\n') + more + '\n\n> ' + p + 'mb grupo <nº> welcome|bye|primary on/off\n> ' + p + 'mb aviso <nº|all|jid@g.us> <texto>' + '\n> ' + p + 'mb grupos all <texto>')
        }

        case 'grupo': case 'group': {
            const groupList = await fetchLiveGroups()
            const groups = groupList.map(x => x.id)
            const i = Number(args[0])
            const opt = (args[1] || '').toLowerCase()
            if (!Number.isInteger(i) || i < 1 || i > groups.length) return reply('> `Número de grupo inválido.` Usa *' + p + 'mb grupos* para ver la lista.')
            const g = groups[i - 1]
            const chat = ensureChat(g)
            const val = parseOnOff(args[2])
            if (opt === 'welcome' || opt === 'bye') {
                if (val === null) return reply(opt + ' en grupo ' + i + ': ' + (chat[opt] ? '🟢' : '🔴') + '\n> ' + p + 'mb grupo ' + i + ' ' + opt + ' on/off')
                chat[opt] = val; saveDb()
                return reply('✅ *' + opt + '* ' + (val ? 'activado 🟢' : 'desactivado 🔴') + ' en el grupo *[ ' + i + ' ]* ' + (groupList[i - 1].subject || await groupName(conn, g)))
            }
            if (['primary', 'primario', 'principal'].includes(opt)) {
                if (val === null) return reply('Primario en grupo ' + i + ': ' + (chat.primaryBot || '—') + '\n> ' + p + 'mb grupo ' + i + ' primary on/off')
                if (!val) {
                    delete chat.primaryBot; saveDb()
                    return reply('✅ Bot primario eliminado en el grupo *[ ' + i + ' ]*. Todos los bots vuelven a responder.')
                }
                const main = global.mainConn
                const canonical = normalizeJid(main?.user?.id || '')
                if (!canonical) return reply('> `El bot principal no está conectado.`')
                chat.primaryBot = canonical; saveDb()
                return reply('✅ Bot principal (' + canonical.split('@')[0] + ') establecido como primario en el grupo *[ ' + i + ' ]*.')
            }
            return reply('> Usa *' + p + 'mb grupo <nº> welcome|bye|primary on/off*')
        }

        case 'aviso': case 'anuncio': {
            if (isAllToken(args[0])) {
                return broadcastNotice(reply, tailAfter(parsed, 3) ?? args.slice(1).join(' ').trim(), p)
            }
            const groupList = await fetchLiveGroups()
            const groups = groupList.map(x => x.id)
            const target = String(args[0] || '')
            const text = tailAfter(parsed, 3) ?? args.slice(1).join(' ').trim()
            let g = null
            let label = ''
            if (/^[0-9-]+@g\.us$/i.test(target)) {
                g = target
                label = await groupName(conn, g)
            } else {
                const i = Number(target)
                if (!Number.isInteger(i) || i < 1 || i > groups.length) return reply('> `Número de grupo inválido.` Usa *' + p + 'mb grupos* para ver la lista, *' + p + 'mb aviso all <texto>* para todos o pega el ID del grupo (xxxx@g.us).')
                g = groups[i - 1]
                label = '*[ ' + i + ' ]* ' + (groupList[i - 1].subject || await groupName(conn, g))
            }
            if (!text) return reply('> Escribe el aviso: *' + p + 'mb aviso ' + target + ' <texto>*')
            const sender = global.mainConn?.user ? global.mainConn : conn
            try {
                await sender.sendMessage(g, { text: '📢 *AVISO DEL OWNER*\n\n' + text })
                return reply('✅ Aviso enviado al grupo ' + label)
            } catch (e) {
                const info = groupList.find(x => x.id === g) || { id: g, subject: (label && !label.startsWith('*[') ? label : ''), announce: false, participants: null }
                const reason = await sendFailureReason(sender, info, e)
                return reply('❌ No pude enviar el aviso a *' + groupLabel(info) + '*: ' + reason)
            }
        }

        case 'carpetas': case 'archivos': case 'ls': case 'explorar':
            return reply(listDirectory(PROJECT_ROOT, args.join(' ')))

        case 'conectar': case 'vincular': {
            const mod = await import('./minibot-session.js')
            // Solo vinculación por código de número (sin QR)
            let phone = String(args.join('')).replace(/\D/g, '')
            if (!phone) phone = await defaultOwnerNumber(conn, ctx)
            const res = await mod.startPersonalPairing({ phone, notifyConn: conn, notifyJid: from })
            if (res.message) return reply(res.message)
            return reply('🔗 Generando código de vinculación para *' + phone + '*...')
        }

        case 'sesion': case 'sesión': case 'session': {
            const mod = await import('./minibot-session.js')
            return reply(mod.personalSessionStatusText())
        }

        case 'desconectar': case 'desvincular': {
            const mod = await import('./minibot-session.js')
            const had = await mod.disconnectPersonalSession()
            return reply(had
                ? '🔌 *WhatsApp personal desvinculado.*\n> Se cerró la sesión y se borró su carpeta; no se reconectará hasta que uses *' + p + 'mb conectar*.'
                : '⚪ No había ninguna sesión de WhatsApp personal vinculada.')
        }

        case 'reiniciar': case 'reinicio': case 'restart':
            return doRestart(reply, from)

        case 'apagar': case 'shutdown': case 'stop': {
            if ((args[0] || '').toLowerCase() !== 'confirmar') {
                return reply('⚠️ *¿Seguro que quieres apagar el bot principal?*\n> Envía *' + p + 'mb apagar confirmar* para confirmar.')
            }
            return doShutdown(reply)
        }

        case 'actualizaciones': case 'buscarupdate':
            return checkUpdates(reply)

        case 'actualizar': case 'update': case 'up':
            return doUpdate(reply, from)

        default:
            return reply('❓ Subcomando desconocido: `' + sub + '`\n> Usa *' + p + 'mb* para ver el menú.')
    }
}

// ------------------------------------------------------------
// Hook principal llamado desde index.js (global.processMessage)
// Devuelve true si el mensaje fue manejado por el mini-bot.
// ------------------------------------------------------------
export async function handleOwnerMiniBot({ conn, msg, from, isGroup, customPrefix }) {
    try {
        if (isGroup) return false
        if (conn?.isSocket) return false // solo en el bot principal
        const body = extractBody(msg)
        const prefixes = prefixesFor(conn, customPrefix)
        const parsed = parseMiniCommand(body, prefixes)
        if (!parsed) return false
        const det = await detectOwnerPrivateChat(conn, msg)
        if (!det.ok) return false

        const reply = async (text) => {
            if (!text) return
            return conn.sendMessage(from, { text: String(text) }, { quoted: msg })
        }
        try {
            await runMiniCommand({ conn, from, reply, prefix: parsed.prefix, msg }, parsed)
        } catch (e) {
            console.error('Error en mini-bot:', e)
            await reply('❌ Error en el mini-bot: ' + (e?.message || e))
        }
        return true
    } catch (e) {
        console.error('Error en mini-bot (detección):', e)
        return false
    }
}

// ------------------------------------------------------------
// Pausa / modo privado global (persistido). El owner nunca queda bloqueado.
// ------------------------------------------------------------
export function isBlockedByMiniBotMode(isOwner) {
    if (isOwner) return false
    const s = getMiniState()
    return !!(s.paused || s.onlyOwner)
}

// ------------------------------------------------------------
// Auto-respuesta de ausencia en privados
// ------------------------------------------------------------
const awayCooldown = global.__miniBotAwayCooldown instanceof Map ? global.__miniBotAwayCooldown : (global.__miniBotAwayCooldown = new Map())
export function resetAwayCooldown() { awayCooldown.clear() }
export function setAwayCooldownEntry(key, t) { awayCooldown.set(key, t) }

const NON_CONTENT_TYPES = new Set(['protocolMessage', 'reactionMessage', 'senderKeyDistributionMessage', 'messageContextInfo', 'pollUpdateMessage', 'encReactionMessage'])

export async function handleAwayAutoReply({ conn, msg, from, isGroup }) {
    try {
        const s = getMiniState()
        if (!s.away.enabled) return false
        if (isGroup) return false
        if (conn?.isSocket) return false // solo el bot principal
        const key = msg?.key || {}
        if (!from || from.endsWith('@g.us') || from === 'status@broadcast' || from.endsWith('@broadcast') || from.endsWith('@newsletter')) return false
        if (key.fromMe) return false // mensajes propios / chat con uno mismo
        const m = msg?.message
        if (!m) return false
        const types = Object.keys(m).filter(t => !NON_CONTENT_TYPES.has(t))
        if (!types.length) return false

        const chatIds = await collectIds(conn, [from, key.remoteJidAlt])
        if (idsMatchOwner(chatIds)) return false // el owner nunca recibe auto-respuesta
        const selfIds = await collectIds(conn, [...botSelfIds(conn)])
        if (sameIdentity(chatIds, selfIds)) return false
        for (const c of [global.mainConn, ...(global.conns || [])]) {
            if (c?.user && sameIdentity(chatIds, botSelfIds(c))) return false
        }

        const cooldownKey = [...chatIds].find(id => id.endsWith('@s.whatsapp.net')) || [...chatIds][0] || from
        const now = Date.now()
        const last = awayCooldown.get(cooldownKey) || 0
        if (now - last < AWAY_COOLDOWN_MS) return false
        awayCooldown.set(cooldownKey, now)
        if (awayCooldown.size > 5000) {
            for (const [k, t] of awayCooldown) if (now - t > AWAY_COOLDOWN_MS) awayCooldown.delete(k)
        }
        await conn.sendMessage(from, { text: s.away.message }, { quoted: msg })
        return true
    } catch (e) {
        console.error('Error en auto-respuesta de ausencia:', e)
        return false
    }
}

// ------------------------------------------------------------
// Respuestas IA para modo ausente (xAI Grok -> Gemini -> fijo)
// ------------------------------------------------------------
const awayInFlight = new Set()
const awayStaticSent = new Map()
const awayChatHistory = new Map() // chatKey -> { at, msgs: [{ role, content }] }
const MAX_AWAY_HISTORY_MSGS = 8
export const AWAY_HISTORY_TTL_MS = 30 * 60 * 1000 // el contexto expira tras 30 min sin actividad
export const AWAY_STATIC_COOLDOWN_MS = 8 * 60 * 1000 // si se usó el mensaje fijo, no repetirlo antes de 8 min

export function resetAwayHistory() {
    awayChatHistory.clear()
}

export function extractXaiText(data) {
    if (!data || typeof data !== 'object') return ''
    if (typeof data.output_text === 'string' && data.output_text.trim()) {
        return data.output_text.trim()
    }
    if (Array.isArray(data.output)) {
        const parts = []
        for (const item of data.output) {
            if (!item || typeof item !== 'object') continue
            if (typeof item.text === 'string' && item.text.trim()) parts.push(item.text.trim())
            if (Array.isArray(item.content)) {
                for (const c of item.content) {
                    if (typeof c?.text === 'string' && c.text.trim()) parts.push(c.text.trim())
                }
            }
        }
        if (parts.length) return parts.join('\n').trim()
    }
    if (typeof data.choices?.[0]?.message?.content === 'string' && data.choices[0].message.content.trim()) {
        return data.choices[0].message.content.trim()
    }
    return ''
}

async function fetchJsonWithTimeout(url, options = {}) {
    const ctrl = new AbortController()
    const timeout = Number.isFinite(runtime.aiTimeoutMs) ? runtime.aiTimeoutMs : 25000
    const timer = setTimeout(() => ctrl.abort(), timeout)
    try {
        const f = runtime.fetch === fetch ? globalThis.fetch : runtime.fetch
        const res = await f(url, { ...options, signal: ctrl.signal })
        if (!res || !res.ok) throw new Error('HTTP ' + (res?.status || 'error'))
        return await res.json()
    } finally {
        clearTimeout(timer)
    }
}

async function callXaiResponses({ apiKey, model, systemPrompt, history, userText }) {
    const input = [
        { role: 'system', content: systemPrompt },
        ...history,
        { role: 'user', content: userText }
    ]
    const data = await fetchJsonWithTimeout('https://api.x.ai/v1/responses', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + apiKey
        },
        body: JSON.stringify({ model, input })
    })
    const text = extractXaiText(data)
    if (!text) throw new Error('Respuesta vacía de xAI')
    return text
}

function asText(v) {
    return typeof v === 'string' ? v.trim() : ''
}

export function extractGeminiText(data) {
    if (typeof data === 'string') {
        const t = data.trim()
        if (!t) return ''
        try { return extractGeminiText(JSON.parse(t)) } catch { return t.startsWith('<') ? '' : t }
    }
    if (!data || typeof data !== 'object') return ''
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

export function extractChatGptText(data) {
    if (typeof data === 'string') {
        const t = data.trim()
        if (!t || t.startsWith('<')) return ''
        try { return extractChatGptText(JSON.parse(t)) } catch { return t }
    }
    if (!data || typeof data !== 'object') return ''
    if (data.status === false) return ''
    const r = data.result
    const candidates = [
        typeof r === 'string' ? r : '',
        r?.response, r?.message, r?.text, r?.answer,
        data.response, data.message, data.answer,
        data.choices?.[0]?.message?.content
    ]
    for (const c of candidates) {
        const t = asText(c)
        if (t) return t
    }
    return ''
}

function buildAwayPromptLines({ systemPrompt, history, userText }) {
    const lines = [
        'Instrucciones: ' + systemPrompt,
        'Responde solo con el mensaje para enviar por WhatsApp, sin prefijos ni explicaciones.'
    ]
    if (history.length) {
        lines.push('Contexto reciente:')
        for (const h of history) {
            lines.push((h.role === 'assistant' ? 'Asistente: ' : 'Contacto: ') + h.content)
        }
    }
    lines.push('Mensaje nuevo: ' + userText)
    return lines
}

// Descarga JSON con fetch y, si fetch falla (red/timeout/parseo), reintenta con axios (el mismo cliente que usa .ia)
async function getJsonWithFallbackTransport(url) {
    // Si las pruebas inyectan otro fetch, usarlo directamente (sin salir a la red real)
    // Solo un fetch simulado inyectado por pruebas reemplaza a axios; el fetch global usa axios primero
    if (runtime.fetch !== defaultFetch && runtime.fetch !== fetch) return fetchJsonWithTimeout(url, { method: 'GET', headers: { 'Accept': 'application/json' } })
    const timeout = Number.isFinite(runtime.aiTimeoutMs) ? runtime.aiTimeoutMs : 25000
    // axios primero: es el mismo cliente que usa el comando oficial .ia
    try {
        const { default: axios } = await import('axios')
        const { data } = await axios.get(url, { timeout, headers: { 'Accept': 'application/json' } })
        return data
    } catch (e1) {
        try {
            return await fetchJsonWithTimeout(url, { method: 'GET', headers: { 'Accept': 'application/json' } })
        } catch (e2) {
            throw new Error('axios: ' + (e1?.message || e1) + ' / fetch: ' + (e2?.message || e2))
        }
    }
}

const sleepMs = (ms) => new Promise(r => setTimeout(r, ms))

async function callGeminiFallback({ systemPrompt, history, userText }) {
    const url = 'https://api.stephany.shop/ai/gemini?q=' + encodeURIComponent(buildAwayPromptLines({ systemPrompt, history, userText }).join('\n'))
    let lastErr = null
    for (let attempt = 1; attempt <= 2; attempt++) {
        try {
            const data = await getJsonWithFallbackTransport(url)
            const text = extractGeminiText(data)
            if (text) return text
            lastErr = new Error('Respuesta vacía o con formato desconocido de Gemini')
        } catch (e) {
            lastErr = e
        }
        if (attempt < 2) await sleepMs(Number.isFinite(runtime.aiRetryDelayMs) ? runtime.aiRetryDelayMs : 800)
    }
    throw lastErr || new Error('Gemini falló')
}

// Respaldo adicional: endpoint ChatGPT que ya usa el bot oficial (.gpt)
async function callChatGptFallback({ systemPrompt, history, userText }) {
    const key = String(global.apikey || 'KeyCore')
    const prompt = buildAwayPromptLines({ systemPrompt, history, userText }).join('\n')
    const url = 'https://api.brayanofc.shop/ai/chatgpt?text=' + encodeURIComponent(prompt) + '&key=' + encodeURIComponent(key)
    const data = await getJsonWithFallbackTransport(url)
    const text = extractChatGptText(data)
    if (!text) throw new Error('Respuesta vacía de ChatGPT')
    return text
}

function getAwayHistory(chatKey) {
    const entry = awayChatHistory.get(chatKey)
    if (!entry) return []
    if (Date.now() - entry.at > AWAY_HISTORY_TTL_MS) {
        awayChatHistory.delete(chatKey)
        return []
    }
    return entry.msgs
}

function pushAwayHistory(chatKey, userText, assistantText) {
    const list = getAwayHistory(chatKey).slice()
    list.push({ role: 'user', content: userText })
    list.push({ role: 'assistant', content: assistantText })
    while (list.length > MAX_AWAY_HISTORY_MSGS) list.shift()
    awayChatHistory.set(chatKey, { at: Date.now(), msgs: list })
    if (awayChatHistory.size > 500) {
        const first = awayChatHistory.keys().next().value
        if (first) awayChatHistory.delete(first)
    }
}

export async function generateAwayReply({ s = getMiniState(), chatKey, userText, senderName = '', isGroup = false }) {
    if (!s.away.aiEnabled) return { text: s.away.message, provider: 'fixed' }
    const systemPrompt = s.away.aiPrompt || DEFAULT_AWAY_PROMPT
    const model = process.env.XAI_MODEL || s.away.aiModel || DEFAULT_XAI_MODEL
    const who = senderName ? senderName : 'un contacto'
    const cleanText = String(userText || '').trim() || '(envió un archivo o mensaje sin texto)'
    const contextualUser = isGroup
        ? '[Grupo - ' + who + ' mencionó o respondió a Leo]: ' + cleanText
        : '[Chat privado de ' + who + ']: ' + cleanText
    const history = getAwayHistory(chatKey).slice(-MAX_AWAY_HISTORY_MSGS)

    const apiKey = getXaiApiKey()
    if (apiKey) {
        try {
            const text = await callXaiResponses({ apiKey, model, systemPrompt, history, userText: contextualUser })
            pushAwayHistory(chatKey, contextualUser, text)
            return { text, provider: 'xai' }
        } catch (e) {
            console.error('[MiniBot][Ausencia] xAI falló, probando Gemini:', e?.message || e)
        }
    }

    try {
        const text = await callGeminiFallback({ systemPrompt, history, userText: contextualUser })
        pushAwayHistory(chatKey, contextualUser, text)
        console.log('[MiniBot][Ausencia] respuesta IA generada con Gemini')
        return { text, provider: 'gemini' }
    } catch (e) {
        console.error('[MiniBot][Ausencia] Gemini falló, probando ChatGPT:', e?.message || e)
    }

    try {
        const text = await callChatGptFallback({ systemPrompt, history, userText: contextualUser })
        pushAwayHistory(chatKey, contextualUser, text)
        console.log('[MiniBot][Ausencia] respuesta IA generada con ChatGPT')
        return { text, provider: 'chatgpt' }
    } catch (e) {
        console.error('[MiniBot][Ausencia] ChatGPT falló, usando mensaje fijo:', e?.message || e)
    }

    return { text: s.away.message, provider: 'fixed' }
}

// Parte numérica/base de un JID, sin :device ni servidor (para comparar PN y LID por separado)
function jidUser(j) {
    const n = normalizeJid(typeof j === 'string' ? j : '')
    return n ? n.split('@')[0].split(':')[0] : ''
}

// IDs propios del WhatsApp personal (número + LID), aprendiendo el LID desde los participantes del grupo si hace falta
async function personalOwnerIds(conn, groupJid = '') {
    const ids = await collectIds(conn, [...botSelfIds(conn)])
    const phones = new Set([...ids].filter(i => i.endsWith('@s.whatsapp.net')).map(jidUser).filter(Boolean))
    const lids = new Set([...ids].filter(i => i.endsWith('@lid')).map(jidUser).filter(Boolean))
    if (groupJid && groupJid.endsWith('@g.us') && typeof conn?.groupMetadata === 'function') {
        try {
            const meta = await Promise.race([
                conn.groupMetadata(groupJid),
                new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 5000))
            ])
            for (const part of meta?.participants || []) {
                const cand = [part?.id, part?.jid, part?.lid, part?.phoneNumber].filter(x => typeof x === 'string').map(normalizeJid)
                const users = cand.map(jidUser)
                const hit = cand.some((c, i) => (c.endsWith('@s.whatsapp.net') && phones.has(users[i])) || (c.endsWith('@lid') && lids.has(users[i])))
                if (!hit) continue
                for (const c of cand) {
                    ids.add(c)
                    if (c.endsWith('@lid')) lids.add(jidUser(c))
                    if (c.endsWith('@s.whatsapp.net')) phones.add(jidUser(c))
                }
            }
        } catch {}
    }
    return { ids, phones, lids }
}

// ¿Alguno de estos JIDs (PN o LID, con o sin :device) es el propio WhatsApp personal?
function matchesPersonalOwner(jids, owner) {
    for (const raw of jids || []) {
        if (typeof raw !== 'string' || !raw) continue
        const n = normalizeJid(raw)
        if (owner.ids.has(n)) return true
        const u = jidUser(n)
        if (!u) continue
        if (n.endsWith('@lid') && owner.lids.has(u)) return true
        if (!n.endsWith('@lid') && owner.phones.has(u)) return true
    }
    return false
}

// ------------------------------------------------------------
// Auto-respuesta de ausencia en el WhatsApp personal del owner
// - Privados: responde a mensajes entrantes de otras personas
// - Grupos: responde SOLO si mencionan al owner o responden a un mensaje suyo
// ------------------------------------------------------------
export async function handlePersonalAwayAutoReply({ conn, msg, from }) {
    try {
        const s = getMiniState()
        if (!isAwayActive(s)) return false
        const key = msg?.key || {}
        if (!from || from === 'status@broadcast' || from.endsWith('@broadcast') || from.endsWith('@newsletter')) return false
        if (key.fromMe) return false
        if (isMiniBotSentMessage(key.id)) return false
        const m = unwrapMessageContent(msg?.message)
        if (!m || typeof m !== 'object') return false
        if (!Object.keys(m).some(t => !NON_CONTENT_TYPES.has(t))) return false

        const isGroup = from.endsWith('@g.us')
        if (!isGroup && !s.away.replyPrivate) return false
        if (isGroup && !s.away.replyGroups) return false
        const senderRaw = isGroup ? [key.participant, key.participantAlt] : [from, key.remoteJidAlt]
        const senderIds = await collectIds(conn, senderRaw)

        // Nunca responder al bot principal ni a subbots
        for (const c of [global.mainConn, ...(global.conns || [])]) {
            if (!c?.user) continue
            const ids = await collectIds(c, [...botSelfIds(c)])
            if (sameIdentity(senderIds, ids)) return false
        }

        const owner = await personalOwnerIds(conn, isGroup ? from : '')
        const ownerSelfIds = owner.ids
        const senderExpanded = new Set(senderIds)
        if (matchesPersonalOwner([...senderExpanded], owner) || sameIdentity(senderIds, ownerSelfIds)) {
            console.log('[MiniBot][Ausencia] omitido: el remitente es el propio WhatsApp personal')
            return false
        }

        const body = extractBody(msg)

        if (isGroup) {
            const ctxInfo = extractContextInfo(msg)
            const mentioned = Array.isArray(ctxInfo?.mentionedJid) ? ctxInfo.mentionedJid : []
            const mentionedExpanded = mentioned.length ? [...await collectIds(conn, mentioned)] : []
            let isMentioned = matchesPersonalOwner([...mentioned, ...mentionedExpanded], owner)
            if (!isMentioned && body) {
                for (const digits of [...owner.phones, ...owner.lids]) {
                    if (digits && body.includes('@' + digits)) {
                        isMentioned = true
                        break
                    }
                }
            }
            let isReplyToOwner = false
            const quotedBy = [ctxInfo?.participant, ctxInfo?.participantAlt].filter(Boolean)
            if (quotedBy.length) {
                const qpExpanded = [...await collectIds(conn, quotedBy)]
                isReplyToOwner = matchesPersonalOwner([...quotedBy, ...qpExpanded], owner)
            }
            if (!isMentioned && !isReplyToOwner) {
                if (mentioned.length || quotedBy.length) {
                    console.log('[MiniBot][Ausencia] grupo ' + from + ': mención/respuesta a otra persona, ignorado')
                }
                return false
            }
            console.log('[MiniBot][Ausencia] grupo ' + from + ': ' + (isMentioned ? 'mención' : 'respuesta') + ' al owner detectada')
        }

        const senderKey = [...senderIds].find(id => id.endsWith('@s.whatsapp.net')) || [...senderIds][0] || (isGroup ? (key.participant || from) : from)
        const cooldownKey = isGroup ? (from + ':' + senderKey) : senderKey
        const aiShortMs = Number.isFinite(runtime.aiCooldownMs) ? runtime.aiCooldownMs : AWAY_AI_COOLDOWN_MS
        const fixedMs = Number.isFinite(runtime.awayCooldownMs) ? runtime.awayCooldownMs : AWAY_COOLDOWN_MS
        const staticMs = Number.isFinite(runtime.staticCooldownMs) ? runtime.staticCooldownMs : AWAY_STATIC_COOLDOWN_MS
        const now = Date.now()
        const last = awayCooldown.get(cooldownKey) || 0
        // IA activa: intervalo corto anti-spam; IA apagada: cooldown largo del mensaje fijo
        if (now - last < (s.away.aiEnabled ? aiShortMs : fixedMs)) return false
        // Evitar respuestas simultáneas/duplicadas mientras la IA está generando
        if (awayInFlight.has(cooldownKey)) return false
        awayInFlight.add(cooldownKey)
        awayCooldown.set(cooldownKey, now)
        await reactToMessage(conn, from, msg, '🕓')
        if (awayCooldown.size > 5000) {
            for (const [k, t] of awayCooldown) if (now - t > AWAY_COOLDOWN_MS) awayCooldown.delete(k)
        }

        try {
            const { text: replyText, provider } = await generateAwayReply({
                s,
                chatKey: cooldownKey,
                userText: body,
                senderName: msg?.pushName || '',
                isGroup
            })
            if (provider === 'fixed' && s.away.aiEnabled) {
                // Todas las IA fallaron: no repetir el mismo mensaje fijo durante varios minutos
                const lastStatic = awayStaticSent.get(cooldownKey) || 0
                if (Date.now() - lastStatic < staticMs) {
                    await reactToMessage(conn, from, msg, '')
                    return false
                }
                awayStaticSent.set(cooldownKey, Date.now())
            }
            let sentRes
            try {
                sentRes = await conn.sendMessage(from, { text: replyText }, { quoted: msg })
            } catch (e) {
                await reactToMessage(conn, from, msg, '❌')
                throw e
            }
            trackMiniBotSentMessage(sentRes)
            await reactToMessage(conn, from, msg, '✅')
            // El intervalo corto cuenta desde que se envió la respuesta
            awayCooldown.set(cooldownKey, Date.now())
            return true
        } finally {
            awayInFlight.delete(cooldownKey)
        }
    } catch (e) {
        console.error('Error en auto-respuesta de ausencia (personal):', e)
        return false
    }
}
