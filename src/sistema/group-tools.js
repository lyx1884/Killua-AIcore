// Utilidades compartidas por los comandos nuevos de la categoría grupos
import { participantIds, activityForParticipant } from './group-activity.js'

export const baseOf = (jid) => String(jid || '').split('@')[0].split(':')[0]

export function normJid(jid) {
    if (!jid || typeof jid !== 'string') return ''
    let j = jid.trim().replace(/:\d+(?=@|$)/, '')
    if (!j.includes('@')) j = j.replace(/\D/g, '') + '@s.whatsapp.net'
    return j.replace(/@c\.us$/, '@s.whatsapp.net')
}

export async function react(conn, from, msg, emoji) {
    try { await conn.sendMessage(from, { react: { text: emoji, key: msg.key } }) } catch {}
}

export function contextInfoOf(msg) {
    const m = msg?.message || {}
    for (const v of Object.values(m)) {
        if (v && typeof v === 'object' && v.contextInfo) return v.contextInfo
    }
    return null
}

// Usuario objetivo: respuesta a un mensaje, mención o número escrito
export function targetFromMessage(msg, args = []) {
    const ci = contextInfoOf(msg)
    if (ci?.participant) return ci.participant
    if (Array.isArray(ci?.mentionedJid) && ci.mentionedJid[0]) return ci.mentionedJid[0]
    const num = String(args.find(a => /\d{6,}/.test(a)) || '').replace(/\D/g, '')
    return num ? num + '@s.whatsapp.net' : ''
}

export function isAdminParticipant(p) {
    return p?.admin === 'admin' || p?.admin === 'superadmin'
}

export function participantLabel(p) {
    const ids = participantIds(p)
    const pn = ids.find(i => i.endsWith('@s.whatsapp.net'))
    return baseOf(pn || p?.id || ids[0])
}

export function findParticipant(participants, ids) {
    const set = new Set([...ids].map(normJid).filter(Boolean))
    const bases = new Map()
    for (const i of set) bases.set(i.split('@')[1] + ':' + baseOf(i), true)
    return (participants || []).find(p => participantIds(p).some(x => {
        const n = normJid(x)
        return set.has(n) || bases.has(n.split('@')[1] + ':' + baseOf(n))
    })) || null
}

export async function idsOf(conn, jid, alt) {
    try {
        if (typeof global.getUserIdentifiers === 'function') return await global.getUserIdentifiers(conn, jid, alt)
    } catch {}
    return new Set([normJid(jid), normJid(alt)].filter(Boolean))
}

export function ownerNumbers() {
    const list = Array.isArray(global.owner) ? global.owner : [global.owner]
    return list.map(o => Array.isArray(o) ? o[0] : o).filter(Boolean).map(o => baseOf(String(o)))
}

export async function isOwnerParticipant(conn, p) {
    const owners = ownerNumbers()
    if (!owners.length) return false
    const ids = await idsOf(conn, participantIds(p)[0], participantIds(p)[1])
    for (const x of [...ids, ...participantIds(p)]) {
        if (String(x).endsWith('@lid')) continue
        if (owners.includes(baseOf(x))) return true
    }
    return false
}

export async function isBotParticipant(conn, p) {
    for (const id of participantIds(p)) {
        try { if (await global.isSelfBot?.(conn, id)) return true } catch {}
    }
    const botIds = [conn?.user?.id, conn?.user?.lid].filter(Boolean).map(baseOf)
    return participantIds(p).some(x => botIds.includes(baseOf(x)))
}

// JID preferido para mencionar: número si existe, si no el id del participante
export function mentionJid(p) {
    const ids = participantIds(p)
    return normJid(ids.find(i => i.endsWith('@s.whatsapp.net')) || p?.id || ids[0])
}

export async function classifyParticipants(conn, chatJid, participants) {
    const out = []
    for (const p of participants || []) {
        const act = await activityForParticipant(conn, chatJid, p)
        out.push({
            p,
            count: act.count,
            lastSeen: act.lastSeen,
            admin: isAdminParticipant(p),
            bot: await isBotParticipant(conn, p),
            owner: await isOwnerParticipant(conn, p),
            mention: mentionJid(p),
            label: participantLabel(p)
        })
    }
    return out
}

export const sleep = (ms) => new Promise(r => setTimeout(r, ms))
