// category: admin
case 'backup': {
  const desc = 'ʙᴀᴄᴋᴜᴘ ᴅᴇʟ ʙᴏᴛ'

  if (!isOwner) return reply('🌾 *Este comando es solo para el creador.*')

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  const { execFile } = await import('node:child_process')
  const { promisify } = await import('node:util')
  const fs = await import('node:fs')
  const os = await import('node:os')
  const path = await import('node:path')
  const exec = promisify(execFile)

  const contextInfo = {
    forwardingScore: 1,
    isForwarded: true,
    forwardedNewsletterMessageInfo: {
      newsletterJid: '120363422673025255@newsletter',
      newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
      serverMessageId: 100
    }
  }

  try {
    if (!global.backupCount) global.backupCount = 0
    global.backupCount++

    const num = global.backupCount
    const root = process.cwd()
    const tarName = `backup#${num}-${global.botName || 'Killua'}.tar.gz`
    fs.mkdirSync(os.tmpdir(), { recursive: true })
    const tarPath = path.join(os.tmpdir(), tarName)

    await exec('git', ['archive', '--format=tar.gz', '-o', tarPath, 'HEAD'], {
      cwd: root,
      timeout: 180000,
      maxBuffer: 10 * 1024 * 1024
    })

    const stat = fs.statSync(tarPath)
    if (stat.size < 100) throw new Error('El backup está vacío.')

    await conn.sendMessage(from, {
      document: fs.readFileSync(tarPath),
      mimetype: 'application/gzip',
      fileName: tarName,
      caption: `*┏━━━━❏*
┃ \`Backup\`: *backup#${num}*
┃ \`Tamaño\`: *${(stat.size / 1024 / 1024).toFixed(2)} MB*
┃ \`Origen\`: *GitHub*
┃ \`Fuente\`: *${global.botName || 'Killua-AI'}*
*┗━━━━❏*

> Pedido por: *@${sender.split('@')[0]}*`,
      mentions: [sender],
      contextInfo
    }, { quoted: msg })

    fs.unlinkSync(tarPath)
    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en backup:', e?.message)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    reply(`*❌ Error al crear backup*: ${e.message}`)
  }
  break
}