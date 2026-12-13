const API = 'https://youtube-pearl-pi.vercel.app/api/search';

let handler = async (m, { conn, text }) => {
  const query = text?.trim();
  if (!query) return m.reply('Escribe qué video buscas.\n\nEjemplo: .descargar luli vs alfa fede');
  await m.reply('🔎 Buscando el primer resultado en YouTube...');
  try {
    const url = `${API}?${new URLSearchParams({ q: query, maxResults: '1' })}`;
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok) return m.reply(`❌ ${data.error || 'No se pudo realizar la búsqueda.'}`);
    const video = data.items?.[0];
    if (!video?.id?.videoId) return m.reply('❌ No encontré resultados para esa búsqueda.');
    const snippet = video.snippet || {}, id = video.id.videoId;
    const thumbnail = snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    const videoUrl = `https://www.youtube.com/watch?v=${id}`;
    const caption = ['🎵 *PRIMER RESULTADO DE YOUTUBE*', '', `📌 *Título:* ${snippet.title || 'Sin título'}`, `👤 *Canal:* ${snippet.channelTitle || 'Desconocido'}`, `🔗 *Enlace:* ${videoUrl}`].join('\n');
    await conn.sendMessage(m.chat, { image: { url: thumbnail }, caption }, { quoted: m });
  } catch (error) {
    console.error('[DESCARGAR YOUTUBE]', error);
    await m.reply('❌ Error conectando con el buscador. Inténtalo más tarde.');
  }
};
handler.help = ['desco <nombre del video>'];
handler.tags = ['descargas'];
handler.command = ['desco'];
export default handler;