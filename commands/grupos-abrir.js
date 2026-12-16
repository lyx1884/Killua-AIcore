// category: grupos
case 'open': {
    const desc = 'Abrir el grupo (todos pueden enviar)'

    if (!isGroup) return reply('*Este comando solo funciona en* `Grupos`')

    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender, altSender)
    if (!isUserAdmin) return reply('> Solo \`administradores\` pueden usar este comando')
    if (!isBotAdmin) return reply('> Necesito ser \`admin\` para abrir el grupo')

    try {
        await conn.groupSettingUpdate(from, 'not_announcement')
        
        const mensaje = `*┏━━━━❏*
┃ ✅ *Grupo abierto*
┃ 👤 \`Por:\` @${sender.split('@')[0]}
┃ 🔓 \`Estado:\` *Todos pueden enviar*
*┗━━━━❏*`

        await conn.sendMessage(from, { 
            text: mensaje,
            mentions: [sender]  // ESTO HACE LA MENCIÓN
        }, { quoted: msg })
        
    } catch (e) {
        reply(`*✐ Error:* ${e.message}`)
    }
    break
}