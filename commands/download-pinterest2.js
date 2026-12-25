// category: descargas
case 'pin2': {
    const desc = 'ᴠɪᴅᴇᴏs ᴅᴇ ᴘɪɴᴛᴇʀᴇsᴛ'
    const { runPin2 } = await import('./src/sistema/pin2-core.js')
    await runPin2({ conn, from, msg, q, reply, sender, usedPrefix })
    break
}
