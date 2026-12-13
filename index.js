process.env.TMPDIR = './temp'

/*
 # ------------√ ×------------
    # Creador del código :: EvoCore.js (leoDev)

    - Este Código Fue Creado Y Desarrollado Por EvoCore.js Para Killua-Wa 
- Este Código Es la Cabeza Del Bot Con Un Sistema De Optimización Única.
 # ------------√ ×------------
*/

import { 
    makeWASocket, 
    useMultiFileAuthState, 
    fetchLatestBaileysVersion, 
    DisconnectReason, 
    makeCacheableSignalKeyStore, 
    downloadMediaMessage,
    prepareWAMessageMedia, 
    generateWAMessageFromContent, 
    proto,
    Browsers,
    jidNormalizedUser
} from '@whiskeysockets/baileys'
import P from 'pino'
import './src/core.js'
import chalk from 'chalk'
import { Boom } from '@hapi/boom'
import fs, { existsSync, readFileSync, writeFileSync, watchFile, unwatchFile, unlinkSync, mkdirSync, readdirSync, statSync, watch, rmSync } from 'fs'
import { menuContent } from './src/sistema/menu.js'
import { getMenuVideo } from './MediaCore/media-menu.js'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import os from 'os'
import axios from 'axios'
import * as cheerio from 'cheerio'
import { exec } from 'child_process'
import { promisify } from 'util'
import yts from 'yt-search'
import { Sticker, StickerTypes } from 'wa-sticker-formatter'
import printLog from './src/sistema/consola.js'
import readline from 'readline'
import qrcode from "qrcode"
import NodeCache from 'node-cache'
import * as crypto from 'crypto'

import { 
    startSocket, 
    reconectarSockets, 
    codigosActivos 
} from './src/sistema/subcore.js'

let messageCache = new Map()
const fastCache = new Map()
const searchCache = new Map()

global.mainConn = null
global.plugins = {}
global.conns = global.conns || []
const msgRetryCounterCache = new NodeCache({ stdTTL: 0, checkperiod: 0 })
const userDevicesCache = new NodeCache({ stdTTL: 0, checkperiod: 0 })
const groupCache = new NodeCache({ stdTTL: 600, checkperiod: 60 })

const groupMetadataCache = new Map()
const lidCache = new Map()
const metadataTTL = 5000 
const reintentos = {}

global.startSocket = startSocket
global.codigosActivos = codigosActivos

const decodeJid = (jid) => {
    if (!jid) return jid
    if (/:\d+@/gi.test(jid)) {
        let decode = jid.match(/:(\d+)@/gi) || []
        return jid.replace(decode[0], '@')
    }
    return jid
}

async function checkAdmin(conn, groupId, userId) {
    try {
        const groupMetadata = await conn.groupMetadata(groupId)
        const participant = groupMetadata.participants.find(p => p.id === userId)
        const botParticipant = groupMetadata.participants.find(p => p.id === conn.user.id)

        return {
            isUserAdmin: participant?.admin === 'admin' || participant?.admin === 'superadmin',
            isBotAdmin: botParticipant?.admin !== null,
            participants: groupMetadata.participants
        }
    } catch (error) {
        return { isUserAdmin: false, isBotAdmin: false, participants: [] }
    }
}

function detectarEnlaces(texto) {
    if (!texto || typeof texto !== 'string') return []

    const patrones = [
        /https?:\/\/[^\s]+/gi,
        /www\.[^\s]+/gi,
        /t\.me\/[^\s]+/gi,
        /telegram\.me\/[^\s]+/gi,
        /chat\.whatsapp\.com\/[^\s]+/gi,
        /wa\.me\/[^\s]+/gi,
        /discord\.gg\/[^\s]+/gi,
        /discord\.com\/[^\s]+/gi,
        /youtu\.be\/[^\s]+/gi,
        /youtube\.com\/[^\s]+/gi,
        /instagram\.com\/[^\s]+/gi,
        /facebook\.com\/[^\s]+/gi,
        /twitter\.com\/[^\s]+/gi,
        /x\.com\/[^\s]+/gi,
        /tiktok\.com\/[^\s]+/gi,
        /[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/[^\s]*)?/gi
    ]

    let enlaces = []
    for (const patron of patrones) {
        const encontrados = texto.match(patron) || []
        enlaces = [...enlaces, ...encontrados]
    }

    return [...new Set(enlaces)]
}

