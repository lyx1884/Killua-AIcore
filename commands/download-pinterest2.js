// category: descargas
case 'pin2': {
  const desc = 'ᴠɪᴅᴇᴏs ᴅᴇ ᴘɪɴᴛᴇʀᴇsᴛ'

  const { execFile } = await import('node:child_process')
  const { promisify } = await import('node:util')
  const fs = await import('node:fs/promises')
  const os = await import('node:os')
  const path = await import('node:path')
  const exec = promisify(execFile)

  const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
  const contextInfo = {
    forwardingScore: 1,
    isForwarded: true,
    forwardedNewsletterMessageInfo: {
      newsletterJid: '120363422673025255@newsletter',
      newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
      serverMessageId: 100
    }
  }

  const raw = String(q || '').trim()
  const urlMatch = raw.match(/https?:\/\/\S+/i)

  if (!urlMatch || !/(^|\.)pinterest\.[a-z.]+$|^pin\.it$/i.test(new URL(urlMatch[0]).hostname)) {
    return conn.sendMessage(from, {
      text: `*┏━━━━❏*
┃ \`Uso\`: *.pin2* \`<Link>\`
┃ \`Ejemplo\`: *.pin2* \`https://link\`
*┗━━━━❏*`,
      contextInfo
    }, { quoted: msg })
  }

  await conn.sendMessage(from, { react: { text: '🔎', key: msg.key } })

  try {
    const page = await fetch(urlMatch[0], {
      headers: { 'User-Agent': UA, 'Accept-Language': 'es-419,es;q=0.9' },
      redirect: 'follow'
    })
    if (!page.ok) throw new Error(`Pinterest HTTP ${page.status}`)

    const finalUrl = page.url
    const html = await page.text()

    const clean = String(html)
      .replace(/\\u002F/gi, '/')
      .replace(/\\\//g, '/')
      .replace(/&amp;/g, '&')

    const urls = [...new Set((clean.match(/https?:\/\/[^"'\\\s<>]+/gi) || [])
      .map(u => u.replace(/^["']|["']$/g, '').replace(/[),;]+$/g, ''))
      .filter(u => /\.(?:mp4|m3u8)(?:[?#]|$)/i.test(u)))]

    if (!urls.length) throw new Error('No se encontró el video en el pin.')

    await fs.mkdir(os.tmpdir(), { recursive: true })
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pin-'))
    const out = path.join(dir, 'video.mp4')

    try {
      await exec('ffmpeg', [
        '-y', '-hide_banner', '-loglevel', 'error',
        '-user_agent', UA,
        '-headers', 'Referer: https://www.pinterest.com/\r\n',
        '-i', urls[0], '-c', 'copy', '-movflags', '+faststart', out
      ], { timeout: 180000, maxBuffer: 5 * 1024 * 1024 })

      const buffer = await fs.readFile(out)
      if (buffer.length < 10000) throw new Error('Video vacío o incompleto.')

      await conn.sendMessage(from, {
        video: buffer,
        mimetype: 'video/mp4',
        caption: `*┏━━━━❏*
┃ \`Video\`: *Pinterest*
┃ \`Calidad\`: *HD*
*┗━━━━❏*

> Pedido por: *@${sender.split('@')[0]}*
> Pide otro usando: \`${usedPrefix}pin2\``,
        mentions: [sender],
        contextInfo
      }, { quoted: msg })

      await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
    } finally {
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {})
    }

  } catch (e) {
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    reply(`❌ Error: ${e.message}`)
  }
  break
}