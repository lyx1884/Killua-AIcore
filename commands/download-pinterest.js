// category: descargas
case 'pin': {
  const desc = 'ᴅᴇsᴄᴀʀɢᴀ ᴅᴇ ᴘɪɴᴛᴇʀᴇsᴛ'
  if (!q) return reply('Ingresa lo que deseas buscar en Pinterest')

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  try {
    let results = []

    try {
      const res = await axios.get(`https://api.stephany.shop/search/pinterest?q=${encodeURIComponent(q)}&limit=10`, { timeout: 20000 })
      results = res.data?.result || res.data?.data || res.data?.results || []
    } catch (e) {
      console.log('Pinterest Stephany falló:', e.message)
    }

    if (!Array.isArray(results) || results.length === 0) {
      try {
        const res2 = await axios.get(`https://sylphyy.xyz/search/pinterest?q=${encodeURIComponent(q)}&api_key=${global.apikey}`, { timeout: 20000 })
        results = res2.data?.result || res2.data?.data || res2.data?.results || []
      } catch (e) {
        console.log('Pinterest Sylphyy falló:', e.message)
      }
    }

    if (!Array.isArray(results) || results.length === 0) {
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
      return reply('✐ No se encontraron resultados')
    }

    const validos = results
      .map(r => ({
        url: r.image_large_url || r.image || r.image_url || r.url || r.media || r.thumbnail,
        title: r.title || r.desc || 'Pinterest',
        link: r.pin_url || r.link || r.url || ''
      }))
      .filter(x => x.url && typeof x.url === 'string')
      .slice(0, 10)

    if (!validos.length) {
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
      return reply('✐ No se pudo obtener imágenes de Pinterest')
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