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
    const descripciones = {
        angry: 'Estar enojado',
        bath: 'Darse un baño',
        bite: 'Morder',
        bleh: 'Sacar la lengua',
        blowkiss: 'Lanzar un beso',
        blush: 'Sonrojarse',
        bonk: 'Golpear la cabeza',
        bored: 'Estar aburrido',
        call: 'Hacer una llamada',
        clap: 'Aplaudir',
        coffee: 'Tomar café',
        cold: 'Sentir frío',
        comfort: 'Consolar',
        cringe: 'Vergüenza ajena',
        cry: 'Llorar',
        cuddle: 'Acurrucarse',
        curious: 'Curiosidad',
        dance: 'Bailar',
        dramatic: 'Actuar dramático',
        draw: 'Dibujar',
        drunk: 'Estar borracho',
        gaming: 'Jugar videojuegos',
        handhold: 'Tomarse de manos',
        happy: 'Estar feliz',
        heat: 'Sentir calor',
        highfive: 'Chocar los cinco',
        hug: 'Abrazar',
        impregnate: 'Embarazar',
        jump: 'Saltar',
        kill: 'Matar',
        kiss: 'Besar',
        kisscheek: 'Beso en la mejilla',
        laugh: 'Reír',
        nope: 'Negar',
        pat: 'Acariciar la cabeza',
        peek: 'Espiar',
        poke: 'Dar un toque',
        pout: 'Hacer pucheros',
        punch: 'Dar un puñetazo',
        push: 'Empujar',
        run: 'Correr',
        sad: 'Estar triste',
        scared: 'Tener miedo',
        scream: 'Gritar',
        seduce: 'Seducir',
        shy: 'Timidez',
        sing: 'Cantar',
        slap: 'Bofetada',
        sleep: 'Dormir',
        smile: 'Sonreír',
        smoke: 'Fumar',
        smug: 'Presumir',
        sniff: 'Olfatear',
        snuggle: 'Acurrucarse',
        spit: 'Escupir',
        stare: 'Mirar fijamente',
        step: 'Pisar',
        talk: 'Hablar',
        think: 'Pensar',
        thinkhard: 'Pensar mucho',
        tickle: 'Cosquillas',
        trip: 'Tropezar',
        walk: 'Caminar',
        wave: 'Saludar',
        wink: 'Guiñar el ojo',
        yawn: 'Bostezar'
    }

    const desc = descripciones[command] || 'Reacción anime'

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