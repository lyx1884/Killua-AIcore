/*
 # ------------√ ×------------
    # Menu Oficial Killua Core System Base Del Menu 
    # Creador: leoxito (Evo-Core) Solo Para Killua-Wa
    # Foncion : optimizado Velocidad De Respuesta Descripción De Cada Comando Ayuda Detección De Número País Horas Mensaje Menu Estilo Prefecional.
 # ------------√ ×------------
*/

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const getUptime = () => {
    const uptimeSeconds = process.uptime()
    const days = Math.floor(uptimeSeconds / 86400)
    const hours = Math.floor((uptimeSeconds % 86400) / 3600)
    const minutes = Math.floor((uptimeSeconds % 3600) / 60)
    const seconds = Math.floor(uptimeSeconds % 60)
    return `${days}d ${hours}h ${minutes}m ${seconds}s`
}

const getTimeZoneFromCountry = (phoneNumber) => {
    if (!phoneNumber) return 'America/Santo_Domingo'

    let countryCode = ''
    if (phoneNumber.startsWith('51')) countryCode = '51'
    else if (phoneNumber.startsWith('52')) countryCode = '52'
    else if (phoneNumber.startsWith('54')) countryCode = '54'
    else if (phoneNumber.startsWith('56')) countryCode = '56'
    else if (phoneNumber.startsWith('57')) countryCode = '57'
    else if (phoneNumber.startsWith('58')) countryCode = '58'
    else if (phoneNumber.startsWith('591')) countryCode = '591'
    else if (phoneNumber.startsWith('592')) countryCode = '592'
    else if (phoneNumber.startsWith('593')) countryCode = '593'
    else if (phoneNumber.startsWith('594')) countryCode = '594'
    else if (phoneNumber.startsWith('595')) countryCode = '595'
    else if (phoneNumber.startsWith('596')) countryCode = '596'
    else if (phoneNumber.startsWith('597')) countryCode = '597'
    else if (phoneNumber.startsWith('598')) countryCode = '598'
    else if (phoneNumber.startsWith('599')) countryCode = '599'
    else if (phoneNumber.startsWith('501')) countryCode = '501'
    else if (phoneNumber.startsWith('502')) countryCode = '502'
    else if (phoneNumber.startsWith('503')) countryCode = '503'
    else if (phoneNumber.startsWith('504')) countryCode = '504'
    else if (phoneNumber.startsWith('505')) countryCode = '505'
    else if (phoneNumber.startsWith('506')) countryCode = '506'
    else if (phoneNumber.startsWith('507')) countryCode = '507'
    else if (phoneNumber.startsWith('509')) countryCode = '509'
    else if (phoneNumber.startsWith('53')) countryCode = '53'
    else if (phoneNumber.startsWith('55')) countryCode = '55'
    else if (phoneNumber.startsWith('1-809') || phoneNumber.startsWith('1809')) countryCode = '1809'
    else if (phoneNumber.startsWith('1-829') || phoneNumber.startsWith('1829')) countryCode = '1829'
    else if (phoneNumber.startsWith('1-849') || phoneNumber.startsWith('1849')) countryCode = '1849'
    else if (phoneNumber.startsWith('1')) countryCode = '1'
    else countryCode = 'es'

    const timeZones = {
        '51': 'America/Lima',
        '52': 'America/Mexico_City',
        '54': 'America/Argentina/Buenos_Aires',
        '56': 'America/Santiago',
        '57': 'America/Bogota',
        '58': 'America/Caracas',
        '591': 'America/La_Paz',
        '592': 'America/Guyana',
        '593': 'America/Guayaquil',
        '594': 'America/Cayenne',
        '595': 'America/Asuncion',
        '596': 'America/Martinique',
        '597': 'America/Paramaribo',
        '598': 'America/Montevideo',
        '599': 'America/Curacao',
        '501': 'America/Belize',
        '502': 'America/Guatemala',
        '503': 'America/El_Salvador',
        '504': 'America/Tegucigalpa',
        '505': 'America/Managua',
        '506': 'America/Costa_Rica',
        '507': 'America/Panama',
        '509': 'America/Port-au-Prince',
        '53': 'America/Havana',
        '55': 'America/Sao_Paulo',
        '1809': 'America/Santo_Domingo',
        '1829': 'America/Santo_Domingo',
        '1849': 'America/Santo_Domingo',
        '1': 'America/New_York'
    }

    return timeZones[countryCode] || 'America/Santo_Domingo'
}

