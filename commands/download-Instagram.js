
// category: descargas
case 'insta': {
    const desc = 'Descargar contenido de Instagram'
    if (!q) return reply('Ingresa un enlace de *Instagram*')

    const isUrl = /instagram\.com/i.test(q)
    if (!isUrl) return reply('*Ingresa un enlace válido de Instagram*')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    const { spawn } = await import('child_process')
    const { Readable } = await import('stream')

    const convertirVideoMp4Memoria = (inputBuffer, conAudio = true) => {
        return new Promise((resolve, reject) => {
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
                '-preset', 'veryfast',
                '-crf', '24',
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
                    const errTxt = Buffer.concat(errChunks).toString('utf-8').slice(0, 250)
                    return reject(new Error(errTxt || `ffmpeg exit ${code}`))
                }
                const out = Buffer.concat(chunks)
                if (!out.length) return reject(new Error('ffmpeg devolvió video vacío'))
                resolve(out)
            })

            proc.stdin.on('error', () => {})

            // Escribir respetando backpressure para no truncar videos grandes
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
        const data = res.data

        let mediaUrls = []
        let seenUrls = new Set()

        const arrayMedios = data?.data || data?.result || data?.resultados || data?.medias

        if (Array.isArray(arrayMedios)) {
            for (const item of arrayMedios) {
                const url = typeof item === 'string' ? item : (item?.url || item?.dl || item?.link)
                if (url && !seenUrls.has(url)) {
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
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36'
            }
        })

        const rawBuffer = Buffer.from(rawRes.data)
        if (!rawBuffer.length) throw new Error('El archivo descargado está vacío')

        let videoBuffer = rawBuffer
        try {
            videoBuffer = await convertirVideoMp4Memoria(rawBuffer, true)
        } catch {
            try {
                videoBuffer = await convertirVideoMp4Memoria(rawBuffer, false)
            } catch {
                videoBuffer = rawBuffer
            }
        }

        await conn.sendMessage(from, {
            video: videoBuffer,
            caption: caption,
            mentions: [sender],
            mimetype: 'video/mp4'
        }, { quoted: msg })

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en insta:', e?.response?.status, e?.response?.data || e.message)
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}
