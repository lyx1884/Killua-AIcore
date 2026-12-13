// category: descargas
case 'insta': {
    const desc = 'Descargar contenido de Instagram (inteligente)'
    if (!q) return reply('Ingresa un enlace de *Instagram*')

    if (!/instagram\.com/i.test(q)) return reply('*Ingresa un enlace válido de Instagram*')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } }).catch(() => {})

    const { spawn } = await import('child_process')

    const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36'

    const detectarTipoBuffer = (buf) => {
        if (!buf || !Buffer.isBuffer(buf) || buf.length === 0) return 'vacio'
        const h = buf.subarray(0, 32)
        if (h[0] === 0x1A && h[1] === 0x45 && h[2] === 0xDF && h[3] === 0xA3) return 'webm'
        if (h.length >= 12 && h.toString('ascii', 4, 8) === 'ftyp') {
            const brand = h.toString('ascii', 8, 12).toLowerCase()
            if (brand.includes('qt')) return 'mov'
            return 'mp4'
        }
        if (h[0] === 0x47 && h[1] === 0x40 && h[2] === 0x11 && h[3] === 0x10) return 'ts'
        if (h[0] === 0x46 && h[1] === 0x4C && h[2] === 0x56 && h[3] === 0x01) return 'flv'
        if (h[0] === 0xFF && (h[1] & 0xE0) === 0xE0) return 'mp3'
        if (h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4E && h[3] === 0x47) return 'png'
        if (h[0] === 0xFF && h[1] === 0xD8 && h[2] === 0xFF) return 'jpg'
        const txt = buf.subarray(0, 64).toString('utf8').trim().toLowerCase()
        if (txt.startsWith('<!doctype') || txt.startsWith('<html')) return 'html'
        if (txt.startsWith('<?xml')) return 'xml'
        if (txt.startsWith('{') || txt.startsWith('[')) return 'json'
        return 'desconocido'
    }

    const esVideoValido = (tipo) => ['mp4', 'webm', 'mov', 'ts', 'flv'].includes(tipo)
    const esImagenValida = (tipo) => ['jpg', 'png', 'webp'].includes(tipo)

    const parsearJsonSeguro = (txt) => {
        try { return JSON.parse(txt) } catch { return null }
    }

    const decodificarJwtUrl = (url) => {
        try {
            const match = url.match(/[?&]token=([^&]+)/)
            if (!match) return null
            const parts = match[1].split('.')
            if (parts.length < 2) return null
            const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/')
            const decoded = Buffer.from(payload, 'base64').toString('utf8')
            return JSON.parse(decoded)
        } catch {
            return null
        }
    }

    const clasificarUrl = (url) => {
        const payload = decodificarJwtUrl(url)
        if (payload?.filename) {
            const fn = String(payload.filename).toLowerCase()
            if (/\.(mp4|mov|webm|m4v)$/.test(fn)) return 'video'
            if (/\.(jpg|jpeg|png|webp)$/.test(fn)) return 'imagen'
            if (/\.(mp3|m4a|ogg)$/.test(fn)) return 'audio'
        }
        if (/\.(mp4|mov|webm|m4v)(\?|$)/i.test(url)) return 'video'
        if (/\.(jpg|jpeg|png|webp)(\?|$)/i.test(url)) return 'imagen'
        return 'desconocido'
    }

    const convertirVideoMp4Memoria = (inputBuffer, conAudio = true) => {
        return new Promise((resolve, reject) => {
            if (!inputBuffer || !Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
                return reject(new Error('Buffer de entrada vacío'))
            }

            const args = [
                '-hide_banner', '-loglevel', 'error',
                '-fflags', '+genpts',
                '-i', 'pipe:0',
                '-map', '0:v:0'
            ]
            if (conAudio) args.push('-map', '0:a:0?')
            args.push(
                '-c:v', 'libx264',
                '-preset', 'veryfast',
                '-crf', '24',
                '-pix_fmt', 'yuv420p',
                '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
                '-movflags', 'frag_keyframe+empty_moov+default_base_moof'
            )
            if (conAudio) args.push('-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-ar', '44100')
            else args.push('-an')
            args.push('-f', 'mp4', 'pipe:1')

            const proc = spawn('ffmpeg', args, { stdio: ['pipe', 'pipe', 'pipe'] })
            const chunks = []
            const errChunks = []
            let terminado = false

            const timer = setTimeout(() => {
                if (!terminado) {
                    terminado = true
                    try { proc.kill('SIGKILL') } catch {}
                    reject(new Error('ffmpeg timeout'))
                }
            }, 45000)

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
                if (out.length < 1024) return reject(new Error('ffmpeg devolvió video vacío'))
                resolve(out)
            })
            proc.stdin.on('error', () => {})
            proc.stdin.write(inputBuffer)
            proc.stdin.end()
        })
    }

    const extraerUrlsDeObjeto = (obj, urls = new Set()) => {
        if (!obj) return urls
        if (typeof obj === 'string') {
            if (/^https?:\/\//i.test(obj)) urls.add(obj)
            return urls
        }
        if (Array.isArray(obj)) {
            for (const it of obj) extraerUrlsDeObjeto(it, urls)
            return urls
        }
        if (typeof obj === 'object') {
            const camposClave = ['url', 'dl', 'link', 'download', 'video', 'src', 'video_url', 'download_url', 'hd', 'sd', 'media']
            for (const k of camposClave) {
                if (typeof obj[k] === 'string' && /^https?:\/\//i.test(obj[k])) urls.add(obj[k])
            }
            for (const k in obj) {
                if (camposClave.includes(k)) continue
                extraerUrlsDeObjeto(obj[k], urls)
            }
        }
        return urls
    }

    const descargarConDeteccion = async (url, referer = 'https://www.instagram.com/') => {
        const res = await axios.get(url, {
            responseType: 'arraybuffer',
            timeout: 60000,
            maxContentLength: Infinity,
            maxBodyLength: Infinity,
            validateStatus: () => true,
            headers: {
                'User-Agent': UA,
                'Referer': referer,
                'Accept': '*/*'
            }
        })
        if (res.status !== 200 || !res.data) {
            throw new Error(`HTTP ${res.status}`)
        }
        const buf = Buffer.from(res.data)
        const tipo = detectarTipoBuffer(buf)
        console.log(`[insta] descarga: ${Math.round(buf.length / 1024)}KB | tipo=${tipo} | ct=${res.headers?.['content-type'] || '?'}`)
        return { buffer: buf, tipo, contentType: res.headers?.['content-type'] || '' }
    }

    try {
        const urlsApi = [
            `https://sylphyy.xyz/download/instagram?url=${encodeURIComponent(q)}&api_key=${global.apikey}`,
            `https://sylphyy.xyz/download/instagram?url=${encodeURIComponent(q)}`,
            `https://sylphyy.xyz/api/instagram?url=${encodeURIComponent(q)}&apikey=${global.apikey}`
        ]

        let data = null
        let ultimoError = null

        for (const apiUrl of urlsApi) {
            try {
                console.log(`[insta] probando API: ${apiUrl.slice(0, 80)}...`)
                const res = await axios.get(apiUrl, {
                    timeout: 30000,
                    responseType: 'text',
                    transformResponse: [(d) => d],
                    validateStatus: () => true,
                    headers: { 'User-Agent': UA, 'Accept': 'application/json, text/plain, */*' }
                })

                if (res.status !== 200) {
                    ultimoError = new Error(`API status ${res.status}`)
                    continue
                }

                const texto = String(res.data || '').trim()
                const tipoResp = (() => {
                    const low = texto.slice(0, 64).toLowerCase()
                    if (low.startsWith('<!doctype') || low.startsWith('<html')) return 'html'
                    if (low.startsWith('{') || low.startsWith('[')) return 'json'
                    return 'texto'
                })()

                console.log(`[insta] API respondió tipo=${tipoResp} | ${texto.slice(0, 100)}...`)

                if (tipoResp === 'html') {
                    ultimoError = new Error('La API devolvió HTML (posiblemente caída o bloqueada)')
                    continue
                }

                const parsed = parsearJsonSeguro(texto)
                if (!parsed) {
                    ultimoError = new Error('La API no devolvió JSON parseable')
                    continue
                }

                if (parsed.status === false || parsed.success === false || parsed.error) {
                    ultimoError = new Error(parsed.message || parsed.error || 'API rechazó la solicitud')
                    continue
                }

                data = parsed
                break
            } catch (e) {
                ultimoError = e
            }
        }

        if (!data) {
            throw new Error(`API falló tras reintentos: ${ultimoError?.message || 'desconocido'}`)
        }

        const urlsSet = extraerUrlsDeObjeto(data)
        const mediaUrls = Array.from(urlsSet)

        if (mediaUrls.length === 0) {
            console.log('[insta] estructura API:', JSON.stringify(data).slice(0, 600))
            throw new Error('La API no devolvió ninguna URL válida')
        }

        console.log(`[insta] ${mediaUrls.length} URL(s) encontradas`)
        mediaUrls.forEach((u, i) => {
            console.log(`[insta]   [${i}] clasif=${clasificarUrl(u)} | ${u.slice(0, 80)}...`)
        })

        const videos = mediaUrls.filter((u) => clasificarUrl(u) === 'video')
        const imagenes = mediaUrls.filter((u) => clasificarUrl(u) === 'imagen')

        if (videos.length === 0 && imagenes.length === 0) {
            throw new Error('La API no devolvió ni videos ni imágenes reconocibles')
        }

        const caption = `*┏━━━━❏*
┃ \`Enlace\`: *${q}*
┃ \`Pedido por\`: *@${sender.split('@')[0]}*
*┗━━━━❏*`

        if (videos.length > 0) {
            let videoBuffer = null
            let tipoFinal = null
            let ultimoErrorDescarga = null

            for (const url of videos) {
                try {
                    const { buffer, tipo } = await descargarConDeteccion(url)

                    if (!esVideoValido(tipo)) {
                        ultimoErrorDescarga = new Error(`Formato no soportado: ${tipo}`)
                        console.log(`[insta] descartando video (tipo=${tipo})`)
                        continue
                    }

                    if (tipo === 'mp4') {
                        console.log(`[insta] MP4 válido (${Math.round(buffer.length / 1024)}KB), enviando directo`)
                        videoBuffer = buffer
                        tipoFinal = 'mp4'
                    } else {
                        console.log(`[insta] ${tipo} detectado, convirtiendo a MP4...`)
                        try {
                            videoBuffer = await convertirVideoMp4Memoria(buffer, true)
                            tipoFinal = 'mp4'
                        } catch (e1) {
                            console.log('[insta] conversión con audio falló, reintentando sin audio:', e1.message)
                            try {
                                videoBuffer = await convertirVideoMp4Memoria(buffer, false)
                                tipoFinal = 'mp4'
                            } catch (e2) {
                                console.log('[insta] conversión sin audio también falló:', e2.message)
                                ultimoErrorDescarga = e2
                                continue
                            }
                        }
                    }

                    if (videoBuffer && videoBuffer.length > 1024) break
                } catch (e) {
                    ultimoErrorDescarga = e
                    console.log(`[insta] video URL falló: ${e.message}`)
                }
            }

            if (!videoBuffer || !videoBuffer.length) {
                throw new Error(`Ningún video sirvió: ${ultimoErrorDescarga?.message || 'sin detalles'}`)
            }

            console.log(`[insta] enviando ${tipoFinal} | ${Math.round(videoBuffer.length / 1024)}KB`)

            await conn.sendMessage(from, {
                video: videoBuffer,
                caption: caption,
                mentions: [sender],
                mimetype: 'video/mp4'
            }, { quoted: msg })
        } else {
            let imageBuffer = null
            let ultimoErrorDescarga = null

            for (const url of imagenes) {
                try {
                    const { buffer, tipo } = await descargarConDeteccion(url)
                    if (!esImagenValida(tipo)) {
                        ultimoErrorDescarga = new Error(`Formato no soportado: ${tipo}`)
                        continue
                    }
                    imageBuffer = buffer
                    break
                } catch (e) {
                    ultimoErrorDescarga = e
                    console.log(`[insta] imagen URL falló: ${e.message}`)
                }
            }

            if (!imageBuffer || !imageBuffer.length) {
                throw new Error(`Ninguna imagen sirvió: ${ultimoErrorDescarga?.message || 'sin detalles'}`)
            }

            console.log(`[insta] enviando imagen | ${Math.round(imageBuffer.length / 1024)}KB`)

            await conn.sendMessage(from, {
                image: imageBuffer,
                caption: caption,
                mentions: [sender]
            }, { quoted: msg })
        }

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en insta:', e?.message || e)
        reply(`> ✐ Error: ${e?.message || 'Error desconocido'}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } }).catch(() => {})
    }
    break
}