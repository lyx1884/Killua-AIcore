// category: descargas
case 'pin': {
  const desc = 'ᴅᴇsᴄᴀʀɢᴀ ᴅᴇ ᴘɪɴᴛᴇʀᴇsᴛ'
  if (!q) return reply('Ingresa lo que deseas buscar en Pinterest')

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })
  if (!String(global.apikey || '').trim()) return reply('> ✐ `SYLPHYY_API_KEY` *no está configurada en .env*')

  try {
    const res = await axios.get(`https://sylphyy.xyz/search/pinterest?q=${encodeURIComponent(q)}&api_key=${global.apikey}`, { timeout: 20000 })
    const files = res.data?.data?.files || res.data?.files || []

    if (!Array.isArray(files) || files.length === 0) {
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
      return reply('✐ No se encontraron imágenes en Pinterest')
    }

    const urls = files.filter(u => typeof u === 'string' && u.startsWith('http')).slice(0, 1)

    if (!urls.length) {
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
      return reply('✐ No se pudo obtener la imagen')
    }

    const caption = `*┏━━━━❏*
┃ \`Búsqueda\`: *${q}*
┃ \`Imágenes\`: *1*
┃ \`Formato\`: *JPG / PNG*
┃ \`Fuente\`: *Pinterest*
*┗━━━━❏*

> *Pedido por:* @${sender.split('@')[0]}
> *Pide otra imagen usando:* \`${usedPrefix}pin\``

    const contextInfo = {
      forwardingScore: 1,
      isForwarded: true,
      forwardedNewsletterMessageInfo: {
        newsletterJid: '120363422673025255@newsletter',
        newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
        serverMessageId: 100
      }
    }

    await conn.sendMessage(from, {
      image: { url: urls[0] },
      caption,
      mentions: [sender],
      contextInfo
    }, { quoted: msg })

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en pin:', e?.message)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    reply(`✐ Error: ${e.message}`)
  }
  break
}