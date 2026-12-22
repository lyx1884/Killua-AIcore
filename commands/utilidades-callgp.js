// category: utilidades
case 'callgp': {
  const desc = 'ʟʟᴀᴍᴀᴅᴀ ɢʀᴜᴘᴀʟ'
  if (!isGroup) return reply('*Este comando solo funciona en grupos*')

  global._callManagers = global._callManagers || new WeakMap()
  global._callSessions = global._callSessions || new WeakMap()

  const isNext = /^(next|skip|sig|siguiente)$/i.test(args[0] || '')
  const qMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
  const isVideo = Boolean(qMsg?.videoMessage)
  const isAudio = Boolean(qMsg?.audioMessage)
  const active = global._callSessions.get(conn)

  if (isNext && !isVideo && !isAudio) {
    if (!active) return reply('*No hay ninguna llamada activa*')
    if (active.groupJid !== from) return reply('*La llamada activa está en otro grupo*')
    if (!active.queue.length) return reply('*No hay nada en la lista para saltar*')
    active.skip = true
    active.audioPlayer?.stop()
    active.videoPlayer?.stop()
    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
    return reply(`*Saltando al siguiente* (\`${active.queue.length}\` *en lista*)`)
  }

  if (!isVideo && !isAudio) {
    return reply('*🍂 Responde a un* `audio` *para llamada o a un* `video` *para videollamada*')
  }

  if (active && active.groupJid !== from) {
    return reply('*Ya estoy en llamada en otro grupo, espera a que termine*')
  }

  const { execFile } = await import('node:child_process')
  const { promisify } = await import('node:util')
  const { setTimeout: sleep } = await import('node:timers/promises')
  const os = await import('node:os')
  const fsp = await import('node:fs/promises')
  const exec = promisify(execFile)
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg'
  const ffprobe = process.env.FFPROBE_PATH || 'ffprobe'
  const fps = 60
  const bitrate = 2000000

  const waitUntil = async (fn, ms, err) => {
    const end = performance.now() + ms
    while (!fn()) {
      if (performance.now() >= end) throw new Error(err)
      await sleep(20)
    }
  }

  const prepareMedia = async () => {
    const type = isVideo ? 'video' : 'audio'
    const stream = await downloadContentFromMessage(qMsg[type + 'Message'], type)
    let buffer = Buffer.alloc(0)
    for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk])
    if (!buffer.length) throw new Error('No se pudo descargar el archivo')

    const dir = await fsp.mkdtemp(join(os.tmpdir(), 'callgp-'))
    try {
      const input = join(dir, 'source')
      await fsp.writeFile(input, buffer)

      const { stdout } = await exec(ffprobe, [
        '-v', 'error', '-show_streams', '-show_format', '-of', 'json', input
      ], { timeout: 15000 })
      const probe = JSON.parse(stdout)
      const vStream = probe.streams?.find(s => s.codec_type === 'video' && !s.disposition?.attached_pic)
      const aStream = probe.streams?.find(s => s.codec_type === 'audio')
      const duration = Math.max(
        ...[probe.format?.duration, vStream?.duration, aStream?.duration].map(Number).filter(Number.isFinite), 0
      )
      if (!vStream && !aStream) throw new Error('El archivo no tiene audio ni video')
      if (!duration || duration > 480) throw new Error('El archivo debe durar máximo 8 minutos')

      const rot = Number(vStream?.side_data_list?.find(s => s.rotation !== undefined)?.rotation ?? vStream?.tags?.rotate ?? 0)
      const portrait = Math.abs(rot) % 180 === 90 ? vStream?.width > vStream?.height : vStream?.height > vStream?.width
      const width = portrait ? 360 : 640
      const height = portrait ? 640 : 360

      const audioPath = join(dir, 'audio.pcm')
      const videoPath = join(dir, 'video.h264')
      const ffArgs = ['-nostdin', '-hide_banner', '-loglevel', 'error', '-y', '-copyts', '-start_at_zero', '-i', input]

      if (vStream) {
        ffArgs.push(
          '-map', `0:${vStream.index}`, '-an', '-sn', '-dn',
          '-vf', `fps=${fps}:start_time=0,scale=${width}:${height}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p`,
          '-c:v', 'libx264', '-profile:v', 'baseline', '-level:v', '3.1', '-preset', 'veryfast', '-tune', 'zerolatency',
          '-pix_fmt', 'yuv420p', '-b:v', String(bitrate), '-maxrate', String(bitrate), '-bufsize', String(bitrate / 2),
          '-g', String(fps), '-keyint_min', String(fps), '-bf', '0', '-sc_threshold', '0',
          '-x264-params', 'repeat-headers=1:aud=1', '-t', '480', '-f', 'h264', videoPath
        )
      }
      if (aStream) {
        ffArgs.push(
          '-map', `0:${aStream.index}`, '-vn', '-sn', '-dn',
          '-af', 'aresample=24000:async=1:first_pts=0,highpass=f=80,lowpass=f=8000,dynaudnorm=f=150:g=15',
          '-ac', '1', '-ar', '24000',
          '-c:a', 'pcm_s16le', '-t', '480', '-f', 's16le', audioPath
        )
      }
      await exec(ffmpeg, ffArgs, { timeout: 120000 })

      return { dir, audioPath, videoPath, hasAudio: Boolean(aStream), hasVideo: Boolean(vStream), duration, width, height, isVideo }
    } catch (e) {
      await fsp.rm(dir, { recursive: true, force: true }).catch(() => {})
      throw e
    }
  }

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  let preparedFirst = null

  if (active) {
    try {
      const item = await prepareMedia()
      if (global._callSessions.get(conn) !== active) {
        await fsp.rm(item.dir, { recursive: true, force: true }).catch(() => {})
        return reply('*La llamada terminó mientras preparaba el archivo*')
      }
      if (active.isVideo !== item.hasVideo) {
        preparedFirst = item
        active.replaced = true
        active.skip = true
        for (const qItem of active.queue.splice(0)) {
          await fsp.rm(qItem.dir, { recursive: true, force: true }).catch(() => {})
        }
        active.audioPlayer?.stop()
        active.videoPlayer?.stop()
        await active.call?.hangup?.().catch(() => {})
        if (global._callSessions.get(conn) === active) global._callSessions.delete(conn)
        const mgr = global._callManagers.get(conn)
        if (mgr) {
          await waitUntil(() => !mgr.active.size && !mgr.ringing.size, 5000, 'No se pudo colgar la llamada anterior').catch(() => {})
        }
      } else {
        if (isNext) {
          active.queue.unshift(item)
          active.skip = true
          active.audioPlayer?.stop()
          active.videoPlayer?.stop()
          await reply(`*Cambiando ahora mismo a tu* \`${isVideo ? 'video' : 'audio'}\``)
        } else {
          active.queue.push(item)
          await reply(`*Lo dejé en la lista (#${active.queue.length}) para cuando termine el actual.*\n> *Si quieres cambiarlo ya, usa* \`${usedPrefix}callgp next\``)
        }
        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
        break
      }
    } catch (e) {
      await reply(`> ✐ \`Error:\` *${e.message}*`).catch(() => {})
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } }).catch(() => {})
      break
    }
  }

  let session, call, audioRes, videoRes, failure, endedStatus, started = false, currentDir

  try {
    const first = preparedFirst || await prepareMedia()
    currentDir = first.dir

    if (global._callSessions.has(conn)) {
      await fsp.rm(first.dir, { recursive: true, force: true }).catch(() => {})
      return reply('*Ya se inició una llamada, intenta de nuevo para meterlo a la lista*')
    }

    const {
      createCallManager,
      createAudioPlayer,
      createAudioResource,
      createVideoPlayer,
      createVideoResource,
      AudioPlayerStatus,
      VideoPlayerStatus,
      StreamType,
      VideoStreamType,
      CallStatus
    } = await import('baileys-voip')
    endedStatus = CallStatus.Ended

    let calls = global._callManagers.get(conn)
    if (!calls) {
      calls = createCallManager(conn)
      calls.on('error', e => console.error('[callgp]', e))
      global._callManagers.set(conn, calls)
    }
    if (calls.active.size || calls.ringing.size) throw new Error('Ya hay otra llamada activa o pendiente')

    const fail = e => { failure ||= e }
    const loadRes = async (item, useVideo) => {
      const a = item.hasAudio ? createAudioResource(item.audioPath, { inputType: StreamType.Raw }) : null
      const v = useVideo && item.hasVideo ? createVideoResource(item.videoPath, { inputType: VideoStreamType.H264, width: item.width, height: item.height, fps }) : null
      const list = [a, v].filter(Boolean)
      await waitUntil(() => {
        for (const r of list) {
          if (r.error) throw r.error
          if (r.ended && !r.readable) throw new Error('Recurso multimedia vacío')
        }
        return list.every(r => r.readable)
      }, 10000, 'No se pudo cargar el archivo')
      return { a, v }
    }

    let audioPlayer = first.hasAudio ? createAudioPlayer() : null
    let videoPlayer = first.hasVideo ? createVideoPlayer() : null
    audioPlayer?.on('error', fail)
    videoPlayer?.on('error', fail)

    const loaded = await loadRes(first, first.hasVideo)
    audioRes = loaded.a
    videoRes = loaded.v

    session = {
      call: null,
      groupJid: from,
      isVideo: first.hasVideo,
      queue: [],
      skip: false,
      audioPlayer,
      videoPlayer
    }
    global._callSessions.set(conn, session)

    await reply(`*Ya inicié la ${isVideo ? 'videollamada' : 'llamada'} con tu* \`${isVideo ? 'video' : 'audio'}\`\n> *Para meter otro a la lista responde con* \`${usedPrefix}callgp\``)
    call = await calls.placeGroupCall(from, { video: first.hasVideo, fps })
    session.call = call
    call.on('error', fail)

    await waitUntil(() => {
      if (failure) throw failure
      if (call.state.status === CallStatus.Ended) throw new Error('Nadie contestó o se colgó')
      return call.state.status === CallStatus.Active
    }, 45000, 'Ningún participante contestó')

    let item = first
    let firstPass = true

    while (item && call.state.status !== CallStatus.Ended) {
      session.skip = false
      currentDir = item.dir

      if (!firstPass) {
        if (item.hasAudio && !session.audioPlayer) {
          session.audioPlayer = createAudioPlayer()
          session.audioPlayer.on('error', fail)
        }
        const nextLoaded = await loadRes(item, session.isVideo)
        audioRes = nextLoaded.a
        videoRes = nextLoaded.v
      }

      if (audioRes && session.audioPlayer) call.subscribe(session.audioPlayer)
      if (videoRes && session.videoPlayer) call.subscribe(session.videoPlayer)

      const players = [
        audioRes ? session.audioPlayer : null,
        videoRes ? session.videoPlayer : null
      ].filter(Boolean)

      if (firstPass) {
        await waitUntil(() => {
          if (failure) throw failure
          if (call.state.status === CallStatus.Ended) throw new Error('La llamada terminó')
          return players.every(p => p.playable > 0)
        }, 10000, 'No se pudo establecer el canal multimedia')
      }

      if (videoRes && session.videoPlayer) session.videoPlayer.play(videoRes)
      if (audioRes && session.audioPlayer) session.audioPlayer.play(audioRes)
      started = true
      firstPass = false

      const deadline = performance.now() + item.duration * 1000 + 20000
      while (call.state.status !== CallStatus.Ended && !session.skip) {
        if (failure) throw failure
        const aDone = !audioRes || session.audioPlayer?.state.status === AudioPlayerStatus.Idle
        const vDone = !videoRes || session.videoPlayer?.state.status === VideoPlayerStatus.Idle
        if (aDone && vDone) break
        if (performance.now() > deadline) throw new Error('La reproducción tardó demasiado')
        await sleep(100)
      }

      audioRes?.destroy()
      videoRes?.destroy()
      audioRes = null
      videoRes = null
      await fsp.rm(item.dir, { recursive: true, force: true }).catch(() => {})
      currentDir = null

      if (call.state.status === CallStatus.Ended) break
      item = session.queue.shift()
      if (!item && !session.skip) {
        await sleep(800)
        if (failure) throw failure
        break
      }
    }

    if (!session.replaced) await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
  } catch (e) {
    if (session?.replaced) {
    } else if (started && !failure && endedStatus !== undefined && call?.state.status === endedStatus) {
      await conn.sendMessage(from, { react: { text: '✅', key: msg.key } }).catch(() => {})
    } else {
      await reply(`> ✐ \`Error:\` *${e.message}*`).catch(() => {})
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } }).catch(() => {})
    }
  } finally {
    session?.audioPlayer?.stop()
    session?.videoPlayer?.stop()
    audioRes?.destroy()
    videoRes?.destroy()
    if (call && (endedStatus === undefined || call.state.status !== endedStatus)) await call.hangup?.().catch(() => {})
    if (currentDir) await fsp.rm(currentDir, { recursive: true, force: true }).catch(() => {})
    if (session) {
      for (const qItem of session.queue) await fsp.rm(qItem.dir, { recursive: true, force: true }).catch(() => {})
      if (global._callSessions.get(conn) === session) global._callSessions.delete(conn)
    }
  }
  break
}