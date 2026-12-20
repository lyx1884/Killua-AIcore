// category: utilidades
case 'ver': {
  const desc = 'ᴠᴇʀ ᴄᴏɴᴛᴇɴɪᴅᴏ ᴏᴄᴜʟᴛᴏ'

  const { downloadContentFromMessage, extractMessageContent } = await import('@whiskeysockets/baileys')

  const ctxInfo = msg.message?.extendedTextMessage?.contextInfo
    || msg.message?.imageMessage?.contextInfo
    || msg.message?.videoMessage?.contextInfo
    || msg.message?.audioMessage?.contextInfo
    || msg.message?.documentMessage?.contextInfo
    || msg.message?.stickerMessage?.contextInfo
    || {}

  const quoted = ctxInfo?.quotedMessage
  if (!quoted) {
    return reply('🌾 *Responde a un mensaje de una sola vez usando* `.ver`')
  }

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  try {
    const content = extractMessageContent(quoted)
    if (!content) throw new Error('No se pudo extraer el contenido')

    const messageType = Object.keys(content)[0]
    const mediaMessage = content[messageType]

    if (!['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage'].includes(messageType)) {
      throw new Error('Ese mensaje no contiene media válida')
    }

    const stream = await downloadContentFromMessage(
      mediaMessage,
      messageType.replace('Message', '')
    )

    if (!stream) throw new Error('No se pudo descargar el contenido')

    let buffer = Buffer.from([])
    for await (const chunk of stream) {
      buffer = Buffer.concat([buffer, chunk])
    }

    const caption = mediaMessage.caption || ''

    if (/video/i.test(messageType)) {
      await conn.sendMessage(from, {
        video: buffer,
        caption,
        mimetype: 'video/mp4'
      }, { quoted: msg })
    } else if (/image/i.test(messageType)) {
      await conn.sendMessage(from, {
        image: buffer,
        caption
      }, { quoted: msg })
    } else if (/audio/i.test(messageType)) {
      await conn.sendMessage(from, {
        audio: buffer,
        mimetype: 'audio/ogg; codecs=opus',
        ptt: mediaMessage.ptt || false
      }, { quoted: msg })
    } else if (/sticker/i.test(messageType)) {
      await conn.sendMessage(from, {
        sticker: buffer
      }, { quoted: msg })
    } else if (/document/i.test(messageType)) {
      await conn.sendMessage(from, {
        document: buffer,
        mimetype: mediaMessage.mimetype || 'application/octet-stream',
        fileName: mediaMessage.fileName || 'archivo'
      }, { quoted: msg })
    }

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en ver:', e?.message)
    await reply(`> ✐ \`Error:\` *${e.message}*`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  }
  break
}