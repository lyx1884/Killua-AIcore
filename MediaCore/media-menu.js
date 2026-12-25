import fs from 'fs'
import path from 'path'

const videoPath = path.join(
    process.cwd(),
    'MediaCore',
    'media-menu.mp4'
)

let cachedVideo = null
let cachedVideoMtime = 0
let cachedVideoSize = -1

export const getMenuVideo = () => {
    if (!fs.existsSync(videoPath)) {
        cachedVideo = null
        throw new Error('No se encontró el vídeo del menú')
    }

    const stat = fs.statSync(videoPath)
    if (cachedVideo && stat.mtimeMs === cachedVideoMtime && stat.size === cachedVideoSize) {
        return cachedVideo
    }

    cachedVideo = fs.readFileSync(videoPath)
    cachedVideoMtime = stat.mtimeMs
    cachedVideoSize = stat.size
    return cachedVideo
}