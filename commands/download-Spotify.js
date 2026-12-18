// category: descargas
case 'spotify': {
  if (!q) return reply('🌾 *Uso:* `.spotify <link o búsqueda>`')

  try {
    await conn.sendMessage(from, { react: { text: '🔍', key: msg.key } })

    const apiUrl = /^https?:\/\//i.test(q)
      ? `https://api.stephany.shop/dl/spotify?url=${encodeURIComponent(q)}`
      : `https://api.stephany.shop/dl/spotify?q=${encodeURIComponent(q)}`

    const apiRes = await axios.get(apiUrl, { timeout: 30000 })
    const data = apiRes.data

    if (!data?.download) {
      throw new Error('La API no devolvió un enlace válido')
    }

    const titulo = data.title || data.titulo || 'Desconocido'
    const artista = data.artist || data.artista || 'Desconocido'
    const album = data.album || '-'
    const duracion = data.duration || data.duracion || '-'
    const portada = data.cover || data.portada || null

    const encabezado = `*┏━━━━❏*
┃ \`Título\`: *${titulo}*
┃ \`Artista\`: *${artista}*
┃ \`Álbum\`: *${album}*
┃ \`Duración\`: *${duracion}*
*┗━━❏*`

    if (portada) {
      await conn.sendMessage(from, { image: { url: portada }, caption: encabezado }, { quoted: msg })
    } else {
      await reply(encabezado)
    }

    const audioRes = await axios.get(data.download, {
      responseType: 'arraybuffer',
      timeout: 60000,
      maxContentLength: 100 * 1024 * 1024
    })

    const buf = Buffer.from(audioRes.data)

    if (buf.length > 16 * 1024 * 1024) {
      return reply('⚠️ El audio supera el límite de 16MB de WhatsApp')
    }

    await conn.sendMessage(from, {
      audio: buf,
      mimetype: 'audio/mpeg',
      fileName: `${titulo} - ${artista}.mp3`,
      ptt: false
    }, { quoted: msg })

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en spotify:', e?.response?.status, e?.response?.data || e.message)
    await reply(`> ✐ Error al procesar:\n${e.message}`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  }
  break
}
