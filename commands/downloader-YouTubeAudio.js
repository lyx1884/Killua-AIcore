// category: descargas
case 'play': {
  const desc = 'Descargar audio de YouTube'
  if (!q) return reply('🌾 *Ingresa el nombre de la canción* `YouTube-Audio`')

  const fs   = (await import('node:fs')).default
  const path = (await import('node:path')).default
  const os   = (await import('node:os')).default
  const ffmpeg = (await import('fluent-ffmpeg')).default

  let tmpFileIn, tmpFileOut

  try {
    await conn.sendMessage(from, { react: { text: '🔍', key: msg.key } })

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
    
    await conn.sendMessage(from, { 
      image: { url: v.thumbnail }, 
      caption: encabezado,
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

    const apiUrl = `https://sylphyy.xyz/download/ytdl?mode=audio&url=${encodeURIComponent(videoUrl)}&api_key=${global.apikey}`
    
    const { data } = await axios.get(apiUrl, { timeout: 30000 })
    const downloadUrl = data?.result?.dl_url

    if (!downloadUrl) {
      console.log('Respuesta de Sylphyy:', data)
      throw new Error('La API no devolvió un enlace válido')
    }
    const audioRes = await axios.get(downloadUrl, {
      responseType: 'arraybuffer',
      timeout: 60000,
      maxContentLength: 100 * 1024 * 1024
    })
    const buffer = Buffer.from(audioRes.data)

    if (buffer.length > 16 * 1024 * 1024) {
      return reply('⚠️ El audio supera el límite de 16MB de WhatsApp')
    }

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