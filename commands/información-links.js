// category: info
case 'link': {
  const desc = 'ʟɪɴᴋs ᴏғɪᴄɪᴀʟ'

  const caption = `*┏━━━━❏*
┃ \`Grupo\`: *Oficial de Killua-AiCore*
┃ \`Canal\`: *Oficial de Killua-AiCore*
*┗━━━━❏*

> Toca un botón para unirte directamente.`

  await conn.sendMessage(from, {
    text: caption,
    footer: 'Killua-AiCore V2',
    nativeFlowMessage: {
      buttons: [
        {
          name: 'cta_url',
          buttonParamsJson: JSON.stringify({
            display_text: '👥 Unirse al Grupo',
            url: 'https://chat.whatsapp.com/GcKYCybjR5qCEhvqUtomjM'
          })
        },
        {
          name: 'cta_url',
          buttonParamsJson: JSON.stringify({
            display_text: '📢 Seguir el Canal',
            url: 'https://whatsapp.com/channel/0029Vb6qRXP5vKA9hDLamf29'
          })
        }
      ]
    },
    contextInfo: {
      forwardingScore: 0,
      isForwarded: false
    }
  }, { quoted: msg })

  await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
  break
}