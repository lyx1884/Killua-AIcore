// category: grupos
case 'nsfw': {
    const desc = 'ɴsғᴡ ᴏɴ/ᴏғғ ᴘᴏʀ ɢʀᴜᴘᴏ'

    if (!isGroup) return reply('> *Este comando solo funciona en* `Grupos`')

    const { isUserAdmin } = await checkAdmin(conn, from, sender)

    if (!isUserAdmin && !isOwner) {
        return reply(`*El comando* \`${command}\` solo puede ser usado por \`administradores\` del grupo.`)
    }

    let chat = global.db.data.chats[from]
    if (!chat) {
        chat = {
            welcome: false,
            bye: false,
            antilink: false,
            economy: true,
            modoadmin: false,
            sWelcome: '',
            sBye: ''
        }
        global.db.data.chats[from] = chat
    }

    const option = (args[0] || '').toLowerCase()

    if (option === 'on') {
        if (chat.nsfw) return reply('*El Modo* `NSFW` *ya estaba activado en este grupo.*')
        chat.nsfw = true
        await global.db.write()
        reply('*Haz Activado El NSFW En Este Grupo* `🟢`')

    } else if (option === 'off') {
        if (!chat.nsfw) return reply('*El Modo* `NSFW` *ya estaba desactivado en este grupo.*')
        chat.nsfw = false
        await global.db.write()
        reply('*Haz Desactivado El NSFW En Este Grupo* `🔴`')

    } else {
        let estado = chat.nsfw ? '*🟢 Activado*' : '*🔴 Desactivado*'
        reply(`*Modo NSFW En Este Grupo:* ${estado}\n\n> Usa *${usedPrefix + command} on* para activar\n> Usa *${usedPrefix + command} off* para desactivar`)
    }

    const _v = (x) => x
    _v(desc)
    break
}
