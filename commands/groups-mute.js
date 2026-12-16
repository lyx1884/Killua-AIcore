case 'mute': {
    if (!isGroup) return reply('🕷 *Este comando solo funciona en grupos*')

    const userAdminStatus = await checkAdmin(conn, from, sender, altSender)
    const isAdmin = userAdminStatus.isUserAdmin

    if (!isAdmin && !isOwner) {
        return reply('*Solo los `administradores` del grupo o el `creador` pueden usar este comando*')
    }

    if (!userAdminStatus.isBotAdmin) {
        return reply('*El bot necesita ser `administrador` del grupo para usar este comando*')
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

    if (!target) {
        return reply('*@Menciona al usuario, responde a su mensaje o proporciona su número*\n\nEjemplos:\n.mute @usuario\n.mute 52********')
    }

    if (!target.includes('@')) target = `${target}@s.whatsapp.net`
    target = await resolveParticipantForGroup(conn, from, target)
    if (await isSelfBot(conn, target)) return reply('*No puedo silenciarme a mí mismo...*')

    const targetAdminStatus = await checkAdmin(conn, from, target)
    if (targetAdminStatus.isUserAdmin) {
        return reply('*No puedes silenciar a un `administrador` del grupo*')
    }

    // 🔴 VALIDACIÓN DEL CREADOR ELIMINADA - Comenta estas líneas
    // const isTargetCreator = global.owner && global.owner.some(o => target.includes(o[0]))
    // if (isTargetCreator) return reply('❗️ *No puedes silenciar al creador del bot*')

    if (!global.db.data.mutedUsers) global.db.data.mutedUsers = {}
    const targetIds = await getUserIdentifiers(conn, target)
    const muteEntry = {
        groupId: from,
        mutedAt: Date.now(),
        mutedBy: sender
    }
    for (const id of targetIds) {
        global.db.data.mutedUsers[id] = muteEntry
    }
    global.db.write()

    await conn.sendMessage(from, {
        text: `*Usuario* \`silenciado\`\n\n@${target.split('@')[0]} ha sido \`silenciado.\` Todos sus mensajes serán eliminados automáticamente.\n\n> Para desilenciar usa: .unmute @${target.split('@')[0]}`,
        mentions: [target]
    })

    await conn.sendMessage(from, { react: { text: '🔇', key: msg.key } })
    break
}