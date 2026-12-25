/*
 # ------------√ ×------------
    # Sockets System
    # Creador: Xrljosedv Solo Para Killua-Wa
 # ------------√ ×------------
*/

import { attachGroupMetadataCache } from './group-metadata-cache.js'
import {
    makeWASocket,
    useMultiFileAuthState,
    fetchLatestWaWebVersion,
    DisconnectReason,
    makeCacheableSignalKeyStore,
    jidNormalizedUser
} from '@whiskeysockets/baileys'
import P from 'pino'
import chalk from 'chalk'
import { Boom } from '@hapi/boom'
import fs from 'fs'
import { join } from 'path'
import NodeCache from 'node-cache'

const codigosActivos = new Map()
const socketsEnConexion = new Set()
const reconexionesActivas = new Map()

function normalizeBotNumber(jid) {
    if (!jid) return ''
    try {
        return jidNormalizedUser(jid).split('@')[0]
    } catch {
        return String(jid).split('@')[0].split(':')[0]
    }
}

function setupSocketEvents(sock, authFolder, phoneNumber, msg, conn, processMessageFn) {
    attachGroupMetadataCache(sock)
    const cleanNumber = phoneNumber.replace(/\D/g, '')

    sock.isSocket = true
    sock.isSubBot = true
    sock.isConnected = true
    sock.prefix = '#'
    sock.stoppedGroups = []
    sock.globalStopped = false
    sock.public = true

    const prefixPath = join(authFolder, 'prefix.json')
    if (fs.existsSync(prefixPath)) {
        try {
            const prefixData = JSON.parse(fs.readFileSync(prefixPath, 'utf-8'))
            sock.prefix = prefixData.prefix || '#'
        } catch {}
    }

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect } = update
        if (connection === 'open') {
            console.log(chalk.blue(`[ SOCKET ] Conexión exitosa: ${cleanNumber}`))
            sock.isConnected = true
            sock.uptime = Date.now()

            const sockNum = normalizeBotNumber(sock.user?.id)
            const yaExiste = global.conns.some(c => normalizeBotNumber(c.user?.id) === sockNum)
            if (!yaExiste) {
                global.conns.push(sock)
            }

            if (reconexionesActivas.has(cleanNumber)) {
                clearTimeout(reconexionesActivas.get(cleanNumber))
                reconexionesActivas.delete(cleanNumber)
            }

            if (conn) {
                try {
                    const targetJid = `${cleanNumber}@s.whatsapp.net`
                    await conn.sendMessage(targetJid, {
                        text: `📍 *Conexión Exitosa Ya Eres* \`Sockets\`\n> *Número*: wa.me/${cleanNumber}\n> _Tu Prefijo Es_: \`${sock.prefix}\``
                    })
                } catch {}
            }
            socketsEnConexion.delete(cleanNumber)
        }

        if (connection === 'close') {
            const reason = new Boom(lastDisconnect?.error)?.output?.statusCode
            console.log(chalk.yellow(`[ SOCKET ] Cerrado para ${cleanNumber}, razón: ${reason}`))

            sock.isConnected = false
            socketsEnConexion.delete(cleanNumber)
            const sockNum = normalizeBotNumber(sock.user?.id)
            global.conns = global.conns.filter(c => normalizeBotNumber(c.user?.id) !== sockNum)

            if (reason === DisconnectReason.loggedOut || reason === DisconnectReason.badSession || reason === 401 || reason === 403 || reason === 405) {
                console.log(chalk.red(`[ SOCKET ] Sesión inválida eliminada: ${cleanNumber}`))
                if (fs.existsSync(authFolder)) {
                    fs.rmSync(authFolder, { recursive: true, force: true })
                }
            } else {
                console.log(chalk.yellow(`[ SOCKET ] Programando reconexión para: ${cleanNumber}`))

                if (reconexionesActivas.has(cleanNumber)) {
                    clearTimeout(reconexionesActivas.get(cleanNumber))
                }

                const timeout = setTimeout(() => {
                    console.log(chalk.blue(`[ SOCKET ] Reintentando conexión: ${cleanNumber}`))
                    assistant_accessSocket({
                        phoneNumber: cleanNumber,
                        msg: null,
                        conn,
                        fromCommand: false,
                        processMessageFn: processMessageFn || global.processMessage
                    })
                    reconexionesActivas.delete(cleanNumber)
                }, 5000)

                reconexionesActivas.set(cleanNumber, timeout)
            }
        }
    })

    sock.ev.on('messages.upsert', async (chatUpdate) => {
        try {
            if (chatUpdate.type !== 'notify') return

            for (let message of chatUpdate.messages) {
                if (!message.message) continue
                if (message.key.remoteJid === 'status@broadcast') continue
                if (sock.globalStopped) continue

                const messageFrom = message.key.remoteJid
                if (!messageFrom) continue

                if (messageFrom.endsWith('@g.us')) {
                    if (sock.stoppedGroups && sock.stoppedGroups.includes(messageFrom)) {
                        continue
                    }
                }

                const msgId = `${message.key.remoteJid}-${message.key.id}`
                const handler = processMessageFn || global.processMessage

                if (handler) {
                    await handler(message, msgId, sock, sock.prefix)
                }
            }
        } catch (e) {
            console.error(chalk.red(`[SOCKET ERROR]`), e)
        }
    })

    sock.ev.on('group-participants.update', async (update) => {
        try {
            if (typeof global.handleGroupParticipants === 'function') {
                await global.handleGroupParticipants(sock, update)
            } else {
                console.error('[ SOCKET ] handleGroupParticipants no está disponible')
            }
        } catch (e) {
            console.error('[ SOCKET ] Error en group-participants:', e)
        }
    })
}

