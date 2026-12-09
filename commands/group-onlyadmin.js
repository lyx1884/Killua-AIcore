// category: grupos
case 'onlyadmin': 
case 'modoadmin': {
    const desc = 'Activa/Desactiva el modo solo administradores'

    if (!isGroup) return reply('> 🪵 Este comando solo funciona en \`Grupos\`')

    // Usar la función global checkAdmin
    const { isUserAdmin } = await checkAdmin(conn, from, sender)

    if (!isUserAdmin) {
        return reply(`🌴 *El comando* \`${command}\` *solo puede ser usado por administradores del grupo.*`)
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
        if (chat.modoadmin) return reply('*🌾 El modo* \`Solo Admin\` *ya estaba activado.*')
        chat.modoadmin = true
        await global.db.write()
        reply('🌾 *Modo Solo Admin* \`activado\`')

    } else if (args[0] === 'off') {
        if (!chat.modoadmin) return reply('*🌾 El modo* \`Solo Admin\` *ya estaba desactivado.*')
        chat.modoadmin = false
        await global.db.write()
        reply('🌾 *Modo Solo Admin* \`desactivado\`')

    } else {
        let estado = chat.modoadmin ? '✅ Activado' : '❌ Desactivado'
        reply(`*🛡 Modo Solo Admin:* ${estado}\n\n> Usa *${usedPrefix + command} on* para activar\n> Usa *${usedPrefix + command} off* para desactivar`)
    }

    const _v = (x) => x
    _v(desc)
    break
}