/*
 # ------------√ ×------------
    # Mini-Bot System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Panel privado .mb del owner: avisos a grupos, modo ausente con IA, subbots, archivos y control del bot
 # ------------√ ×------------
*/

import fs from 'fs'
import os from 'os'
import path from 'path'
import { exec, execFile } from 'child_process'
import { promisify } from 'util'
import { fileURLToPath } from 'url'

const execPromise = promisify(exec)
const GIT_TIMEOUT_MS = 60000
const execFilePromise = promisify(execFile)

const __filename = fileURLToPath(import.meta.url)
export const PROJECT_ROOT = path.resolve(path.dirname(__filename), '..', '..')

export const DEFAULT_AWAY_MESSAGE = 'Hola, en este momento no me encuentro disponible. Te responderé en cuanto pueda.'
export const DEFAULT_AWAY_PROMPT = 'Eres el asistente personal de Leo en WhatsApp. Leo no está disponible en este momento. Responde por él de forma natural, amable, breve y en español (máximo 2-3 frases). Ayuda con lo que puedas si es algo sencillo o toma nota del recado para avisarle cuando regrese. No inventes datos privados ni compromisos por él.'
export const DEFAULT_XAI_MODEL = 'grok-4.7'
export const AWAY_COOLDOWN_MS = 12 * 60 * 1000
export const AWAY_AI_COOLDOWN_MS = 6 * 1000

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

export function isAwayActive(s = getMiniState()) {
    return Boolean(s.away.enabled)
}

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
        if (!chatIsBotSelf) return { ok: false }
        if (!idsMatchOwner(selfIds) && !idsMatchOwner(chatIds)) return { ok: false }
        return { ok: true, isSelfChat: true, chatIds }
    }

    if (chatIsBotSelf) return { ok: false }
    if (!idsMatchOwner(chatIds)) return { ok: false }
    return { ok: true, isSelfChat: false, chatIds }
}

function prefixesFor(conn, customPrefix) {
    if (customPrefix) return [customPrefix]
    if (conn?.isSocket) return [conn.prefix || '#']
    const p = global.prefix
    return Array.isArray(p) ? p : [p || '.']
}

const MESSAGE_WRAPPERS = ['ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension', 'documentWithCaptionMessage', 'editedMessage', 'groupMentionedMessage', 'botInvokeMessage', 'associatedChildMessage', 'lottieStickerMessage']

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
    const sub = (parts.shift() || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    return { prefix: p, head, sub, args: parts, text: parts.join(' '), body }
}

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