async function assistant_accessSocket(options) {
    let { phoneNumber, msg, conn, fromCommand = true, processMessageFn } = options
    const id = phoneNumber.replace(/\D/g, '')

    if (socketsEnConexion.has(id)) return null
    socketsEnConexion.add(id)

    let formattedNumber = id
    const authFolder = join(process.cwd(), 'Sockets-Sessions', id)
    if (!fs.existsSync(authFolder)) fs.mkdirSync(authFolder, { recursive: true })

    try {
        let version
        try {
            const waVer = await fetchLatestWaWebVersion()
            if (waVer?.version) version = waVer.version
        } catch {}

        const { state, saveCreds } = await useMultiFileAuthState(authFolder)
        const logger = P({ level: 'silent' })
        const msgRetryCounterCache = new NodeCache({ stdTTL: 0, checkperiod: 0 })
        const userDevicesCache = new NodeCache({ stdTTL: 0, checkperiod: 0 })

        const sock = makeWASocket({
            logger,
            auth: {
                creds: state.creds,
                keys: makeCacheableSignalKeyStore(state.keys, logger)
            },
            browser: ['Ubuntu', 'Chrome', '121.0.6167.160'],
            ...(version ? { version } : {}),
            msgRetryCounterCache,
            userDevicesCache,
            syncFullHistory: false,
            shouldSyncHistoryMessage: () => false,
            markOnlineOnConnect: true,
            generateHighQualityLinkPreview: true,
            connectTimeoutMs: 60000,
            keepAliveIntervalMs: 10000,
            defaultQueryTimeoutMs: 0,
            shouldIgnoreJid: () => false,
            patchMessageBeforeSending: (message) => message,
            emitOwnEvents: true,
            getMessage: async () => undefined
        })

        sock.ev.on('creds.update', saveCreds)

        if (!sock.authState.creds.registered && fromCommand) {
            return new Promise(async (resolve) => {
                let codeSent = false
                let timeoutId = setTimeout(() => {
                    if (!codeSent) {
                        socketsEnConexion.delete(id)
                        resolve(null)
                    }
                }, 60000)

                setTimeout(async () => {
                    if (codeSent) return
                    try {
                        let code = await sock.requestPairingCode(formattedNumber)
                        if (code) {
                            codeSent = true
                            clearTimeout(timeoutId)
                            setupSocketEvents(sock, authFolder, phoneNumber, msg, conn, processMessageFn)
                            resolve(code?.match(/.{1,4}/g)?.join('-') || code)
                        } else {
                            socketsEnConexion.delete(id)
                            resolve(null)
                        }
                    } catch {
                        socketsEnConexion.delete(id)
                        resolve(null)
                    }
                }, 3000)
            })
        } else {
            setupSocketEvents(sock, authFolder, phoneNumber, msg, conn, processMessageFn)
            socketsEnConexion.delete(id)
            return 'Conectado'
        }
    } catch {
        socketsEnConexion.delete(id)
        return null
    }
}

