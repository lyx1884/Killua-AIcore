/*
 # ------------√ ×------------
    # Descargas De YouTube
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Obtiene audio y video de YouTube con Sylphyy como principal y api.stephany.shop como respaldo
 # ------------√ ×------------
*/

import fs from 'fs'
import os from 'os'
import path from 'path'
import { spawn } from 'child_process'

const SYLPHYY = 'https://sylphyy.xyz'
const STEPHANY = 'https://api.stephany.shop'
const API_TIMEOUT_MS = 45000
const MEDIA_TIMEOUT_MS = 120000
const CHUNK_TIMEOUT_MS = 45000
const CHUNK_SIZE = 512 * 1024
const MAX_BYTES = 200 * 1024 * 1024

async function fetchBuffer(url, headers, timeoutMs) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
        const res = await fetch(url, { headers, signal: controller.signal, redirect: 'follow' })
        const buffer = Buffer.from(await res.arrayBuffer())
        return { res, buffer }
    } finally {
        clearTimeout(timer)
    }
}

async function fetchJson(url, timeoutMs = API_TIMEOUT_MS) {
    const { res, buffer } = await fetchBuffer(url, { accept: 'application/json' }, timeoutMs)
    if (!res.ok) throw new Error('HTTP ' + res.status)
    return JSON.parse(buffer.toString('utf8'))
}

function pickUrl(data) {
    const candidates = [
        data?.result?.dl_url,
        data?.result?.download,
        data?.result?.downloadUrl,
        data?.dl_url,
        data?.download,
        data?.dl,
        data?.data?.dl
    ]
    for (const c of candidates) {
        if (typeof c === 'string' && /^https?:\/\//i.test(c)) return c
    }
    return null
}

export function detectMediaKind(buffer) {
    if (!buffer || buffer.length < 12) return null
    const head = buffer.subarray(0, 16)
    const text = head.toString('latin1').trim().toLowerCase()
    if (text.startsWith('<!doctype') || text.startsWith('<html') || text.startsWith('{')) return null
    if (buffer.subarray(0, 3).toString('latin1') === 'ID3') return 'mp3'
    if (head[0] === 0xff && (head[1] & 0xe0) === 0xe0) return 'mp3'
    if (buffer.subarray(4, 8).toString('latin1') === 'ftyp') return 'mp4'
    if (buffer.subarray(0, 4).toString('latin1') === 'OggS') return 'ogg'
    return null
}

async function downloadByRanges(url) {
    const parts = []
    let start = 0
    let total = null
    while (true) {
        const end = start + CHUNK_SIZE - 1
        const { res, buffer } = await fetchBuffer(url, { 'user-agent': 'Mozilla/5.0', range: `bytes=${start}-${end}` }, CHUNK_TIMEOUT_MS)
        if (res.status === 200) {
            const length = Number(res.headers.get('content-length') || 0)
            if (length && buffer.length < length) throw new Error('La descarga quedó incompleta')
            return buffer
        }
        if (res.status !== 206) throw new Error('HTTP ' + res.status)
        const match = String(res.headers.get('content-range') || '').match(/\/(\d+)\s*$/)
        if (match) total = Number(match[1])
        if (total && total > MAX_BYTES) throw new Error('El archivo es demasiado grande')
        if (!buffer.length) throw new Error('La descarga no devolvió un archivo multimedia')
        parts.push(buffer)
        start += buffer.length
        if (start > MAX_BYTES) throw new Error('El archivo es demasiado grande')
        if (total !== null && start >= total) break
        if (buffer.length < CHUNK_SIZE && total === null) break
    }
    const combined = Buffer.concat(parts)
    if (total !== null && combined.length < total) throw new Error('La descarga quedó incompleta')
    return combined
}

async function downloadFull(url) {
    const { res, buffer } = await fetchBuffer(url, { 'user-agent': 'Mozilla/5.0' }, MEDIA_TIMEOUT_MS)
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const length = Number(res.headers.get('content-length') || 0)
    if (length > MAX_BYTES) throw new Error('El archivo es demasiado grande')
    if (length && buffer.length < length) throw new Error('La descarga quedó incompleta')
    return buffer
}

async function downloadMedia(url) {
    let buffer
    try {
        buffer = await downloadByRanges(url)
        const kind = detectMediaKind(buffer)
        if (!kind) throw new Error('La descarga no devolvió un archivo multimedia')
    } catch {
        buffer = await downloadFull(url)
    }
    if (buffer.length > MAX_BYTES) throw new Error('El archivo es demasiado grande')
    const kind = detectMediaKind(buffer)
    if (!kind) throw new Error('La descarga no devolvió un archivo multimedia')
    return { buffer, kind }
}

async function resolveFromApi(apiUrl) {
    const data = await fetchJson(apiUrl)
    const url = pickUrl(data)
    if (!url) throw new Error('La API no devolvió un enlace válido')
    return url
}

async function firstValidMedia(apiUrls) {
    const errors = []
    for (const apiUrl of apiUrls) {
        try {
            const mediaUrl = await resolveFromApi(apiUrl)
            const media = await downloadMedia(mediaUrl)
            return { ...media, mediaUrl, apiUrl }
        } catch (e) {
            errors.push(e?.message || String(e))
        }
    }
    const err = new Error(errors[errors.length - 1] || 'No se pudo descargar')
    err.downloadErrors = errors
    throw err
}

function youtubeFailure(kind, missingKey) {
    const label = kind === 'video' ? 'el video' : 'el audio'
    let message = `No se pudo descargar ${label} de YouTube. Intenta de nuevo en unos minutos.`
    if (missingKey) message += ' SYLPHYY_API_KEY no está configurada en .env.'
    return new Error(message)
}

export async function getYoutubeAudio(videoUrl) {
    const encoded = encodeURIComponent(videoUrl)
    const rawKey = String(global.apikey || '').trim()
    const key = encodeURIComponent(rawKey)
    const audioApis = []
    if (rawKey) audioApis.push(SYLPHYY + '/download/ytdl?mode=audio&url=' + encoded + '&api_key=' + key)
    audioApis.push(STEPHANY + '/dl/ytmp3?url=' + encoded, STEPHANY + '/dl/ytaudio?url=' + encoded)
    let media
    try {
        media = await firstValidMedia(audioApis)
    } catch {
        throw youtubeFailure('audio', !rawKey)
    }
    if (media.kind === 'mp3') return { buffer: media.buffer, mimetype: 'audio/mpeg', ext: 'mp3', source: media.apiUrl }
    if (media.kind === 'ogg') return { buffer: media.buffer, mimetype: 'audio/ogg', ext: 'ogg', source: media.apiUrl }
    return { buffer: media.buffer, mimetype: 'audio/mp4', ext: 'm4a', source: media.apiUrl }
}

function probeStreams(file) {
    return new Promise((resolve) => {
        const proc = spawn('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', file])
        let out = ''
        proc.stdout.on('data', d => { out += d })
        proc.on('error', () => resolve([]))
        proc.on('close', () => resolve(out.split(/\r?\n/).map(s => s.trim()).filter(Boolean)))
    })
}