function tailAfter(parsed, tokensBeforeText) {
    if (typeof parsed?.body !== 'string') return null
    return rawTailText(parsed.body, tokensBeforeText)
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

const HIDDEN_ENTRIES = new Set(['node_modules', '.git'])

export function safeResolve(root, rel) {
    let base
    try { base = fs.realpathSync(root) } catch { return { ok: false, reason: 'No se pudo leer la raíz' } }
    let requested = String(rel || '.').trim() || '.'
    if (requested.includes('\0')) return { ok: false, reason: 'Ruta inválida' }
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

const NAV_SKIP_DIRS = new Set(['node_modules', '.git', '.cache', 'tmp', 'temp', 'sessions', 'Sessions', 'session', 'Sockets-Sessions', 'minibot-session', 'auth', 'creds', 'coverage'])
const navLists = new Map()
const navListMessages = new Map()

function navSensitive(name) {
    const n = String(name || '').toLowerCase()
    if (n.startsWith('.env')) return true
    if (n.includes('creds') || n.includes('session') || n.includes('auth')) return true
    if (n.endsWith('.key') || n.endsWith('.pem')) return true
    return false
}

function navBlockedRel(rel) {
    if (!rel || rel === '.') return false
    return rel.split(/[\\/]/).some(part => NAV_SKIP_DIRS.has(part) || navSensitive(part))
}

function navMime(file) {
    const ext = path.extname(file).toLowerCase()
    const map = {
        '.js': 'text/javascript', '.mjs': 'text/javascript', '.cjs': 'text/javascript', '.ts': 'text/plain',
        '.json': 'application/json', '.txt': 'text/plain', '.md': 'text/markdown', '.css': 'text/css',
        '.html': 'text/html', '.yml': 'text/yaml', '.yaml': 'text/yaml', '.svg': 'image/svg+xml',
        '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
        '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.pdf': 'application/pdf', '.zip': 'application/zip'
    }
    return map[ext] || 'application/octet-stream'
}

function navAllDirs(base) {
    const out = []
    const walk = (dir, rel) => {
        let entries = []
        try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return }
        entries.sort((a, b) => a.name.localeCompare(b.name))
        for (const e of entries) {
            if (!e.isDirectory() || e.isSymbolicLink()) continue
            if (NAV_SKIP_DIRS.has(e.name) || navSensitive(e.name) || e.name.startsWith('.')) continue
            const r = rel ? rel + '/' + e.name : e.name
            out.push(r)
            walk(path.join(dir, e.name), r)
        }
    }
    walk(base, '')
    return out
}

function navFindDirsByName(base, name) {
    const target = String(name || '').toLowerCase()
    return navAllDirs(base).filter(r => path.basename(r).toLowerCase() === target)
}

function navRemember(chat, items, kind, dir) {
    navLists.set(chat, { items, kind, dir, at: Date.now() })
}

function navTrackMessage(res, chat) {
    const id = res?.key?.id
    if (id) {
        navListMessages.set(id, chat)
        if (navListMessages.size > 300) navListMessages.delete(navListMessages.keys().next().value)
    }
}

function navHeader(title) {
    return '*┏━━━━❏*\n┃ 📂 *Carpeta:* ' + title + '\n*┗━━━━❏*\n\n'
}

function navAllText(dirs, p) {
    const lines = dirs.map((d, i) => '*[' + (i + 1) + ']* 📁 ' + d + '/')
    return navHeader('𝐂𝐀𝐑𝐏𝐄𝐓𝐀𝐒 𝐃𝐄𝐋 𝐁𝐎𝐓 (' + dirs.length + ')') + (lines.join('\n') || '(no hay carpetas)') +
        '\n\n> Para abrir una carpeta usa *' + p + 'mb carpeta <n°>* o *' + p + 'mb carpeta <nombre>*\n> También puedes responder a este mensaje con el número.'
}

function navFolderText(base, rel, p) {
    const abs = rel === '.' ? base : path.join(base, rel)
    const entries = fs.readdirSync(abs, { withFileTypes: true })
        .filter(e => !NAV_SKIP_DIRS.has(e.name) && !navSensitive(e.name) && e.name !== '.git')
    const dirs = entries.filter(e => e.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))
    const files = entries.filter(e => !e.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))
    const items = []
    const lines = []
    for (const d of dirs) {
        const r = rel === '.' ? d.name : rel + '/' + d.name
        items.push({ type: 'dir', rel: r })
        lines.push('*[' + items.length + ']* 📁 ' + d.name + '/')
    }
    for (const f of files) {
        const r = rel === '.' ? f.name : rel + '/' + f.name
        let size = ''
        try { size = ' (' + fmtBytes(fs.statSync(path.join(abs, f.name)).size) + ')' } catch {}
        items.push({ type: 'file', rel: r })
        lines.push('*[' + items.length + ']* 📄 ' + f.name + size)
    }
    let up = ''
    if (rel !== '.') up = '\n> Para volver a todas las carpetas usa *' + p + 'mb carpeta all*'
    const text = navHeader('𝐂𝐀𝐑𝐏𝐄𝐓𝐀: /' + (rel === '.' ? '' : rel)) + (lines.join('\n') || '(vacía)') +
        '\n\n> Elige con *' + p + 'mb carpeta <n°>* o responde a este mensaje con el número.\n> Si es un archivo te lo envío completo.' + up
    return { text, items }
}

async function navSendFile(ctx, real, rel) {
    const { conn, from, reply, msg } = ctx
    const st = fs.statSync(real)
    if (!st.isFile()) return reply('❌ Esa ruta no es un archivo.')
    if (st.size > 95 * 1024 * 1024) return reply('❌ El archivo es demasiado grande para enviarlo.')
    const buffer = fs.readFileSync(real)
    const fileName = path.basename(real)
    await conn.sendMessage(from, {
        document: buffer,
        fileName,
        mimetype: navMime(fileName),
        caption: '📄 */' + rel + '*\n┃ Tamaño: ' + fmtBytes(st.size) + '\n┃ Modificado: ' + st.mtime.toLocaleString('es-DO')
    }, { quoted: msg })
    return true
}

async function navOpenFolder(ctx, base, rel) {
    const { reply, prefix, from } = ctx
    const view = navFolderText(base, rel, prefix)
    navRemember(from, view.items, 'folder', rel)
    const res = await reply(view.text)
    navTrackMessage(res, from)
    return res
}

async function navShowAll(ctx, base) {
    const { reply, prefix, from } = ctx
    const dirs = navAllDirs(base)
    navRemember(from, dirs.map(d => ({ type: 'dir', rel: d })), 'all', '.')
    const res = await reply(navAllText(dirs, prefix))
    navTrackMessage(res, from)
    return res
}

