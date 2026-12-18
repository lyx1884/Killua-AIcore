case 'spotify': {
  const desc = 'Descargar audio de Spotify'
  if (!q) return reply('🌾 *Ingresa el enlace o nombre de la canción* `Spotify-Audio`')

  const fs = (await import('node:fs/promises')).default
  const path = (await import('node:path')).default
  const os = (await import('node:os')).default
  const ffmpeg = (await import('fluent-ffmpeg')).default

  const MAX_WHATSAPP_BYTES = 16 * 1024 * 1024
  const safeTitle = (s = 'audio') => s.replace(/[\\/:*?"<>|]+/g, '').trim() || 'audio'

  let tmpFileIn
  let tmpFileOut

  try {
    await conn.sendMessage(from, { react: { text: '🔍', key: msg.key } })

    const input = q.trim()
    const isUrl = /^https?:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/[A-Za-z0-9]+/i.test(input)
    const apiUrl = isUrl
      ? `https://api.stephany.shop/dl/spotify?url=${encodeURIComponent(input)}`
      : `https://api.stephany.shop/dl/spotify?q=${encodeURIComponent(input)}`

    const { data } = await axios.get(apiUrl, { timeout: 30000 })
    const r = data?.result && typeof data.result === 'object' ? data.result : data

    const downloadUrl = r?.download
    if (!downloadUrl) {
      const raw = typeof data === 'string' ? data : JSON.stringify(data)
      throw new Error(`Sin download en respuesta -> ${raw}`)
    }

    const title = r.title || r.titulo || 'Canción de Spotify'
    const artist = r.artist || r.artista || 'Desconocido'
    const album = r.album || 'N/A'
    const duration = r.duration || r.duracion || 'N/A'
    const year = r.year ?? r.anio ?? 'N/A'
    const thumbnail = r.cover || r.cover_hd || r.portada || null
    const fileName = r.file ? safeTitle(r.file.replace(/\.mp3$/i, '')) : safeTitle(`${title} - ${artist}`)

    const encabezado = [
      '*┏━━━━❏*',
      `┃ \`Título\`: *${title}*`,
      `┃ \`Artista\`: *${artist}*`,
      `┃ \`Álbum\`: *${album}*`,
      `┃ \`Año\`: *${year}*`,
      `┃ \`Duración\`: *${duration}*`,
      `┃ \`Enlace\`: *${input}*`,
      '*┗━━❏*'
    ].join('\n')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    if (thumbnail) {
      await conn.sendMessage(
        from,
        { image: { url: thumbnail }, caption: encabezado },
        { quoted: msg }
      )
    } else {
      await reply(encabezado)
    }

    const audioRes = await axios.get(downloadUrl, {
      responseType: 'arraybuffer',
      timeout: 60000,
      maxContentLength: MAX_WHATSAPP_BYTES * 2,
      validateStatus: status => status >= 200 && status < 300
    })

    const buffer = Buffer.from(audioRes.data)
    if (buffer.length > MAX_WHATSAPP_BYTES) {
      await conn.sendMessage(from, { react: { text: '⚠️', key: msg.key } })
      return reply('⚠️ El audio supera el límite de 16MB de WhatsApp')
    }

    const uid = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    tmpFileIn = path.join(os.tmpdir(), `${uid}.bin`)
    tmpFileOut = path.join(os.tmpdir(), `${uid}.m4a`)

    await fs.writeFile(tmpFileIn, buffer)

    await new Promise((resolve, reject) => {
      ffmpeg(tmpFileIn)
        .toFormat('ipod')
        .audioCodec('aac')
        .audioBitrate(128)
        .on('end', resolve)
        .on('error', reject)
        .save(tmpFileOut)
    })

    const finalBuffer = await fs.readFile(tmpFileOut)
    if (finalBuffer.length > MAX_WHATSAPP_BYTES) {
      await conn.sendMessage(from, { react: { text: '⚠️', key: msg.key } })
      return reply('⚠️ El audio convertido supera el límite de 16MB de WhatsApp')
    }

    await conn.sendMessage(
      from,
      {
        audio: finalBuffer,
        mimetype: 'audio/mp4',
        fileName: `${fileName}.m4a`,
        ptt: false
      },
      { quoted: msg }
    )

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
  } catch (e) {
    const status = e?.response?.status
    const body = e?.response?.data
      ? Buffer.isBuffer(e.response.data)
        ? e.response.data.toString('utf8')
        : typeof e.response.data === 'string'
          ? e.response.data
          : JSON.stringify(e.response.data)
      : ''
    const detalle = [status ? `HTTP ${status}` : '', e.message, body].filter(Boolean).join(' | ')
    console.error('Error en spotify:', detalle)
    await reply(`> ✐ Error al procesar:\n${detalle}`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  } finally {
    await Promise.allSettled([
      tmpFileIn ? fs.unlink(tmpFileIn) : Promise.resolve(),
      tmpFileOut ? fs.unlink(tmpFileOut) : Promise.resolve()
    ])
  }
  break
}
