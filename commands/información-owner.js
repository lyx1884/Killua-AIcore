// category: info
case 'contacto':
case 'escribeme': {
  const desc = 'ᴄᴏɴᴛᴀᴄᴛᴏ ᴅᴇʟ ᴄʀᴇᴀᴅᴏʀ'
  const { generateWAMessageFromContent, prepareWAMessageMedia, proto } = await import('@whiskeysockets/baileys')

  const caption = `*┏━━━━❏*
┃ \`Creador\`: *Killua-AiCore*
┃ \`Soporte\`: *Disponible 24/7*
┃ \`Ayuda\`: *Dudas y reportes*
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
    { image: { url: 'https://cdn.nexylight.xyz/files/dq6o4dtw.jpeg' } },
    { upload: conn.waUploadToServer }
  )

  const message = generateWAMessageFromContent(from, {
    interactiveMessage: proto.Message.InteractiveMessage.create({
      body: { text: caption },
      footer: { text: '' },
      header: {
        hasMediaAttachment: true,
        imageMessage: media.imageMessage
      },
      nativeFlowMessage: {
        buttons: [
          button('💬 Escribirme', 'https://wa.me/16693024950')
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

  await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
  break
}