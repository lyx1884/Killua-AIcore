/*
 # ------------√ ×------------
    # Reinicio System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comando .reinicio para reiniciar el bot
 # ------------√ ×------------
*/

// category: admin
case 'reinicio': {
    const desc = 'ʀᴇɪɴɪᴄɪᴀʀ ʙᴏᴛ'

    if (!isOwner) {
        return reply(`*🌴 Este Comando No Esta Disponible En Mi Base De Datos*: *${command}*\n\n> _Te Recomiendo Usar *${usedPrefix}help* para ver los comandos disponibles._`)
    }

    try {
        if (global.db?.write) await global.db.write()

        fs.writeFileSync(join(__dirname, 'restart.json'), JSON.stringify({ from }))

        await conn.sendMessage(from, { react: { text: '🔄', key: msg.key } })
        await reply(`*🔄 Reiniciando El* \`Sistema...\`\n\n> _Espera unos segundos, te aviso cuando esté en línea._`)

        setTimeout(() => process.exit(0), 1500)
    } catch (e) {
        console.error('Error en reinicio:', e?.message)
        await reply(`❌ *Tengo Un Error al Reiniciar:*\n${e.message}`)
    }
    break
}
