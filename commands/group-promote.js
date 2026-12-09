// category: grupos
case 'promote': {
    const desc = 'Dar administrador a un miembro'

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

    if (!isGroup) return reply('> 🪵 Este comando solo funciona en `Grupos`')

    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender)
    if (!isUserAdmin) return reply('> 👑 Solo `administradores` pueden usar este comando')
    if (!isBotAdmin) return reply('> ⚠️ Necesito ser `admin` para otorgar rangos')

    let usersToPromote = []
    if (msg.message?.extendedTextMessage?.contextInfo?.mentionedJid) {
        usersToPromote = msg.message.extendedTextMessage.contextInfo.mentionedJid
    } else if (msg.message?.extendedTextMessage?.contextInfo?.participant) {
        usersToPromote = [msg.message.extendedTextMessage.contextInfo.participant]
    } else if (args.length > 0) {
        usersToPromote = [args[0].replace('@', '') + '@s.whatsapp.net']
    }

    if (usersToPromote.length === 0) {
        return reply('✨ *Menciona*, `responde` o `ingresa` el número para dar admin')
    }

    try {
        for (let user of usersToPromote) {
            await conn.groupParticipantsUpdate(from, [user], 'promote')
        }
        await reply(`> ✅ *${usersToPromote.length} usuario(s) ascendido(s)*`)
    } catch (e) {
        reply(`> ✐ Error: ${e.message}`)
    }
    break
}
