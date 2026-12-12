
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const videoPath = path.join(__dirname, 'media-menu.mp4')

export const getMenuVideo = () => {
    if (!fs.existsSync(videoPath)) {
        throw new Error(`No se encontró el vídeo: ${videoPath}`)
    }

    return fs.readFileSync(videoPath)
}
