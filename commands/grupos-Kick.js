// category: grupos
case 'kick': {
    const desc = 'Expulsar miembros del grupo'

    if (!isGroup) return reply('> Este comando solo funciona en `Grupos`')

    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender, altSender)
    if (!isUserAdmin) return reply('> Solo `administradores` pueden usar este comando')
    if (!isBotAdmin) return reply('> Necesito ser `admin` para expulsar miembros')

    let usersToKick = []

    // OPCIÓN 1: Responder a un mensaje
    if (msg.message?.extendedTextMessage?.contextInfo?.participant) {
        usersToKick = [msg.message.extendedTextMessage.contextInfo.participant]
    }
    // OPCIÓN 2: Mencionar usuarios
    else if (msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.length > 0) {
        usersToKick = msg.message.extendedTextMessage.contextInfo.mentionedJid
    }
    else if (args[0]) {
        const number = args[0].replace(/\D/g, '')
        if (number) usersToKick = [`${number}@s.whatsapp.net`]
    }

    if (usersToKick.length === 0) {
        return reply('*Responde* al `mensaje` o `menciona` a la persona que quieres expulsar')
    }

    // Verificar que no sea el bot
    for (let user of usersToKick) {
        if (await isSelfBot(conn, user)) {
            return reply('*No puedo expulsarme a mí mismo*')
        }
    }

    try {
        for (let user of usersToKick) {
            const targetJid = await resolveParticipantForGroup(conn, from, user)
            await conn.groupParticipantsUpdate(from, [targetJid], 'remove')
        }
        await reply(`> 🟢 *${usersToKick.length} usuario(s) expulsado(s)*`)
    } catch (e) {
        reply(`> *✐ Error:* ${e.message}`)
    }
    break
}