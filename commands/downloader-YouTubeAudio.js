// category: descargas
case 'play': {
  if (!q) return reply('🌾 *Ingresa el nombre de la canción* `YouTube-Audio`')

  const fs   = (await import('node:fs')).default
  const path = (await import('node:path')).default
  const os   = (await import('node:os')).default
  const ffmpeg = (await import('fluent-ffmpeg')).default

  let tmpFileIn, tmpFileOut

  try {
    await conn.sendMessage(from, { react: { text: '🔍', key: msg.key } })

    // 1. Buscar en YouTube
    const search = await yts(q)
    const v = search.videos?.[0]
    if (!v) return reply('*🪴 No se encontraron resultados*')

    const videoUrl = v.url
    const fmtViews = n => n >= 1e9 ? (n/1e9).toFixed(1)+'B'
                     : n >= 1e6 ? (n/1e6).toFixed(1)+'M'
                     : n >= 1e3 ? (n/1e3).toFixed(1)+'K' : String(n)

    const encabezado = `*┏━━━━❏*
┃ \`Título\`: *${v.title}*
┃ \`Autor\`: *${v.author.name}*
┃ \`Duración\`: *${v.timestamp}*
┃ \`Vistas\`: *${fmtViews(v.views)}*
┃ \`Enlace\`: *${videoUrl}*
*┗━━❏*`

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })
    await conn.sendMessage(from, { image: { url: v.thumbnail }, caption: encabezado }, { quoted: msg })

    // 2. Llamar a la API Sylphyy con la key KeyCore directa en la URL
    const apiUrl = `https://sylphyy.xyz/download/ytdl?mode=mp3&url=${encodeURIComponent(videoUrl)}&apikey=KeyCore`
    
    const { data } = await axios.get(apiUrl, { timeout: 30000 })

    // 3. Extraer el enlace de descarga del JSON
    const downloadUrl = data?.result?.dl_url

    if (!downloadUrl) {
      console.log('Respuesta de la API:', data)
      throw new Error('La API no devolvió un enlace válido')
    }

    // 4. Descargar el audio
    const audioRes = await axios.get(downloadUrl, {
      responseType: 'arraybuffer',
      timeout: 60000,
      maxContentLength: 100 * 1024 * 1024
    })
    const buffer = Buffer.from(audioRes.data)

    if (buffer.length > 16 * 1024 * 1024) {
      return reply('⚠️ El audio supera el límite de 16MB de WhatsApp')
    }

    // 5. Convertir a M4A (AAC) para compatibilidad
    const uid = `${Date.now()}_${Math.random().toString(36).slice(2,8)}`
    tmpFileIn  = path.join(os.tmpdir(), `${uid}.mp3`)
    tmpFileOut = path.join(os.tmpdir(), `${uid}.m4a`)

    fs.writeFileSync(tmpFileIn, buffer)

    await new Promise((resolve, reject) => {
      ffmpeg(tmpFileIn)
        .toFormat('ipod')
        .audioCodec('aac')
        .audioBitrate(128)
        .on('end', resolve)
        .on('error', reject)
        .save(tmpFileOut)
    })

    const finalBuffer = fs.readFileSync(tmpFileOut)

    // 6. Enviar el audio
    await conn.sendMessage(from, {
      audio: finalBuffer,
      mimetype: 'audio/mp4',
      fileName: `${v.title}.m4a`,
      ptt: false
    }, { quoted: msg })

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en play:', e?.response?.status, e?.response?.data || e.message)
    await reply(`> ✐ Error al procesar:\n${e.message}`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  } finally {
    try { tmpFileIn  && fs.unlinkSync(tmpFileIn)  } catch {}
    try { tmpFileOut && fs.unlinkSync(tmpFileOut) } catch {}
  }
  break
}