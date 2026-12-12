import fs from 'fs'
import path from 'path'

const videoPath = path.join(
    process.cwd(),
    'MediaCore',
    'media-menu.mp4'
)

export const getMenuVideo = () => {
    if (!fs.existsSync(videoPath)) {
        throw new Error('No se encontró el vídeo del menú')
    }

    return fs.readFileSync(videoPath)
}