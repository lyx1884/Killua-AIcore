// category: utilidades
case 'delprimary': {
    const desc = 'ǫᴜɪᴛᴀʀ ʙᴏᴛ ᴘʀɪᴍᴀʀɪᴏ'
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

    const previousPrimary = currentPrimary || global.db.data.chats[from]?.lastPrimaryBot || null
    if (!previousPrimary) return

    const wasPrimary = typeof global.isBotMatchingPrimary === 'function'
        ? await global.isBotMatchingPrimary(conn, previousPrimary, from)
        : iAmCurrentPrimary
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