global.checkAdmin = checkAdmin
global.detectarEnlaces = detectarEnlaces

async function resolveLidToPnJid(conn, chatJid, candidateJid) {
    const jid = decodeJid(candidateJid)
    if (!jid) return jid
    if (jid.endsWith('@s.whatsapp.net')) return jid.split(':')[0] + '@s.whatsapp.net'
    if (!jid.endsWith('@lid') || !chatJid?.endsWith('@g.us')) return jid

    if (lidCache.has(jid)) return lidCache.get(jid)

    try {
        let cached = groupMetadataCache.get(chatJid)
        let meta = (cached && (Date.now() - cached.timestamp < metadataTTL)) ? cached.metadata : null

        if (!meta) {
            meta = await conn.groupMetadata(chatJid)
            groupMetadataCache.set(chatJid, { metadata: meta, timestamp: Date.now() })
        }

        const participants = Array.isArray(meta?.participants) ? meta.participants : []

        const found = participants.find(p => {
            const pid = decodeJid(p?.id || '')
            const plid = decodeJid(p?.lid || '')
            return pid === jid || plid === jid
        })

        if (found) {
            let realNumber = found.phoneNumber || (found.id.endsWith('@s.whatsapp.net') ? found.id : null)
            if (realNumber) {
                const finalPn = decodeJid(realNumber.includes('@') ? realNumber : `${realNumber}@s.whatsapp.net`).split(':')[0] + '@s.whatsapp.net'
                lidCache.set(jid, finalPn)
                return finalPn
            }
        }

        const [onWa] = await conn.onWhatsApp(jid.split('@')[0])
        if (onWa && onWa.exists) {
            const fixed = decodeJid(onWa.jid).split(':')[0] + '@s.whatsapp.net'
            lidCache.set(jid, fixed)
            return fixed
        }

    } catch (e) {}

    if (jid.endsWith('@lid')) {
        const forcePn = jid.split('@')[0] + '@s.whatsapp.net'
        return forcePn
    }

    return jid
}

global.resolveLidToPnJid = resolveLidToPnJid

const execPromise = promisify(exec)
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// 🔥 LIMPIAR Y RECREAR CARPETA TEMP AL ARRANCAR (evita límites de temporales)
const tempDirPath = join(__dirname, 'temp')
if (existsSync(tempDirPath)) {
    try {
        rmSync(tempDirPath, { recursive: true, force: true })
        console.log(chalk.cyan('🧹 Carpeta temp eliminada y recreada correctamente'))
    } catch (e) {
        console.log(chalk.red('⚠️ Error borrando carpeta temp:', e.message))
    }
}
mkdirSync(tempDirPath, { recursive: true })

const loadPlugins = (directory) => {
    try {
        const files = readdirSync(directory, { recursive: true })
        for (const file of files) {
            if (file.endsWith('.js')) {
                const fullPath = join(directory, file)
                global.plugins[file] = readFileSync(fullPath, 'utf8')
            }
        }
    } catch (e) {}
}

const commandsDir = join(__dirname, 'commands')
if (!existsSync(commandsDir)) mkdirSync(commandsDir, { recursive: true })
loadPlugins(commandsDir)

watch(commandsDir, { recursive: true }, (event, filename) => {
    if (filename && filename.endsWith('.js')) {
        loadPlugins(commandsDir)
    }
})

// 🔥 LIMPIEZA MEJORADA DE TEMPORALES (temp + tmp)
const cleanTmp = () => {
    const dirsToClean = [
        join(__dirname, 'temp'),
        join(__dirname, 'tmp')
    ]

    dirsToClean.forEach(tempDir => {
        if (!existsSync(tempDir)) {
            mkdirSync(tempDir, { recursive: true })
            return
        }
        try {
            const files = readdirSync(tempDir)
            files.forEach(file => {
                const path = join(tempDir, file)
                try {
                    const stat = statSync(path)
                    if (Date.now() - stat.mtimeMs > 300000) {
                        rmSync(path, { recursive: true, force: true })
                    }
                } catch (e) {}
            })
        } catch (e) {}
    })
}

