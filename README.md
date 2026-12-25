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

## ✦ Sobre Killua-Wa

Killua-Wa organiza sus comandos con un sistema propio de `case` individuales. Cada comando vive en su propio bloque, sin alias duplicados, así que el bot carga ligero, se mantiene ordenado y es fácil de ampliar sin mezclar funciones.

La velocidad y la estabilidad son parte de ese diseño: usa caché de metadatos de grupos, un menú optimizado y descargas rápidas con respaldo automático cuando una fuente falla. Las reacciones y los envíos se preparan en paralelo y evitan escribir archivos temporales de más. Además incluye Sub-Bots, administración de grupos con bienvenidas, antilink y control NSFW por grupo, descargas, IA, reacciones y stickers, y está listo para correr en Termux, en servidores Linux y en paneles Pterodactyl.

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
pkg install -y nodejs-lts git python clang make pkg-config libvips ffmpeg libwebp imagemagick
```

```bash
git clone https://github.com/lyx1884/Killua-AIcore.git
```

```bash
cd Killua-AIcore
```

```bash
export GYP_DEFINES="android_ndk_path=''"
```

```bash
npm install
```

```bash
npm run termux
```

## ✦ Cambiar el prefijo en Termux

El prefijo por defecto es `.`

Para cambiarlo de forma interactiva:

```bash
npm run prefix
```

Escribe el nuevo prefijo, por ejemplo `!`, `#` o `/`. Para usar varios, sepáralos con espacio, por ejemplo `! #`. Escribe `default` para volver a `.`

También puedes cambiarlo en una sola línea:

```bash
npm run prefix -- "!"
```

```bash
npm run prefix -- "! #"
```

```bash
npm run prefix -- default
```

Otra opción es poner el prefijo en el archivo `.env`:

```bash
BOT_PREFIX=!
```

Si `.env` todavía no existe:

```bash
cp .env.example .env
```

Después reinicia el bot con `npm run termux`.

Desde WhatsApp, el owner puede seguir usando `.setprefix` en privado para el prefijo general, o `.setprefix` dentro de un grupo para cambiar solo ese grupo.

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


### Claves de las APIs

Copia el archivo de ejemplo y coloca tus claves. No subas `.env` al repositorio.

```bash
cp .env.example .env
```

En `.env` completa `SYLPHYY_API_KEY` y `MAY_API_KEY`. En Pterodactyl puedes definir esas mismas variables en la pestaña de inicio o variables del servidor.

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

<p align="center">
  <a href="https://bigfrog.giize.com/" title="MayAPI"><img src="https://bigfrog.giize.com/frog.svg" width="72" height="72" alt="MayAPI" /></a>&nbsp;&nbsp;&nbsp;
  <a href="https://sylphyy.xyz/" title="Sylphy API"><img src="https://upload.hackstorex.com/uploads/ddffe47538797a97a29234360468495c.jpg" width="72" height="72" alt="Sylphy API" /></a>&nbsp;&nbsp;&nbsp;
  <a href="https://api.stephany.shop/" title="Stephany API"><img src="https://cdn.ryuzei.xyz/files/izaj9g.jpeg" width="72" height="72" alt="Stephany API" /></a>
</p>

<p align="center"><b>MayAPI</b> &nbsp;·&nbsp; <b>Sylphy API</b> &nbsp;·&nbsp; <b>Stephany API</b></p>

---

## ✦ Comunidad y créditos

<p align="center">
  <a href="https://chat.whatsapp.com/GcKYCybjR5qCEhvqUtomjM"><img src="https://img.shields.io/badge/Grupo-Oficial-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="Grupo Oficial"></a>
  <a href="https://whatsapp.com/channel/0029Vb6qRXP5vKA9hDLamf29"><img src="https://img.shields.io/badge/Canal-Oficial-128C7E?style=for-the-badge&logo=whatsapp&logoColor=white" alt="Canal Oficial"></a>
  <a href="https://github.com/lyx1884"><img src="https://img.shields.io/badge/GitHub-lyx1884-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub lyx1884"></a>
</p>

### Creador del Bot

<p align="center">
  <a href="https://github.com/lyx1884" title="lyx1884"><img src="https://github.com/lyx1884.png?size=100" width="56" height="56" alt="lyx1884" /></a>
</p>

<p align="center"><a href="https://github.com/lyx1884"><b>lyx1884</b></a></p>

### Colaboradores implicados

<p align="center">
  <a href="https://github.com/lyx1884/Killua-AIcore/graphs/contributors">
    <img src="assets/colaboradores.png" width="427" alt="Colaboradores implicados: lyx1884, ZZAWVMODS, BrayanOFC-Li, DuarteXV, Ryuzei-Ts y naut21" />
  </a>
</p>


<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:7C3AED,50:1E3A8A,100:0B1026&height=140&section=footer" width="100%" alt="Cierre Killua-Wa">
</p>
