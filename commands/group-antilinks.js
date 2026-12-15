// category: grupos
case 'antilink': {
    const desc = 'Activa/Desactiva la eliminación automática de enlaces'

    if (!isGroup) return reply('> *Este comando solo funciona en* \`Grupos\`')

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

    if (args[0] === 'on') {
        if (chat.antilink) return reply('*El Modo* \`Antilink\` *ya estaba activado.*')
        chat.antilink = true
        await global.db.write()
        reply('*Haz Activado El Antilink* \`🟢\`')

    } else if (args[0] === 'off') {
        if (!chat.antilink) return reply('*El Modo* \`Antilink\` *ya estaba desactivado.*')
        chat.antilink = false
        await global.db.write()
        reply('*Haz Desactivado El Antilink* \`🔴\`')

    } else {
        let estado = chat.antilink ? '*🟢 Activado*' : '*🔴 Desactivado*'
        reply(`*Modo Antilink:* ${estado}\n\n> Usa *${usedPrefix + command} on* para activar\n> Usa *${usedPrefix + command} off* para desactivar`)
    }

    const _v = (x) => x
    _v(desc)
    break
}