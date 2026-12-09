// category: grupo
case 'delete':
case 'del': {
    const desc = 'Eliminar un mensaje específico (solo admins/owner)'

    if (!isGroup) return reply('❌ *Este comando solo funciona en grupos*')

    // Verificar permisos
    const userAdminStatus = await checkAdmin(conn, from, sender)
    const isAdmin = userAdminStatus.isUserAdmin
    const isCreatorGlobal = global.owner && global.owner.some(o => sender.includes(o[0]))

    if (!isAdmin && !isCreatorGlobal) {
        return reply('👑 *Solo los administradores del grupo o el creador pueden usar este comando*')
    }

    // Obtener el mensaje a eliminar
    let targetMsg = null
    let targetKey = null

    const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
    const quotedKey = msg.message?.extendedTextMessage?.contextInfo?.stanzaId

    if (quotedMsg && quotedKey) {
        // Si respondió a un mensaje
        targetKey = {
            remoteJid: from,
            id: quotedKey,
            fromMe: false,
            participant: msg.message.extendedTextMessage.contextInfo.participant || sender
        }
        targetMsg = quotedMsg
    } else if (args[0]) {
        // Si pasó un ID de mensaje
        targetKey = {
            remoteJid: from,
            id: args[0],
            fromMe: false,
            participant: sender
        }
    }

    if (!targetKey) {
        return reply('📌 *Responde al mensaje que quieres eliminar*\n\nEjemplo: !delete (respondiendo al mensaje)')
    }

    try {
        // Verificar si el mensaje pertenece al bot o a un usuario normal
        const isBotMessage = targetKey.participant === conn.user.id || targetKey.fromMe

        // Si no es mensaje del bot, verificar que el usuario que pide borrar sea admin
        if (!isBotMessage && !isAdmin && !isCreatorGlobal) {
            return reply('> ❌ *Solo los administradores pueden eliminar mensajes de otros usuarios*')
        }

        // Eliminar el mensaje
        await conn.sendMessage(from, { delete: targetKey })

        // 🔴 ENVIAR CONFIRMACIÓN QUE NO SE BORRA
        await conn.sendMessage(from, { 
            text: `✅ *Mensaje eliminado* por @${sender.split('@')[0]}`,
            mentions: [sender]
        })

    } catch (error) {
        console.error('Error al eliminar mensaje:', error)
        reply(`> ❌ *Error al eliminar el mensaje*\n${error.message}`)
    }
    break
}