/*
 # ------------√ ×------------
    # Info Cards System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Tarjetas decoradas y envío con el canal para reportes, estado y sugerencias
 # ------------√ ×------------
*/

export const STAFF_GROUP = '120363432963516674@g.us'
export const CANAL_JID = '120363422673025255@newsletter'
export const CANAL_NOMBRE = '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️'
export const TZ = 'America/Guadeloupe'

export function rcanal(extra = {}) {
    return {
        forwardingScore: 1,
        isForwarded: true,
        forwardedNewsletterMessageInfo: {
            newsletterJid: CANAL_JID,
            newsletterName: CANAL_NOMBRE,
            serverMessageId: 100
        },
        ...extra
    }
}

export async function sendCard(conn, jid, text, { mentions = [], quoted = null } = {}) {
    const content = { text, mentions, contextInfo: rcanal() }
    return quoted ? conn.sendMessage(jid, content, { quoted }) : conn.sendMessage(jid, content)
}

export async function react(conn, from, msg, emoji) {
    try { await conn.sendMessage(from, { react: { text: emoji, key: msg.key } }) } catch {}
}

export function card(titulo, lineas, pie = '') {
    const out = ['*┏━━━━❏*', '┃ ' + titulo]
    for (const l of lineas) out.push(l === '' ? '┃' : '┃ ' + l)
    out.push('*┗━━━━❏*')
    if (pie) out.push('', pie)
    return out.join('\n')
}

export function fechaHora(ts = Date.now()) {
    try {
        return new Date(ts).toLocaleString('es-DO', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    } catch { return new Date(ts).toISOString() }
}

export const baseOf = (jid) => String(jid || '').split('@')[0].split(':')[0]

export function saveDB() {
    try { if (typeof global.db?.write === 'function') return global.db.write() } catch {}
    return false
}

export function getReportes() {
    if (!global.db) global.db = { data: {} }
    if (!global.db.data) global.db.data = {}
    if (!Array.isArray(global.db.data.reportes)) global.db.data.reportes = []
    return global.db.data.reportes
}

export function nextReporteId() {
    const list = getReportes()
    const max = list.reduce((m, r) => Math.max(m, Number(r?.id) || 0), 0)
    const seq = Math.max(Number(global.db.data.reporteSeq) || 0, max) + 1
    global.db.data.reporteSeq = seq
    return seq
}

export function normComando(name, prefixes = []) {
    let c = String(name || '').trim().toLowerCase()
    const px = [...(Array.isArray(prefixes) ? prefixes : [prefixes]), '.', '!', '#', '/'].filter(Boolean)
    let changed = true
    while (changed && c) {
        changed = false
        for (const p of px) {
            if (c.startsWith(p)) { c = c.slice(p.length); changed = true }
        }
    }
    return c.replace(/[^\p{L}\p{N}_-]/gu, '')
}

export async function nombreChat(conn, jid, isGroup) {
    if (!isGroup) return 'Chat privado'
    try {
        const meta = await conn.groupMetadata(jid)
        if (meta?.subject) return meta.subject
    } catch {}
    return global.db?.data?.chats?.[jid]?.name || 'Grupo'
}

export function isOwnerSender(isOwnerFlag) {
    return Boolean(isOwnerFlag)
}
