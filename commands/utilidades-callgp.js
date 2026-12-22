// category: utilidades
case 'callgp': {
  const desc = 'ʟʟᴀᴍᴀᴅᴀ ɢʀᴜᴘᴀʟ'
  if (!isGroup) return reply('*Este comando solo funciona en grupos*')

  const qMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
  const isVideo = Boolean(qMsg?.videoMessage)
  const isAudio = Boolean(qMsg?.audioMessage)
  if (!isVideo && !isAudio) {
    return reply('*🍂 Responde a un* `audio` *para llamada o a un* `video` *para videollamada*')
  }

  global._callBusy = global._callBusy || new WeakSet()
  global._callManagers = global._callManagers || new WeakMap()
  if (global._callBusy.has(conn)) {
    return reply('*Ya hay una llamada en curso, espera a que termine*')
  }

  const { execFile } = await import('node:child_process')
  const { promisify } = await import('node:util')
  const { setTimeout: sleep } = await import('node:timers/promises')
  const os = await import('node:os')
  const fsp = await import('node:fs/promises')
  const exec = promisify(execFile)
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg'
  const ffprobe = process.env.FFPROBE_PATH || 'ffprobe'
  const fps = 15
  const bitrate = 600000

  const waitUntil = async (fn, ms, err) => {
    const end = performance.now() + ms
    while (!fn()) {
      if (performance.now() >= end) throw new Error(err)
      await sleep(20)
    }
  }

  global._callBusy.add(conn)
  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  let dir, call, audioPlayer, videoPlayer, audioRes, videoRes, failure, endedStatus, started = false

  try {
    const type = isVideo ? 'video' : 'audio'
    const stream = await downloadContentFromMessage(qMsg[type + 'Message'], type)
    let buffer = Buffer.alloc(0)
    for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk])
    if (!buffer.length) throw new Error('No se pudo descargar el archivo')

    dir = await fsp.mkdtemp(join(os.tmpdir(), 'callgp-'))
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
        '-af', 'aresample=16000:async=1:first_pts=0', '-ac', '1', '-ar', '16000',
        '-c:a', 'pcm_s16le', '-t', '480', '-f', 's16le', audioPath
      )
    }
    await exec(ffmpeg, ffArgs, { timeout: 120000 })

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
    if (aStream) {
      audioPlayer = createAudioPlayer()
      audioPlayer.on('error', fail)
      audioRes = createAudioResource(audioPath, { inputType: StreamType.Raw })
    }
    if (vStream) {
      videoPlayer = createVideoPlayer()
      videoPlayer.on('error', fail)
      videoRes = createVideoResource(videoPath, { inputType: VideoStreamType.H264, width, height, fps })
    }

    const resources = [audioRes, videoRes].filter(Boolean)
    await waitUntil(() => {
      for (const r of resources) {
        if (r.error) throw r.error
        if (r.ended && !r.readable) throw new Error('Recurso multimedia vacío')
      }
      return resources.every(r => r.readable)
    }, 10000, 'No se pudo cargar el archivo')

    await reply(`*Ya inicié la ${isVideo ? 'videollamada' : 'llamada'} con tu* \`${isVideo ? 'video' : 'audio'}\``)
    call = await calls.placeGroupCall(from, { video: Boolean(vStream), fps })
    call.on('error', fail)

    await waitUntil(() => {
      if (failure) throw failure
      if (call.state.status === CallStatus.Ended) throw new Error('Nadie contestó o se colgó')
      return call.state.status === CallStatus.Active
    }, 45000, 'Ningún participante contestó')

    if (audioPlayer) call.subscribe(audioPlayer)
    if (videoPlayer) call.subscribe(videoPlayer)

    const players = [audioPlayer, videoPlayer].filter(Boolean)
    await waitUntil(() => {
      if (failure) throw failure
      if (call.state.status === CallStatus.Ended) throw new Error('La llamada terminó')
      return players.every(p => p.playable > 0)
    }, 10000, 'No se pudo establecer el canal multimedia')

    if (videoPlayer) videoPlayer.play(videoRes)
    if (audioPlayer) audioPlayer.play(audioRes)
    started = true

    const deadline = performance.now() + duration * 1000 + 20000
    while (call.state.status !== CallStatus.Ended) {
      if (failure) throw failure
      const aDone = !audioPlayer || audioPlayer.state.status === AudioPlayerStatus.Idle
      const vDone = !videoPlayer || videoPlayer.state.status === VideoPlayerStatus.Idle
      if (aDone && vDone) {
        await sleep(800)
        if (failure) throw failure
        break
      }
      if (performance.now() > deadline) throw new Error('La reproducción tardó demasiado')
      await sleep(100)
    }
    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
  } catch (e) {
    if (started && !failure && endedStatus !== undefined && call?.state.status === endedStatus) {
      await conn.sendMessage(from, { react: { text: '✅', key: msg.key } }).catch(() => {})
    } else {
      await reply(`> ✐ \`Error:\` *${e.message}*`).catch(() => {})
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } }).catch(() => {})
    }
  } finally {
    audioPlayer?.stop()
    videoPlayer?.stop()
    audioRes?.destroy()
    videoRes?.destroy()
    if (call && (endedStatus === undefined || call.state.status !== endedStatus)) await call.hangup?.().catch(() => {})
    if (dir) await fsp.rm(dir, { recursive: true, force: true }).catch(() => {})
    global._callBusy.delete(conn)
  }
  break
}
