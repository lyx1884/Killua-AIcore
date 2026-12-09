// category: grupos
case 'tagall': case 'todos': {
    const desc = 'Menciona a todos los miembros'
    
    if (!isGroup) return reply('⚠️ *Este comando solo funciona en* \`grupos\`')
    
    const { isUserAdmin } = await checkAdmin(conn, from, sender)
    if (!isUserAdmin) return reply('> *👑 Solo \`administradores\` pueden usar este comando*')
    
    const metadata = await conn.groupMetadata(from)
    const participants = metadata.participants.map(p => p.id)
    
    let mensaje = `*┏━━━━━━❏*
┃ \`TAG GENERAL - MENCION A TODOS\`
┃
┃ *Mensaje:* ${text || 'Sin mensaje'}
┃
`
    participants.forEach(p => {
        mensaje += `┃ @${p.split('@')[0]}\n`
    })
    mensaje += `*┗━━━━━━❏*`
    
    await conn.sendMessage(from, { 
        text: mensaje,
        mentions: participants
    }, { quoted: msg })
    break
}