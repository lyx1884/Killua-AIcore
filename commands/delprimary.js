// category: utilidades
case 'delprimary': {
    const desc = 'ǫᴜɪᴛᴀʀ ʙᴏᴛ ᴘʀɪᴍᴀʀɪᴏ'
    if (!isGroup) return reply('> `Solo funciona en grupos`')

    const admin = await checkAdmin(conn, from, sender, altSender)
    if (!isOwner && !admin.isUserAdmin) {
        return reply('> `Solo administradores pueden usar este comando`')
    }

    if (!global.db.data.chats[from]?.primaryBot) {
        return reply('> `Este grupo no tiene bot primario`')
    }

    delete global.db.data.chats[from].primaryBot
    global.db.write()

    await reply('> `Bot primario eliminado en este grupo`\n> `Todos los bots vuelven a responder`')
    break
}