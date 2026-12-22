// category: descargas
case 'pin': {
  const desc = 'ᴅᴇsᴄᴀʀɢᴀ ᴅᴇ ᴘɪɴᴛᴇʀᴇsᴛ'
  if (!q) return reply('Ingresa lo que deseas buscar en Pinterest')

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  try {
    let results = []

    try {
      const res = await axios.get(`https://sylphyy.xyz/search/pinterest?q=${encodeURIComponent(q)}&api_key=${global.apikey}`, { timeout: 20000 })
      const d = res.data
      results = d?.result || d?.data || d?.results || d?.pins || []
      if (!Array.isArray(results)) results = results?.pins || []
    } catch (e) {}

    if (!Array.isArray(results) || results.length === 0) {
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
      return reply('✐ No se encontraron resultados en Pinterest')
    }

    const validos = results
      .map(r => {
        const url = r.image_large_url
          || r.image
          || r.image_url
          || r.imageUrl
          || r.cover
          || r.thumbnail
          || r.url
          || r.media
          || r.original
          || r.src
          || r.images?.orig?.url
          || r.images?.large?.url
        const link = r.pin_url || r.link || r.url || r.pin || ''
        const title = r.title || r.desc || r.description || 'Pinterest'
        return { url, link, title }
      })
      .filter(x => x.url && typeof x.url === 'string' && x.url.startsWith('http'))
      .slice(0, 10)

    if (!validos.length) {
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
      return reply('✐ No se pudo obtener imágenes válidas de Pinterest')
    }

    const album = validos.map(x => ({
      image: { url: x.url },
      caption: `*${x.title}*\n${x.link}`
    }))

    await conn.sendMessage(from, {
      album,
      caption: `*┏━━━━❏*
┃ \`Búsqueda\`: *${q}*
┃ \`Imágenes\`: *${validos.length}*
*┗━━━━❏*`
    }, { quoted: msg })

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    reply(`✐ Error: ${e.message}`)
  }
  break
}