// Registro compartido (mismo proceso para bot oficial y subbots) de bienvenidas/despedidas
// ya enviadas, para evitar duplicados cuando la misma salida llega por el evento
// group-participants.update y además se dispara desde un comando (p. ej. .kick).
const recentAnnouncements = global.__killuaParticipantAnnouncements instanceof Map
    ? global.__killuaParticipantAnnouncements
    : (global.__killuaParticipantAnnouncements = new Map())
const ANNOUNCEMENT_TTL = 60 * 1000

function parseIfJson(user) {
    if (typeof user === 'string' && user.trim().startsWith('{')) {
        try { return JSON.parse(user) } catch { return user }
    }
    return user
}

function participantJid(input) {
    const user = parseIfJson(input)
    if (!user) return ''
    if (typeof user === 'string') return user.trim()
    return user.phoneNumber || user.id || user.jid || user.lid || ''
}

async function participantKeys(conn, input) {
    const user = parseIfJson(input)
    const raw = []
    if (typeof user === 'string') {
        if (user.trim()) raw.push(user.trim())
    } else if (user && typeof user === 'object') {
        for (const v of [user.id, user.jid, user.lid, user.phoneNumber]) {
            if (typeof v === 'string' && v) raw.push(v)
        }
    }

    const keys = new Set()
    for (const jid of raw) {
        const clean = jid.split(':')[0]
        keys.add(clean)
        try {
            const map = conn?.signalRepository?.lidMapping
            if (clean.endsWith('@lid')) {
                const pn = await map?.getPNForLID?.(clean)
                if (pn) keys.add(String(pn).split(':')[0])
            } else if (clean.endsWith('@s.whatsapp.net')) {
                const lid = await map?.getLIDForPN?.(clean)
                if (lid) keys.add(String(lid).split(':')[0])
            }
        } catch {}
    }
    return keys
}

// Cada conexión (bot oficial / cada subbot) tiene su propio registro, para no
// bloquear a otro bot que también deba anunciar cuando no hay setprimary.
const connScopes = new WeakMap()
let connScopeCounter = 0
function connScope(conn) {
    if (!conn || (typeof conn !== 'object' && typeof conn !== 'function')) return 'default'
    if (!connScopes.has(conn)) connScopes.set(conn, 'c' + (++connScopeCounter))
    return connScopes.get(conn)
}

function wasAnnouncedRecently(scope, groupId, action, keys) {
    const now = Date.now()
    for (const [k, t] of recentAnnouncements) {
        if (now - t > ANNOUNCEMENT_TTL) recentAnnouncements.delete(k)
    }
    for (const key of keys) {
        if (recentAnnouncements.has(scope + '|' + groupId + '|' + action + '|' + key)) return true
    }
    return false
}

function markAnnounced(scope, groupId, action, keys) {
    const now = Date.now()
    for (const key of keys) recentAnnouncements.set(scope + '|' + groupId + '|' + action + '|' + key, now)
}