async function navSelectNumber(ctx, n) {
    const { reply, prefix, from } = ctx
    const list = navLists.get(from)
    if (!list) return reply('❌ No hay una lista de carpetas activa.\n> Usa *' + prefix + 'mb carpeta all* primero.')
    if (!Number.isInteger(n) || n < 1 || n > list.items.length) return reply('❌ Número inválido. Elige un número entre *1* y *' + list.items.length + '*.')
    const item = list.items[n - 1]
    const r = safeResolve(PROJECT_ROOT, item.rel)
    if (!r.ok) return reply('❌ ' + r.reason + '.')
    if (navBlockedRel(r.rel)) return reply('❌ Esa ruta está protegida y no se puede mostrar.')
    if (item.type === 'dir') return navOpenFolder(ctx, r.base, r.rel)
    return navSendFile(ctx, r.real, r.rel)
}

async function navHandle(ctx, argRaw) {
    const { reply, prefix } = ctx
    const rootInfo = safeResolve(PROJECT_ROOT, '.')
    if (!rootInfo.ok) return reply('❌ ' + rootInfo.reason + '.')
    const base = rootInfo.base
    const arg = String(argRaw || '').trim()
    if (!arg || ['all', 'todo', 'todos', 'todas'].includes(arg.toLowerCase())) return navShowAll(ctx, base)

    const numMatch = arg.match(/^\[?(\d+)\]?$/)
    if (numMatch) return navSelectNumber(ctx, Number(numMatch[1]))

    let requested = arg.replace(/\\/g, '/')
    if (!path.isAbsolute(requested)) requested = requested.replace(/^\.\/+/, '').replace(/^\/+/, '').replace(/\/+$/, '')
    if (requested.split('/').includes('..')) return reply('❌ No puedes salir de la carpeta raíz del bot.')
    if (navBlockedRel(requested)) return reply('❌ Esa ruta está protegida y no se puede mostrar.')

    let r = safeResolve(base, requested)
    if (!r.ok && /no existe/i.test(r.reason) && !requested.includes('/')) {
        const matches = navFindDirsByName(base, requested)
        if (matches.length === 1) r = safeResolve(base, matches[0])
        else if (matches.length > 1) {
            return reply('❌ Hay varias carpetas llamadas *' + requested + '*:\n' + matches.map(m => '📁 ' + m).join('\n') + '\n> Escribe la ruta completa.')
        }
    }
    if (!r.ok) return reply('❌ ' + r.reason + '.')
    if (navBlockedRel(r.rel)) return reply('❌ Esa ruta está protegida y no se puede mostrar.')
    const st = fs.statSync(r.real)
    if (st.isDirectory()) return navOpenFolder(ctx, r.base, r.rel)
    return navSendFile(ctx, r.real, r.rel)
}

export async function handleFolderNumberReply({ conn, msg, from, body, prefix = '.', reply: replyOverride }) {
    try {
        const m = String(body || '').match(/^\s*\[?(\d+)\]?\s*$/)
        if (!m) return false
        const ci = extractContextInfo(msg)
        const quotedId = ci?.stanzaId
        if (!quotedId || !navListMessages.has(quotedId)) return false
        const reply = replyOverride || (async (text) => {
            if (!text) return
            const res = await conn.sendMessage(from, { text: String(text) }, { quoted: msg })
            trackMiniBotSentMessage(res)
            return res
        })
        await runMiniCommand({ conn, from, reply, prefix, msg }, { prefix, head: 'mb', sub: 'carpeta', args: [m[1]], text: m[1], body: '' , navNumber: Number(m[1]) })
        return true
    } catch (e) {
        console.error('[MiniBot] selección por número:', e)
        return false
    }
}

const MB_VO_MEDIA_TYPES = { imageMessage: 'image', videoMessage: 'video', ptvMessage: 'video', audioMessage: 'audio', stickerMessage: 'sticker', documentMessage: 'document' }
const MB_VO_KEYS = ['viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension']
const MB_VO_CONTAINERS = ['ephemeralMessage', 'documentWithCaptionMessage', 'deviceSentMessage', 'editedMessage', 'associatedChildMessage']

function mbVoUnwrap(rawMessage) {
    let cur = rawMessage?.__rvoRaw || rawMessage
    let isViewOnce = false
    let emptyViewOnce = false
    for (let depth = 0; cur && typeof cur === 'object' && depth < 10; depth++) {
        const voKey = Object.keys(cur).find(k => MB_VO_KEYS.includes(k))
        if (voKey && cur[voKey]?.message) {
            isViewOnce = true
            cur = cur[voKey].message
            continue
        }
        if (voKey) emptyViewOnce = true
        const wrapKey = Object.keys(cur).find(k => MB_VO_CONTAINERS.includes(k))
        if (wrapKey && cur[wrapKey]?.message) {
            cur = cur[wrapKey].message
            continue
        }
        break
    }
    if (!cur || typeof cur !== 'object') return { content: null, type: null, body: null, isViewOnce: isViewOnce || emptyViewOnce, hasKeys: false }
    const type = Object.keys(cur).find(k => k.endsWith('Message') && k !== 'senderKeyDistributionMessage' && k !== 'messageContextInfo') || null
    const body = type ? cur[type] : null
    if (body && typeof body === 'object' && body.viewOnce === true) isViewOnce = true
    const toBuf = (v) => global.rvoToBuffer ? global.rvoToBuffer(v) : (Buffer.isBuffer(v) ? v : v instanceof Uint8Array ? Buffer.from(v) : undefined)
    const hasKeys = Boolean(body && typeof body === 'object' && toBuf(body.mediaKey)?.length && (body.directPath || body.url))
    return { content: cur, type, body, isViewOnce: isViewOnce || emptyViewOnce, hasKeys }
}

