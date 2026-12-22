// category: descargas
case 'pin': {
  const desc = 'ᴅᴇsᴄᴀʀɢᴀ ᴅᴇ ᴘɪɴᴛᴇʀᴇsᴛ'
  if (!q) return reply('Ingresa lo que deseas buscar en Pinterest')

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  try {
    let results = []

    const [r1, r2] = await Promise.allSettled([
      axios.get(`https://api.stephany.shop/search/pinterest?q=${encodeURIComponent(q)}&limit=10`, { timeout: 20000 }),
      axios.get(`https://sylphyy.xyz/search/pinterest?q=${encodeURIComponent(q)}&api_key=${global.apikey}`, { timeout: 20000 })
    ])

    if (r1.status === 'fulfilled') {
      const d = r1.value.data
      const arr = d?.result || d?.data || d?.results || d?.pins || []
      if (Array.isArray(arr)) results.push(...arr)
    } else {
      console.log('Stephany falló:', r1.reason?.message)
    }

    if (r2.status === 'fulfilled') {
      const d = r2.value.data
      const arr = d?.result || d?.data || d?.results || d?.pins || []
      if (Array.isArray(arr)) results.push(...arr)
    } else {
      console.log('Sylphyy falló:', r2.reason?.message)
    }

    if (!results.length) {
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
      return reply('✐ No se encontraron resultados en ninguna API')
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
    console.error('Error en pin:', e?.message)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    reply(`✐ Error: ${e.message}`)
  }
  break
}