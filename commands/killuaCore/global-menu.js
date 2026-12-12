case 'menu': {
    const desc = 'Ver la lista de comandos'

    await conn.sendMessage(from, {
        react: { text: '⚡️', key: msg.key }
    })

    const menuResult = menuContent(
        pushName,
        usedPrefix,
        global.botName,
        global.dev,
        false,
        body,
        senderNumber
    )

    await conn.sendMessage(from, {
        video: getMenuVideo(),
        mimetype: 'video/quicktime',
        fileName: 'media-menu.mov',
        caption: menuResult.text,
        gifPlayback: true,
        contextInfo: {
            forwardingScore: 1,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: '120363422673025255@newsletter',
                newsletterName: '✐ 𝐊𝐢𝐥𝐥𝐮𝐚-𝐖𝐚 𝐂𝐨𝐫𝐞 𝐎𝐟𝐟𝐢𝐜𝐢𝐚𝐥',
                serverMessageId: 100
            }
        }
    }, { quoted: msg })

    await conn.sendMessage(from, {
        react: { text: '✅', key: msg.key }
    })

    break
}