function mbVoToBuffer(val) {
    if (typeof global.rvoToBuffer === 'function') return global.rvoToBuffer(val)
    if (!val) return undefined
    if (Buffer.isBuffer(val)) return val
    if (val instanceof Uint8Array) return Buffer.from(val)
    return undefined
}

function mbVoClean(mediaObj) {
    const clean = { ...mediaObj }
    for (const k of ['mediaKey', 'fileEncSha256', 'fileSha256']) {
        const b = mbVoToBuffer(mediaObj[k])
        if (b) clean[k] = b
    }
    return clean
}

async function mbVoDownloadOnce(conn, dl, cleanNode, hkdfType, targetProtoKey, msgKey) {
    if (typeof global.mbVerTestDownload === 'function') return global.mbVerTestDownload(cleanNode, hkdfType)
    try {
        const stream = await dl.downloadContentFromMessage(cleanNode, hkdfType)
        const chunks = []
        for await (const chunk of stream) chunks.push(chunk)
        const buf = Buffer.concat(chunks)
        if (buf.length > 0) return buf
    } catch (e) {
        console.error('[MB VER] downloadContentFromMessage falló:', e?.message || e)
    }
    const syntheticMsg = { key: msgKey || { remoteJid: 'status@broadcast', id: 'rvo', fromMe: false }, message: { [targetProtoKey]: cleanNode } }
    const buf = await dl.downloadMediaMessage(syntheticMsg, 'buffer', {}, { reuploadRequest: conn?.updateMediaMessage })
    if (Buffer.isBuffer(buf) && buf.length > 0) return buf
    throw new Error('Buffer vacío.')
}

async function mbVoDownload(conn, dl, mediaObj, msgType, msgKey) {
    const hkdfType = MB_VO_MEDIA_TYPES[msgType]
    if (!hkdfType) throw new Error('Tipo no soportado: ' + msgType)
    const targetProtoKey = msgType === 'ptvMessage' ? 'videoMessage' : msgType
    const cleanNode = mbVoClean(mediaObj)
    try {
        return await mbVoDownloadOnce(conn, dl, cleanNode, hkdfType, targetProtoKey, msgKey)
    } catch (firstErr) {
        if (typeof conn?.updateMediaMessage === 'function' && msgKey?.id) {
            try {
                const refreshed = await conn.updateMediaMessage({ key: msgKey, message: { [targetProtoKey]: cleanNode } })
                const refreshedBody = refreshed?.message?.[targetProtoKey]
                if (refreshedBody) return await mbVoDownloadOnce(conn, dl, mbVoClean(refreshedBody), hkdfType, targetProtoKey, msgKey)
            } catch {}
        }
        throw firstErr
    }
}

