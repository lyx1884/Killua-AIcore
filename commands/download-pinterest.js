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

    const urls = files.filter(u => typeof u === 'string' && u.startsWith('http')).slice(0, 4)

    if (!urls.length) {
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
      return reply('✐ No se pudieron obtener las imágenes')
    }

    const caption = `*┏━━━━❏*
┃ \`Búsqueda\`: *${q}*
┃ \`Imágenes\`: *${urls.length}*
┃ \`Formato\`: *JPG / PNG*
┃ \`Fuente\`: *Pinterest*
*┗━━━━❏*

> Pedido por: *@${sender.split('@')[0]}*
> Usa: \`${usedPrefix}pin <texto>\``

    const buffers = []
    for (const url of urls) {
      try {
        const imgRes = await axios.get(url, { responseType: 'arraybuffer', timeout: 30000 })
        buffers.push(Buffer.from(imgRes.data))
      } catch (err) {
        console.log('Error descargando imagen:', err.message)
      }
    }

    if (!buffers.length) {
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
      return reply('✐ No se pudieron descargar las imágenes')
    }

    const album = buffers.map(buf => ({ image: buf }))

    try {
      await conn.sendMessage(from, {
        album,
        caption
      }, { quoted: msg })
    } catch (albumErr) {
      console.log('Album no soportado, enviando individuales:', albumErr.message)

      for (let i = 0; i < buffers.length; i++) {
        await conn.sendMessage(from, {
          image: buffers[i],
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