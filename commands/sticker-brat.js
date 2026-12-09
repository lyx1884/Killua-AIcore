// category: utilidades
case 'brat': {
    const desc = 'Genera sticker con estilo Brat (texto)'
    
    try {
        const text = q ? q : msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation || 
                     msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text || 
                     msg.message?.conversation || 
                     msg.message?.extendedTextMessage?.text;

        if (!text) return reply(`🧃 *Debes proporcionar un texto o responder a un mensaje para generar el* \`sticker.\``);

        const bratUrl = `${global.ryuzei}/canvas/brat?text=${encodeURIComponent(text)}`;

        let [customPack, customAuthor] = q.includes('/') ? q.split('/') : [];
        const userPack = customPack ? customPack.trim() : (global.db.data.users[sender]?.stickerPack || global.packname);
        const userAuthor = customAuthor ? customAuthor.trim() : (global.db.data.users[sender]?.stickerAuthor || global.dev);

        const sticker = new Sticker(bratUrl, {
            pack: userPack,
            author: userAuthor,
            type: StickerTypes.FULL,
            categories: ['💥', '✨'],
            quality: 70,
            background: 'transparent'
        });

        const stickerBuffer = await sticker.toBuffer();
        await conn.sendMessage(from, { sticker: stickerBuffer }, { quoted: msg });

        const _v = (x) => x
        _v(desc)

    } catch (e) {
        reply(`> \`🪵 Error:\` *${e.message}*`);
    }
    break;
}