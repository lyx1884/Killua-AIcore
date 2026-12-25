<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0B1026,40:1E3A8A,100:7C3AED&height=220&section=header&text=Killua-Wa&fontSize=70&fontColor=ffffff&animation=fadeIn&fontAlignY=35&desc=Versi%C3%B3n%20Oficial&descAlignY=58&descSize=22" width="100%" alt="Killua-Wa Versión Oficial">
</p>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=22&duration=2800&pause=900&color=60A5FA&center=true&vCenter=true&width=520&lines=Killua-Wa+Oficial;Multi-Device+Baileys;Termux+%26+Servidor" alt="Killua-Wa Oficial, Multi-Device Baileys, Termux y Servidor">
</p>

<p align="center">
  <img src="https://upload.hackstorex.com/uploads/8fa7768033e55e7d6e324c56096698b1.jpg" alt="Killua Wa Banner" width="92%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Killua--Wa-Versi%C3%B3n%20Oficial-1E90FF?style=for-the-badge" alt="Versión Oficial">
  <img src="https://img.shields.io/badge/Node.js-20%2B-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js 20+">
  <img src="https://img.shields.io/badge/Baileys-MD-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="Baileys MD">
  <img src="https://img.shields.io/badge/Termux-Ready-000000?style=for-the-badge&logo=android&logoColor=white" alt="Termux Ready">
  <img src="https://img.shields.io/badge/Linux-Pterodactyl-FCC624?style=for-the-badge&logo=linux&logoColor=black" alt="Linux / Pterodactyl">
  <a href="https://chat.whatsapp.com/GcKYCybjR5qCEhvqUtomjM"><img src="https://img.shields.io/badge/Grupo-Oficial-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="Grupo Oficial"></a>
  <a href="https://whatsapp.com/channel/0029Vb6qRXP5vKA9hDLamf29"><img src="https://img.shields.io/badge/Canal-Oficial-128C7E?style=for-the-badge&logo=whatsapp&logoColor=white" alt="Canal Oficial"></a>
</p>

<p align="center">
  <b>Killua-Wa · Versión Oficial</b><br>
  Bot de WhatsApp Multi-Device creado por <b>lyx1884</b>. Corre en Termux (Android) y en servidor o panel Linux.
</p>

---

## ✦ Presentación

**Killua-Wa** es la versión oficial de **Killua-AIcore**. Está hecho para usarlo desde el teléfono con Termux o desde un servidor, con vinculación por código QR o por código de 8 dígitos.

---

## ✦ Funciones y categorías

<details>
<summary><b>📥 Descargas</b></summary>

- YouTube audio y video, con respaldo si la fuente principal falla.
- TikTok, Instagram, Facebook, Twitter, Spotify y Pinterest.

</details>

<details>
<summary><b>🤖 IA con MayAPI</b></summary>

- DeepSeek, Nova Lite, Nova Micro y TinyLlama.
- Ajedrez contra la IA, con el tablero en imagen.

</details>

<details>
<summary><b>🎭 Reacciones anime</b></summary>

- Reacciones anime para interactuar en el chat.

</details>

<details>
<summary><b>🔞 NSFW con control por grupo</b></summary>

- Reacciones NSFW.
- Se activan o desactivan por grupo con `.nsfw on` y `.nsfw off`.

</details>

<details>
<summary><b>👥 Administración de grupos</b></summary>

- Antilink, bienvenidas, despedidas, advertencias y admins.
- Apertura, cierre, etiquetas y control de participantes.

</details>

<details>
<summary><b>🧩 Sub-Bots</b></summary>

- Vinculación de Sub-Bots con código.
- Lista de sockets activos.

</details>

<details>
<summary><b>🩷 Stickers</b></summary>

- Stickers desde imagen, video o audio.

</details>

---

## ✦ Instalación en Termux (Android)

Cada comando va en su propio bloque para copiarlo fácil desde el teléfono.

```bash
termux-setup-storage
```

```bash
pkg update && pkg upgrade -y
```

```bash
pkg install -y git nodejs ffmpeg imagemagick libwebp
```

```bash
git clone https://github.com/lyx1884/Killua-AIcore.git
```

```bash
cd Killua-AIcore
```

```bash
npm install
```

```bash
npm run termux
```

En un servidor, o en un teléfono con mucha RAM, también puedes usar:

```bash
npm start
```

