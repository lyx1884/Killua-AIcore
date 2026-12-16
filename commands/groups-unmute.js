// category: grupo
case 'unmute': {
    const desc = 'Quita el silencio a un miembro'

    if (!isGroup) return reply('*Este comando solo funciona en `grupos`')

    const userAdminStatus = await checkAdmin(conn, from, sender, altSender)
    const isAdmin = userAdminStatus.isUserAdmin

    if (!isAdmin && !isOwner) {
        return reply('*Solo los* `administradores` *del grupo o el* `creador` *pueden usar este comando*')
    }

    let target = null

    const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
    const mentionedJid = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid

    if (quotedMsg) {
        const quotedKey = msg.message.extendedTextMessage.contextInfo.participant || 
                          msg.message.extendedTextMessage.contextInfo.remoteJid
        if (quotedKey) target = quotedKey
    } else if (mentionedJid && mentionedJid.length > 0) {
        target = mentionedJid[0]
    } else if (args[0]) {
        let number = args[0].replace(/\D/g, '')
        if (number) target = `${number}@s.whatsapp.net`
    }

    if (!target) return reply('❕️ *Menciona al usuario o responde a su mensaje*')
    if (!target.includes('@')) target = `${target}@s.whatsapp.net`
    target = await resolveParticipantForGroup(conn, from, target)

    if (global.db.data.mutedUsers) {
        const targetIds = await getUserIdentifiers(conn, target)
        let changed = false
        for (const id of targetIds) {
            if (global.db.data.mutedUsers[id]) {
                delete global.db.data.mutedUsers[id]
                changed = true
            }
        }
        if (changed) global.db.write()
    }

    await conn.sendMessage(from, {
        text: `*Usuario desilenciado*\n\n@${target.split('@')[0]} ya puede enviar mensajes nuevamente`,
        mentions: [target]
    })

    await conn.sendMessage(from, { react: { text: '🔊', key: msg.key } })
    break
}