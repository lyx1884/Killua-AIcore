/*
 # ------------√ ×------------
    # Caché De Metadatos De Grupo
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Guarda en memoria los metadatos de cada grupo para que los comandos no consulten WhatsApp en cada uso
 # ------------√ ×------------
*/

const TTL_MS = 5 * 60 * 1000
const MAX_GROUPS = 500

const MUTATING_METHODS = [
    'groupParticipantsUpdate',
    'groupUpdateSubject',
    'groupUpdateDescription',
    'groupSettingUpdate',
    'groupLeave',
    'groupToggleEphemeral',
    'groupMemberAddMode',
    'groupJoinApprovalMode',
    'groupRevokeInvite'
]

export function attachGroupMetadataCache(conn, options = {}) {
    if (!conn || typeof conn.groupMetadata !== 'function' || conn.__killuaGroupMetadataCache) return conn
    const ttl = Number.isFinite(options.ttlMs) ? options.ttlMs : TTL_MS
    const maxGroups = Number.isFinite(options.maxGroups) ? options.maxGroups : MAX_GROUPS
    const original = conn.groupMetadata.bind(conn)
    const store = new Map()
    const inflight = new Map()
    const versions = new Map()

    const invalidate = (jid) => {
        if (!jid) {
            store.clear()
            for (const key of inflight.keys()) versions.set(key, (versions.get(key) || 0) + 1)
            inflight.clear()
            return
        }
        store.delete(jid)
        versions.set(jid, (versions.get(jid) || 0) + 1)
        inflight.delete(jid)
    }

    const remember = (jid, meta) => {
        if (store.has(jid)) store.delete(jid)
        store.set(jid, { meta, at: Date.now() })
        while (store.size > maxGroups) {
            const oldest = store.keys().next().value
            store.delete(oldest)
        }
        try { options.onStore?.(jid, meta) } catch {}
    }

    const clone = (meta) => {
        if (!meta || typeof meta !== 'object') return meta
        const copy = { ...meta }
        if (Array.isArray(meta.participants)) copy.participants = meta.participants.map(p => (p && typeof p === 'object') ? { ...p } : p)
        return copy
    }

    conn.groupMetadata = async (jid) => {
        if (typeof jid !== 'string' || !jid.endsWith('@g.us')) return original(jid)
        const hit = store.get(jid)
        if (hit && Date.now() - hit.at < ttl) {
            store.delete(jid)
            store.set(jid, hit)
            return clone(hit.meta)
        }
        if (hit) store.delete(jid)
        const pending = inflight.get(jid)
        if (pending) return clone(await pending)
        const version = versions.get(jid) || 0
        const request = original(jid)
        inflight.set(jid, request)
        try {
            const meta = await request
            if ((versions.get(jid) || 0) === version && meta && typeof meta === 'object') remember(jid, meta)
            return clone(meta)
        } finally {
            if (inflight.get(jid) === request) inflight.delete(jid)
        }
    }

    for (const name of MUTATING_METHODS) {
        if (typeof conn[name] !== 'function') continue
        const fn = conn[name].bind(conn)
        conn[name] = async (jid, ...rest) => {
            invalidate(typeof jid === 'string' ? jid : null)
            try {
                return await fn(jid, ...rest)
            } finally {
                invalidate(typeof jid === 'string' ? jid : null)
            }
        }
    }

    try {
        conn.ev?.on?.('groups.update', (updates) => {
            for (const u of Array.isArray(updates) ? updates : [updates]) invalidate(u?.id)
        })
        conn.ev?.on?.('group-participants.update', (update) => invalidate(update?.id))
    } catch {}

    conn.__killuaGroupMetadataCache = {
        invalidate,
        size: () => store.size,
        has: (jid) => store.has(jid),
        raw: original
    }
    return conn
}
