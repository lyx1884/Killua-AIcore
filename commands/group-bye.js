// category: grupos
case 'bye': {
    const desc = 'Activa/Desactiva la despedida automática en el grupo'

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
        if (chat.bye) return reply('*El Modo* `Bye` *ya estaba activado.*')
        chat.bye = true
        await global.db.write()
        reply('*Haz Activado La Despedida* `🟢`')

    } else if (disableOptions.includes(option)) {
        if (!chat.bye) return reply('*El Modo* `Bye` *ya estaba desactivado.*')
        chat.bye = false
        await global.db.write()
        reply('*Haz Desactivado La Despedida* `🔴`')

    } else {
        let estado = chat.bye ? '*🟢 Activado*' : '*🔴 Desactivado*'
        reply(`*Modo Bye:* ${estado}\n\n> Usa *${usedPrefix + command} on* para activar\n> Usa *${usedPrefix + command} off* para desactivar`)
    }

    const _v = (x) => x
    _v(desc)
    break
}
