case 'spotify': {
  const desc = 'Descargar audio de Spotify'
  if (!q) return reply('🌾 *Ingresa el enlace de la canción* `Spotify-Audio`')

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

    const trackMatch = q.trim().match(/^https?:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/([A-Za-z0-9]+)/i)
    if (!trackMatch) {
      await conn.sendMessage(from, { react: { text: '⚠️', key: msg.key } })
      return reply('⚠️ *Envía un enlace válido de canción de Spotify*')
    }

    const trackUrl = q.trim()
    const apiUrl = `https://api.stephany.shop/dl/spotify?url=${encodeURIComponent(trackUrl)}`
    const { data } = await axios.get(apiUrl, { timeout: 30000 })

    const r = data?.result
    if (!data?.status || !r?.download) {
      console.error('Respuesta inesperada de Spotify API:', data?.status, r?.id)
      throw new Error('La API no devolvió un enlace de descarga válido')
    }

    const title = r.titulo || 'Canción de Spotify'
    const artist = r.artista || 'Desconocido'
    const album = r.album || 'N/A'
    const duration = r.duracion || 'N/A'
    const year = r.anio || 'N/A'
    const thumbnail = r.cover_hd || r.portada || null

    const encabezado = [
      '*┏━━━━❏*',
      `┃ \`Título\`: *${title}*`,
      `┃ \`Artista\`: *${artist}*`,
      `┃ \`Álbum\`: *${album}*`,
      `┃ \`Año\`: *${year}*`,
      `┃ \`Duración\`: *${duration}*`,
      `┃ \`Enlace\`: *${trackUrl}*`,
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

    let audioRes
    let lastErr

    for (let intento = 1; intento <= 2; intento++) {
      try {
        audioRes = await axios.get(r.download, {
          responseType: 'arraybuffer',
          timeout: 60000,
          maxContentLength: MAX_WHATSAPP_BYTES * 2,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Referer': 'https://api.stephany.shop/'
          },
          validateStatus: status => status >= 200 && status < 300
        })
        lastErr = null
        break
      } catch (err) {
        lastErr = err
        const apiMsg = err?.response?.data
          ? Buffer.isBuffer(err.response.data)
            ? err.response.data.toString('utf8').slice(0, 200)
            : JSON.stringify(err.response.data).slice(0, 200)
          : err.message
        console.warn(`Intento ${intento} falló en stream Spotify:`, err?.response?.status, apiMsg)
        if (intento < 2) await new Promise(res => setTimeout(res, 1200))
      }
    }

    if (lastErr) {
      throw new Error(`Stream de Spotify no disponible (${lastErr?.response?.status || lastErr.message})`)
    }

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
        fileName: `${safeTitle(`${title} - ${artist}`)}.m4a`,
        ptt: false
      },
      { quoted: msg }
    )

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
  } catch (e) {
    console.error('Error en spotify:', e?.response?.status, e?.message)
    await reply(`> ✐ Error al procesar:\n${e.message}`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  } finally {
    await Promise.allSettled([
      tmpFileIn ? fs.unlink(tmpFileIn) : Promise.resolve(),
      tmpFileOut ? fs.unlink(tmpFileOut) : Promise.resolve()
    ])
  }
  break
}
