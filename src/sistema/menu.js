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
    'anime': '',
    'admin': '',
    'general': '',
    'sockets': ''
}

// 🔴 Descripciones cortas de anime
const animeDesc = {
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

const scanCommands = () => {
    const commandsDir = path.join(__dirname, '../../commands')
    const categories = {}

    try {
        if (!fs.existsSync(commandsDir)) return categories

        const files = fs.readdirSync(commandsDir, { recursive: true })

        for (const file of files) {
            if (file.endsWith('.js')) {
                const filePath = path.join(commandsDir, file)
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
        'anime': '𝐀𝐍𝐈𝐌𝐄',
        'admin': '𝐀𝐃𝐌𝐈𝐍',
        'general': '𝐏𝐑𝐈𝐍𝐂𝐈𝐏𝐀𝐋',
        'sockets': '𝐒𝐎𝐂𝐊𝐄𝐓𝐒'
    };

    const descripciones = {
        'info': '> *_✐Consulta el estado, la velocidad y la información general del sistema del Bot._*',
        'descargas': '> *_✐Herramientas para obtener contenido multimedia de diversas plataformas sociales._*',
        'utilidades': '> *_✐Funciones útiles para mejorar la experiencia diaria y edición rápida._*',
        'grupos': '> *_✐Comandos exclusivos para la administración, control y seguridad de grupos._*',
        'perfil': '> *_✐Gestión de identidad del usuario y personalización de datos personales._*',
        'economia': '> *_✐Sistema de economía virtual para recolectar recursos y subir de nivel._*',
        'nsfw': '> *_✐Contenido explícito y acciones destinadas únicamente a mayores de 18 años._*',
        'anime': '> *_✐Reacciones y acciones emocionales inspiradas en escenas de anime para interactuar con otros._*',
        'admin': '> *_✐Comandos exclusivos para administradores del bot._*',
        'general': '> *_✐Comandos generales y misceláneos._*'
    };

    for (const [cat, commands] of Object.entries(allCommands)) {
        const catMapeada = categoriasMap[cat] || cat;
        const titulo = titulosCategorias[catMapeada] || catMapeada.toUpperCase();
        const emoji = emojisCategorias[catMapeada] || '';

        if (commands.length > 0) {
            const comandosLista = [];

            if (descripciones[catMapeada]) {
                comandosLista.push(descripciones[catMapeada]);
            }

            const sortedCommands = [...commands].sort((a, b) => a.name.localeCompare(b.name));

            for (let i = 0; i < sortedCommands.length; i++) {
                const cmd = sortedCommands[i]
                const desc = (catMapeada === 'anime' && animeDesc[cmd.name])
                    ? animeDesc[cmd.name]
                    : (cmd.desc || 'Comando disponible')

                if (i + 1 < sortedCommands.length) {
                    const nextCmd = sortedCommands[i + 1]
                    const nextDesc = (catMapeada === 'anime' && animeDesc[nextCmd.name])
                        ? animeDesc[nextCmd.name]
                        : (nextCmd.desc || 'Comando disponible')
                    comandosLista.push(`*ര* ${emoji} \`${usedPrefix}${cmd.name}\` « *${desc}* »`);
                    comandosLista.push(`*ര* ${emoji} \`${usedPrefix}${nextCmd.name}\` « *${nextDesc}* »`);
                    i++ 
                } else {
                    comandosLista.push(`*ര* ${emoji} ${usedPrefix}${cmd.name} « *${desc}* »`);
                }
            }

            secciones[catMapeada] = crearSeccion(titulo, comandosLista, emoji);
        }
    }

    const tituloMenu = `👋🏻 *Hola ${pushName}* *Soy 𝗞𝗶𝗹𝗹𝘂𝗮-AI* *${saludoTexto}*\n\n`;

    const botTypeStr = isSubBot ? 'SUB-BOT' : 'Killua-AI';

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