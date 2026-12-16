// category: grupos
case 'promote': {
    const desc = 'Dar administrador a un miembro'

    if (!isGroup) return reply('> *Este comando solo funciona* en `Grupos`')

    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender, altSender)
    if (!isUserAdmin) return reply('> Solo `administradores` pueden usar este comando')
    if (!isBotAdmin) return reply('> Necesito ser `admin` para otorgar rangos')

    let usersToPromote = []
    if (msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.length > 0) {
        usersToPromote = msg.message.extendedTextMessage.contextInfo.mentionedJid
    } else if (msg.message?.extendedTextMessage?.contextInfo?.participant) {
        usersToPromote = [msg.message.extendedTextMessage.contextInfo.participant]
    } else if (args.length > 0) {
        usersToPromote = [args[0].replace('@', '').replace(/\D/g, '') + '@s.whatsapp.net']
    }

    if (usersToPromote.length === 0) {
        return reply('@*Menciona*, `responde` o `ingresa` el número para dar admin')
    }

    try {
        for (let user of usersToPromote) {
            const targetJid = await resolveParticipantForGroup(conn, from, user)
            await conn.groupParticipantsUpdate(from, [targetJid], 'promote')
        }
        await reply(`> ⬆️ *${usersToPromote.length} usuario(s) ascendido(s)*`)
    } catch (e) {
        reply(`> *✐ Error*: ${e.message}`)
    }
    break
}