async function mbRevealViewOnce(ctx) {
    const { conn, from, reply, prefix, msg } = ctx
    const p = prefix || '.'
    const uso = '> _Responde a una foto, video o audio de una sola vez con_ *' + p + 'mb ver*\n> _Para archivos usa_ *' + p + 'mb ver <n°|ruta>*'
    try {
        global.attachViewOnceCapture?.(conn)
        const ci = extractContextInfo(msg)
        const quoted = ci?.quotedMessage
        if (!quoted) return reply('❌ *Responde a un mensaje de una sola vez.*\n\n' + uso)
        const quotedParsed = mbVoUnwrap(quoted)
        const stanzaId = ci?.stanzaId || ''
        const sources = []
        const seen = new Set()
        const pushSource = (label, msgObj, keyObj = null) => {
            if (!msgObj || typeof msgObj !== 'object') return
            const rawContainer = msgObj.message ? msgObj.message : msgObj
            const effectiveKey = keyObj || msgObj.key || null
            if (rawContainer?.__rvoRaw && !seen.has(rawContainer.__rvoRaw)) {
                seen.add(rawContainer.__rvoRaw)
                sources.push({ label: label + ':ProtoRaw', message: rawContainer.__rvoRaw, key: effectiveKey })
            }
            if (rawContainer && typeof rawContainer === 'object' && !seen.has(rawContainer)) {
                seen.add(rawContainer)
                sources.push({ label, message: rawContainer, key: effectiveKey })
            }
        }
        if (stanzaId) {
            const memCached = global.rvoMessageStore?.get(stanzaId)
            if (memCached) pushSource('RawUpsertStore', memCached.message, memCached.key)
        }
        const shaBuf = mbVoToBuffer(quotedParsed.body?.fileSha256)
        if (shaBuf?.length) {
            const byHash = global.rvoHashStore?.get(shaBuf.toString('hex'))
            if (byHash) pushSource('ProtoHashStore', byHash.message, byHash.key)
        }
        const thumbHash = typeof global.rvoThumbHash === 'function' ? global.rvoThumbHash(quotedParsed.body?.jpegThumbnail) : ''
        if (thumbHash) {
            const byThumb = global.rvoThumbStore?.get(thumbHash)
            if (byThumb) pushSource('ThumbHashStore', byThumb.message, byThumb.key)
        }
        const storedById = stanzaId ? global.rvoMessageStore?.get(stanzaId) : null
        const esViewOnce = quotedParsed.isViewOnce || !!storedById?.isViewOnce
        if (!esViewOnce) return reply('❌ *Ese mensaje no es una foto, video o audio de una sola vez.*\n\n' + uso)
        if (quotedParsed.type) {
            const recent = global.rvoRecentList || []
            for (let i = recent.length - 1; i >= 0; i--) {
                const rec = recent[i]
                if (rec.parsedType === quotedParsed.type && rec.hasKeys && rec.isViewOnce) {
                    if (!rec.key?.remoteJid || rec.key.remoteJid === from || rec.id === stanzaId) {
                        pushSource('RecentProtoBuffer', rec.message, rec.key)
                        break
                    }
                }
            }
        }
        pushSource('ContextQuoted', quoted, { remoteJid: from, id: stanzaId || msg?.key?.id, fromMe: false, ...(ci?.participant ? { participant: ci.participant } : {}) })
        const parsed = sources
            .map(x => ({ ...x, parsed: mbVoUnwrap(x.message) }))
            .filter(x => x.parsed.type && x.parsed.type in MB_VO_MEDIA_TYPES && x.parsed.hasKeys)
        const ordered = [...parsed.filter(x => x.parsed.isViewOnce), ...parsed.filter(x => !x.parsed.isViewOnce)]
        if (!ordered.length) return reply('❌ *No pude recuperar el contenido de ese mensaje de una sola vez.* Inténtalo de nuevo en unos segundos.')
        const dl = await import('@whiskeysockets/baileys')
        let buffer = null
        let used = null
        for (const item of ordered) {
            try {
                const buf = await mbVoDownload(conn, dl, item.parsed.body, item.parsed.type, item.key)
                if (Buffer.isBuffer(buf) && buf.length > 0) {
                    buffer = buf
                    used = item
                    break
                }
            } catch (e) {
                console.error('[MB VER] Falló la descarga desde', item.label, e?.message || e)
            }
        }
        if (!buffer || buffer.length === 0) return reply('❌ *No pude abrir ese mensaje de una sola vez.* Inténtalo de nuevo.')
        const type = used.parsed.type
        const body = used.parsed.body || {}
        const qc = quotedParsed.content
        const caption = String(body.caption || qc?.imageMessage?.caption || qc?.videoMessage?.caption || qc?.documentMessage?.caption || '').trim()
        const mime = body.mimetype || (type === 'videoMessage' || type === 'ptvMessage' ? 'video/mp4' : type === 'audioMessage' ? 'audio/ogg; codecs=opus' : 'image/jpeg')
        let content
        if (type === 'audioMessage') content = { audio: buffer, mimetype: mime, ptt: Boolean(body.ptt) }
        else if (type === 'videoMessage' || type === 'ptvMessage') content = { video: buffer, mimetype: mime, caption }
        else if (type === 'stickerMessage') content = { sticker: buffer }
        else if (type === 'documentMessage') content = { document: buffer, mimetype: mime, fileName: body.fileName || 'archivo', caption }
        else content = { image: buffer, mimetype: mime, caption }
        const res = await conn.sendMessage(from, content, { quoted: msg })
        trackMiniBotSentMessage(res)
        return res
    } catch (e) {
        console.error('[MB VER]', e)
        return reply('❌ *No pude abrir ese mensaje de una sola vez.* Inténtalo de nuevo.')
    }
}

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

const updateRoot = () => runtime.gitRoot || PROJECT_ROOT

