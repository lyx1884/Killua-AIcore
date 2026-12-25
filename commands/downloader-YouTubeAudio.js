// category: descargas
case 'play': {
  const desc = 'ᴅᴇsᴄᴀʀɢᴀ ᴀᴜᴅɪᴏ ʏᴛ'
  if (!q) return reply('🌾 *Ingresa el nombre de la canción* `YouTube-Audio`')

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

    const { getYoutubeAudio } = await import('./src/sistema/youtube-dl.js')
    const audioPromise = getYoutubeAudio(videoUrl)

    const infoPromise = conn.sendMessage(from, { 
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
    }, { quoted: msg }).catch(() => conn.sendMessage(from, { text: encabezado }, { quoted: msg }).catch(() => {}))

    const audio = await audioPromise
    await infoPromise

    await conn.sendMessage(from, {
      audio: audio.buffer,
      mimetype: audio.mimetype,
      fileName: `${v.title}.${audio.ext}`,
      ptt: false
    }, { quoted: msg })

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en play:', e?.message || e)
    await reply(`> ✐ Error al procesar:\n${e.message}`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  }
  break
}
