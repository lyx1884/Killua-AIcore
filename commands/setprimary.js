// category: utilidades
case 'setprimary': {
    const desc = 'ʙᴏᴛ ᴘʀɪᴍᴀʀɪᴏ ᴅᴇʟ ɢʀᴜᴘᴏ'
    if (!isGroup) return reply('> `Solo funciona en grupos`')

    const currentPrimary = global.db?.data?.chats?.[from]?.primaryBot || null
    const iAmCurrentPrimary = !currentPrimary || (typeof global.isBotMatchingPrimary === 'function'
        ? await global.isBotMatchingPrimary(conn, currentPrimary, from)
        : true)
    const silenced = Boolean(currentPrimary) && !iAmCurrentPrimary

    const linked = Boolean(msg?.key?.fromMe) || (typeof isSelfBot === 'function' && await isSelfBot(conn, realSender || sender))
    const admin = await checkAdmin(conn, from, sender, altSender)
    if (!isOwner && !admin.isUserAdmin && !linked) {
        if (silenced) return
        return reply('> `Solo administradores pueden usar este comando`')
    }

    const extractBase = (jid) => {
        if (!jid || typeof jid !== 'string') return ''
        const norm = decodeJid(jid)
        return String(norm || jid).split('@')[0].split(':')[0]
    }

    const argsText = String(text || '').trim().toLowerCase()
    if (['off', 'none', 'reset', 'all', 'quitar'].includes(argsText)) {
        const previousPrimary = currentPrimary || global.db.data.chats[from]?.lastPrimaryBot || null
        if (!previousPrimary) return
        const wasPrimary = typeof global.isBotMatchingPrimary === 'function'
            ? await global.isBotMatchingPrimary(conn, previousPrimary, from)
            : extractBase(conn.user?.id) === extractBase(previousPrimary)
        if (currentPrimary) {
            global.db.data.chats[from].lastPrimaryBot = currentPrimary
            delete global.db.data.chats[from].primaryBot
        }
        if (wasPrimary) delete global.db.data.chats[from].lastPrimaryBot
        global.db.write()
        if (wasPrimary) {
            await reply('> `Bot primario eliminado en este grupo`\n> `Todos los bots vuelven a responder`')
        }
        break
    }

    const ctxInfo =
        msg.message?.extendedTextMessage?.contextInfo ||
        msg.message?.imageMessage?.contextInfo ||
        msg.message?.videoMessage?.contextInfo
    const mentions = Array.isArray(ctxInfo?.mentionedJid) ? ctxInfo.mentionedJid : []
    const rawTargets = mentions.length
        ? mentions
        : (ctxInfo?.participant ? [ctxInfo.participant] : [])

    if (!rawTargets.length) {
        if (silenced) return
        return reply('> `Menciona o responde al bot que quieres como primario`\n> `Ejemplo: ' + usedPrefix + 'setprimary @bot`')
    }

    let participants = []
    try {
        const meta = await conn.groupMetadata(from)
        participants = Array.isArray(meta?.participants) ? meta.participants : []
    } catch {}

    const participantIds = (p) => {
        const ids = [p?.id, p?.lid, p?.jid, p?.phoneNumber].filter(Boolean).map(v => decodeJid(String(v)))
        const bases = ids.map(extractBase).filter(Boolean)
        return { ids, bases }
    }

    const findParticipant = (jid) => {
        const norm = decodeJid(String(jid || ''))
        const base = extractBase(norm)
        return participants.find(p => {
            const info = participantIds(p)
            return info.ids.includes(norm) || (base && info.bases.includes(base))
        }) || null
    }

    let chosen = null
    for (const rawTarget of rawTargets) {
        let normTarget = decodeJid(String(rawTarget))
        if (!normTarget) continue
        if (normTarget.endsWith('@lid') && typeof resolveLidToPnJid === 'function') {
            try {
                const resolvedPn = await resolveLidToPnJid(conn, from, normTarget)
                if (resolvedPn) normTarget = decodeJid(resolvedPn) || normTarget
            } catch {}
        }
        const found = findParticipant(rawTarget) || findParticipant(normTarget)
        if (participants.length && !found) continue
        if (found) {
            const phone = found.phoneNumber || (String(found.id || '').endsWith('@s.whatsapp.net') ? found.id : null)
            if (phone) {
                const phoneText = String(phone)
                normTarget = decodeJid(phoneText.includes('@') ? phoneText : phoneText + '@s.whatsapp.net')
            } else if (found.id) {
                normTarget = decodeJid(found.id)
            }
        }
        chosen = normTarget
        break
    }

    if (!chosen) {
        if (silenced) return
        return reply('> `El mencionado no está en este grupo`')
    }

    if (!global.db.data.chats[from]) global.db.data.chats[from] = {}
    global.db.data.chats[from].primaryBot = chosen
    global.db.write()

    const iAmTarget = typeof global.isBotMatchingPrimary === 'function'
        ? await global.isBotMatchingPrimary(conn, chosen, from)
        : extractBase(conn.user?.id) === extractBase(chosen)

    if (iAmTarget) {
        await reply('> `Bot configurado como primario en este grupo`\n> `Los demás bots permanecerán en silencio hasta usar ' + usedPrefix + 'delprimary`')
    }
    break
}
