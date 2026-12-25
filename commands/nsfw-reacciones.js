// category: nsfw
case 'spank':
case 'undress':
case 'yuri':
case 'sixnine':
case 'anal':
case 'fuck':
case 'cummouth':
case 'suckboobs':
case 'cumshot':
case 'lickpussy':
case 'lickdick':
case 'lickass':
case 'handjob':
case 'grope':
case 'cum':
case 'fingering':
case 'creampie':
case 'facesitting':
case 'futanari':
case 'pegging':
case 'bondage':
case 'deepthroat':
case 'thighjob':
case 'yaoi':
case 'bukkake':
case 'orgy':
case 'grabboobs':
case 'blowjob':
case 'boobjob':
case 'fap':
case 'footjob':
case 'squirting':
{
    const descMap = {
        spank: 'ɴᴀʟɢᴀᴅᴀ',
        undress: 'ᴇɴᴄᴜᴇʀᴀʀ',
        yuri: 'ᴛɪᴊᴇʀᴀs',
        sixnine: 'ʜᴀᴄᴇʀ ᴜɴ 69',
        anal: 'ᴀɴᴀʟ',
        fuck: 'ᴄᴏɢᴇʀ',
        cummouth: 'ᴄᴏʀʀɪᴅᴀ ᴇɴ ʙᴏᴄᴀ',
        suckboobs: 'ᴄʜᴜᴘᴀʀ ᴛᴇᴛᴀs',
        cumshot: 'ᴄᴏʀʀɪᴅᴀ',
        lickpussy: 'ʟᴀᴍᴇʀ ᴜɴ ᴄᴏñᴏ',
        lickdick: 'ʟᴀᴍᴇʀ ᴘᴏʟʟᴀ',
        lickass: 'ʟᴀᴍᴇʀ ᴄᴜʟᴏ',
        handjob: 'ᴘᴀᴊᴀ ᴍᴀɴᴜᴀʟ',
        grope: 'ɴᴀʟɢᴀs',
        cum: 'ᴄᴏʀʀɪᴅᴀ sᴏʙʀᴇ ᴀʟɢᴜɪᴇɴ',
        fingering: 'ᴅᴇᴅᴇᴀʀ',
        creampie: 'ᴄᴏʀʀɪᴅᴀ ɪɴᴛᴇʀɴᴀ',
        facesitting: 'sᴇɴᴛᴀʀsᴇ ᴇɴ ʟᴀ ᴄᴀʀᴀ',
        futanari: 'ꜰᴜᴛᴀɴᴀʀɪ',
        pegging: 'ᴘᴇɴᴇᴛʀᴀᴄɪóɴ ᴄᴏɴ ᴀʀɴés',
        bondage: 'ᴀᴛᴀᴅᴜʀᴀs ᴇʀóᴛɪᴄᴀs',
        deepthroat: 'ɢᴀʀɢᴀɴᴛᴀ ᴘʀᴏꜰᴜɴᴅᴀ',
        thighjob: 'sᴇxᴏ ᴇɴᴛʀᴇ ᴍᴜsʟᴏs',
        yaoi: 'ʏᴀᴏɪ',
        bukkake: 'ᴇʏᴀᴄᴜʟᴀᴄɪóɴ ᴍúʟᴛɪᴘʟᴇ',
        orgy: 'ᴏʀɢíᴀ',
        grabboobs: 'ᴛᴇᴛᴀs',
        blowjob: 'ᴍᴀᴍᴀʀ',
        boobjob: 'ʀᴜsᴀ',
        fap: 'ᴘᴀᴊᴀ',
        footjob: 'ᴘᴀᴊᴀ ᴄᴏɴ ʟᴏs ᴘɪᴇs',
        squirting: 'ᴇʏᴀᴄᴜʟᴀᴄɪóɴ ꜰᴇᴍᴇɴɪɴᴀ'
    }

    const desc = descMap[command] || 'ʀᴇᴀᴄᴄɪᴏɴ ɴsꜰᴡ'

    const acciones = {
        spank: 'Te da una nalgada',
        undress: 'Te desnuda',
        yuri: 'Hacen tijeras',
        sixnine: 'Hacen un 69',
        anal: 'Sexo anal',
        fuck: 'Cogen',
        cummouth: 'Se viene en tu boca',
        suckboobs: 'Te chupa las tetas',
        cumshot: 'Se viene',
        lickpussy: 'Te lame',
        lickdick: 'Te lame',
        lickass: 'Te lame el culo',
        handjob: 'Te hace una paja',
        grope: 'Te agarra las nalgas',
        cum: 'Se viene sobre ti',
        fingering: 'Te dedea',
        creampie: 'Corrida interna',
        facesitting: 'Se sienta en tu cara',
        futanari: 'Futanari',
        pegging: 'Penetración con arnés',
        bondage: 'Ataduras eróticas',
        deepthroat: 'Garganta profunda',
        thighjob: 'Sexo entre muslos',
        yaoi: 'Yaoi',
        bukkake: 'Eyaculación múltiple',
        orgy: 'Orgía',
        grabboobs: 'Te agarra las tetas',
        blowjob: 'Te la mama',
        boobjob: 'Te hace una rusa',
        fap: 'Se hace una paja',
        footjob: 'Paja con los pies',
        squirting: 'Eyaculación femenina'
    }

    if (isGroup && !global.db.data.chats[from]?.nsfw) {
        return reply(`*🔞 Los comandos NSFW están desactivados en este grupo.*

> _Un administrador puede activarlos con_ *${usedPrefix}nsfw on*`)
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
        const apiUrl = `https://api.stephany.shop/anime/nsfw-interaction?type=${encodeURIComponent(accion)}`
        const { data } = await axios.get(apiUrl, { timeout: 30000 })

        const mediaUrl = data?.result?.url || data?.result?.media || data?.result?.gif || data?.url

        if (!mediaUrl) {
            console.log('Respuesta API NSFW:', data)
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