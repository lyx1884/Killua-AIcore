// category: info
case 'link': {
  const desc = 'ʟɪɴᴋs ᴏғɪᴄɪᴀʟ'
  const { generateWAMessageFromContent, prepareWAMessageMedia, proto } = await import('@whiskeysockets/baileys')

  const caption = `*┏━━━━❏*
┃ \`Grupo\`: *Oficial de Killua*
┃ \`Canal\`: *Oficial de Killua*
*┗━━━━❏*`

  const button = (display_text, url) => ({
    name: 'cta_url',
    buttonParamsJson: JSON.stringify({
      display_text,
      url,
      merchant_url: url
    })
  })

  const media = await prepareWAMessageMedia(
    { image: { url: 'https://cdn.nexylight.xyz/files/jh7j3j0t.jpeg' } },
    { upload: conn.waUploadToServer }
  )

  const message = generateWAMessageFromContent(from, {
    interactiveMessage: proto.Message.InteractiveMessage.create({
      body: { text: caption },
      footer: { text: 'Killua-AiV2' },
      header: {
        hasMediaAttachment: true,
        imageMessage: media.imageMessage
      },
      nativeFlowMessage: {
        buttons: [
          button('𝐔𝐍𝐈𝐑𝐒𝐄 𝐀𝐋 𝐆𝐑𝐔𝐏𝐎', 'https://chat.whatsapp.com/GcKYCybjR5qCEhvqUtomjM'),
          button('𝐒𝐄𝐆𝐔𝐈𝐑 𝐄𝐋 𝐂𝐀𝐍𝐀𝐋', 'https://whatsapp.com/channel/0029Vb6qRXP5vKA9hDLamf29')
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