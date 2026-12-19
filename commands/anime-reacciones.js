// category: anime
case 'angry':
case 'bath':
case 'bite':
case 'bleh':
case 'blowkiss':
case 'blush':
case 'bonk':
case 'bored':
case 'call':
case 'clap':
case 'coffee':
case 'cold':
case 'comfort':
case 'cringe':
case 'cry':
case 'cuddle':
case 'curious':
case 'dance':
case 'dramatic':
case 'draw':
case 'drunk':
case 'gaming':
case 'handhold':
case 'happy':
case 'heat':
case 'highfive':
case 'hug':
case 'impregnate':
case 'jump':
case 'kill':
case 'kiss':
case 'kisscheek':
case 'laugh':
case 'nope':
case 'pat':
case 'peek':
case 'poke':
case 'pout':
case 'punch':
case 'push':
case 'run':
case 'sad':
case 'scared':
case 'scream':
case 'seduce':
case 'shy':
case 'sing':
case 'slap':
case 'sleep':
case 'smile':
case 'smoke':
case 'smug':
case 'sniff':
case 'snuggle':
case 'spit':
case 'stare':
case 'step':
case 'talk':
case 'think':
case 'thinkhard':
case 'tickle':
case 'trip':
case 'walk':
case 'wave':
case 'wink':
case 'yawn': {
    const descMap = {
        angry: 'ᴇsᴛᴀʀ ᴇɴᴏᴊᴀᴅᴏ',
        bath: 'ᴅᴀʀsᴇ ᴜɴ ʙᴀñᴏ',
        bite: 'ᴍᴏʀᴅᴇʀ',
        bleh: 'sᴀᴄᴀʀ ʟᴀ ʟᴇɴɢᴜᴀ',
        blowkiss: 'ʟᴀɴᴢᴀʀ ᴜɴ ʙᴇsᴏ',
        blush: 'sᴏɴʀᴏᴊᴀʀsᴇ',
        bonk: 'ɢᴏʟᴘᴇᴀʀ ʟᴀ ᴄᴀʙᴇᴢᴀ',
        bored: 'ᴇsᴛᴀʀ ᴀʙᴜʀʀɪᴅᴏ',
        call: 'ʜᴀᴄᴇʀ ᴜɴᴀ ʟʟᴀᴍᴀᴅᴀ',
        clap: 'ᴀᴘʟᴀᴜᴅɪʀ',
        coffee: 'ᴛᴏᴍᴀʀ ᴄᴀғé',
        cold: 'sᴇɴᴛɪʀ ғʀíᴏ',
        comfort: 'ᴄᴏɴsᴏʟᴀʀ',
        cringe: 'ᴠᴇʀɢüᴇɴᴢᴀ ᴀᴊᴇɴᴀ',
        cry: 'ʟʟᴏʀᴀʀ',
        cuddle: 'ᴀᴄᴜʀʀᴜᴄᴀʀsᴇ',
        curious: 'ᴄᴜʀɪᴏsɪᴅᴀᴅ',
        dance: 'ʙᴀɪʟᴀʀ',
        dramatic: 'ᴀᴄᴛᴜᴀʀ ᴅʀᴀᴍáᴛɪᴄᴏ',
        draw: 'ᴅɪʙᴜᴊᴀʀ',
        drunk: 'ᴇsᴛᴀʀ ʙᴏʀʀᴀᴄʜᴏ',
        gaming: 'ᴊᴜɢᴀʀ ᴠɪᴅᴇᴏᴊᴜᴇɢᴏs',
        handhold: 'ᴛᴏᴍᴀʀsᴇ ᴅᴇ ᴍᴀɴᴏs',
        happy: 'ᴇsᴛᴀʀ ғᴇʟɪᴢ',
        heat: 'sᴇɴᴛɪʀ ᴄᴀʟᴏʀ',
        highfive: 'ᴄʜᴏᴄᴀʀ ʟᴏs ᴄɪɴᴄᴏ',
        hug: 'ᴀʙʀᴀᴢᴀʀ',
        impregnate: 'ᴇᴍʙᴀʀᴀᴢᴀʀ',
        jump: 'sᴀʟᴛᴀʀ',
        kill: 'ᴍᴀᴛᴀʀ',
        kiss: 'ʙᴇsᴀʀ',
        kisscheek: 'ʙᴇsᴏ ᴇɴ ʟᴀ ᴍᴇᴊɪʟʟᴀ',
        laugh: 'ʀᴇíʀ',
        nope: 'ɴᴇɢᴀʀ',
        pat: 'ᴀᴄᴀʀɪᴄɪᴀʀ ʟᴀ ᴄᴀʙᴇᴢᴀ',
        peek: 'ᴇsᴘɪᴀʀ',
        poke: 'ᴅᴀʀ ᴜɴ ᴛᴏǫᴜᴇ',
        pout: 'ʜᴀᴄᴇʀ ᴘᴜᴄʜᴇʀᴏs',
        punch: 'ᴅᴀʀ ᴜɴ ᴘᴜñᴇᴛᴀᴢᴏ',
        push: 'ᴇᴍᴘᴜᴊᴀʀ',
        run: 'ᴄᴏʀʀᴇʀ',
        sad: 'ᴇsᴛᴀʀ ᴛʀɪsᴛᴇ',
        scared: 'ᴛᴇɴᴇʀ ᴍɪᴇᴅᴏ',
        scream: 'ɢʀɪᴛᴀʀ',
        seduce: 'sᴇᴅᴜᴄɪʀ',
        shy: 'ᴛɪᴍɪᴅᴇᴢ',
        sing: 'ᴄᴀɴᴛᴀʀ',
        slap: 'ʙᴏғᴇᴛᴀᴅᴀ',
        sleep: 'ᴅᴏʀᴍɪʀ',
        smile: 'sᴏɴʀᴇíʀ',
        smoke: 'ғᴜᴍᴀʀ',
        smug: 'ᴘʀᴇsᴜᴍɪʀ',
        sniff: 'ᴏʟғᴀᴛᴇᴀʀ',
        snuggle: 'ᴀᴄᴜʀʀᴜᴄᴀʀsᴇ',
        spit: 'ᴇsᴄᴜᴘɪʀ',
        stare: 'ᴍɪʀᴀʀ ғɪᴊᴀᴍᴇɴᴛᴇ',
        step: 'ᴘɪsᴀʀ',
        talk: 'ʜᴀʙʟᴀʀ',
        think: 'ᴘᴇɴsᴀʀ',
        thinkhard: 'ᴘᴇɴsᴀʀ ᴍᴜᴄʜᴏ',
        tickle: 'ᴄᴏsǫᴜɪʟʟᴀs',
        trip: 'ᴛʀᴏᴘᴇᴢᴀʀ',
        walk: 'ᴄᴀᴍɪɴᴀʀ',
        wave: 'sᴀʟᴜᴅᴀʀ',
        wink: 'ɢᴜɪñᴀʀ ᴇʟ ᴏᴊᴏ',
        yawn: 'ʙᴏsᴛᴇᴢᴀʀ'
    }

    const desc = descMap[command] || 'Reacción anime'

    const acciones = {
        angry: 'Estoy enojado 😡',
        bath: 'Me estoy dando un baño 🛁',
        bite: 'Te muerdo 😬',
        bleh: 'Bleh 😝',
        blowkiss: 'Te lanzo un beso 😘',
        blush: 'Me sonrojé 😳',
        bonk: 'Te doy un golpecito en la cabeza 🔨',
        bored: 'Estoy aburrido 😒',
        call: 'Te estoy llamando 📞',
        clap: 'Aplaudo por ti 👏',
        coffee: 'Me tomo un café ☕',
        cold: 'Tengo frío 🥶',
        comfort: 'Te consuelo 🤗',
        cringe: 'Qué vergüenza ajena 😬',
        cry: 'Estoy llorando 😭',
        cuddle: 'Nos acurrucamos 🥰',
        curious: 'Tengo curiosidad 🤔',
        dance: 'Estoy bailando 💃',
        dramatic: 'Actúo dramáticamente 🎭',
        draw: 'Estoy dibujando 🎨',
        drunk: 'Estoy borracho 🍺',
        gaming: 'Estoy jugando videojuegos 🎮',
        handhold: 'Te tomo de la mano 🤝',
        happy: 'Estoy feliz 😄',
        heat: 'Tengo calor 🥵',
        highfive: 'Chocamos los cinco ✋',
        hug: 'Te doy un abrazo 🤗',
        impregnate: 'Te dejo embarazada 😳',
        jump: 'Estoy saltando 🦘',
        kill: 'Te mato 🔪',
        kiss: 'Te beso 😘',
        kisscheek: 'Te doy un beso en la mejilla 😚',
        laugh: 'Me río 😂',
        nope: 'Nop 🙅',
        pat: 'Te acaricio la cabeza 🥰',
        peek: 'Te estoy espiando 👀',
        poke: 'Te doy un toque 👉',
        pout: 'Hago pucheros 😤',
        punch: 'Te doy un puñetazo 👊',
        push: 'Te empujo 🤸',
        run: 'Estoy corriendo 🏃',
        sad: 'Estoy triste 😢',
        scared: 'Tengo miedo 😨',
        scream: 'Grito 😱',
        seduce: 'Te seduzco 😏',
        shy: 'Me da timidez 🙈',
        sing: 'Estoy cantando 🎤',
        slap: 'Te doy una bofetada 👋',
        sleep: 'Estoy durmiendo 😴',
        smile: 'Sonrío 😊',
        smoke: 'Estoy fumando 🚬',
        smug: 'Estoy presumido 😏',
        sniff: 'Te olfateo 👃',
        snuggle: 'Nos acurrucamos 🥰',
        spit: 'Te escupo 🤮',
        stare: 'Te miro fijamente 👁️',
        step: 'Te piso 🦶',
        talk: 'Estoy hablando 💬',
        think: 'Estoy pensando 🤔',
        thinkhard: 'Estoy pensando intensamente 🧠',
        tickle: 'Te hago cosquillas 🤣',
        trip: 'Me tropiezo 🤕',
        walk: 'Estoy caminando 🚶',
        wave: 'Te saludo 👋',
        wink: 'Te guiño el ojo 😉',
        yawn: 'Bostezo 🥱'
    }

    const accion = command
    const descripcion = acciones[accion]

    let target = null
    const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
    const mentionedJid = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid

    if (quotedMsg) {
        target = msg.message.extendedTextMessage.contextInfo.participant ||
                 msg.message.extendedTextMessage.contextInfo.remoteJid
    } else if (mentionedJid && mentionedJid.length > 0) {
        target = mentionedJid[0]
    } else if (args[0]) {
        const number = args[0].replace(/\D/g, '')
        if (number) target = `${number}@s.whatsapp.net`
    }

    if (!target) {
        return reply(`*Menciona a alguien, responde a su mensaje o pon su número.*\nEjemplo: \`${usedPrefix + accion} @usuario\``)
    }

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        const apiUrl = `https://api.stephany.shop/anime/interaction?type=${encodeURIComponent(accion)}`
        const { data } = await axios.get(apiUrl, { timeout: 30000 })

        const mediaUrl = data?.result?.url || data?.result?.media || data?.result?.gif || data?.url

        if (!mediaUrl) {
            console.log('Respuesta API Anime:', data)
            throw new Error('La API no devolvió un archivo válido')
        }

        const caption = `*┏━━━━❏*
┃ \`${descripcion}\`
┃ \`De\`: *@${sender.split('@')[0]}*
┃ \`Para\`: *@${target.split('@')[0]}*
*┗━━━━❏*`

        const contextInfo = {
            forwardingScore: 1,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: '120363422673025255@newsletter',
                newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
                serverMessageId: 100
            }
        }

        const mediaRes = await axios.get(mediaUrl, {
            responseType: 'arraybuffer',
            timeout: 30000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        })
        const buffer = Buffer.from(mediaRes.data)

        const contentType = (mediaRes.headers['content-type'] || '').toLowerCase()
        const esVideoOGif = contentType.includes('gif') || contentType.includes('mp4') || contentType.includes('webm') || /\.(gif|mp4|webm|mov)$/i.test(mediaUrl)

        if (esVideoOGif) {
            await conn.sendMessage(from, {
                video: buffer,
                caption,
                mentions: [sender, target],
                gifPlayback: true,
                contextInfo
            }, { quoted: msg })
        } else {
            await conn.sendMessage(from, {
                image: buffer,
                caption,
                mentions: [sender, target],
                contextInfo
            }, { quoted: msg })
        }

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error(`Error en ${accion}:`, e?.response?.status, e?.response?.data || e.message)
        await reply(`> ✐ \`Error:\` *${e.message}*`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}