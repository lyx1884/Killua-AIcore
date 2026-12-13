// category: descargas
case 'insta': {
    const desc = 'Descargar contenido de Instagram'
    if (!q) return reply('Ingresa un enlace de *Instagram*')

    const isUrl = /instagram\.com/i.test(q)
    if (!isUrl) return reply('*Ingresa un enlace válido de Instagram*')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    const { spawn } = await import('child_process')
    const { Readable } = await import('stream')

    const pareceHtmlOJson = (buf) => {
        if (!buf || !Buffer.isBuffer(buf) || buf.length === 0) return true
        const head = buf.subarray(0, 64).toString('utf8').trim().toLowerCase()
        return (
            head.startsWith('<!doctype') ||
            head.startsWith('<html') ||
            head.startsWith('<?xml') ||
            head.startsWith('{') ||
            head.startsWith('[')
        )
    }

    const convertirVideoMp4Memoria = (inputBuffer, conAudio = true) => {
        return new Promise((resolve, reject) => {
            if (!inputBuffer || !Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
                return reject(new Error('Buffer de entrada vacío'))
            }

            const args = [
                '-hide_banner',
                '-loglevel', 'error',
                '-fflags', '+genpts',
                '-i', 'pipe:0',
                '-map', '0:v:0'
            ]

            if (conAudio) {
                args.push('-map', '0:a:0?')
            }

            args.push(
                '-c:v', 'libx264',
                '-preset', 'fast',
                '-crf', '23',
                '-pix_fmt', 'yuv420p',
                '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
                '-movflags', 'frag_keyframe+empty_moov+default_base_moof'
            )

            if (conAudio) {
                args.push('-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-ar', '44100')
            } else {
                args.push('-an')
            }

            args.push('-f', 'mp4', 'pipe:1')

            const proc = spawn('ffmpeg', args, { stdio: ['pipe', 'pipe', 'pipe'] })
            const chunks = []
            const errChunks = []
            let terminado = false

            const timer = setTimeout(() => {
                if (!terminado) {
                    terminado = true
                    try { proc.kill('SIGKILL') } catch {}
                    reject(new Error('ffmpeg timeout al convertir video'))
                }
            }, 60000)

            proc.stdout.on('data', (d) => chunks.push(d))
            proc.stderr.on('data', (d) => errChunks.push(d))

            proc.on('error', (e) => {
                if (terminado) return
                terminado = true
                clearTimeout(timer)
                reject(e.code === 'ENOENT' ? new Error('ffmpeg no instalado') : e)
            })

            proc.on('close', (code) => {
                if (terminado) return
                terminado = true
                clearTimeout(timer)
                if (code !== 0) {
                    const errTxt = Buffer.concat(errChunks).toString('utf8').slice(0, 250)
                    return reject(new Error(errTxt || `ffmpeg exit ${code}`))
                }
                const out = Buffer.concat(chunks)
                if (out.length < 1024) {
                    return reject(new Error('ffmpeg devolvió un video demasiado pequeño o vacío'))
                }
                resolve(out)
            })

            proc.stdin.on('error', () => {})

            const sourceStream = Readable.from(inputBuffer)
            sourceStream.on('error', (streamErr) => {
                if (!terminado) {
                    terminado = true
                    clearTimeout(timer)
                    try { proc.kill('SIGKILL') } catch {}
                    reject(streamErr)
                }
            })
            sourceStream.pipe(proc.stdin)
        })
    }

    try {
        const apiUrl = `https://sylphyy.xyz/download/instagram?url=${encodeURIComponent(q)}&api_key=${global.apikey}`
        const res = await axios.get(apiUrl, { timeout: 30000 })
        const data = res?.data

        let mediaUrls = []
        const seenUrls = new Set()

        const arrayMedios = data?.data || data?.result || data?.resultados || data?.medias

        if (Array.isArray(arrayMedios)) {
            for (const item of arrayMedios) {
                const url = typeof item === 'string' ? item : (item?.url || item?.dl || item?.link)
                if (url && typeof url === 'string' && !seenUrls.has(url)) {
                    seenUrls.add(url)
                    mediaUrls.push(url)
                }
            }
        } else if (typeof data?.url === 'string') {
            mediaUrls.push(data.url)
        } else if (typeof data?.result === 'string') {
            mediaUrls.push(data.result)
        }

        if (mediaUrls.length === 0) throw new Error('La API no devolvió un enlace válido')

        const mediaUrl = mediaUrls[0]

        const caption = `*┏━━━━❏*
┃ \`Enlace\`: *${q}*
┃ \`Pedido por\`: *@${sender.split('@')[0]}*
*┗━━━━❏*`

        const rawRes = await axios.get(mediaUrl, {
            responseType: 'arraybuffer',
            timeout: 60000,
            maxContentLength: Infinity,
            maxBodyLength: Infinity,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
                'Referer': 'https://www.instagram.com/'
            }
        })

        if (!rawRes?.data) {
            throw new Error('No se recibieron datos al descargar el video')
        }

        const rawBuffer = Buffer.from(rawRes.data)
        console.log(`[insta] descargado=${rawBuffer.length} bytes (${Math.round(rawBuffer.length / 1024)} KB) | content-type=${rawRes.headers?.['content-type'] || 'desconocido'}`)

        if (!rawBuffer.length || pareceHtmlOJson(rawBuffer)) {
            throw new Error('El enlace del medio no devolvió un archivo de video válido')
        }

        let videoBuffer = rawBuffer
        try {
            videoBuffer = await convertirVideoMp4Memoria(rawBuffer, true)
        } catch (errConAudio) {
            console.log('[insta] reintento sin audio:', errConAudio?.message || errConAudio)
            try {
                videoBuffer = await convertirVideoMp4Memoria(rawBuffer, false)
            } catch (errSinAudio) {
                console.log('[insta] usando buffer original:', errSinAudio?.message || errSinAudio)
                videoBuffer = rawBuffer
            }
        }

        if (!videoBuffer || !Buffer.isBuffer(videoBuffer) || !videoBuffer.length) {
            throw new Error('No se pudo preparar el video para enviar')
        }

        console.log(`[insta] enviado=${videoBuffer.length} bytes (${Math.round(videoBuffer.length / 1024)} KB)`)

        await conn.sendMessage(from, {
            video: Readable.from(videoBuffer),
            caption: caption,
            mentions: [sender],
            mimetype: 'video/mp4'
        }, { quoted: msg })

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en insta:', e?.response?.status, e?.response?.data || e?.message || e)
        reply(`> ✐ Error: ${e?.message || 'Error desconocido'}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}
