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

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })
  const tempFile = join(process.env.TMPDIR || './temp', `callgp_${Date.now()}.${isVideo ? 'mp4' : 'ogg'}`)
  const cleanup = () => { try { if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile) } catch {} }

  try {
    const type = isVideo ? 'video' : 'audio'
    const stream = await downloadContentFromMessage(qMsg[type + 'Message'], type)
    let buffer = Buffer.alloc(0)
    for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk])
    fs.mkdirSync(dirname(tempFile), { recursive: true })
    fs.writeFileSync(tempFile, buffer)

    const {
      createCallManager,
      createAudioPlayer,
      createAudioResource,
      createVideoPlayer,
      createVideoResource,
      entersState,
      CallStatus
    } = await import('baileys-voip')

    global._callManagers = global._callManagers || new WeakMap()
    let calls = global._callManagers.get(conn)
    if (!calls) {
      calls = createCallManager(conn)
      global._callManagers.set(conn, calls)
    }

    const call = await calls.placeGroupCall(from, { video: isVideo })

    await reply(`*Ya inicié la ${isVideo ? 'videollamada' : 'llamada'} con tu* \`${isVideo ? 'video' : 'audio'}\``)
    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    call.on('stateChange', (_, to) => {
      if (to.status === CallStatus.Ended) cleanup()
    })

    entersState(call, CallStatus.Active, 60_000).then(() => {
      const audio = createAudioPlayer()
      call.subscribe(audio)
      audio.play(createAudioResource(tempFile))
      if (isVideo) {
        const video = createVideoPlayer()
        call.subscribe(video)
        video.play(createVideoResource(tempFile, { width: 640, height: 360, fps: 15 }))
      }
    }).catch(() => {
      cleanup()
      call.hangup?.().catch(() => {})
    })
  } catch (e) {
    cleanup()
    await reply(`> ✐ \`Error:\` *${e.message}*`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  }
  break
}
