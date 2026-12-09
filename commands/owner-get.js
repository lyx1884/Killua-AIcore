// category: admin
case 'get': case 'fetch': {
    const desc = 'Obtiene contenido de un enlace ( propietario )'
    const rS = await resolveLidToPnJid(conn, from, sender)
    const sN = rS.split('@')[0]

    if (!global.owner.includes(sN)) {
        return reply(`*🌾 Este Comando No Esta Disponible Para Ti Ve Usa Otro* \`Comando\``)
    }

    if (!args[0]) return reply(` 🌾 Ingresa un \`enlace.\``)
    const link = args[0].trim()

    try {
        const res = await axios.get(link, { responseType: 'arraybuffer' })
        const type = res.headers['content-type']
        const buff = Buffer.from(res.data, 'binary')

        if (/image/.test(type)) {
            await conn.sendMessage(from, { image: buff, caption: `> \`Enlace\`: ${link}` }, { quoted: msg })
        } else if (/video/.test(type)) {
            await conn.sendMessage(from, { video: buff, caption: `> \`Enlace\`: ${link}` }, { quoted: msg })
        } else if (/audio/.test(type)) {
            const tIn = join(process.cwd(), `temp_in_${Date.now()}`)
            const tOut = join(process.cwd(), `temp_out_${Date.now()}.opus`)
            fs.writeFileSync(tIn, buff)
            try {
                const execPromise = promisify(exec)
                await execPromise(`ffmpeg -y -i ${tIn} -vn -c:a libopus -b:a 128k -vbr on -f ogg ${tOut}`)
                const fBuff = fs.readFileSync(tOut)
                if (fBuff.length > 100) {
                    await conn.sendMessage(from, { audio: fBuff, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg })
                }
            } catch (e) {
                await conn.sendMessage(from, { audio: buff, mimetype: 'audio/mpeg', ptt: false }, { quoted: msg })
            } finally {
                if (fs.existsSync(tIn)) fs.unlinkSync(tIn)
                if (fs.existsSync(tOut)) fs.unlinkSync(tOut)
            }
        } else if (/json/.test(type) || /text/.test(type)) {
            const txt = buff.toString('utf-8')
            try {
                const json = JSON.stringify(JSON.parse(txt), null, 2)
                reply(`*JSON:*\n\n\`\`\`json\n${json}\n\`\`\``)
            } catch {
                reply(`> *Texto:*\n\n${txt.slice(0, 4000)}`)
            }
        } else {
            await conn.sendMessage(from, { document: buff, mimetype: type, fileName: link.split('/').pop() }, { quoted: msg })
        }
    } catch (e) {
        reply(`🌾 Error: ${e.message}`)
    }
}
break
