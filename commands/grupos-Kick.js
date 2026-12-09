// category: grupos
case 'kick': {
    const desc = 'Expulsar miembros del grupo'

    // Función checkAdmin local
    const checkAdmin = async (conn, groupId, userId) => {
        try {
            const groupMetadata = await conn.groupMetadata(groupId)
            const participant = groupMetadata.participants.find(p => p.id === userId)
            return {
                isUserAdmin: participant?.admin === 'admin' || participant?.admin === 'superadmin',
                isBotAdmin: groupMetadata.participants.find(p => p.id === conn.user.id)?.admin !== null
            }
        } catch {
            return { isUserAdmin: false, isBotAdmin: false }
        }
    }

    if (!isGroup) return reply('> 🪵 Este comando solo funciona en \`Grupos\`')

    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender)
    if (!isUserAdmin) return reply('> 👑 Solo \`administradores\` pueden usar este comando')
    if (!isBotAdmin) return reply('> ⚠️ Necesito ser \`admin\` para expulsar miembros')

    let usersToKick = []

    // OPCIÓN 1: Responder a un mensaje
    if (msg.message?.extendedTextMessage?.contextInfo?.participant) {
        usersToKick = [msg.message.extendedTextMessage.contextInfo.participant]
    }
    // OPCIÓN 2: Mencionar usuarios
    else if (msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.length > 0) {
        usersToKick = msg.message.extendedTextMessage.contextInfo.mentionedJid
    }
    else {
        return reply('🌾 *Responde* al mensaje o *menciona* a la persona que quieres expulsar')
    }

    // Verificar que no sea el bot
    const botId = conn.user.id.split(':')[0] + '@s.whatsapp.net'
    if (usersToKick.includes(botId)) {
        return reply('🌱 No puedo expulsarme a mí mismo')
    }

    try {
        for (let user of usersToKick) {
            await conn.groupParticipantsUpdate(from, [user], 'remove')
        }
        await reply(`> ✅ *${usersToKick.length} usuario(s) expulsado(s)*`)
    } catch (e) {
        reply(`> ✐ Error: ${e.message}`)
    }
    break
}