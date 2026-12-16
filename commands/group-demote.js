// category: grupos
case 'demote': {
    const desc = 'Quitar administrador a un miembro'

    if (!isGroup) return reply('> Este comando solo funciona en `Grupos`')

    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender, altSender)
    if (!isUserAdmin) return reply('> Solo `administradores` pueden usar este comando')
    if (!isBotAdmin) return reply('> Necesito ser `admin` para quitar rangos')

    let usersToDemote = []
    if (msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.length > 0) {
        usersToDemote = msg.message.extendedTextMessage.contextInfo.mentionedJid
    } else if (msg.message?.extendedTextMessage?.contextInfo?.participant) {
        usersToDemote = [msg.message.extendedTextMessage.contextInfo.participant]
    } else if (args.length > 0) {
        usersToDemote = [args[0].replace('@', '').replace(/\D/g, '') + '@s.whatsapp.net']
    }

    if (usersToDemote.length === 0) {
        return reply('@*Menciona*, `responde` o `ingresa` *el número para degradar*')
    }

    try {
        for (let user of usersToDemote) {
            if (await isSelfBot(conn, user)) continue
            const targetJid = await resolveParticipantForGroup(conn, from, user)
            await conn.groupParticipantsUpdate(from, [targetJid], 'demote')
        }
        await reply(`> ⬇️ *${usersToDemote.length} usuario(s) degradado(s)*`)
    } catch (e) {
        reply(`> *✐ Error:* ${e.message}`)
    }
    break
}
