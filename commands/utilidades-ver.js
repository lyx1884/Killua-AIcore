// category: utilidades
case 'ver': {
  const desc = 'ᴠᴇʀ ᴄᴏɴᴛᴇɴɪᴅᴏ ᴏᴄᴜʟᴛᴏ'

  const { downloadMediaMessage, normalizeMessageContent } = await import('@whiskeysockets/baileys')
  const { default: P } = await import('pino')

  const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
    || msg.message?.imageMessage?.contextInfo?.quotedMessage
    || msg.message?.videoMessage?.contextInfo?.quotedMessage
    || msg.message?.audioMessage?.contextInfo?.quotedMessage
    || msg.message?.documentMessage?.contextInfo?.quotedMessage
    || msg.message?.stickerMessage?.contextInfo?.quotedMessage

  const ctxInfo = msg.message?.extendedTextMessage?.contextInfo
    || msg.message?.imageMessage?.contextInfo
    || msg.message?.videoMessage?.contextInfo
    || msg.message?.audioMessage?.contextInfo
    || msg.message?.documentMessage?.contextInfo
    || msg.message?.stickerMessage?.contextInfo
    || {}

  if (!quoted) {
    return reply('🌾 *Responde a un mensaje de una sola vez o media usando* `.ver`')
  }

  const unwrap = (raw) => {
    if (!raw || typeof raw !== 'object') return null
    let cur = normalizeMessageContent(raw) || raw
    const wrappers = [
      'ephemeralMessage',
      'viewOnceMessage',
      'viewOnceMessageV2',
      'viewOnceMessageV2Extension',
      'documentWithCaptionMessage',
      'associatedChildMessage'
    ]
    for (let i = 0; i < 4; i++) {
      let unwrapped = false
      for (const w of wrappers) {
        if (cur?.[w]?.message) {
          cur = normalizeMessageContent(cur[w].message) || cur[w].message
          unwrapped = true
          break
        }
      }
      if (!unwrapped) break
    }
    return cur
  }

  const inner = unwrap(quoted)
  if (!inner) return reply('🌾 *No se pudo leer el contenido del mensaje.*')

  const tipo = ['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage']
    .find(t => inner[t])

  if (!tipo) {
    return reply('🌾 *Ese mensaje no contiene imagen, video, audio, sticker ni documento.*')
  }

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  try {
    const key = {
      remoteJid: from,
      id: ctxInfo.stanzaId || msg.key.id,
      ...(ctxInfo.participant && { participant: ctxInfo.participant })
    }

    const media = await downloadMediaMessage(
      { key, message: inner },
      'buffer',
      {},
      {
        logger: P({ level: 'silent' }),
        reuploadRequest: conn.updateMediaMessage
      }
    )

    if (!media || !media.length) {
      throw new Error('No se pudo descargar el contenido')
    }

    const caption = `*┏━━━━❏*
┃ \`Contenido\`: *${tipo.replace('Message', '')}*
┃ \`Enviado por\`: *@${(ctxInfo.participant || from).split('@')[0]}*
*┗━━━━❏*`

    if (tipo === 'imageMessage') {
      await conn.sendMessage(from, { image: media, caption, mentions: [ctxInfo.participant || from] }, { quoted: msg })
    } else if (tipo === 'videoMessage') {
      await conn.sendMessage(from, { video: media, caption, mentions: [ctxInfo.participant || from] }, { quoted: msg })
    } else if (tipo === 'audioMessage') {
      await conn.sendMessage(from, { audio: media, mimetype: 'audio/mpeg', ptt: false }, { quoted: msg })
    } else if (tipo === 'stickerMessage') {
      await conn.sendMessage(from, { sticker: media }, { quoted: msg })
    } else if (tipo === 'documentMessage') {
      await conn.sendMessage(from, {
        document: media,
        mimetype: inner.documentMessage?.mimetype || 'application/octet-stream',
        fileName: inner.documentMessage?.fileName || 'archivo'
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