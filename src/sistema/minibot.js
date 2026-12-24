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
export const AWAY_COOLDOWN_MS = 12 * 60 * 1000 // 12 minutos por usuario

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
    return s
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

export function extractBody(msg) {
    let inner = msg?.message
    if (!inner) return ''
    for (const wrap of ['ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'documentWithCaptionMessage']) {
        if (inner[wrap]?.message) inner = inner[wrap].message
    }
    const body = inner.conversation ||
        inner.extendedTextMessage?.text ||
        inner.imageMessage?.caption ||
        inner.videoMessage?.caption ||
        inner.documentMessage?.caption ||
        ''
    return typeof body === 'string' ? body.trim() : ''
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
    return { prefix: p, head, sub, args: parts, text: parts.join(' ') }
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
const runtime = {
    restart: () => process.exit(0),
    shutdown: () => process.exit(0),
    restartDelay: 1500,
    shutdownDelay: 1500,
    broadcastDelay: 350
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
        ['mb privado', 'Modo privado (solo owner)'],
        ['mb publico', 'Modo público'],
        ['mb modo', 'Ver modo actual']
    ]],
    ['𝐌𝐎𝐃𝐎 𝐀𝐔𝐒𝐄𝐍𝐓𝐄', '> *_✐Auto-respuesta a privados en tu WhatsApp personal._*', [
        ['mb ausente on/off', 'Activar o desactivar la auto-respuesta'],
        ['mb ausente msg <texto>', 'Cambiar el mensaje de ausencia'],
        ['mb ausente', 'Ver estado y mensaje']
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
        '┃ *Modo* » `' + modeLabel(s).replace(/[^\p{L} ()]/gu, '').trim() + '`',
        '┃ *Ausente* » `' + (s.away.enabled ? 'Activado' : 'Desactivado') + '`',
        '┃ *Upt* » `' + uptime + '`',
        '┃ *Hora* » `' + hora + '`',
        '*┗━━━━❏*'
    ].join('\n') + '\n\n'

    const secciones = MINI_MENU_SECTIONS.map(([nombre, desc, items]) => {
        const lineas = [desc]
        for (const [cmd, d] of items) {
            lineas.push('*ര* `' + p + cmd.replace(/\{p\}/g, p) + '` » *' + d.replace(/\{p\}/g, p) + '*')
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

// Grupos destino para avisos: registrados en la DB + grupos en vivo del bot principal (sin duplicados)
async function broadcastGroupTargets() {
    const set = new Set(groupEntries())
    const main = global.mainConn
    if (typeof main?.groupFetchAllParticipating === 'function') {
        try {
            const live = await Promise.race([
                main.groupFetchAllParticipating(),
                new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000))
            ])
            for (const id of Object.keys(live || {})) {
                if (id.endsWith('@g.us')) set.add(id)
            }
        } catch {}
    }
    return [...set].sort()
}

async function broadcastNotice(reply, text, p) {
    if (!text) return reply('> Escribe el aviso: *' + p + 'mb grupos all <texto>* o *' + p + 'mb aviso all <texto>*')
    const targets = await broadcastGroupTargets()
    if (!targets.length) return reply('> `No hay grupos para enviar el aviso.`')
    const sender = global.mainConn?.user ? global.mainConn : null
    if (!sender) return reply('> `El bot principal no está conectado.`')
    const delay = Number.isFinite(runtime.broadcastDelay) ? Math.max(0, runtime.broadcastDelay) : 350
    let okCount = 0
    const failed = []
    for (let k = 0; k < targets.length; k++) {
        const g = targets[k]
        try {
            await sender.sendMessage(g, { text: '📢 *AVISO DEL OWNER*\n\n' + text })
            okCount++
        } catch (e) {
            failed.push(g + ' (' + (e?.message || e) + ')')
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

export async function runMiniCommand(ctx, parsed) {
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
                '*🌙 Ausente:* ' + (s.away.enabled ? '🟢 Activado' : '🔴 Desactivado')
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
                '*🌙 Ausente:* ' + (s.away.enabled ? '🟢 Activado' : '🔴 Desactivado'),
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
        case 'privado': case 'private': case 'self': {
            s.onlyOwner = true; saveDb()
            return reply('🔒 *Modo privado activado.* Solo el owner puede usar el bot.')
        }
        case 'publico': case 'público': case 'public': {
            s.onlyOwner = false; saveDb()
            return reply('🌐 *Modo público activado.* Todos pueden usar el bot.')
        }
        case 'modo': {
            const v = (args[0] || '').toLowerCase()
            if (['privado', 'private', 'self'].includes(v)) { s.onlyOwner = true; saveDb(); return reply('🔒 *Modo privado activado.*') }
            if (['publico', 'público', 'public'].includes(v)) { s.onlyOwner = false; saveDb(); return reply('🌐 *Modo público activado.*') }
            return reply('*⚙️ Modo actual:* ' + modeLabel(s) + '\n\n> ' + p + 'mb privado | ' + p + 'mb publico')
        }

        case 'ausente': case 'afk': case 'away': {
            const v = (args[0] || '').toLowerCase()
            if (!v) {
                return reply('*🌙 Modo ausente:* ' + (s.away.enabled ? '🟢 Activado' : '🔴 Desactivado') + '\n*💬 Mensaje:*\n' + s.away.message + '\n\n> ' + p + 'mb ausente on/off\n> ' + p + 'mb ausente msg <texto>')
            }
            if (['msg', 'mensaje', 'texto'].includes(v)) {
                const t = args.slice(1).join(' ').trim()
                if (!t) {
                    s.away.message = DEFAULT_AWAY_MESSAGE; saveDb()
                    return reply('💬 Mensaje de ausencia restablecido al predeterminado:\n\n' + s.away.message)
                }
                if (t.length > 1000) return reply('> `El mensaje es demasiado largo (máx. 1000 caracteres).`')
                s.away.message = t; saveDb()
                return reply('💬 *Mensaje de ausencia actualizado:*\n\n' + t)
            }
            const onoff = parseOnOff(v)
            if (onoff === null) return reply('> Usa *' + p + 'mb ausente on*, *' + p + 'mb ausente off* o *' + p + 'mb ausente msg <texto>*')
            s.away.enabled = onoff; saveDb()
            return reply(onoff
                ? '🌙 *Modo ausente activado.*\n> Responderé a los privados con:\n\n' + s.away.message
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
            if (isAllToken(args[0])) {
                return broadcastNotice(reply, args.slice(1).join(' ').trim(), p)
            }
            const groups = groupEntries()
            if (!groups.length) return reply('> `No hay grupos registrados todavía.`')
            const chats = global.db.data.chats
            const lines = []
            for (let i = 0; i < Math.min(groups.length, 60); i++) {
                const g = groups[i]
                const c = chats[g] || {}
                lines.push('*[ ' + (i + 1) + ' ]* ' + (await groupName(conn, g)) + '\n┃ ' + g + '\n┃ Welcome: ' + (c.welcome ? '🟢' : '🔴') + ' · Bye: ' + (c.bye ? '🟢' : '🔴') + ' · Primario: ' + (c.primaryBot ? String(c.primaryBot).split('@')[0] : '—'))
            }
            const more = groups.length > 60 ? '\n… y ' + (groups.length - 60) + ' más' : ''
            return reply('👥 *Grupos (' + groups.length + '):*\n\n' + lines.join('\n') + more + '\n\n> ' + p + 'mb grupo <nº> welcome|bye|primary on/off\n> ' + p + 'mb aviso <nº|all|jid@g.us> <texto>' + '\n> ' + p + 'mb grupos all <texto>')
        }

        case 'grupo': case 'group': {
            const groups = groupEntries()
            const i = Number(args[0])
            const opt = (args[1] || '').toLowerCase()
            if (!Number.isInteger(i) || i < 1 || i > groups.length) return reply('> `Número de grupo inválido.` Usa *' + p + 'mb grupos* para ver la lista.')
            const g = groups[i - 1]
            const chat = ensureChat(g)
            const val = parseOnOff(args[2])
            if (opt === 'welcome' || opt === 'bye') {
                if (val === null) return reply(opt + ' en grupo ' + i + ': ' + (chat[opt] ? '🟢' : '🔴') + '\n> ' + p + 'mb grupo ' + i + ' ' + opt + ' on/off')
                chat[opt] = val; saveDb()
                return reply('✅ *' + opt + '* ' + (val ? 'activado 🟢' : 'desactivado 🔴') + ' en el grupo *[ ' + i + ' ]* ' + (await groupName(conn, g)))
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
                return broadcastNotice(reply, args.slice(1).join(' ').trim(), p)
            }
            const groups = groupEntries()
            const target = String(args[0] || '')
            const text = args.slice(1).join(' ').trim()
            let g = null
            let label = ''
            if (/^[0-9-]+@g\.us$/i.test(target)) {
                g = target
                label = await groupName(conn, g)
            } else {
                const i = Number(target)
                if (!Number.isInteger(i) || i < 1 || i > groups.length) return reply('> `Número de grupo inválido.` Usa *' + p + 'mb grupos* para ver la lista, *' + p + 'mb aviso all <texto>* para todos o pega el ID del grupo (xxxx@g.us).')
                g = groups[i - 1]
                label = '*[ ' + i + ' ]* ' + (await groupName(conn, g))
            }
            if (!text) return reply('> Escribe el aviso: *' + p + 'mb aviso ' + target + ' <texto>*')
            const sender = global.mainConn?.user ? global.mainConn : conn
            try {
                await sender.sendMessage(g, { text: '📢 *AVISO DEL OWNER*\n\n' + text })
                return reply('✅ Aviso enviado al grupo ' + label)
            } catch (e) {
                return reply('❌ No pude enviar el aviso: ' + e.message)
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
            await runMiniCommand({ conn, from, reply, prefix: parsed.prefix }, parsed)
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
// Auto-respuesta de ausencia en el WhatsApp personal del owner
// (comparte el mismo cooldown por contacto con el bot principal)
// ------------------------------------------------------------
export async function handlePersonalAwayAutoReply({ conn, msg, from }) {
    try {
        const s = getMiniState()
        if (!s.away.enabled) return false
        const key = msg?.key || {}
        if (!from || from.endsWith('@g.us') || from.endsWith('@broadcast') || from.endsWith('@newsletter')) return false
        if (key.fromMe) return false
        const m = msg?.message
        if (!m) return false
        if (!Object.keys(m).some(t => !NON_CONTENT_TYPES.has(t))) return false

        const chatIds = await collectIds(conn, [from, key.remoteJidAlt])
        for (const c of [global.mainConn, ...(global.conns || [])]) {
            if (!c?.user) continue
            const ids = await collectIds(c, [...botSelfIds(c)])
            if (sameIdentity(chatIds, ids)) return false
        }

        const cooldownKey = [...chatIds].find(id => id.endsWith('@s.whatsapp.net')) || [...chatIds][0] || from
        const now = Date.now()
        const last = awayCooldown.get(cooldownKey) || 0
        if (now - last < AWAY_COOLDOWN_MS) return false
        awayCooldown.set(cooldownKey, now)
        await conn.sendMessage(from, { text: s.away.message }, { quoted: msg })
        return true
    } catch (e) {
        console.error('Error en auto-respuesta de ausencia (personal):', e)
        return false
    }
}
