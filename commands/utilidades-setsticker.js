// category: utilidades
case 'setautor': {
  const desc = 'ᴄᴀᴍʙɪᴀʀ ᴘᴀᴄᴋ ᴅᴇ sᴛɪᴄᴋᴇʀ'

  const fs = (await import('node:fs')).default
  const { downloadMediaMessage } = await import('@whiskeysockets/baileys')

  const ctxInfo = msg.message?.extendedTextMessage?.contextInfo
    || msg.message?.imageMessage?.contextInfo
    || msg.message?.videoMessage?.contextInfo
    || msg.message?.stickerMessage?.contextInfo
    || {}

  const quoted = ctxInfo?.quotedMessage

  if (!quoted) {
    return reply(`🌾 *Responde a un sticker usando* \`${usedPrefix}setautor <nombre>\``)
  }

  const unwrap = (raw) => {
    if (!raw || typeof raw !== 'object') return null
    let cur = raw
    const wrappers = [
      'ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2',
      'viewOnceMessageV2Extension', 'documentWithCaptionMessage', 'associatedChildMessage'
    ]
    for (let i = 0; i < 4; i++) {
      let changed = false
      for (const w of wrappers) {
        if (cur?.[w]?.message) {
          cur = cur[w].message
          changed = true
          break
        }
      }
      if (!changed) break
    }
    return cur
  }

  const inner = unwrap(quoted)
  const stickerMsg = inner?.stickerMessage
  if (!stickerMsg) {
    return reply('⚠️ *Debes responder a un sticker.*')
  }

  // 🔴 Nombre del pack y autor: "Nombre/Autor" o solo "Nombre"
  const [nombreArg, autorArg] = (q || '').split('/').map(s => s.trim())
  const packName = nombreArg || global.packname || 'Killua-AiCore'
  const packAuthor = autorArg || global.dev || '𝕯ᴇᴠɪɪ'

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  try {
    const media = await downloadMediaMessage(
      {
        key: {
          remoteJid: from,
          id: ctxInfo.stanzaId || msg.key.id,
          ...(ctxInfo.participant && { participant: ctxInfo.participant })
        },
        message: inner
      },
      'buffer',
      {},
      { logger: { level: 'silent' } }
    )

    if (!media || !media.length) throw new Error('No se pudo descargar el sticker')

    const webpmux = await import('node-webpmux')
    const Image = webpmux.default?.Image || webpmux.Image
    const img = new Image()

    await img.load(media)

    const json = Buffer.from(JSON.stringify({
      'sticker-pack-id': 'Killua-AiCore-' + Date.now(),
      'sticker-pack-name': packName,
      'sticker-pack-publisher': packAuthor,
      emojis: ['✨', '🌩️']
    }))

    const exifAttr = Buffer.from([
      0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
      0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00
    ])

    const exif = Buffer.concat([exifAttr, json])
    exif.writeUIntLE(json.length, 14, 4)

    img.exif = exif
    const finalSticker = await img.save(null)

    await conn.sendMessage(from, {
      sticker: finalSticker,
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

  } catch (e) {
    console.error('Error en setautor:', e?.message)
    await reply(`> ✐ \`Error:\` *${e.message}*`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  }
  break
}