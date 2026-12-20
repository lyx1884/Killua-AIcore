// category: utilidades
case 'ver': {
  const desc = 'ᴠᴇʀ ᴄᴏɴᴛᴇɴɪᴅᴏ ᴏᴄᴜʟᴛᴏ'

  const { downloadContentFromMessage } = await import('@whiskeysockets/baileys')

  // 1. Obtener el mensaje citado desde cualquier tipo de mensaje
  const getCtx = (m) => {
    if (!m) return null
    const inner = m.ephemeralMessage?.message || m.viewOnceMessage?.message || m.viewOnceMessageV2?.message || m.viewOnceMessageV2Extension?.message || m
    return inner?.extendedTextMessage?.contextInfo
      || inner?.imageMessage?.contextInfo
      || inner?.videoMessage?.contextInfo
      || inner?.audioMessage?.contextInfo
      || inner?.documentMessage?.contextInfo
      || inner?.stickerMessage?.contextInfo
      || {}
  }

  const ctxInfo = getCtx(msg.message)
  let quoted = ctxInfo?.quotedMessage

  if (!quoted) {
    return reply('🌾 *Responde a un mensaje de una sola vez usando* `.ver`')
  }

  // 2. Desenvolver TODAS las capas del mensaje citado
  for (let i = 0; i < 6; i++) {
    const inner = quoted?.ephemeralMessage?.message
      || quoted?.viewOnceMessage?.message
      || quoted?.viewOnceMessageV2?.message
      || quoted?.viewOnceMessageV2Extension?.message
      || quoted?.documentWithCaptionMessage?.message
      || quoted?.associatedChildMessage?.message
    if (inner) quoted = inner
    else break
  }

  // 3. Encontrar el tipo de media real
  const mediaKeys = ['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage']
  const messageType = mediaKeys.find(k => quoted?.[k])

  if (!messageType) {
    return reply('🌾 *Ese mensaje no contiene imagen, video, audio, sticker ni documento.*')
  }

  const mediaMessage = quoted[messageType]

  // 4. Validar que tenga url o directPath ANTES de descargar
  if (!mediaMessage?.url && !mediaMessage?.directPath) {
    return reply('⚠️ *No se pudo descargar el contenido.*\n> El mensaje ya expiró o WhatsApp no envió los datos de descarga (ViewOnce bloqueado).')
  }

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  try {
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

    if (messageType === 'imageMessage') {
      await conn.sendMessage(from, { image: buffer, caption }, { quoted: msg })
    } else if (messageType === 'videoMessage') {
      await conn.sendMessage(from, { video: buffer, caption, mimetype: 'video/mp4' }, { quoted: msg })
    } else if (messageType === 'audioMessage') {
      await conn.sendMessage(from, { audio: buffer, mimetype: 'audio/ogg; codecs=opus', ptt: mediaMessage.ptt || false }, { quoted: msg })
    } else if (messageType === 'stickerMessage') {
      await conn.sendMessage(from, { sticker: buffer }, { quoted: msg })
    } else if (messageType === 'documentMessage') {
      await conn.sendMessage(from, { document: buffer, mimetype: mediaMessage.mimetype || 'application/octet-stream', fileName: mediaMessage.fileName || 'archivo' }, { quoted: msg })
    }

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en ver:', e?.message)
    await reply(`> ✐ \`Error:\` *${e.message}*`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  }
  break
}