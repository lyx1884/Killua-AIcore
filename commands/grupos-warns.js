/*
 # ------------√ ×------------
    # Warns System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comandos .warn, .unwarn y .warns para advertir miembros y ver advertencias
 # ------------√ ×------------
*/

// category: grupos
case 'warn': {
    const descMap = { warn: 'ᴀᴅᴠᴇʀᴛɪʀ ᴍɪᴇᴍʙʀᴏ', unwarn: 'ǫᴜɪᴛᴀʀ ᴀᴅᴠᴇʀᴛᴇɴᴄɪᴀ', warns: 'ᴠᴇʀ ᴀᴅᴠᴇʀᴛᴇɴᴄɪᴀs' };
    if (!isGroup) return reply('*Este comando solo funciona en* `grupos`')
    const G = await import('./src/sistema/group-tools.js')
    const { isUserAdmin, isBotAdmin, participants } = await checkAdmin(conn, from, sender, altSender)
    if (!isUserAdmin && !isOwner) {
        await G.react(conn, from, msg, '❌')
        return reply('> Solo `administradores` pueden advertir miembros')
    }
    const rawTarget = G.targetFromMessage(msg, args)
    if (!rawTarget) {
        await G.react(conn, from, msg, '❌')
        return reply('⚠️ *Responde al mensaje o menciona a quien quieres advertir*\n\n*Ejemplo:* `' + usedPrefix + 'warn @usuario motivo`')
    }
    const ids = await G.idsOf(conn, rawTarget)
    const target = G.findParticipant(participants, ids) 
    if (!target) {
        await G.react(conn, from, msg, '❌')
        return reply('> `Ese usuario no está en el grupo.`')
    }
    if (await G.isBotParticipant(conn, target)) return reply('*No puedo advertir al bot*')
    if (G.isAdminParticipant(target)) {
        await G.react(conn, from, msg, '❌')
        return reply('> `No se puede advertir a un administrador del grupo.`')
    }
    if (await G.isOwnerParticipant(conn, target)) {
        await G.react(conn, from, msg, '❌')
        return reply('> `No se puede advertir al owner del bot.`')
    }
    const ci = G.contextInfoOf(msg)
    let motivo = String(text || '')
    for (const m of (ci?.mentionedJid || [])) motivo = motivo.replace('@' + G.baseOf(m), '')
    motivo = motivo.replace(/@\d{6,}/g, '').trim() || 'Sin motivo'
    if (motivo.length > 200) motivo = motivo.slice(0, 200)

    const key = G.mentionJid(target)
    if (!global.db.data.chats[from]) global.db.data.chats[from] = {}
    const chat = global.db.data.chats[from]
    if (!chat.warns || typeof chat.warns !== 'object') chat.warns = {}
    const allIds = [...ids, ...[target.id, target.lid, target.phoneNumber, target.jid].filter(Boolean).map(G.normJid)]
    let entryKey = allIds.find(k => chat.warns[k]) || key
    const entry = chat.warns[entryKey] || { count: 0, motivos: [] }
    entry.count = (entry.count || 0) + 1
    entry.motivos = [...(entry.motivos || []), motivo].slice(-3)
    chat.warns[entryKey] = entry
    const mention = key
    const label = G.baseOf(mention)

    if (entry.count >= 3) {
        if (!isBotAdmin) {
            await global.db.write()
            await G.react(conn, from, msg, '❌')
            return conn.sendMessage(from, { text: '⚠️ @' + label + ' llegó a *3/3* advertencias, pero necesito ser `admin` para expulsarlo.', mentions: [mention] }, { quoted: msg })
        }
        try {
            const kickId = await resolveParticipantForGroup(conn, from, target.id || mention)
            await conn.groupParticipantsUpdate(from, [kickId], 'remove')
            delete chat.warns[entryKey]
            await global.db.write()
            await G.react(conn, from, msg, '✅')
            return conn.sendMessage(from, { text: '🚫 @' + label + ' acumuló *3/3* advertencias y fue *expulsado* del grupo.\n> `Motivo:` ' + motivo, mentions: [mention] }, { quoted: msg })
        } catch (e) {
            await global.db.write()
            await G.react(conn, from, msg, '❌')
            return reply('> *✐ No pude expulsar al usuario:* ' + e.message)
        }
    }
    await global.db.write()
    await G.react(conn, from, msg, '✅')
    return conn.sendMessage(from, { text: '⚠️ *Advertencia para* @' + label + '\n┃ `Advertencias:` *' + entry.count + '/3*\n┃ `Motivo:` ' + motivo + '\n\n> _A las 3 advertencias será expulsado._', mentions: [mention] }, { quoted: msg })
    break
}

