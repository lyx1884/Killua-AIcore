
case 'descargar': {
    const desc = 'Buscar videos de YouTube';

    if (!q) return reply('🌾 *Ingresa el nombre del video o canción.*\n\nEjemplo: .descargar luli vs alfa fede');

    try {
        await conn.sendMessage(from, {
            react: { text: '🔎', key: msg.key }
        });

        const api = 'https://youtube-pearl-pi.vercel.app/api/search';

        const response = await axios.get(api, {
            params: {
                q: q,
                maxResults: 1
            },
            timeout: 30000
        });

        const video = response.data?.items?.[0];

        if (!video || !video.id?.videoId) {
            return reply(' *No se encontraron resultados en YouTube.*');
        }

        const v = video.snippet;
        const videoId = video.id.videoId;

        const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;

        const thumbnail =
            v.thumbnails?.high?.url ||
            v.thumbnails?.medium?.url ||
            v.thumbnails?.default?.url;

        const encabezado = `*┏━━━━❏*
┃ 🎵 \`Título:\` *${v.title}*
┃ 👤 \`Canal:\` *${v.channelTitle}*
┃ 🆔 \`ID:\` *${videoId}*
┃ 🔗 \`Enlace:\` ${videoUrl}
*┗━━❏*

> ✨ Resultado encontrado mediante YouTube Data API`;

        await conn.sendMessage(from, {
            image: { url: thumbnail },
            caption: encabezado
        }, { quoted: msg });

        await conn.sendMessage(from, {
            react: { text: '✅', key: msg.key }
        });

    } catch (e) {
        console.error('Error en descargar:', e);

        reply(`❌ *Error al buscar en YouTube:*\n${e.response?.data?.error || e.message}`);

        await conn.sendMessage(from, {
            react: { text: '❌', key: msg.key }
        });
    }

    break;
}
