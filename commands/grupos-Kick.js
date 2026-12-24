// category: grupos
case 'kick': {
    const desc = 'ᴇxᴘᴜʟsᴀʀ ᴍɪᴇᴍʙʀᴏ'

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
        const expulsados = []
        for (let user of usersToKick) {
            const targetJid = await resolveParticipantForGroup(conn, from, user)
            const resultado = await conn.groupParticipantsUpdate(from, [targetJid], 'remove')
            // Si WhatsApp devuelve un error para ese participante, no se expulsó
            const fallo = Array.isArray(resultado) && resultado.length > 0 &&
                resultado.every(r => r?.status && String(r.status) !== '200')
            if (!fallo) expulsados.push(targetJid)
        }
        await reply(`> 🟢 *${usersToKick.length} usuario(s) expulsado(s)*`)

        // Despedida: se dispara desde el propio comando porque, cuando el bot expulsa,
        // el evento group-participants.update puede no llegar o no procesarse.
        // Si el evento sí llega, handleGroupParticipants descarta el duplicado.
        // Respeta el ajuste de despedida (.bye on/off) y setprimary.
        if (expulsados.length && typeof global.handleGroupParticipants === 'function') {
            await global.handleGroupParticipants(conn, {
                id: from,
                participants: expulsados,
                action: 'remove',
                author: conn.user?.id
            })
        }
    } catch (e) {
        reply(`> *✐ Error:* ${e.message}`)
    }
    break
}