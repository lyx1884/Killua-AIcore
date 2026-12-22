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
    const root = process.cwd()
    const zipName = `backup-${global.botName || 'Killua'}-${Date.now()}.zip`
    const outDir = os.tmpdir()
    const zipPath = path.join(outDir, zipName)

    await exec('zip', ['-r', zipPath, '.', '-x', 'node_modules/*', '-x', '*.zip', '-x', '.git/*'], {
      cwd: root,
      timeout: 180000,
      maxBuffer: 10 * 1024 * 1024
    }).catch(async () => {
      const tarPath = zipPath.replace(/\.zip$/, '.tar.gz')
      await exec('tar', ['-czf', tarPath, '--exclude=node_modules', '--exclude=.git', '.'], {
        cwd: root,
        timeout: 180000
      })
      throw new Error('ZIP no disponible, se generó TAR en: ' + tarPath)
    })

    const stat = fs.statSync(zipPath)
    if (stat.size < 100) throw new Error('El backup está vacío.')

    await conn.sendMessage(from, {
      document: fs.readFileSync(zipPath),
      mimetype: 'application/zip',
      fileName: zipName,
      caption: `*┏━━━━❏*
┃ \`Backup\`: *${zipName}*
┃ \`Tamaño\`: *${(stat.size / 1024 / 1024).toFixed(2)} MB*
┃ \`Fuente\`: *${global.botName || 'Killua-AI'}*
*┗━━━━❏*

> Pedido por: *@${sender.split('@')[0]}*`,
      mentions: [sender],
      contextInfo
    }, { quoted: msg })

    fs.unlinkSync(zipPath)
    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en backup:', e?.message)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    reply(`*❌ Error al crear backup*: ${e.message}`)
  }
  break
}