// category: grupos
case 'setwelcome': {
    const desc = 'ᴄᴀᴍʙɪᴀʀ ʙɪᴇɴᴠᴇɴɪᴅᴀ'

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

    if (['reset', 'default', 'quitar', 'reiniciar'].includes(text.trim().toLowerCase())) {
        delete chat.sWelcome
        await global.db.write()
        return reply('*La frase de bienvenida de este grupo volvió a la predeterminada* `🟢`\n> Solo cambia en este grupo.')
    }

    chat.sWelcome = text
    await global.db.write()
    reply('*Frase de bienvenida de este grupo actualizada correctamente* `🟢`\n> Solo cambia en este grupo. Los demás grupos siguen igual.\n> Para volver a la frase predeterminada usa *' + usedPrefix + command + ' reset*')

    const _v = (x) => x
    _v(desc)
    break
}