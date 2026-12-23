case 'setprimary': {
    if (!isGroup) return reply('> `Solo funciona en grupos`')

    const admin = await checkAdmin(conn, from, sender, altSender)
    if (!isOwner && !admin.isUserAdmin) {
        return reply('> `Solo administradores pueden usar este comando`')
    }

    const ctxInfo =
        msg.message?.extendedTextMessage?.contextInfo ||
        msg.message?.imageMessage?.contextInfo ||
        msg.message?.videoMessage?.contextInfo
    const mentions = ctxInfo?.mentionedJid || []

    if (!mentions.length) {
        return reply('> `Menciona al bot que quieres como primario`\n> `Ejemplo: /setprimary @bot`')
    }

    const allBots = [global.mainConn, ...(global.conns || [])].filter(Boolean)
    const botJids = allBots
        .map(c => decodeJid(c.user?.id || c.user?.lid || ''))
        .filter(Boolean)

    const targetBot = mentions.find(m => botJids.includes(decodeJid(m)))

    if (!targetBot) {
        return reply('> `El mencionado no es un bot conectado`')
    }

    const targetNorm = decodeJid(targetBot)

    if (!global.db.data.chats[from]) global.db.data.chats[from] = {}
    global.db.data.chats[from].primaryBot = targetNorm
    global.db.write()

    const myId = decodeJid(conn.user?.id || '')
    const myLid = decodeJid(conn.user?.lid || '')

    if (myId === targetNorm || myLid === targetNorm) {
        await reply('> `Bot configurado como primario en este grupo`')
    }
    break
}