async function doUpdate(reply, from) {
    const UPDATE_ROOT = updateRoot()
    const git = async (args) => {
        try {
            const { stdout, stderr } = await execFilePromise('git', args, {
                cwd: UPDATE_ROOT,
                timeout: GIT_TIMEOUT_MS,
                killSignal: 'SIGKILL',
                maxBuffer: 10 * 1024 * 1024,
                env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: 'echo', SSH_ASKPASS: 'echo', GCM_INTERACTIVE: 'never' }
            })
            return String(stdout || stderr || '').trim()
        } catch (e) {
            if (e.killed || e.signal === 'SIGKILL') throw new Error('git ' + args[0] + ' tardó demasiado y fue cancelado (sin conexión o el servidor no responde)')
            if (e.code === 'ENOENT') throw new Error('git no está instalado en el servidor')
            throw new Error(String(e.stderr || e.stdout || e.message).trim())
        }
    }
    const fail = async (reason) => reply('❌ *No pude actualizar el bot:*\n' + shortGitError(reason))
    const upToDate = async () => {
        const hash = await git(['rev-parse', '--short', 'HEAD'])
        let title = ''
        try { title = await git(['log', '-1', '--pretty=%s']) } catch {}
        let recent = ''
        try { recent = await git(['-c', 'core.quotepath=false', 'log', '-n', '8', '--date=format:%d/%m/%Y %H:%M', '--pretty=format:%h|%s|%cd|%p']) } catch {}
        const recentLines = recent ? recent.split(/\r?\n/).filter(l => l && l.split('|').pop().trim().split(/\s+/).filter(Boolean).length < 2).slice(0, 5).map((l, n) => {
            const parts = l.split('|')
            return '*[' + (n + 1) + ']* `' + (parts[0] || '') + '` *' + (parts.slice(1, -2).join('|') || 'sin título') + '*\n     ┃ 🕒 ' + (parts[parts.length - 2] || '')
        }) : []
        let latestFiles = ''
        try { latestFiles = await git(['-c', 'core.quotepath=false', 'show', '--name-status', '--pretty=format:', 'HEAD']) } catch {}
        const labels = { A: 'Agregado', M: 'Editado', D: 'Eliminado', R: 'Renombrado', C: 'Copiado' }
        const fileLines = (latestFiles ? latestFiles.split(/\r?\n/).filter(Boolean) : []).slice(0, 20).map(l => {
            const parts = l.split('\t')
            const k = (parts[0] || 'M')[0]
            const f = parts.slice(1).join(' -> ')
            return '*ര* [' + (labels[k] || 'Modificado') + '] ' + f
        })
        return reply('*┏━━━━❏*\n┃ ✅ *𝐀𝐂𝐓𝐔𝐀𝐋𝐈𝐙𝐀𝐂𝐈Ó𝐍*\n*┗━━━━❏*\n\n*ര* *Commit actual:* `' + hash + '`\n*ര* *Último cambio:* ' + (title || 'sin título') + '\n\n> *El bot ya está actualizado.*' +
            (recentLines.length ? '\n\n˚.⋆ֹ　 ꒰  `𝐔𝐋𝐓𝐈𝐌𝐎𝐒 𝐂𝐀𝐌𝐁𝐈𝐎𝐒` ꒱\n' + recentLines.join('\n') : '') +
            (fileLines.length ? '\n\n˚.⋆ֹ　 ꒰  `𝐀𝐑𝐂𝐇𝐈𝐕𝐎𝐒 𝐃𝐄𝐋 𝐔𝐋𝐓𝐈𝐌𝐎 𝐂𝐀𝐌𝐁𝐈𝐎` ꒱\n' + fileLines.join('\n') : ''))
    }
    try {
        if (!fs.existsSync(path.join(UPDATE_ROOT, '.git'))) return fail('la carpeta del bot no es un repositorio git (no existe .git)')
        try { await git(['rev-parse', 'HEAD']) } catch (e) { return fail(e.message) }
        const beforeHash = await git(['rev-parse', 'HEAD'])

        let remotes = []
        try { remotes = (await git(['remote'])).split(/\r?\n/).filter(Boolean) } catch {}
        if (!remotes.length) return fail('no hay ningún remoto configurado (git remote)')
        const remote = remotes.includes('origin') ? 'origin' : remotes[0]
        let branch = ''
        try {
            const up = await git(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '`{u}'])
            branch = up.includes('/') ? up.slice(up.indexOf('/') + 1) : ''
        } catch {}
        if (!branch) {
            try { branch = await git(['rev-parse', '--abbrev-ref', 'HEAD']) } catch {}
        }
        if (!branch || branch === 'HEAD') branch = 'main'

        try { await git(['fetch', '--prune', remote, branch]) } catch (e) {
            if (branch !== 'main' && /couldn't find remote ref|no se encontr/i.test(e.message)) {
                branch = 'main'
                try { await git(['fetch', '--prune', remote, branch]) } catch (e2) { return fail(e2.message) }
            } else return fail(e.message)
        }

        const target = remote + '/' + branch
        let incoming = ''
        try { incoming = await git(['log', '--oneline', '--no-decorate', 'HEAD..' + target]) } catch (e) { return fail(e.message) }
        const incomingLines = incoming ? incoming.split(/\r?\n/).filter(Boolean) : []
        if (!incomingLines.length) return upToDate()

        const ff = async () => {
            try { await git(['merge', '--ff-only', target]); return null } catch (e) { return e.message }
        }
        let err = await ff()
        let stashed = false
        if (err && /local changes|cambios locales|would be overwritten|serían sobrescritos|Please commit|confirme|stash/i.test(err)) {
            try {
                const dirty = await git(['status', '--porcelain', '--untracked-files=no'])
                if (dirty) {
                    await git(['stash', 'push', '-m', 'minibot-actualizar'])
                    stashed = true
                    err = await ff()
                }
            } catch (e) { err = e.message }
        }
        if (err) {
            try { await git(['merge', '--abort']) } catch {}
            if (stashed) { try { await git(['stash', 'pop']) } catch {} }
            return fail(err)
        }
        let stashNote = ''
        if (stashed) {
            try { await git(['stash', 'pop']) } catch (e) {
                try { await git(['reset', '--hard', 'HEAD']) } catch {}
                try { await git(['stash', 'drop']) } catch {}
                stashNote = '\n> ⚠️ Tus cambios locales chocaban con la actualización y se reemplazaron por la versión nueva.'
            }
        }

        const afterHash = await git(['rev-parse', 'HEAD'])
        if (afterHash === beforeHash) return upToDate()
        let diffOutput = ''
        try { diffOutput = await git(['diff', '--name-status', beforeHash, afterHash]) } catch {}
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
                formatted.push('*ര* [' + label + '] ' + a + ' -> ' + b)
            } else {
                const f = (parts[1] || '').replace(/\\/g, '/')
                if (!f) continue
                if (!isPluginPath(f)) needsRestart = true
                formatted.push('*ര* [' + label + '] ' + f)
            }
        }
        try { if (typeof global.loadPlugins === 'function') await global.loadPlugins() } catch {}
        const commits = incomingLines.slice(0, 15).map(l => '*ര* ' + l).join('\n') + (incomingLines.length > 15 ? '\n*ര* … y ' + (incomingLines.length - 15) + ' más' : '')
        const fileList = formatted.length ? formatted.slice(0, 30).join('\n') + (formatted.length > 30 ? '\n*ര* … y ' + (formatted.length - 30) + ' más' : '') : '*ര* Sin detalles de archivos'
        const head = '*┏━━━━❏*\n┃ ❇️ *𝐀𝐂𝐓𝐔𝐀𝐋𝐈𝐙𝐀𝐂𝐈Ó𝐍 𝐑𝐄𝐀𝐋𝐈𝐙𝐀𝐃𝐀*\n*┗━━━━❏*\n\n˚.⋆ֹ　 ꒰  `𝐍𝐔𝐄𝐕𝐎𝐒 𝐂𝐀𝐌𝐁𝐈𝐎𝐒` ꒱\n' + commits + '\n\n˚.⋆ֹ　 ꒰  `𝐀𝐑𝐂𝐇𝐈𝐕𝐎𝐒` ꒱\n' + fileList + stashNote
        if (needsRestart) {
            try { if (global.db?.write) await global.db.write() } catch {}
            await closePersonalQuietly()
            fs.writeFileSync(path.join(UPDATE_ROOT, 'restart.json'), JSON.stringify({ from }))
            await reply(head + '\n\n> *🔄 Reinicio necesario.* Reiniciando el sistema, te aviso cuando esté en línea.')
            setTimeout(() => runtime.restart(0), runtime.updateRestartDelay ?? 2500)
            return
        }
        return reply(head + '\n\n> ✅ No hace falta reiniciar, los cambios ya están activos.')
    } catch (e) {
        return fail(e?.message || e)
    }
}

