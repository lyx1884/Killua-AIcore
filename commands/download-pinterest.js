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

    const album = urls.map((url, i) => ({
      image: { url },
      caption: `*${q}* (${i + 1}/${urls.length})`
    }))

    await conn.sendMessage(from, {
      album,
      caption: `*┏━━━━❏*
┃ \`Búsqueda\`: *${q}*
┃ \`Imágenes\`: *${urls.length}*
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