case 'unwarn': {
    if (!isGroup) return reply('*Este comando solo funciona en* `grupos`')
    const G = await import('./src/sistema/group-tools.js')
    const { isUserAdmin, participants } = await checkAdmin(conn, from, sender, altSender)
    if (!isUserAdmin && !isOwner) {
        await G.react(conn, from, msg, '❌')
        return reply('> Solo `administradores` pueden quitar advertencias')
    }
    const rawTarget = G.targetFromMessage(msg, args)
    if (!rawTarget) {
        await G.react(conn, from, msg, '❌')
        return reply('*Responde al mensaje o menciona a quien quieres quitarle una advertencia*')
    }
    const ids = await G.idsOf(conn, rawTarget)
    const target = G.findParticipant(participants, ids)
    const chat = global.db.data.chats[from] || {}
    const warns = chat.warns || {}
    const candidates = [...ids, rawTarget, target?.id, target?.lid, target?.phoneNumber, target?.jid].filter(Boolean).map(G.normJid)
    const entryKey = Object.keys(warns).find(k => candidates.includes(G.normJid(k)) || candidates.some(c => c.split('@')[1] === G.normJid(k).split('@')[1] && G.baseOf(c) === G.baseOf(k)))
    const mention = target ? G.mentionJid(target) : G.normJid(rawTarget)
    if (!entryKey || !warns[entryKey]?.count) {
        await G.react(conn, from, msg, '❌')
        return conn.sendMessage(from, { text: '✅ @' + G.baseOf(mention) + ' no tiene advertencias.', mentions: [mention] }, { quoted: msg })
    }
    warns[entryKey].count -= 1
    if (warns[entryKey].motivos?.length) warns[entryKey].motivos.pop()
    const left = warns[entryKey].count
    if (left <= 0) delete warns[entryKey]
    await global.db.write()
    await G.react(conn, from, msg, '✅')
    return conn.sendMessage(from, { text: '✅ *Se quitó 1 advertencia a* @' + G.baseOf(mention) + '\n> `Advertencias:` *' + Math.max(0, left) + '/3*', mentions: [mention] }, { quoted: msg })
    break
}

case 'warns': {
    if (!isGroup) return reply('*Este comando solo funciona en* `grupos`')
    const G = await import('./src/sistema/group-tools.js')
    const { participants } = await checkAdmin(conn, from, sender, altSender)
    const rawTarget = G.targetFromMessage(msg, args) || realSender || sender
    const ids = await G.idsOf(conn, rawTarget, rawTarget === (realSender || sender) ? altSender : undefined)
    const target = G.findParticipant(participants, ids)
    const warns = global.db.data.chats[from]?.warns || {}
    const candidates = [...ids, rawTarget, target?.id, target?.lid, target?.phoneNumber, target?.jid].filter(Boolean).map(G.normJid)
    const entryKey = Object.keys(warns).find(k => candidates.some(c => G.normJid(k) === c || (c.split('@')[1] === G.normJid(k).split('@')[1] && G.baseOf(c) === G.baseOf(k))))
    const entry = entryKey ? warns[entryKey] : null
    const mention = target ? G.mentionJid(target) : G.normJid(rawTarget)
    const lines = ['⚠️ *Advertencias de* @' + G.baseOf(mention) + ': *' + (entry?.count || 0) + '/3*']
    if (entry?.motivos?.length) entry.motivos.forEach((m, i) => lines.push('┃ ' + (i + 1) + '. ' + m))
    await conn.sendMessage(from, { text: lines.join('\n'), mentions: [mention] }, { quoted: msg })
    await G.react(conn, from, msg, '✅')
    break
}
