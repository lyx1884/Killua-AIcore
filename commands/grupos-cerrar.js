// category: grupos
case 'close': {
    const desc = 'Cerrar el grupo (solo admins)'

    if (!isGroup) return reply('*Este comando solo funciona en* `Grupos`')

    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender, altSender)
    if (!isUserAdmin) return reply('> Solo \`administradores\` pueden usar este comando')
    if (!isBotAdmin) return reply('> Necesito ser \`admin\` para cerrar el grupo')

    try {
        await conn.groupSettingUpdate(from, 'announcement')
        
        const mensaje = `*┏━━━━❏*
┃ ✅ *Grupo cerrado*
┃ 👤 \`Por:\` @${sender.split('@')[0]}
┃ 🔒 \`Estado:\` *Solo administradores*
*┗━━━━❏*`

        await conn.sendMessage(from, { 
            text: mensaje,
            mentions: [sender]
        }, { quoted: msg })
        
    } catch (e) {
        reply(`*✐ Error:* ${e.message}`)
    }
    break
}