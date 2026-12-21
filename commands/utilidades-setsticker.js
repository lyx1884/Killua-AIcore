// category: utilidades
case 'setautor': {
  const desc = 'ᴄᴀᴍʙɪᴀʀ ᴀᴜᴛᴏʀ ᴅᴇ sᴛɪᴄᴋᴇʀ'

  const fs = (await import('node:fs')).default
  const path = (await import('node:path')).default
  const os = (await import('node:os')).default
  const { exec } = await import('node:child_process')
  const { promisify } = await import('node:util')
  const { downloadMediaMessage } = await import('@whiskeysockets/baileys')

  const ctxInfo = msg.message?.extendedTextMessage?.contextInfo
    || msg.message?.imageMessage?.contextInfo
    || msg.message?.videoMessage?.contextInfo
    || msg.message?.stickerMessage?.contextInfo
    || {}

  const quoted = ctxInfo?.quotedMessage

  if (!quoted) {
    return reply(`🌾 *Responde a un sticker usando* \`${usedPrefix}setautor <autor>\``)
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
  const tipo = ['stickerMessage', 'imageMessage'].find(t => inner?.[t])

  if (!tipo) {
    return reply('⚠️ *Debes responder a un sticker o a una imagen.*')
  }

  const autor = (q || '').trim() || '𝕯ᴇᴠɪɪ'
  const pack = global.packname || 'Killua-AiCore'

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  let tmpIn, tmpOut

  try {
    const media = await downloadMediaMessage(
      { key: { remoteJid: from, id: ctxInfo.stanzaId || msg.key.id, ...(ctxInfo.participant && { participant: ctxInfo.participant }) }, message: inner },
      'buffer',
      {},
      { logger: { level: 'silent' } }
    )

    if (!media || !media.length) throw new Error('No se pudo descargar el sticker')

    const sonido = inner?.stickerMessage?.sound || quoted?.stickerMessage?.sound || null

    const uid = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    tmpIn = path.join(os.tmpdir(), `${uid}_in`)
    tmpOut = path.join(os.tmpdir(), `${uid}_out.webp`)

    if (tipo === 'imageMessage') {
      fs.writeFileSync(tmpIn, media)
      const execPromise = promisify(exec)
      await execPromise(`ffmpeg -y -i "${tmpIn}" -vcodec libwebp -filter:v "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=black@0" -lossless 0 -q:v 70 -loop 0 -preset picture -an -vsync 0 "${tmpOut}"`)
    } else {
      fs.writeFileSync(tmpOut, media)
    }

    const stickerBuffer = fs.readFileSync(tmpOut)

    const webpmux = await import('node-webpmux')
    const Image = webpmux.default?.Image || webpmux.Image
    const img = new Image()

    await img.load(stickerBuffer)

    const json = Buffer.from(JSON.stringify({
      'sticker-pack-id': 'Killua-AiCore',
      'sticker-pack-name': pack,
      'sticker-pack-publisher': autor,
      emojis: ['✨']
    }))

    const exifAttr = Buffer.from([
      0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
      0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00
    ])

    const exif = Buffer.concat([exifAttr, json])
    exif.writeUIntLE(json.length, 14, 4)

    img.exif = exif
    const finalSticker = await img.save(null)

    const envio = {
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
    }

    if (sonido) envio.sound = sonido

    await conn.sendMessage(from, envio, { quoted: msg })

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en setautor:', e?.message)
    await reply(`> ✐ \`Error:\` *${e.message}*`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  } finally {
    try { if (tmpIn && fs.existsSync(tmpIn)) fs.unlinkSync(tmpIn) } catch {}
    try { if (tmpOut && fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut) } catch {}
  }
  break
}