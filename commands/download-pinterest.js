// category: descargas
case 'pin': {
  const desc = 'ᴅᴇsᴄᴀʀɢᴀ ᴅᴇ ᴘɪɴᴛᴇʀᴇsᴛ'
  if (!q) return reply('Ingresa lo que deseas buscar en Pinterest')

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  try {
    let results = []

    // API 1: Stephany
    try {
      const res1 = await axios.get(`https://api.stephany.shop/search/pinterest?q=${encodeURIComponent(q)}&limit=10`, { timeout: 20000 })
      const d1 = res1.data
      const arr1 = d1?.result || d1?.data || d1?.results || d1?.pins || []
      if (Array.isArray(arr1)) results.push(...arr1)
    } catch (e) {}

    // API 2: Sylphyy
    try {
      const res2 = await axios.get(`https://sylphyy.xyz/search/pinterest?q=${encodeURIComponent(q)}&api_key=${global.apikey}`, { timeout: 20000 })
      const d2 = res2.data
      const arr2 = d2?.result || d2?.data || d2?.results || d2?.pins || []
      if (Array.isArray(arr2)) results.push(...arr2)
    } catch (e) {}

    if (!results.length) {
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
      .slice(0, 5)

    if (!validos.length) {
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
      return reply('✐ No se pudo obtener imágenes válidas de Pinterest')
    }

    for (const img of validos) {
      const caption = `*┏━━━━❏*
┃ \`Título\`: *${img.title}*
┃ \`Enlace\`: *${img.link}*
*┗━━━━❏*`

      await conn.sendMessage(from, {
        image: { url: img.url },
        caption
      }, { quoted: msg })
    }

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    reply(`✐ Error: ${e.message}`)
  }
  break
}