const getSaludo = (hour) => {
    if (hour >= 0 && hour < 6) return '🌙 ¡Muy buenas madrugadas!'
    if (hour >= 6 && hour < 12) return '☀️ ¡Muy buenos días!'
    if (hour >= 12 && hour < 19) return '🌤️ ¡Muy buenas tardes!'
    return '🌙 ¡Muy buenas noches!'
}

const emojisCategorias = {
    'info': '',
    'descargas': '',
    'utilidades': '',
    'grupos': '',
    'perfil': '',
    'economia': '',
    'nsfw': '',
    'ia': '',
    'anime': '',
    'admin': '',
    'general': '',
    'sockets': ''
}

const nsfwDesc = {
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

const iaDesc = {
        chatgpt: 'ᴄʜᴀᴛɢᴘᴛ ᴅᴇ ᴍᴀʏᴀᴘɪ',
        claude: 'ᴄʟᴀᴜᴅᴇ ᴏᴘᴜs',
        codestral: 'ɪᴀ ᴅᴇ ᴄóᴅɪɢᴏ',
        cohere: 'ᴄᴏʜᴇʀᴇ',
        felo: 'ʙᴜsᴄᴀʀ ᴄᴏɴ ғᴇʟᴏ',
        geminiflash: 'ɢᴇᴍɪɴɪ ғʟᴀsʜ',
        gemini: 'ɢᴇᴍɪɴɪ 3 ᴘʀᴏ',
        gpt35: 'ɢᴘᴛ 3.5',
        grok: 'ɢʀᴏᴋ 3',
        kimi: 'ᴋɪᴍɪ 2',
        lamda: 'ʟᴀᴍᴅᴀ',
        liner: 'ʟɪɴᴇʀ ᴀɪ',
        llama: 'ʟʟᴀᴍᴀ 3.3',
        novalite: 'ɴᴏᴠᴀ ʟɪᴛᴇ',
        novamicro: 'ɴᴏᴠᴀ ᴍɪᴄʀᴏ',
        phi4: 'ᴘʜɪ 4',
        pukamind: 'ᴘᴜᴋᴀᴍɪɴᴅ',
        venice: 'ᴠᴇɴɪᴄᴇ ᴀɪ',
        youai: 'ʏᴏᴜᴀɪ',
        copilot: 'ᴄᴏᴘɪʟᴏᴛ',
        deepseek: 'ᴅᴇᴇᴘsᴇᴇᴋ',
        metaai: 'ᴍᴇᴛᴀᴀɪ',
        simsimi: 'sɪᴍsɪᴍɪ',
        tinyllama: 'ᴛɪɴʏʟʟᴀᴍᴀ',
        cai: 'ᴄʜᴀʀᴀᴄᴛᴇʀ ᴀɪ',
        polybuzz: 'ᴘᴏʟʏʙᴜᴢᴢ',
        imagen: 'ɢᴇɴᴇʀᴀʀ ɪᴍᴀɢᴇɴ',
        geminivision: 'ᴅᴇsᴄʀɪʙɪʀ ɪᴍᴀɢᴇɴ',
        nanobanana: 'ᴇᴅɪᴛᴀʀ ᴄᴏɴ ɴᴀɴᴏ ʙᴀɴᴀɴᴀ',
        photoeditor: 'ᴇᴅɪᴛᴏʀ ᴅᴇ ғᴏᴛᴏs',
        pixverse: 'ᴠɪᴅᴇᴏ ᴘɪxᴠᴇʀsᴇ',
        qwen: 'ᴠɪᴅᴇᴏ ǫᴡᴇɴ',
        sora2: 'ᴠɪᴅᴇᴏ sᴏʀᴀ 2',
        veo3: 'ᴠɪᴅᴇᴏ ᴠᴇᴏ 3.1',
        txt2video: 'ᴛᴇxᴛᴏ ᴀ ᴠɪᴅᴇᴏ',
        suno: 'ᴍúsɪᴄᴀ ᴄᴏɴ sᴜɴᴏ',
        sentiment: 'ᴀɴᴀʟɪᴢᴀʀ sᴇɴᴛɪᴍɪᴇɴᴛᴏ',
        chess: 'ᴀᴊᴇᴅʀᴇᴢ ᴄᴏɴ ɪᴀ'
    }

const animeDesc = {
    angry: 'ᴇɴᴏᴊᴀᴅᴏ',
    bath: 'ʙᴀñᴀʀsᴇ',
    bite: 'ᴍᴏʀᴅᴇʀ',
    bleh: 'ʟᴇɴɢᴜᴀ',
    blowkiss: 'ʙᴇsᴏ',
    blush: 'sᴏɴʀᴏᴊᴏ',
    bonk: 'ɢᴏʟᴘᴇ',
    bored: 'ᴀʙᴜʀʀɪᴅᴏ',
    call: 'ʟʟᴀᴍᴀʀ',
    clap: 'ᴀᴘʟᴀᴜᴅɪʀ',
    coffee: 'ᴄᴀғé',
    cold: 'ғʀíᴏ',
    comfort: 'ᴄᴀʟᴍᴀʀ',
    cringe: 'ᴄʀɪɴɢᴇ',
    cry: 'ʟʟᴏʀᴀʀ',
    cuddle: 'ᴄᴜɴᴀʀ',
    curious: 'ᴄᴜʀɪᴏsᴏ',
    dance: 'ʙᴀɪʟᴀʀ',
    dramatic: 'ᴅʀᴀᴍᴀ',
    draw: 'ᴅɪʙᴜᴊᴀʀ',
    drunk: 'ʙᴏʀʀᴀᴄʜᴏ',
    gaming: 'ɢᴀᴍᴇʀ',
    handhold: 'ᴍᴀɴᴏs',
    happy: 'ғᴇʟɪᴢ',
    heat: 'ᴄᴀʟᴏʀ',
    highfive: 'ᴄʜᴏᴄᴀʀ5',
    hug: 'ᴀʙʀᴀᴢᴏ',
    impregnate: 'ᴇᴍʙᴀʀᴀᴢᴀʀ',
    jump: 'sᴀʟᴛᴀʀ',
    kill: 'ᴍᴀᴛᴀʀ',
    kiss: 'ʙᴇsᴀʀ',
    kisscheek: 'ʙᴇsᴏ',
    laugh: 'ʀᴇíʀ',
    nope: 'ɴᴇɢᴀʀ',
    pat: 'ᴀᴄᴀʀɪᴄɪᴀʀ',
    peek: 'ᴇsᴘɪᴀʀ',
    poke: 'ᴛᴏǫᴜᴇ',
    pout: 'ᴘᴜᴄʜᴇʀᴏs',
    punch: 'ᴘᴜñᴇᴛᴀᴢᴏ',
    push: 'ᴇᴍᴘᴜᴊᴀʀ',
    run: 'ᴄᴏʀʀᴇʀ',
    sad: 'ᴛʀɪsᴛᴇ',
    scared: 'ᴍɪᴇᴅᴏ',
    scream: 'ɢʀɪᴛᴀʀ',
    seduce: 'sᴇᴅᴜᴄɪʀ',
    shy: 'ᴛíᴍɪᴅᴏ',
    sing: 'ᴄᴀɴᴛᴀʀ',
    slap: 'ʙᴏғᴇᴛᴀᴅᴀ',
    sleep: 'ᴅᴏʀᴍɪʀ',
    smile: 'sᴏɴʀᴇíʀ',
    smoke: 'ғᴜᴍᴀʀ',
    smug: 'ᴘʀᴇsᴜᴍɪʀ',
    sniff: 'ᴏʟғᴀᴛᴇᴀʀ',
    snuggle: 'ᴀᴄᴜʀʀᴜᴄᴀʀ',
    spit: 'ᴇsᴄᴜᴘɪʀ',
    stare: 'ᴍɪʀᴀʀ',
    step: 'ᴘɪsᴀʀ',
    talk: 'ʜᴀʙʟᴀʀ',
    think: 'ᴘᴇɴsᴀʀ',
    thinkhard: 'ᴘᴇɴsᴀʀ+',
    tickle: 'ᴄᴏsǫᴜɪʟʟᴀs',
    trip: 'ᴛʀᴏᴘᴇᴢᴀʀ',
    walk: 'ᴄᴀᴍɪɴᴀʀ',
    wave: 'sᴀʟᴜᴅᴀʀ',
    wink: 'ɢᴜɪñᴏ',
    yawn: 'ʙᴏsᴛᴇᴢᴀʀ'
}

let menuScanCache = null

const scanCommands = () => {
    const commandsDir = path.join(__dirname, '../../commands')
    const categories = {}

    try {
        if (!fs.existsSync(commandsDir)) return categories

        const files = fs.readdirSync(commandsDir, { recursive: true })
        const commandFiles = []
        const signatureParts = []

        for (const file of files) {
            if (!file.endsWith('.js')) continue
            const filePath = path.join(commandsDir, file)
            const stat = fs.statSync(filePath)
            commandFiles.push(filePath)
            signatureParts.push(file + ':' + stat.mtimeMs + ':' + stat.size)
        }

        const signature = signatureParts.join('|')
        if (menuScanCache && menuScanCache.signature === signature) {
            return structuredClone(menuScanCache.categories)
        }

        for (const filePath of commandFiles) {
            if (filePath.endsWith('.js')) {
                const content = fs.readFileSync(filePath, 'utf8')

                const commandMatches = [...content.matchAll(/case\s+['"](.+?)['"]\s*:/g)]

                const categoryMatch = content.match(/\/\/\s*category\s*:\s*(.+)/i)
                const category = categoryMatch ? categoryMatch[1].toLowerCase().trim() : 'general'

                let descMap = {}
                const descMapMatch = content.match(/const\s+descMap\s*=\s*({[\s\S]*?});/m)
                if (descMapMatch) {
                    try {
                        descMap = eval('(' + descMapMatch[1] + ')')
                    } catch (e) {
                        console.log('Error parsing descMap:', e)
                    }
                }

                const descMatch = content.match(/const\s+desc\s*=\s*['"](.+?)['"]/i)
                const defaultDesc = descMatch ? descMatch[1] : 'Comando disponible'

                if (commandMatches.length > 0) {
                    if (!categories[category]) {
                        categories[category] = []
                    }

                    commandMatches.forEach(match => {
                        const cmd = match[1]
                        const existing = categories[category].find(c => c.name === cmd)
                        if (!existing) {
                            const desc = descMap[cmd] || defaultDesc
                            categories[category].push({
                                name: cmd,
                                desc: desc
                            })
                        }
                    })
                }
            }
        }
        menuScanCache = { signature, categories: structuredClone(categories) }
    } catch (e) {
        console.log('Error escaneando comandos:', e)
    }

    return categories
}

const categoriasMap = {
    'info': 'info', 'infobot': 'info', 'informacion': 'info', 'information': 'info', 'info-bot': 'info',
    'descargas': 'descargas', 'downloads': 'descargas', 'descargar': 'descargas', 'download': 'descargas',
    'utilidades': 'utilidades', 'utilidad': 'utilidades', 'tools': 'utilidades', 'herramientas': 'utilidades',
    'grupos': 'grupos', 'grupo': 'grupos', 'group': 'grupos', 'groups': 'grupos', 'admin': 'admin',
    'perfil': 'perfil', 'profile': 'perfil', 'user': 'perfil', 'usuario': 'perfil',
    'economia': 'economia', 'economía': 'economia', 'economy': 'economia', 'money': 'economia', 'dinero': 'economia',
    'nsfw': 'nsfw', 'horny': 'nsfw', '+18': 'nsfw', 'sexo': 'nsfw', 'adulto': 'nsfw',
    'ia': 'ia', 'ai': 'ia',
    'anime': 'anime', 'react': 'anime', 'reacciones': 'anime', 'reaction': 'anime', 'anime-react': 'anime'
}

export const menuContent = (pushName, usedPrefix, botName, dev, isSubBot, body, senderNumber) => {
    const args = body.trim().split(' ');
    let categoria = args.length > 1 ? args[1].toLowerCase() : 'all';
    const uptime = getUptime()
    const baileysVersion = '7.0.0-rc.9'

    const timeZone = getTimeZoneFromCountry(senderNumber)
    const horaLocal = new Date().toLocaleString('es-DO', { timeZone: timeZone, hour: '2-digit', minute: '2-digit' })
    const hour = new Date().toLocaleString('en-US', { timeZone: timeZone, hour: '2-digit', hour12: false })
    const saludoTexto = getSaludo(parseInt(hour))

    const allCommands = scanCommands();

    const crearSeccion = (titulo, comandos, emoji) => {
        return `˚.⋆ֹ　 ꒰ ${emoji} ${titulo} ꒱\n${comandos.join('\n')}\n\n`;
    };

    const secciones = {};

    const titulosCategorias = {
        'info': '𝐈𝐍𝐅𝐎-𝐁𝐎𝐓',
        'descargas': '𝐃𝐄𝐒𝐂𝐀𝐑𝐆𝐀',
        'utilidades': '𝐔𝐓𝐈𝐋𝐒',
        'grupos': '𝐆𝐑𝐔𝐏𝐎𝐒',
        'perfil': '𝐏𝐄𝐑𝐅𝐈𝐋𝐄',
        'economia': '𝐄𝐂𝐎𝐍𝐎𝐌𝐈𝐀',
        'nsfw': '𝐍𝐒𝐅𝐖',
        'ia': '𝐈𝐀',
        'anime': '𝐀𝐍𝐈𝐌𝐄',
        'admin': '𝐀𝐃𝐌𝐈𝐍',
        'general': '𝐏𝐑𝐈𝐍𝐂𝐈𝐏𝐀𝐋',
        'sockets': '𝐒𝐎𝐂𝐊𝐄𝐓𝐒'
    };

    const descripciones = {
        'info': '> *_✐Consulta el estado, la velocidad y la información del Bot._*',
        'descargas': '> *_✐Descargas de redes sociales._*',
        'utilidades': '> *_✐Funciones útiles y edición rápida._*',
        'grupos': '> *_✐Administración y control de grupos._*',
        'perfil': '> *_✐Gestión de identidad y datos personales._*',
        'economia': '> *_✐Economía virtual y recursos._*',
        'nsfw': '> *_✐Contenido exclusivo para mayores de 18._*',
        'ia': '> *_✐Comandos de inteligencia artificial de MayAPI._*',
        'anime': '> *_✐Reacciones de anime._*',
        'admin': '> *_✐Comandos de administrador del bot._*',
        'general': '> *_✐Comandos generales._*'
    };

    const mergedCommands = {}
    for (const [cat, commands] of Object.entries(allCommands)) {
        const key = categoriasMap[cat] || cat
        if (!mergedCommands[key]) mergedCommands[key] = []
        for (const c of commands) {
            if (!mergedCommands[key].some(x => x.name === c.name)) mergedCommands[key].push(c)
        }
    }

    for (const [cat, commands] of Object.entries(mergedCommands)) {
        const catMapeada = categoriasMap[cat] || cat;
        const titulo = titulosCategorias[catMapeada] || catMapeada.toUpperCase();
        const emoji = emojisCategorias[catMapeada] || '';

        if (commands.length > 0) {
            const comandosLista = [];

            if (descripciones[catMapeada]) {
                comandosLista.push(descripciones[catMapeada]);
            }

            const sortedCommands = [...commands].sort((a, b) => a.name.localeCompare(b.name));

            for (const cmd of sortedCommands) {
                const desc = (catMapeada === 'anime' && animeDesc[cmd.name])
                    ? animeDesc[cmd.name]
                    : (catMapeada === 'nsfw' && nsfwDesc[cmd.name])
                    ? nsfwDesc[cmd.name]
                    : (catMapeada === 'ia' && iaDesc[cmd.name])
                    ? iaDesc[cmd.name]
                    : (cmd.desc || 'Comando disponible')

                comandosLista.push(`*ര* \`${usedPrefix}${cmd.name}\` » *${desc}*`);
            }

            secciones[catMapeada] = crearSeccion(titulo, comandosLista, emoji);
        }
    }

    const tituloMenu = `👋🏻 *Hola ${pushName}* *Soy 𝗞𝗶𝗹𝗹𝘂𝗮-AI* *${saludoTexto}*\n\n`;

    const botTypeStr = isSubBot ? 'Sub-Bot' : 'Bot Oficial';

    const encabezado = `*┏━━━━❏*
┃ *Tipo* » \`${botTypeStr}\`
┃ *Prefijo* » \`${usedPrefix}\`
┃ *Creador* » \`${dev}\`
┃ *Update* » \`Beta-2.0\`
┃ *Upt* » \`${uptime}\`
┃ *Bly* » \`${baileysVersion}\`
┃ *Hora* » \`${horaLocal}\`
*┗━━━━❏*\n\n`;

    const pie = `> *Echo Por :* ${dev}`;

    categoria = categoriasMap[categoria] || categoria;

    if (categoria === 'all') {
        const contenido = Object.values(secciones).join('');
        return { text: tituloMenu + encabezado + contenido + pie, type: 'success' };
    } else if (secciones[categoria]) {
        return { text: tituloMenu + encabezado + secciones[categoria] + pie, type: 'success' };
    } else {
        const errorMsg = `> 🚫*_El Menu esta Teniendo Fallo..._*`;
        return { text: errorMsg, type: 'error' };
    }
};

export const getAllCommands = scanCommands;