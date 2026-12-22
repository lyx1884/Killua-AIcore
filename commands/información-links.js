// category: info
case 'link': {
  const desc = 'ʟɪɴᴋs ᴅᴇʟ ɢʀᴜᴘᴏ ʏ ᴄᴀɴᴀʟ'

  const contextInfo = {
    forwardingScore: 1,
    isForwarded: true,
    forwardedNewsletterMessageInfo: {
      newsletterJid: '120363422673025255@newsletter',
      newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
      serverMessageId: 100
    }
  }

  const caption = `*┏━━━━❏*
┃ \`Grupo\`: *https://chat.whatsapp.com/GcKYCybjR5qCEhvqUtomjM*
┃ \`Canal\`: *https://whatsapp.com/channel/0029Vb6qRXP5vKA9hDLamf29*
*┗━━━━❏*

> Toca un botón para unirte directamente.`

  const buttons = [
    {
      buttonId: 'grupo',
      buttonText: { displayText: '👥 Unirse al Grupo' },
      type: 1
    },
    {
      buttonId: 'canal',
      buttonText: { displayText: '📢 Seguir el Canal' },
      type: 1
    }
  ]

  await conn.sendMessage(from, {
    text: caption,
    footer: 'Killua-AiCore V2',
    buttons,
    headerType: 1,
    contextInfo
  }, { quoted: msg })

  await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
  break
}