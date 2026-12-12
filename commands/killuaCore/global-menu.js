case 'cmdlist': case 'killualist': case 'comandos': case 'help': case 'menu': {
    const desc = 'Ver la lista de comandos'
    
    await conn.sendMessage(from, { react: { text: '⚡️', key: msg.key } })

    const menuResult = menuContent(pushName, usedPrefix, global.botName, global.dev, false, body, senderNumber)

    await conn.sendMessage(from, {
        video: getMenuVideo(),
        caption: menuResult.text,
        gifPlayback: true,
        contextInfo: {
            forwardingScore: 1,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: '120363422673025255@newsletter',
                newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
                serverMessageId: 100
            }
        }
    }, { quoted: msg })

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
    break
}