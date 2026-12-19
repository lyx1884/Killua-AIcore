// category: utilidades
case 'get': {
  const desc = 'ᴏʙᴛᴇɴᴇʀ ᴜʀʟ'

  if (!args[0]) return reply('🌾 Ingresa un `enlace.`')

  const link = args[0].trim()

  const fs = await import('node:fs')
  const { join } = await import('node:path')
  const { exec } = await import('node:child_process')
  const { promisify } = await import('node:util')

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  try {
    const res = await axios.get(link, {
      responseType: 'arraybuffer',
      timeout: 60000,
      maxContentLength: 100 * 1024 * 1024,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36'
      }
    })

    const type = res.headers['content-type'] || ''
    const buff = Buffer.from(res.data)

    if (/image/.test(type)) {
      await conn.sendMessage(from, { image: buff, caption: `> \`Enlace\`: ${link}` }, { quoted: msg })
    } else if (/video/.test(type)) {
      await conn.sendMessage(from, { video: buff, caption: `> \`Enlace\`: ${link}` }, { quoted: msg })
    } else if (/audio/.test(type)) {
      const tIn = join(process.cwd(), `temp_in_${Date.now()}`)
      const tOut = join(process.cwd(), `temp_out_${Date.now()}.opus`)
      try {
        fs.writeFileSync(tIn, buff)
        const execPromise = promisify(exec)
        await execPromise(`ffmpeg -y -i "${tIn}" -vn -c:a libopus -b:a 128k -vbr on -f ogg "${tOut}"`)
        const fBuff = fs.readFileSync(tOut)
        if (fBuff.length > 100) {
          await conn.sendMessage(from, { audio: fBuff, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg })
        } else {
          throw new Error('Audio vacío')
        }
      } catch (e) {
        await conn.sendMessage(from, { audio: buff, mimetype: 'audio/mpeg', ptt: false }, { quoted: msg })
      } finally {
        try { if (fs.existsSync(tIn)) fs.unlinkSync(tIn) } catch {}
        try { if (fs.existsSync(tOut)) fs.unlinkSync(tOut) } catch {}
      }
    } else if (/json/.test(type) || /text/.test(type) || /html/.test(type)) {
      const txt = buff.toString('utf-8')
      try {
        const json = JSON.stringify(JSON.parse(txt), null, 2)
        await reply(`*JSON:*\n\n\`\`\`json\n${json.slice(0, 4000)}\n\`\`\``)
      } catch {
        await reply(`> *Texto:*\n\n${txt.slice(0, 4000)}`)
      }
    } else {
      const fileName = link.split('/').pop()?.split('?')[0] || `archivo_${Date.now()}`
      await conn.sendMessage(from, {
        document: buff,
        mimetype: type || 'application/octet-stream',
        fileName
      }, { quoted: msg })
    }

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en get:', e?.response?.status, e?.message)
    await reply(`🌾 Error: ${e?.response?.status ? `HTTP ${e.response.status}` : e.message}`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  }
  break
}