async function reconectarSockets(conn, processMessageFn) {
    const socketsDir = './Sockets-Sessions'
    if (fs.existsSync(socketsDir)) {
        const carpetas = fs.readdirSync(socketsDir)
        console.log(chalk.green(`\n[ SUB-BOTS ] Encontrados ${carpetas.length} sub-bots para reconectar.`))
        for (const carpeta of carpetas) {
            const credsPath = join(socketsDir, carpeta, 'creds.json')
            if (fs.existsSync(credsPath)) {
                console.log(chalk.cyan(`[ SUB-BOTS ] Iniciando reconexión para: ${carpeta}`))
                setTimeout(() => {
                    assistant_accessSocket({
                        phoneNumber: carpeta,
                        msg: null,
                        conn,
                        fromCommand: false,
                        processMessageFn
                    })
                }, 3000 * carpetas.indexOf(carpeta))
            }
        }
    } else {
        fs.mkdirSync(socketsDir, { recursive: true })
    }
}

const startSocket = async (msg, conn, phoneNumber, processMessageFn) => {
    const from = msg?.key?.remoteJid || conn.user.id
    const cleanNumber = phoneNumber.replace(/\D/g, '')

    if (!global.conns) global.conns = []

    global.conns = global.conns.filter(c => c && c.user)

    if (global.conns.length >= 15) {
        return await conn.sendMessage(from, { text: '*🍃 No hay espacios para registrar un* `Sockets.`' }, { quoted: msg })
    }

    if (global.conns.some(c => normalizeBotNumber(c.user?.id) === cleanNumber)) {
        return await conn.sendMessage(from, { text: `> 🌱 *Ya existe un* \`socket\` *para el número* ${cleanNumber}` }, { quoted: msg })
    }

    if (codigosActivos.has(cleanNumber)) {
        const codigoInfo = codigosActivos.get(cleanNumber)
        if (codigoInfo.expira > Date.now()) {
            return await conn.sendMessage(from, { text: `*📡 Código activo:* ${codigoInfo.codigo}` }, { quoted: msg })
        } else {
            codigosActivos.delete(cleanNumber)
        }
    }

    const instruccion = `*┏━━❏* \`𝐒𝐄𝐑-𝐒𝐔𝐁𝐁𝐎𝐓𝐒\`
┃
┃ *Activa Tu* \`SUB-BOTS\`:
┃
┃ \`1.\` _Ajustes / Configuración_
┃ \`2.\` _Dispositivos vinculados_
┃ \`3.\` _Vincular un dispositivo_
┃ \`4.\` _Vincular con número_
┃ \`5.\` _Pega el código generado_
┃
┃ \`Nota:\` *El código expira 30seg*
*┗━━❏*`

    await conn.sendMessage(from, { text: instruccion }, { quoted: msg })

    let code = await assistant_accessSocket({
        phoneNumber: cleanNumber,
        msg,
        conn,
        fromCommand: true,
        processMessageFn: processMessageFn || global.processMessage
    })

    if (code && code !== 'Conectado') {
        codigosActivos.set(cleanNumber, {
            codigo: code,
            expira: Date.now() + 300000
        })
        await conn.sendMessage(from, { text: code }, { quoted: msg })
    }
    return code
}

function setSocketPrefix(phoneNumber, newPrefix) {
    const clean = phoneNumber.replace(/\D/g, '')
    if (!global.conns) global.conns = []
    const socket = global.conns.find(c => normalizeBotNumber(c?.user?.id) === clean)
    if (socket) socket.prefix = newPrefix
    const dir = join(process.cwd(), 'Sockets-Sessions', clean)
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(join(dir, 'prefix.json'), JSON.stringify({ prefix: newPrefix }))
    return true
}

function getSocketByNumber(phoneNumber) {
    const clean = phoneNumber.replace(/\D/g, '')
    if (!global.conns) global.conns = []
    return global.conns.find(c => normalizeBotNumber(c?.user?.id) === clean) || null
}

export {
    startSocket,
    reconectarSockets,
    assistant_accessSocket,
    codigosActivos,
    setSocketPrefix,
    getSocketByNumber
}