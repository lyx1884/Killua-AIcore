// category: info
case 'link': {
  const desc = 'ʟɪɴᴋs ᴏғɪᴄɪᴀʟ'
  const { generateWAMessageFromContent, proto } = await import('@whiskeysockets/baileys')

  const caption = `*┏━━━━❏*
┃ \`Grupo\`: *Oficial de Killua-AiCore*
┃ \`Canal\`: *Oficial de Killua-AiCore*
*┗━━━━❏*

> Toca un botón para unirte directamente.`

  const button = (display_text, url) => ({
    name: 'cta_url',
    buttonParamsJson: JSON.stringify({
      display_text,
      url,
      merchant_url: url
    })
  })

  const message = generateWAMessageFromContent(from, {
    interactiveMessage: proto.Message.InteractiveMessage.create({
      body: { text: caption },
      footer: { text: 'Killua-AiCore V2' },
      header: { hasMediaAttachment: false },
      nativeFlowMessage: {
        buttons: [
          button('👥 Unirse al Grupo', 'https://chat.whatsapp.com/GcKYCybjR5qCEhvqUtomjM'),
          button('📢 Seguir el Canal', 'https://whatsapp.com/channel/0029Vb6qRXP5vKA9hDLamf29')
        ],
        messageVersion: 3
      }
    })
  }, { quoted: msg, userJid: conn.user.id })

  await conn.relayMessage(from, message.message, {
    messageId: message.key.id,
    additionalNodes: [
      {
        tag: 'biz',
        attrs: {},
        content: [
          {
            tag: 'interactive',
            attrs: { type: 'native_flow', v: '1' },
            content: [
              {
                tag: 'native_flow',
                attrs: { name: 'mixed', v: '9' }
              }
            ]
          }
        ]
      }
    ]
  })

  await conn.sendMessage(from, {
    react: { text: '✅', key: msg.key }
  })
  break
}