function shortGitError(reason) {
    const lines = String(reason || 'error desconocido').split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    const useful = lines.filter(l => /^(fatal|error|hint: .*conflict|CONFLICT)/i.test(l))
    const picked = (useful.length ? useful : lines).slice(0, 3).join('\n')
    return picked.slice(0, 400)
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
        ['mb carpeta all', 'Ver todas las carpetas del bot numeradas'],
        ['mb carpeta <nombre|n°>', 'Abrir carpeta o recibir archivo por número'],
        ['mb ver', 'Revelar foto/video/audio de una sola vez (respondiendo)'],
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

function awayScopeFromToken(t) {
    const x = String(t || '').toLowerCase()
    if (['privado', 'privados', 'private', 'priv'].includes(x)) return 'private'
    if (['grupos', 'groups', 'grupo', 'group'].includes(x)) return 'groups'
    return null
}

function parseAwayScopeToggle(a, b) {
    const ta = String(a || '').toLowerCase()
    const tb = String(b || '').toLowerCase()
    if (!ta || !tb) return null
    const onA = parseOnOff(ta)
    const scopeB = awayScopeFromToken(tb)
    if (onA !== null && scopeB) return { scope: scopeB, onoff: onA }
    const scopeA = awayScopeFromToken(ta)
    const onB = parseOnOff(tb)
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

    if (Number.isInteger(parsed.navNumber)) return navSelectNumber(ctx, parsed.navNumber)
    if (/^\d+$/.test(sub) && !args.length) return navSelectNumber(ctx, Number(sub))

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

        case 'carpetas': case 'carpeta': case 'archivos': case 'archivo': case 'ls': case 'explorar':
            return navHandle(ctx, args.join(' '))

        case 'ver':
            if (!args.length) return mbRevealViewOnce(ctx)
            if (/^\[?\d+\]?$/.test(String(args[0] || ''))) return navHandle(ctx, args[0])
            return reply(listDirectory(PROJECT_ROOT, args.join(' ')))

        case 'conectar': case 'vincular': {
            const mod = await import('./minibot-session.js')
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

        case 'actualizar': case 'actualizacion': case 'update': case 'up':
            return doUpdate(reply, from)

        default:
            return reply('❓ Subcomando desconocido: `' + sub + '`\n> Usa *' + p + 'mb* para ver el menú.')
    }
}

export async function handleOwnerMiniBot({ conn, msg, from, isGroup, customPrefix }) {
    try {
        if (isGroup) return false
        if (conn?.isSocket) return false
        const body = extractBody(msg)
        const prefixes = prefixesFor(conn, customPrefix)
        let parsed = parseMiniCommand(body, prefixes)
        if (!parsed) {
            if (isMiniBotSentMessage(msg?.key?.id)) return false
            const detNum = await detectOwnerPrivateChat(conn, msg)
            if (!detNum.ok) return false
            const replyNum = async (text) => {
                if (!text) return
                const sentRes = await conn.sendMessage(from, { text: String(text) }, { quoted: msg })
                trackMiniBotSentMessage(sentRes)
                return sentRes
            }
            return await handleFolderNumberReply({ conn, msg, from, body, reply: replyNum, prefix: prefixes[0] || '.' })
        }
        const det = await detectOwnerPrivateChat(conn, msg)
        if (!det.ok) return false

        const reply = async (text) => {
            if (!text) return
            const sentRes = await conn.sendMessage(from, { text: String(text) }, { quoted: msg })
            trackMiniBotSentMessage(sentRes)
            return sentRes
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

export function isBlockedByMiniBotMode(isOwner) {
    if (isOwner) return false
    const s = getMiniState()
    return !!(s.paused || s.onlyOwner)
}

const awayCooldown = global.__miniBotAwayCooldown instanceof Map ? global.__miniBotAwayCooldown : (global.__miniBotAwayCooldown = new Map())
export function resetAwayCooldown() { awayCooldown.clear() }
export function setAwayCooldownEntry(key, t) { awayCooldown.set(key, t) }

const NON_CONTENT_TYPES = new Set(['protocolMessage', 'reactionMessage', 'senderKeyDistributionMessage', 'messageContextInfo', 'pollUpdateMessage', 'encReactionMessage'])

export async function handleAwayAutoReply({ conn, msg, from, isGroup }) {
    try {
        const s = getMiniState()
        if (!s.away.enabled) return false
        if (isGroup) return false
        if (conn?.isSocket) return false
        const key = msg?.key || {}
        if (!from || from.endsWith('@g.us') || from === 'status@broadcast' || from.endsWith('@broadcast') || from.endsWith('@newsletter')) return false
        if (key.fromMe) return false
        const m = msg?.message
        if (!m) return false
        const types = Object.keys(m).filter(t => !NON_CONTENT_TYPES.has(t))
        if (!types.length) return false

        const chatIds = await collectIds(conn, [from, key.remoteJidAlt])
        if (idsMatchOwner(chatIds)) return false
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

const awayInFlight = new Set()
const awayStaticSent = new Map()
const awayChatHistory = new Map()
const MAX_AWAY_HISTORY_MSGS = 8
export const AWAY_HISTORY_TTL_MS = 30 * 60 * 1000
export const AWAY_STATIC_COOLDOWN_MS = 8 * 60 * 1000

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

async function getJsonWithFallbackTransport(url) {
    if (runtime.fetch !== defaultFetch && runtime.fetch !== fetch) return fetchJsonWithTimeout(url, { method: 'GET', headers: { 'Accept': 'application/json' } })
    const timeout = Number.isFinite(runtime.aiTimeoutMs) ? runtime.aiTimeoutMs : 25000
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

function jidUser(j) {
    const n = normalizeJid(typeof j === 'string' ? j : '')
    return n ? n.split('@')[0].split(':')[0] : ''
}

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
        if (now - last < (s.away.aiEnabled ? aiShortMs : fixedMs)) return false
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