export async function handleGroupParticipants(conn, update) {
    try {
        const { id, participants } = update
        if (!id || !participants?.length) return

        // 'leave' (salida voluntaria) se trata igual que 'remove'
        const action = update.action === 'leave' ? 'remove' : update.action
        if (action !== 'add' && action !== 'remove') return

        if (typeof global.isPrimaryBotForGroup === 'function') {
            const allowed = await global.isPrimaryBotForGroup(conn, id)
            if (!allowed) return
        }

        const chat = global.db?.data?.chats?.[id] || {}
        if (action === 'add' && !chat.welcome) return
        if (action === 'remove' && !chat.bye) return

        // Descartar participantes ya anunciados hace poco (evita despedidas duplicadas).
        // La comprobación y el marcado se hacen de forma síncrona para que dos avisos
        // simultáneos (evento + comando) no pasen ambos el filtro.
        const resolved = []
        for (const user of participants) {
            const keys = await participantKeys(conn, user)
            if (keys.size) resolved.push({ user, keys })
        }
        const scope = connScope(conn)
        const pending = []
        for (const item of resolved) {
            if (wasAnnouncedRecently(scope, id, action, item.keys)) continue
            if (pending.some(p => [...p.keys].some(k => item.keys.has(k)))) continue
            pending.push(item)
        }
        if (!pending.length) return
        for (const p of pending) markAnnounced(scope, id, action, p.keys)

        let metadata
        try {
            metadata = await conn.groupMetadata(id)
        } catch {
            metadata = { subject: 'Grupo', participants: [] }
        }

        const groupName = metadata.subject || 'Grupo'

        const participantIds = new Set(
            (metadata.participants || []).map(p => (typeof p === 'string' ? p : p.id))
        )

        const affectedJids = []
        for (const { user, keys } of pending) {
            let jid = participantJid(user)
            if (!jid) continue

            // Si solo tenemos el LID, intentar mostrar el número real
            if (jid.endsWith('@lid')) {
                try {
                    const pn = await conn?.signalRepository?.lidMapping?.getPNForLID?.(jid.split(':')[0])
                    if (pn) jid = String(pn).split(':')[0]
                } catch {}
            }
            affectedJids.push(jid)

            const matches = (v) => !!v && keys.has(String(v).split(':')[0])

            if (action === 'add') {
                participantIds.add(jid)
            } else if (action === 'remove') {
                for (const pid of [...participantIds]) {
                    if (pid === jid || matches(pid)) participantIds.delete(pid)
                }
                const meta = (metadata.participants || []).find(p =>
                    typeof p !== 'string' && [p.id, p.lid, p.phoneNumber].some(matches)
                )
                if (meta?.id) participantIds.delete(meta.id)
            }
        }

        if (!affectedJids.length) return

        const memberCount = participantIds.size
        const mentionsText = affectedJids.map(j => `@${j.split('@')[0]}`).join(', ')

        const prefix = conn.isSocket
            ? (conn.prefix || '.')
            : (Array.isArray(global.prefix) ? global.prefix[0] : (global.prefix || '.'))

        const now = new Date()
        const day = String(now.getDate()).padStart(2, '0')
        const month = String(now.getMonth() + 1).padStart(2, '0')
        const fecha = `${day}/${month}`

        const defaultImage = 'https://cdn.ryuzei.xyz/files/ut77qjd.jpeg'

        let ppUrl
        try {
            ppUrl = await conn.profilePictureUrl(affectedJids[0], 'image')
        } catch {
            try {
                ppUrl = await conn.profilePictureUrl(id, 'image')
            } catch {
                ppUrl = defaultImage
            }
        }

        const contextInfo = {
            forwardingScore: 1,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: '120363422673025255@newsletter',
                newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
                serverMessageId: 100
            }
        }

        if (action === 'add') {
            const defaultPhrase = affectedJids.length > 1
                ? `*Son los miembros número ${memberCount} en el grupo. No olvides pasarte por el menú con el prefijo* \`${prefix}menu\` *para descubrir todo lo que el bot puede hacer por ti.*`
                : `*Eres el miembro número ${memberCount} en entrar al grupo. No olvides pasarte por el menú con el prefijo* \`${prefix}menu\` *para descubrir todo lo que el bot puede hacer por ti.*`

            const customPhrase = chat.sWelcome
                ? chat.sWelcome
                    .replace(/@user/gi, mentionsText)
                    .replace(/@group/gi, groupName)
                    .replace(/@count/gi, memberCount)
                : defaultPhrase

            const welcomeText = `˚.⋆ֹ　 ꒰  \`𝐁𝐈𝐄𝐍𝐕𝐄𝐍𝐈𝐃𝐎\` ꒱
> *_✐ Gracias por unirte al grupo, disfruta tu estadía._*
*ര* *Miembro N°* » \`${memberCount}\`
*ര* *Usuario${affectedJids.length > 1 ? 's' : ''}* » ${mentionsText}
*ര* *Fecha* » ${fecha}
*ര* *Grupo* » ${groupName}

> ${customPhrase}`

            await conn.sendMessage(id, {
                image: { url: ppUrl },
                caption: welcomeText,
                mentions: affectedJids,
                contextInfo
            })
        } else if (action === 'remove') {
            const defaultPhrase = `*Ahora somos ${memberCount} miembros en el grupo.*`

            const customPhrase = chat.sBye
                ? chat.sBye
                    .replace(/@user/gi, mentionsText)
                    .replace(/@group/gi, groupName)
                    .replace(/@count/gi, memberCount)
                : defaultPhrase

            const byeText = `˚.⋆ֹ　 ꒰  \`𝐃𝐄𝐒𝐏𝐄𝐃𝐈𝐃𝐀\` ꒱
> *_✐ Gracias por haber sido parte del grupo, te deseamos lo mejor._*
*ര* *Miembros* » \`${memberCount}\`
*ര* *Usuario${affectedJids.length > 1 ? 's' : ''}* » ${mentionsText}
*ര* *Fecha* » ${fecha}
*ര* *Grupo* » ${groupName}

> ${customPhrase}`

            await conn.sendMessage(id, {
                image: { url: ppUrl },
                caption: byeText,
                mentions: affectedJids,
                contextInfo
            })
        }
    } catch (err) {
        console.error('Error en handleGroupParticipants:', err)
    }
}