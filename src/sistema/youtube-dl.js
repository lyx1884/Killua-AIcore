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
const API_TIMEOUT_MS = 20000
const MEDIA_TIMEOUT_MS = 90000
const MAX_BYTES = 200 * 1024 * 1024

async function fetchWithTimeout(url, options = {}, timeoutMs = API_TIMEOUT_MS) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
        return await fetch(url, { ...options, signal: controller.signal, redirect: 'follow' })
    } finally {
        clearTimeout(timer)
    }
}

async function fetchJson(url, timeoutMs = API_TIMEOUT_MS) {
    const res = await fetchWithTimeout(url, { headers: { accept: 'application/json' } }, timeoutMs)
    if (!res.ok) throw new Error('HTTP ' + res.status)
    return await res.json()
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

async function downloadMedia(url) {
    const res = await fetchWithTimeout(url, { headers: { 'user-agent': 'Mozilla/5.0' } }, MEDIA_TIMEOUT_MS)
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const length = Number(res.headers.get('content-length') || 0)
    if (length > MAX_BYTES) throw new Error('El archivo es demasiado grande')
    const buffer = Buffer.from(await res.arrayBuffer())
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
    throw new Error(errors[errors.length - 1] || 'No se pudo descargar')
}

export async function getYoutubeAudio(videoUrl) {
    const encoded = encodeURIComponent(videoUrl)
    const rawKey = String(global.apikey || '').trim()
    const key = encodeURIComponent(rawKey)
    const audioApis = []
    if (rawKey) audioApis.push(SYLPHYY + '/download/ytdl?mode=audio&url=' + encoded + '&api_key=' + key)
    audioApis.push(STEPHANY + '/dl/ytaudio?url=' + encoded, STEPHANY + '/dl/ytmp3?url=' + encoded)
    const media = await firstValidMedia(audioApis)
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
        const media = await firstValidMedia([STEPHANY + '/dl/ytvideo?url=' + encoded])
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