Al iniciar por primera vez elige **1** para el código QR o **2** para el código de 8 dígitos. En WhatsApp abre **Dispositivos vinculados** y escanea el QR o escribe el código.

<details>
<summary><b>🔄 Actualizar en Termux</b></summary>

```bash
cd Killua-AIcore
```

```bash
git pull && npm install
```

```bash
npm run termux
```

</details>

<details>
<summary><b>🔋 Mantener Termux despierto</b></summary>

```bash
termux-wake-lock
```

Si Android cierra Termux en segundo plano, desactiva la optimización de batería para Termux.

</details>

---

## ✦ Instalación en servidor o panel

<details>
<summary><b>🖥️ Linux / Pterodactyl</b></summary>

```bash
git clone https://github.com/lyx1884/Killua-AIcore.git
```

```bash
cd Killua-AIcore
```

```bash
npm install
```

```bash
npm start
```

En Pterodactyl usa Node.js 20 o superior y deja `npm start` como comando de inicio. En la consola elige QR o código de 8 dígitos.

Para actualizar:

```bash
git pull && npm install
```

Después reinicia el bot desde el panel.

</details>

---

## ✦ Requisitos

- Node.js **20 o superior**.
- `ffmpeg` y `ffprobe`.
- Git y conexión a internet.
- En Termux: `imagemagick` y `libwebp`.

---

## ✦ Patrocinadores y APIs del proyecto

<p align="center">Estas APIs forman parte de Killua-Wa.</p>

<table align="center">
  <tr>
    <th align="center">Logo</th>
    <th align="center">API</th>
    <th align="center">Uso en Killua-Wa</th>
    <th align="center">Enlace</th>
  </tr>
  <tr>
    <td align="center"><img src="https://mayapi.ooguy.com/frog.svg" width="88" height="54" alt="Logo de MayAPI"></td>
    <td align="center"><b>MayAPI</b></td>
    <td align="center">Comandos de inteligencia artificial</td>
    <td align="center"><a href="https://mayapi.ooguy.com/"><img src="https://img.shields.io/badge/MayAPI-Abrir-7C3AED?style=for-the-badge" alt="Abrir MayAPI"></a></td>
  </tr>
  <tr>
    <td align="center"><img src="https://upload.hackstorex.com/uploads/ddffe47538797a97a29234360468495c.jpg" width="88" height="88" alt="Logo de Sylphy API"></td>
    <td align="center"><b>Sylphy API</b></td>
    <td align="center">Descargas de YouTube, TikTok, Facebook y Pinterest</td>
    <td align="center"><a href="https://sylphyy.xyz/"><img src="https://img.shields.io/badge/Sylphy%20API-Abrir-0EA5E9?style=for-the-badge" alt="Abrir Sylphy API"></a></td>
  </tr>
  <tr>
    <td align="center"><img src="https://cdn.ryuzei.xyz/files/izaj9g.jpeg" width="88" height="88" alt="Logo de Stephany API"></td>
    <td align="center"><b>Stephany API</b></td>
    <td align="center">Respaldo de YouTube, Spotify, reacciones e IA</td>
    <td align="center"><a href="https://api.stephany.shop/"><img src="https://img.shields.io/badge/Stephany%20API-Abrir-F97316?style=for-the-badge" alt="Abrir Stephany API"></a></td>
  </tr>
</table>

---

## ✦ Comunidad y créditos

<p align="center">
  <a href="https://chat.whatsapp.com/GcKYCybjR5qCEhvqUtomjM"><img src="https://img.shields.io/badge/Grupo-Oficial-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="Grupo Oficial"></a>
  <a href="https://whatsapp.com/channel/0029Vb6qRXP5vKA9hDLamf29"><img src="https://img.shields.io/badge/Canal-Oficial-128C7E?style=for-the-badge&logo=whatsapp&logoColor=white" alt="Canal Oficial"></a>
  <a href="https://github.com/lyx1884"><img src="https://img.shields.io/badge/GitHub-lyx1884-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub lyx1884"></a>
</p>

<p align="center">
  <a href="https://github.com/lyx1884">
    <img src="https://github.com/lyx1884.png" width="96" height="96" alt="Avatar de lyx1884">
  </a>
  <br>
  Creador: <a href="https://github.com/lyx1884"><b>lyx1884</b></a>
</p>

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:7C3AED,50:1E3A8A,100:0B1026&height=140&section=footer" width="100%" alt="Cierre Killua-Wa">
</p>
