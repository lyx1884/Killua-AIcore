
import fs from 'fs'
import path from 'path'

const videoPath = path.resolve(
    process.cwd(),
    'MediaCore',
    'media-menu.mov'
)

export const getMenuVideo = () => {
    try {
        if (!fs.existsSync(videoPath)) {
            throw new Error(`No se encontró el archivo: ${videoPath}`)
        }

        const video = fs.readFileSync(videoPath)

        return {
            data: video,
            mimetype: 'video/quicktime',
            fileName: 'media-menu.mov'
        }
    } catch (error) {
        console.error('Error al cargar el vídeo MOV:', error.message)
        throw error
    }
}
