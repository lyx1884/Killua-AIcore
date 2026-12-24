// Actividad de mensajes por grupo para .fantasmas, .topactivos y .kickfantasmas
// Los IDs se guardan normalizados (sin :device). Un mismo miembro puede tener registro PN y LID;
// al consultar se suman todos los registros que coinciden con sus identificadores.

const baseOf = (jid) => String(jid || '').split('@')[0].split(':')[0]

function norm(jid) {
    if (!jid || typeof jid !== 'string') return ''
    let j = jid.trim().replace(/:\d+(?=@|$)/, '')
    if (!j.includes('@')) return ''
    return j.replace(/@c\.us$/, '@s.whatsapp.net')
}

export function getActivityStore(chatJid, create = false) {
    if (!global.db) global.db = { data: {} }
    if (!global.db.data) global.db.data = {}
    if (!global.db.data.chats) global.db.data.chats = {}
    const chats = global.db.data.chats
    if (!chats[chatJid] || typeof chats[chatJid] !== 'object') {
        if (!create) return null
        chats[chatJid] = {}
    }
    const chat = chats[chatJid]
    if (!chat.actividad || typeof chat.actividad !== 'object') {
        if (!create) return null
        chat.actividad = { desde: Date.now(), users: {} }
    }
    if (!chat.actividad.users || typeof chat.actividad.users !== 'object') chat.actividad.users = {}
    if (!chat.actividad.desde) chat.actividad.desde = Date.now()
    return chat.actividad
}

// ids: lista de JIDs del remitente (sender, altSender, realSender...)
export function recordGroupActivity(chatJid, ids) {
    try {
        if (!chatJid || !chatJid.endsWith('@g.us')) return
        const clean = [...new Set((ids || []).map(norm).filter(j => j && !j.endsWith('@g.us') && !j.endsWith('@broadcast')))]
        if (!clean.length) return
        const store = getActivityStore(chatJid, true)
        const users = store.users
        const primary = clean.find(j => j.endsWith('@s.whatsapp.net')) || clean[0]
        // Une registros previos guardados bajo otro identificador del mismo usuario
        let entry = null
        for (const id of clean) {
            const e = users[id]
            if (!e) continue
            if (!entry) { entry = e; continue }
            if (entry !== e) {
                entry.count = (entry.count || 0) + (e.count || 0)
                entry.lastSeen = Math.max(entry.lastSeen || 0, e.lastSeen || 0)
                entry.alts = [...new Set([...(entry.alts || []), ...(e.alts || [])])]
                for (const k of Object.keys(users)) if (users[k] === e) users[k] = entry
            }
        }
        if (!entry) entry = { count: 0, lastSeen: 0, jid: primary, alts: [] }
        entry.count = (entry.count || 0) + 1
        entry.lastSeen = Date.now()
        entry.alts = [...new Set([...(entry.alts || []), ...clean])]
        for (const id of clean) users[id] = entry
        if (!users[primary]) users[primary] = entry
    } catch {}
}

async function expandIds(conn, ids) {
    const out = new Set()
    for (const j of ids) { const n = norm(j); if (n) out.add(n) }
    const map = conn?.signalRepository?.lidMapping
    for (const j of [...out]) {
        try {
            if (j.endsWith('@lid')) {
                const pn = await map?.getPNForLID?.(j)
                if (pn && norm(pn)) out.add(norm(pn))
            } else if (j.endsWith('@s.whatsapp.net')) {
                const lid = await map?.getLIDForPN?.(j)
                if (lid && norm(lid)) out.add(norm(lid))
            }
        } catch {}
    }
    return out
}

export function participantIds(p) {
    if (!p) return []
    if (typeof p === 'string') return [p]
    return [p.id, p.jid, p.lid, p.phoneNumber].filter(x => typeof x === 'string' && x)
}

// Devuelve { count, lastSeen } sumando los registros que correspondan al participante
export async function activityForParticipant(conn, chatJid, participant) {
    const store = getActivityStore(chatJid, false)
    if (!store) return { count: 0, lastSeen: 0 }
    const ids = await expandIds(conn, participantIds(participant))
    const bases = new Set([...ids].map(baseOf))
    const seen = new Set()
    let count = 0, lastSeen = 0
    const sameId = (k) => {
        const nk = norm(k)
        if (!nk) return false
        if (ids.has(nk)) return true
        // mismo número/base dentro del mismo servidor (PN con PN, LID con LID)
        for (const i of ids) {
            if (i.split('@')[1] === nk.split('@')[1] && baseOf(i) === baseOf(nk)) return true
        }
        return false
    }
    for (const [key, entry] of Object.entries(store.users)) {
        if (!entry || seen.has(entry)) continue
        const keys = [key, ...(entry.alts || []), entry.jid].filter(Boolean)
        if (keys.some(sameId)) {
            seen.add(entry)
            count += entry.count || 0
            lastSeen = Math.max(lastSeen, entry.lastSeen || 0)
        }
    }
    return { count, lastSeen }
}

export function activitySince(chatJid) {
    const store = getActivityStore(chatJid, false)
    return store?.desde || null
}

export function formatSince(ts) {
    if (!ts) return 'desde que empezó el registro'
    try {
        return 'desde el ' + new Date(ts).toLocaleString('es-DO', { timeZone: 'America/Santo_Domingo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    } catch {
        return 'desde que empezó el registro'
    }
}
