<p align="center">
  <a href="https://github.com/lyx1884/Killua-AIcore">
    <img src="https://readme-typing-svg.herokuapp.com?font=Boldonse&size=15&duration=3000&pause=1000&color=1E90FF&center=true&width=435&lines=Killua-Wa+Versi%C3%B3n+Oficial;%F0%9F%A4%96+Bot+basado+en+Baileys;%F0%9F%8C%B1+R%C3%A1pido+en+servidor+y+Termux;%E2%9A%A1+Killua-AIcore" height="90px" alt="Killua-Wa Versión Oficial">
  </a>
</p>

<p align="center">
  <img src="https://upload.hackstorex.com/uploads/8fa7768033e55e7d6e324c56096698b1.jpg" alt="Killua Wa Banner" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Killua--Wa-Versi%C3%B3n%20Oficial-1E90FF?style=for-the-badge" alt="Versión Oficial">
  <img src="https://img.shields.io/badge/Node.js-20%2B-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js 20+">
  <img src="https://img.shields.io/badge/Baileys-7-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="Baileys">
  <img src="https://img.shields.io/badge/Termux-Android-000000?style=for-the-badge&logo=android&logoColor=white" alt="Termux">
  <img src="https://img.shields.io/badge/Linux-Servidor-FCC624?style=for-the-badge&logo=linux&logoColor=black" alt="Linux">
</p>

<p align="center">
  <b>Killua-Wa (Versión Oficial)</b><br>
  Bot de WhatsApp Multi-Device creado por <b>lyx1884</b>. Funciona en Termux (Android) y en servidor o panel Linux.
</p>

---

## Descripción

**Killua-Wa** es la versión oficial de **Killua-AIcore**. Está pensado para usarse todos los días desde el teléfono con Termux o desde un servidor.

### Características principales

- Respuestas rápidas y consumo cuidado en servidor y en Termux.
- **Sub-Bots**: vinculación con código y lista de sockets activos.
- **Grupos**: antilink, bienvenidas, despedidas, advertencias, admins y NSFW por grupo.
- **Descargas**: YouTube con respaldo, TikTok, Instagram, Facebook, Twitter, Spotify y Pinterest.
- **IA**: DeepSeek, Nova Lite, Nova Micro, TinyLlama y ajedrez.
- **Reacciones** de anime y NSFW.
- Stickers desde imagen, video o audio.
- Vinculación por **código QR** o **código de 8 dígitos**.

---

## Requisitos

- Node.js **20 o superior** (Baileys 7 pide Node 20+).
- `ffmpeg` y `ffprobe` en el sistema.
- Git.
- Conexión a internet.
- Un número de WhatsApp para vincular con QR o con el código de 8 dígitos.

En Termux también conviene instalar `imagemagick` y `libwebp`.

---

## Instalación en Termux (Android)

Abre Termux y copia estos comandos, uno por uno o todos juntos:

```bash
pkg update && pkg upgrade -y
pkg install -y nodejs git ffmpeg imagemagick libwebp
termux-setup-storage
git clone https://github.com/lyx1884/Killua-AIcore.git
cd Killua-AIcore
npm install
npm start
```

También puedes arrancar con el script pensado para teléfonos:

```bash
npm run termux
```

Al iniciar por primera vez, elige:

1. **Opción 1**: código QR.
2. **Opción 2**: código de 8 dígitos. Luego escribe el número con código de país, sin espacios.

En WhatsApp entra a **Dispositivos vinculados** y escanea el QR o escribe el código de 8 dígitos.

### Actualizar en Termux

```bash
cd Killua-AIcore
git pull && npm install
npm start
```

Si Android cierra Termux en segundo plano, desactiva la optimización de batería para Termux y deja la sesión abierta.

---

## Instalación en servidor o panel (Linux / Pterodactyl)

```bash
git clone https://github.com/lyx1884/Killua-AIcore.git
cd Killua-AIcore
npm install
npm start
```

En Pterodactyl:

1. Sube o clona este repositorio en el panel.
2. Usa Node.js 20 o superior.
3. Instala dependencias con `npm install`.
4. El comando de inicio es `npm start`.
5. En la consola elige QR o código de 8 dígitos para vincular WhatsApp.

Para actualizar el servidor:

```bash
git pull && npm install
```

Después reinicia el bot desde el panel.

---

## Comunidad

- Grupo oficial: https://chat.whatsapp.com/GcKYCybjR5qCEhvqUtomjM
- Canal oficial: https://whatsapp.com/channel/0029Vb6qRXP5vKA9hDLamf29
- Creador: [lyx1884](https://github.com/lyx1884)

---

<p align="center">Killua-Wa · Versión Oficial · lyx1884</p>
