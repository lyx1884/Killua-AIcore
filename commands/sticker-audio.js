// category: utilidades
case 'sa': {
    const desc = 'sᴛɪᴄᴋᴇʀ ᴀᴜᴅɪᴏ'

    const reaccionar = async (emoji) => {
        try {
            await conn.sendMessage(from, { react: { text: emoji, key: msg.key } })
        } catch {}
    }

    let dir
    const fs = await import('fs/promises')

    try {
        await reaccionar('🕑')

        const { downloadMediaMessage, normalizeMessageContent } = await import('@whiskeysockets/baileys')
        const { default: P } = await import('pino')
        const { execFile } = await import('child_process')
        const { promisify } = await import('util')
        const { tmpdir } = await import('os')
        const { join } = await import('path')
        const ejecutar = promisify(execFile)
        const limite = 30
        const aviso = `⚠️ *El límite para videos y audios es de ${limite} segundos.*`

        const desempaquetarMensaje = (rawMsg) => {
            if (!rawMsg || typeof rawMsg !== 'object') return null

            let cur = normalizeMessageContent(rawMsg) || rawMsg
            const wrappers = [
                'ephemeralMessage',
                'viewOnceMessage',
                'viewOnceMessageV2',
                'viewOnceMessageV2Extension',
                'documentWithCaptionMessage',
                'associatedChildMessage'
            ]

            for (let i = 0; i < 4; i++) {
                let unwrapped = false

                for (const w of wrappers) {
                    if (cur?.[w]?.message) {
                        cur = normalizeMessageContent(cur[w].message) || cur[w].message
                        unwrapped = true
                        break
                    }
                }

                if (!unwrapped) break
            }

            return cur
        }

        if (!isGroup) {
            await reaccionar('✖️')
            return reply(`🔊 *Responde a un video con audio usando \`${usedPrefix}sa\``)
        }

        const mainMsg = desempaquetarMensaje(msg.message) || {}
        const ctxInfo = mainMsg?.extendedTextMessage?.contextInfo
            || mainMsg?.imageMessage?.contextInfo
            || mainMsg?.videoMessage?.contextInfo
            || mainMsg?.audioMessage?.contextInfo
            || mainMsg?.stickerMessage?.contextInfo
            || mainMsg?.documentMessage?.contextInfo
            || {}

        const quoted = desempaquetarMensaje(ctxInfo?.quotedMessage)
        const visual = ['videoMessage', 'imageMessage', 'stickerMessage']
        const tipo = visual.find(t => mainMsg[t]) || visual.find(t => quoted?.[t])
        const video = tipo === 'videoMessage'
        const audio = mainMsg.audioMessage || quoted?.audioMessage
        const medio = mainMsg[tipo] || quoted?.[tipo]

        if (!audio && !video) {
            await reaccionar('✖️')
            return reply(`🔊 *Responde a un video con sonido usando* \`${usedPrefix}sa\``)
        }

        if (Number(audio?.seconds) > limite || (video && Number(medio.seconds) > limite)) {
            await reaccionar('✖️')
            return reply(aviso)
        }

        const targetUser = global.db?.data?.users?.[realSender] || global.db?.data?.users?.[sender]
        const [customPack, customAuthor] = String(q || '').split('/')
        const userPack = customPack?.trim() || targetUser?.stickerPack || global.packname
        const userAuthor = customAuthor?.trim() || targetUser?.stickerAuthor || global.dev

        const dlOpts = {
            logger: P({ level: 'silent' }),
            reuploadRequest: conn.updateMediaMessage
        }

        await fs.mkdir(tmpdir(), { recursive: true })
        dir = await fs.mkdtemp(join(tmpdir(), 'sa-'))

        const descargar = async tipo => {
            const key = mainMsg[tipo] ? msg.key : {
                remoteJid: from,
                id: ctxInfo.stanzaId || msg.key.id,
                ...(ctxInfo.participant && { participant: ctxInfo.participant })
            }

            const message = { [tipo]: mainMsg[tipo] || quoted[tipo] }
            const ruta = join(dir, tipo)

            await fs.writeFile(
                ruta,
                await downloadMediaMessage({ key, message }, 'buffer', {}, dlOpts)
            )

            if (tipo === 'videoMessage' || tipo === 'audioMessage') {
                const { stdout } = await ejecutar('ffprobe', [
                    '-v', 'error',
                    '-show_entries', 'format=duration',
                    '-of', 'json',
                    ruta
                ], { timeout: 30000 })

                if (Number(JSON.parse(stdout).format?.duration) > limite) {
                    throw new Error(aviso)
                }
            }

            return ruta
        }

        const convertir = async (args, nombre) => {
            const ruta = join(dir, nombre)

            await ejecutar('ffmpeg', [
                '-nostdin',
                '-y',
                '-v', 'error',
                ...args,
                ruta
            ], { timeout: 120000 })

            return fs.readFile(ruta)
        }

        const entrada = tipo && await descargar(tipo)
        const pista = audio ? await descargar('audioMessage') : entrada

        const sound = await convertir([
            '-i', pista,
            '-map', '0:a:0',
            '-vn',
            '-t', String(limite),
            '-c:a', 'aac',
            '-b:a', '64k',
            '-ar', '44100',
            '-ac', '1',
            '-movflags', '+faststart',
            '-f', 'ipod'
        ], 'audio.m4a').catch(error => {
            if (error.stderr?.includes('matches no streams')) {
                throw new Error('El video no tiene audio.')
            }
            throw error
        })

        if (!sound.length || sound.length > 950000) {
            throw new Error('Audio vacío o demasiado pesado.')
        }

        let sticker

        if (tipo === 'stickerMessage') {
            sticker = await fs.readFile(entrada)
        } else {
            const origen = entrada
                ? ['-i', entrada]
                : ['-f', 'lavfi', '-i', 'color=black@0:s=512x512,format=rgba']

            const ajustes = video
                ? [
                    [512, 65],
                    [448, 50],
                    [384, 40],
                    [320, 32],
                    [288, 25],
                    [256, 20],
                    [224, 18],
                    [192, 15],
                    [160, 10]
                ]
                : [[512, 75]]

            const maxBytes = 1000000

            for (const [lado, calidad] of ajustes) {
                const filtro = [
                    ...(video ? ['setpts=PTS-STARTPTS', 'fps=20'] : []),
                    `scale=${lado}:${lado}:force_original_aspect_ratio=decrease:flags=bicubic`,
                    'format=rgba',
                    `pad=${lado}:${lado}:(ow-iw)/2:(oh-ih)/2:color=black@0`,
                    'setsar=1'
                ].join(',')

                sticker = await convertir([
                    ...origen,
                    '-an',
                    '-vf', filtro,
                    ...(video
                        ? [
                            '-t', String(limite),
                            '-loop', '0',
                            '-vsync', '0'
                        ]
                        : ['-frames:v', '1']),
                    '-c:v', 'libwebp',
                    '-lossless', '0',
                    '-q:v', String(calidad),
                    '-compression_level', '4'
                ], 'sticker.webp')

                if (sticker.length <= maxBytes) break
            }

            if (!sticker?.length) {
                throw new Error('No se pudo generar el sticker.')
            }
        }

        const packname = userPack || 'Sticker Pack'
        const author = userAuthor || ''
        const cliente = [conn.sock, conn.client, conn].find(
            c => typeof c?.sendSticker === 'function'
        )

        if (cliente) {
            await cliente.sendSticker(from, sticker, msg, {
                packname,
                author,
                meta: true,
                sound
            })
        } else {
            const { default: webp } = await import('node-webpmux')
            const img = new webp.Image()

            await img.load(sticker)

            const json = Buffer.from(JSON.stringify({
                'sticker-pack-id': 'sa',
                'sticker-pack-name': packname,
                'sticker-pack-publisher': author,
                emojis: ['🔊']
            }))

            const header = Buffer.from(
                '49492a00080000000100415707000000000016000000',
                'hex'
            )

            header.writeUInt32LE(json.length, 14)
            img.exif = Buffer.concat([header, json])

            await conn.sendMessage(
                from,
                {
                    sticker: await img.save(null),
                    sound
                },
                { quoted: msg }
            )
        }

        await reaccionar('✅')
    } catch (e) {
        await reaccionar('✖️')
        await reply(
            e.message.startsWith('⚠️')
                ? e.message
                : `🪵 Error: ${e.stderr?.trim().slice(-250) || e.message}`
        )
    } finally {
        if (dir) {
            await fs.rm(dir, { recursive: true, force: true }).catch(() => {})
        }
    }

    break
}