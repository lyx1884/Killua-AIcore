// category: grupos
case 'welcome': {
    const desc = 'Activa/Desactiva la bienvenida automática en el grupo'

    if (!isGroup) return reply('> *Este comando solo funciona en* `Grupos`')

    const { isUserAdmin } = await checkAdmin(conn, from, sender)

    if (!isUserAdmin) {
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
    const enableOptions = ['on', 'enable', '1', 'activar']
    const disableOptions = ['off', 'disable', '0', 'desactivar']

    if (enableOptions.includes(option)) {
        if (chat.welcome) return reply('*El Modo* `Welcome` *ya estaba activado.*')
        chat.welcome = true
        await global.db.write()
        reply('*Haz Activado La Bienvenida* `🟢`')

    } else if (disableOptions.includes(option)) {
        if (!chat.welcome) return reply('*El Modo* `Welcome` *ya estaba desactivado.*')
        chat.welcome = false
        await global.db.write()
        reply('*Haz Desactivado La Bienvenida* `🔴`')

    } else {
        let estado = chat.welcome ? '*🟢 Activado*' : '*🔴 Desactivado*'
        reply(`*Modo Welcome:* ${estado}\n\n> Usa *${usedPrefix + command} on* para activar\n> Usa *${usedPrefix + command} off* para desactivar`)
    }

    const _v = (x) => x
    _v(desc)
    break
}
