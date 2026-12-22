// category: descargas
case 'pin': {
  const desc = 'ᴅᴇsᴄᴀʀɢᴀ ᴅᴇ ᴘɪɴᴛᴇʀᴇsᴛ'
  if (!q) return reply('Ingresa lo que deseas buscar en Pinterest')

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  try {
    const res = await axios.get(`https://sylphyy.xyz/search/pinterest?q=${encodeURIComponent(q)}&api_key=${global.apikey}`, { timeout: 20000 })
    const files = res.data?.data?.files || res.data?.files || []

    if (!Array.isArray(files) || files.length === 0) {
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
      return reply('✐ No se encontraron imágenes en Pinterest')
    }

    const urls = files.filter(u => typeof u === 'string' && u.startsWith('http')).slice(0, 10)

    if (!urls.length) {
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
      return reply('✐ No se pudieron obtener las imágenes')
    }

    const caption = `*┏━━━━❏*
┃ \`Búsqueda\`: *${q}*
┃ \`Imágenes\`: *${urls.length}*
*┗━━━━❏*`

    if (typeof conn.sendAlbumMessage === 'function') {
      const album = urls.map(url => ({
        image: { url }
      }))

      await conn.sendAlbumMessage(from, album, { quoted: msg, caption })
    } else {
      for (let i = 0; i < urls.length; i++) {
        const mediaRes = await axios.get(urls[i], { responseType: 'arraybuffer', timeout: 30000 })
        const buffer = Buffer.from(mediaRes.data)

        await conn.sendMessage(from, {
          image: buffer,
          caption: i === 0 ? caption : ''
        }, { quoted: msg })
      }
    }

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en pin:', e?.message)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    reply(`✐ Error: ${e.message}`)
  }
  break
}