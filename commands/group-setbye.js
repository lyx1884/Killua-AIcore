// category: grupos
case 'setbye': {
    const desc = 'Personaliza la frase inferior del mensaje de despedida'

    if (!isGroup) return reply('> *Este comando solo funciona en* `Grupos`')

    const { isUserAdmin } = await checkAdmin(conn, from, sender)

    if (!isUserAdmin) {
        return reply(`*El comando* \`${command}\` solo puede ser usado por \`administradores\` del grupo.`)
    }

    if (!text) {
        return reply(`*Uso:* \`${usedPrefix + command} <frase>\`\n\n> Puedes usar:\n> *@user* - Menciona al usuario\n> *@group* - Nombre del grupo\n> *@count* - Número de miembros`)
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

    chat.sBye = text
    await global.db.write()
    reply('*Frase de despedida actualizada correctamente* `🟢`')

    const _v = (x) => x
    _v(desc)
    break
}