function runFfmpeg(args) {
    return new Promise((resolve, reject) => {
        const proc = spawn('ffmpeg', ['-y', ...args])
        let err = ''
        proc.stderr.on('data', d => { err += d })
        proc.on('error', reject)
        proc.on('close', code => code === 0 ? resolve() : reject(new Error('ffmpeg ' + code + ' ' + err.slice(-200))))
    })
}

async function ensureVideoHasAudio(videoBuffer) {
    fs.mkdirSync(os.tmpdir(), { recursive: true })
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'killua-yt-'))
    const videoPath = path.join(dir, 'video.mp4')
    try {
        fs.writeFileSync(videoPath, videoBuffer)
        const streams = await probeStreams(videoPath)
        return { hasAudio: streams.includes('audio'), dir, videoPath }
    } catch (e) {
        fs.rmSync(dir, { recursive: true, force: true })
        throw e
    }
}

async function muxAudio(videoPath, dir, audioBuffer) {
    const audioPath = path.join(dir, 'audio.bin')
    const outPath = path.join(dir, 'out.mp4')
    fs.writeFileSync(audioPath, audioBuffer)
    await runFfmpeg(['-i', videoPath, '-i', audioPath, '-map', '0:v:0', '-map', '1:a:0', '-c', 'copy', '-shortest', '-movflags', '+faststart', outPath])
    return fs.readFileSync(outPath)
}

export async function getYoutubeVideo(videoUrl) {
    const encoded = encodeURIComponent(videoUrl)
    const rawKey = String(global.apikey || '').trim()
    const key = encodeURIComponent(rawKey)
    const primary = rawKey ? [
        SYLPHYY + '/download/ytmp4?url=' + encoded + '&api_key=' + key,
        SYLPHYY + '/download/v2/ytmp4?url=' + encoded + '&api_key=' + key
    ] : []
    try {
        const media = await firstValidMedia(primary)
        if (media.kind !== 'mp4') throw new Error('El archivo no es un video MP4')
        return { url: media.mediaUrl, buffer: media.buffer, mimetype: 'video/mp4', source: media.apiUrl }
    } catch (primaryError) {
        let media
        try {
            media = await firstValidMedia([STEPHANY + '/dl/ytvideo?url=' + encoded])
        } catch {
            throw youtubeFailure('video', !rawKey)
        }
        if (media.kind !== 'mp4') throw new Error('El archivo no es un video MP4')
        const checked = await ensureVideoHasAudio(media.buffer)
        try {
            if (checked.hasAudio) {
                return { buffer: media.buffer, mimetype: 'video/mp4', source: media.apiUrl }
            }
            const audio = await getYoutubeAudio(videoUrl)
            const muxed = await muxAudio(checked.videoPath, checked.dir, audio.buffer)
            return { buffer: muxed, mimetype: 'video/mp4', source: media.apiUrl }
        } finally {
            fs.rmSync(checked.dir, { recursive: true, force: true })
        }
    }
}