// Ejecutar limpieza automática cada 5 minutos
setInterval(cleanTmp, 5 * 60 * 1000)

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const question = (text) => new Promise((resolve) => rl.question(text, resolve))

async function isValidPhoneNumber(number) {
    try {
        let num = String(number).replace(/\s+/g, '')
        if (num.startsWith('+521')) {
            num = num.replace('+521', '+52')
        } else if (num.startsWith('+52') && num[4] === '1') {
            num = num.replace('+52 1', '+52')
        }
        return num.length > 10 
    } catch (error) {
        return false
    }
}

global.db = { data: { users: {}, chats: {}, settings: {}, mods: [] } }

global.db.write = () => {
    try {
        writeFileSync('./database.json', JSON.stringify(global.db.data, null, 2))
        return true
    } catch (e) {
        return false
    }
}

try {
    if (existsSync('./database.json')) {
        global.db.data = JSON.parse(readFileSync('./database.json', 'utf-8'))
    }
} catch (e) {
    global.db.data = { users: {}, chats: {}, settings: {}, mods: [] }
}

global.processMessage = async function (msg, msgId, connCustom, customPrefix) {
    const conn = connCustom || global.mainConn
    if (!conn || !msg || !msg.key) return

    const from = msg.key.remoteJid
    const isGroup = from.endsWith('@g.us')
    const sender = msg.key.participant || msg.key.remoteJid

    // 🔴 VERIFICAR SI EL USUARIO ESTÁ SILENCIADO (MUTE)
    if (isGroup && global.db.data.mutedUsers && global.db.data.mutedUsers[sender]) {
        const mutedInfo = global.db.data.mutedUsers[sender]
        if (mutedInfo.groupId === from) {
            await conn.sendMessage(from, { delete: msg.key })
            return
        }
    }

    // 🔴 DETECTAR LLAMADA GRUPAL (ANTI-CALL)
if (isGroup && msg.message) {
    const isCall = msg.message.callLogMessage || 
                   msg.message.callLog || 
                   (msg.message.protocolMessage && msg.message.protocolMessage.type === 13)

    if (isCall) {
        // Verificar si anti-call está activado en este grupo
        const antiCallEnabled = global.db.data.chats[from]?.antiCall || false

        const caller = sender
        const callerNumber = caller.split('@')[0]

        // Verificar si quien llama es admin
        const { isUserAdmin } = await checkAdmin(conn, from, caller)

        if (!isUserAdmin) {
            // Borrar el registro de llamada
            try {
                await conn.sendMessage(from, { delete: msg.key })
            } catch (e) {}

            // Si está activado, expulsar
            if (antiCallEnabled) {
                await conn.groupParticipantsUpdate(from, [caller], 'remove')
                await conn.sendMessage(from, { 
                    text: `> \`ANTI-CALL- ACTIVADO\` @${callerNumber} *Fuiste eliminado del grupo por intentar llamada grupal.*`,
                    mentions: [caller]
                })
            } else {
                // Si no está activado, solo advertir
                await conn.sendMessage(from, { 
                    text: `⚠️ *LLAMADA DETECTADA*\n\n@${callerNumber} *las llamadas están prohibidas en este grupo.*\n\n> Un administrador puede activar el anti-llamada con .anticall on`,
                    mentions: [caller]
                })
            }
        } else {
            // Si es admin, solo borrar el registro
            try {
                await conn.sendMessage(from, { delete: msg.key })
            } catch (e) {}
        }
        return // No procesar más el mensaje
    }
}

    const socketNumber = conn.user?.id?.split(':')[0]
    const isMainBot = conn === global.mainConn

    const prefixList = conn.isSocket ? ['!'] : (Array.isArray(global.prefix) ? global.prefix : [global.prefix || '!'])
    const usedPrefix = customPrefix || prefixList.find(p => {
        const body = msg.message?.conversation || msg.message?.extendedTextMessage?.text || ''
        return body.startsWith(p)
    }) || prefixList[0]

    try {
        const pushName = msg.pushName || 'Usuario'
        const realSender = decodeJid(sender)

        if (!global.db.data) global.db.data = { users: {}, chats: {}, settings: {}, mods: [] }
        if (!global.db.data.users) global.db.data.users = {}
        if (!global.db.data.chats) global.db.data.chats = {}
        if (!global.db.data.settings) global.db.data.settings = {}
        if (!global.db.data.cooldowns) global.db.data.cooldowns = {}
        if (!global.socketCooldown) global.socketCooldown = {}

        if (typeof global.db.data.settings[conn.user.id] !== 'object') {
            global.db.data.settings[conn.user.id] = {
                onlyowner: false,
                antiprivado: false
            }
        }

        global.db.data.settings[conn.user.id].antiprivado = false

        let user = global.db.data.users[realSender]

        if (typeof user !== 'object') {
            global.db.data.users[realSender] = {
                name: pushName,
                banned: false,
                level: 1,
                exp: 0,
                coin: 0,
                totalCommands: 0,
                birthday: 'Sin especificar',
                gender: 'Sin especificar',
                stickerPack: '',
                stickerAuthor: '',
                partner: null
            }
        } else {
            if (pushName !== 'Usuario' && user.name !== pushName) {
                user.name = pushName
            }
            if (!('banned' in user)) user.banned = false
            if (!('level' in user)) user.level = 1
            if (!('exp' in user)) user.exp = 0
            if (!('coin' in user)) user.coin = 0
            if (!('totalCommands' in user)) user.totalCommands = 0
            if (!('birthday' in user)) user.birthday = 'Sin especificar'
            if (!('gender' in user)) user.gender = 'Sin especificar'
            if (!('stickerPack' in user)) user.stickerPack = ''
            if (!('stickerAuthor' in user)) user.stickerAuthor = ''
            if (!('partner' in user)) user.partner = null
        }

        if (isGroup) {
            if (!global.db.data.chats[from]) {
                global.db.data.chats[from] = {
                    welcome: true, 
                    bye: true,
                    antilink: false,
                    economy: true,
                    modoadmin: false,
                    sWelcome: '',
                    sBye: ''
                }
            }
        }

        const settings = global.db.data.settings[conn.user.id] || {}
        const senderNumber = realSender.split('@')[0]
        const isOwner = global.owner && global.owner.includes(senderNumber)

        if (user && user.banned && !isOwner) return 
        if (settings.onlyowner && !isOwner) return
        if (!isGroup && settings.antiprivado && !isOwner) return

        const type = Object.keys(msg.message).find(v => v !== 'messageContextInfo' && v !== 'senderKeyDistributionMessage')
        if (!type) return

        let body = (type === 'conversation') ? msg.message.conversation :
                   (type === 'extendedTextMessage') ? msg.message.extendedTextMessage.text :
                   (type === 'imageMessage' || type === 'videoMessage' || type === 'documentMessage') ? msg.message[type].caption :
                   (type === 'buttonsResponseMessage') ? msg.message.buttonsResponseMessage.selectedButtonId :
                   (type === 'listResponseMessage') ? msg.message.listResponseMessage.singleSelectReply.selectedRowId :
                   (type === 'templateButtonReplyMessage') ? msg.message.templateButtonReplyMessage.selectedId :
                   (type === 'interactiveResponseMessage') ? JSON.parse(msg.message.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson).id : 
                   (msg.message[type]?.text || msg.message[type]?.caption || '')

        body = typeof body === 'string' ? body.trim() : ''

        printLog(msg, conn)

        if (isGroup && global.db.data.chats[from]?.antilink && !isOwner) {
            const enlaces = detectarEnlaces(body)

            if (enlaces.length > 0) {
                const { isUserAdmin } = await checkAdmin(conn, from, sender)

                if (!isUserAdmin) {
                    await conn.sendMessage(from, { delete: msg.key })

                    await conn.sendMessage(from, { 
                        text: `> \`ANTI-LINK- ACTIVADO\` @${senderNumber} *Fuiste eliminado del grupo por mandar link*`,
                        mentions: [sender]
                    })

                    await conn.groupParticipantsUpdate(from, [sender], 'remove')

                    return
                }
            }
        }

        const prefixCommands = ['prefix', 'prefijo', 'Prefijo', 'Prefix', 'PREFIJO']
        if (prefixCommands.includes(body.toLowerCase())) {
            return conn.sendMessage(from, { text: `🪵*prefijo actual:* ${usedPrefix}` }, { quoted: msg })
        }

        if (usedPrefix !== null && usedPrefix !== undefined && body.startsWith(usedPrefix)) {
            const commandText = body.slice(usedPrefix.length).trim()
            const args = commandText.split(/ +/)
            const command = args.shift().toLowerCase()
            const text = args.join(' ')
            const q = text

            const reply = async (text) => {
                if (!text) return
                return conn.sendMessage(from, { text: String(text) }, { quoted: msg })
            }

            const isMod = isOwner || (global.db.data.mods && global.db.data.mods.includes(realSender))

            if (isGroup && global.db.data.chats[from]?.modoadmin) {
                const freshCheck = await checkAdmin(conn, from, sender)
                if (!freshCheck.isUserAdmin && !isOwner) {
                    return
                }
            }

            if (global.db.data.users[realSender]) {
                global.db.data.users[realSender].totalCommands += 1
                global.db.data.users[realSender].exp += Math.floor(Math.random() * 15) + 5

                let userStats = global.db.data.users[realSender]
                let expRequired = userStats.level * 500

                if (userStats.exp >= expRequired) {
                    userStats.level += 1
                    userStats.exp = 0 
                }
            }

            switch (command) {      
                default:
                    let commandFound = false
                    for (let i in global.plugins) {
                        try {
                            if (global.plugins[i].includes(`case '${command}':`) || global.plugins[i].includes(`case "${command}":`)) {
                                const context = {
                                    conn, from, sender, pushName, reply, isGroup, text, q, args,
                                    isOwner, isMod, msg, body, usedPrefix, commandText, command,
                                    realSender, senderNumber, settings, user, prefixList,
                                    global, console, Buffer, process, decodeJid,
                                    resolveLidToPnJid: global.resolveLidToPnJid,
                                    checkAdmin: global.checkAdmin,
                                    detectarEnlaces: global.detectarEnlaces,
                                    startSocket: global.startSocket,
                                    downloadContentFromMessage: (await import('@whiskeysockets/baileys')).downloadContentFromMessage,
                                    join, dirname, fs, __dirname,
                                    msToTime
                                }

                                const functionBody = `
                                    (async () => {
                                        const { conn, from, sender, pushName, reply, isGroup, text, q, args,
                                               isOwner, isMod, msg, body, usedPrefix, commandText, command,
                                               realSender, senderNumber, settings, user, prefixList,
                                               global, console, Buffer, process, decodeJid,
                                               resolveLidToPnJid, checkAdmin, detectarEnlaces, startSocket,
                                               join, dirname, fs, __dirname } = context
                                        
                                        switch (command) {
                                            ${global.plugins[i]}
                                        }
                                    })()
                                `

                                await eval(functionBody)
                                commandFound = true
                                break
                            }
                        } catch (e) {
                            console.error('Error ejecutando comando:', e)
                            reply(`❌ Error: ${e.message}`)
                        }
                    }

                    if (!commandFound && usedPrefix) {
                        reply(`*_🌾 Este Comando No Esta Disponible_*: \`${command}\``)
                    }
                    break
            }
        }
    } catch (err) { 
        console.error('Error en processMessage:', err) 
    }
    messageCache.set(msgId, Date.now())
}

async function startBot() {
    console.log(chalk.blue.bold('\n C A R G A N D O .  .  .\n'));
    console.log(chalk.blue(`
      Killua | Wa Core
    created by EvoCore.js
    `));

    const lineM = '⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ 》'
    const ramInGB = os.totalmem() / (1024 * 1024 * 1024);
    const freeRamInGB = os.freemem() / (1024 * 1024 * 1024);
    const currentTime = new Date().toLocaleString('es-DO', { timeZone: 'America/Santo_Domingo' });

    console.log('')
    console.log(chalk.blue(`╭${lineM}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.blue.bgBlue.bold('        🖥 INFORMACIÓN DEL SISTEMA        ')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`SO: ${os.type()}, ${os.release()} - ${os.arch()}`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`RAM Total: ${ramInGB.toFixed(2)} GB`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`RAM Libre: ${freeRamInGB.toFixed(2)} GB`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`╰${lineM}`))

    console.log('')
    console.log(chalk.blue(`╭${lineM}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.blue.bgBlue.bold('        🤖 INFORMACIÓN DEL BOT        ')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`Nombre » ${global.botName || 'Killua-Wa'}`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`Versión » ${global.vs || '1.0'}`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`Descripción » WhatsApp Bot Multi-Device`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`Creador » ${global.dev || 'EvoCore.js'}`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`╰${lineM}`))

    console.log('')
    console.log(chalk.blue(`╭${lineM}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.blue.bgBlue.bold('        ⏰ HORA ACTUAL        ')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`${currentTime}`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`╰${lineM}`))

    const { state, saveCreds } = await useMultiFileAuthState('Sessions')
    const { version } = await fetchLatestBaileysVersion()

    let opcion
    let methodCode = false
    let methodCodeQR = false
    let phoneNumber = ""

    if (!methodCodeQR && !methodCode && !fs.existsSync(`./Sessions/creds.json`)) {
        do {
            console.log('')
            console.log(chalk.blue(`╭${lineM}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.blue.bgBlue.bold('MÉTODO DE VINCULACIÓN')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.blue.bgBlue.bold('¿CÓMO DESEA CONECTARSE?')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.bold.whiteBright('⇢  Opción 1:')} ${chalk.cyanBright('Código QR.')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.bold.whiteBright('⇢  Opción 2:')} ${chalk.cyanBright('Código de 8 dígitos.')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.italic.cyan('Escriba sólo el número de')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.italic.cyan('la opción para conectarse.')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
            console.log(chalk.blue(`╰${lineM}`))

            process.stdout.write(chalk.bold.cyanBright('\n---> '))
            opcion = await question('')

            if (!/^[1-2]$/.test(opcion)) {
                console.log(chalk.red('\n⚠️ Solo opciones 1 o 2\n'))
            }
        } while (opcion !== '1' && opcion !== '2')
    }

    console.info = () => {}

    const conn = makeWASocket({
        version,
        logger: P({ level: 'silent' }),
        printQRInTerminal: opcion === '1',
        auth: { 
            creds: state.creds, 
            keys: makeCacheableSignalKeyStore(state.keys, P({ level: 'silent' })) 
        },
        browser: ['Ubuntu', 'Chrome', '121.0.6167.160'],
        syncFullHistory: false,
        shouldSyncHistoryMessage: () => false,
        markOnlineOnConnect: true,
        keepAliveIntervalMs: 30000, 
        defaultQueryTimeoutMs: 0,
        connectTimeoutMs: 60000,
        retryRequestDelayMs: 500,
        generateHighQualityLinkPreview: true,
        msgRetryCounterCache
    })
    global.mainConn = conn

    setInterval(async () => {
        if (conn.user) {
            await conn.sendPresenceUpdate('available')
        }
    }, 60000)

    conn.getName = (jid, withoutContact = false) => {
        jid = decodeJid(jid) || ''
        withoutContact = conn.withoutContact || withoutContact
        let v
        if (typeof jid === 'string' && jid.endsWith('@g.us')) return new Promise(async (resolve) => {
            v = global.db.data.chats[jid] || {}
            if (v.name || v.subject) return resolve(v.name || v.subject)

            const cached = groupCache.get(jid)
            if (cached) return resolve(cached.subject || cached.name)

            try {
                const metadata = await conn.groupMetadata(jid)
                groupCache.set(jid, metadata)
                resolve(metadata.name || metadata.subject)
            } catch {
                resolve(jid.split('@')[0])
            }
        })
        else v = jid === '0@s.whatsapp.net' ? { jid, name: 'WhatsApp' } : jid === decodeJid(conn.user?.id) ? conn.user : (global.db.data.users[jid] || {})
        return (withoutContact ? '' : v.name) || v.subject || v.verifiedName || (typeof jid === 'string' ? jid.split('@')[0] : '')
    }

    if (!fs.existsSync(`./Sessions/creds.json`) && opcion === '2') {
        if (!conn.authState.creds.registered) {
            let addNumber
            console.log(chalk.bold.blueBright('\n\n 🪵 Por favor, Ingrese el número de WhatsApp.'))
            console.log(chalk.bold.cyanBright('   Ejemplo: 52××××××××'))
            process.stdout.write(chalk.bold.cyanBright('   ---> '))

            phoneNumber = await question('')
            phoneNumber = phoneNumber.replace(/\D/g, '')
            if (!phoneNumber.startsWith('+')) phoneNumber = `+${phoneNumber}`

            addNumber = phoneNumber.replace(/\D/g, '')
            setTimeout(async () => {
                let codeBot = await conn.requestPairingCode(addNumber)
                codeBot = codeBot.match(/.{1,4}/g)?.join("-") || codeBot
                console.log('')
                console.log(chalk.blue(`╭${lineM}`))
                console.log(chalk.blue(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
                console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.blue.bgBlue.bold('        ⚡️ CÓDIGO GENERADO        ')}`))
                console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
                console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`Número: ${addNumber}`)}`))
                console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`Código: ${codeBot}`)}`))
                console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
                console.log(chalk.blue(`╰${lineM}`))
            }, 1000)
        }
    }

    conn.ev.on('creds.update', saveCreds)

    conn.ev.on('messages.upsert', async (m) => {
        if (!m.messages?.[0] || m.type !== 'notify' || m.messages[0].key.remoteJid === 'status@broadcast') return
        const msg = m.messages[0]
        if (!msg.message) return
        setImmediate(async () => {
            try {
                await processMessage(msg, `${msg.key.remoteJid}-${msg.key.id}`)
            } catch (e) {
                console.error(e)
            }
        })
    })       

    conn.ev.on('connection.update', (u) => {
        if (u.connection === 'open') {
            global.mainConn = conn
            console.log(chalk.cyan(`🌱 ${global.botName} conectado correctamente`))
            setTimeout(() => reconectarSockets(conn, global.processMessage), 5000)
        }

        if (u.connection === 'close') {
            const statusCode = new Boom(u.lastDisconnect?.error)?.output?.statusCode
            console.log(chalk.white('Desconectado - Código:', statusCode))

            if (statusCode !== DisconnectReason.loggedOut) {
                console.log(chalk.cyan('⚡️ Reconectando en 3 segundos...'))
                setTimeout(() => startBot(), 3000)
            } else {
                console.log(chalk.white('📂 Sesión cerrada. Borrando carpeta sessions...'))

                const sessionsDir = './Sessions'
                if (fs.existsSync(sessionsDir)) {
                    try {
                        fs.rmSync(sessionsDir, { recursive: true, force: true })
                        console.log(chalk.white('🧹 Carpeta sessions eliminada'))
                    } catch (e) {
                        console.log(chalk.cyan('🗑 Error borrando sessions:', e.message))
                    }
                }

                console.log(chalk.white('🔄 Reinicia el bot manualmente'))
                process.exit(0)
            }
        }
    })
} 

function msToTime(duration) {
    let seconds = Math.floor((duration / 1000) % 60)
    let minutes = Math.floor((duration / (1000 * 60)) % 60)
    return minutes > 0 
        ? `${minutes} m y ${seconds} s` 
        : `${seconds} s`
}

startBot()

setInterval(async () => {
    if (global.db) await global.db.write()
}, 30000)