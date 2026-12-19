<div align="center">
  <h1>aII — All Downloader</h1>
  <p><b>One toolbox for YouTube downloads, PDF conversion and image formatting — on the web and as a desktop app.</b></p>
  <p>
    <img src="https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000" alt="React 19" />
    <img src="https://img.shields.io/badge/Chakra_UI-2-319795?logo=chakraui&logoColor=fff" alt="Chakra UI" />
    <img src="https://img.shields.io/badge/Electron-45-47848F?logo=electron&logoColor=fff" alt="Electron" />
  </p>
  <p><a href="https://aii-app.vercel.app"><b>Live demo</b></a></p>
</div>

### 🇮🇩 Ringkasan

aII adalah kumpulan alat dalam satu aplikasi: unduh video/audio YouTube (satuan maupun antrean),
konversi PDF ke/dari Word, Excel, PowerPoint dan gambar, serta konversi format gambar dan pembuat
ikon aplikasi Android/iOS. Tersedia dalam bahasa Inggris dan Indonesia, di web dan sebagai aplikasi
desktop (macOS & Windows).

<p align="center"><img src="docs/assets/promo.gif" width="800" alt="aII promo" /></p>

## Preview

| | | |
|---|---|---|
| <img src="docs/assets/previews/preview-1.png" alt="Home" /> | <img src="docs/assets/previews/preview-2.png" alt="YouTube single video" /> | <img src="docs/assets/previews/preview-3.png" alt="YouTube batch queue" /> |
| <img src="docs/assets/previews/preview-4.png" alt="PDF tools" /> | <img src="docs/assets/previews/preview-5.png" alt="Image tools" /> | <img src="docs/assets/previews/preview-6.png" alt="PDF tools in Indonesian" /> |

## Features

- **YouTube downloader** — paste a link, see the title, channel and length, then pick a video
  resolution (up to 4K) or an audio-only format. Video is merged with the best audio into MP4.
- **Batch queue** — paste many links at once, download them one by one with progress, or send the
  whole list to JDownloader.
- **PDF tools** (desktop app) — PDF ↔ Word, Excel and PowerPoint, PDF → PNG/images, JPG/PNG/BMP →
  PDF, extract pages and merge PDFs.
- **Image tools** — convert JPG, PNG, WEBP or BMP images to PNG, JPG, WEBP or ICO with a custom size, and generate a full
  Android + iOS app-icon set as a ZIP from one image.
- **English and Indonesian** interface, light and dark mode.
- **Desktop builds** for macOS (Intel and Apple silicon) and Windows with Electron.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Chakra UI · yt-dlp + ffmpeg · pdf-lib ·
mammoth · SheetJS · JSZip · Electron · Jest + Testing Library

## Screenshots

| Home | Single video | Batch queue | PDF tools | Image tools |
|---|---|---|---|---|
| <img src="docs/assets/screenshots/mobile-home.png" width="160" alt="Home on mobile" /> | <img src="docs/assets/screenshots/mobile-youtube-result.png" width="160" alt="Single video on mobile" /> | <img src="docs/assets/screenshots/mobile-youtube-batch.png" width="160" alt="Batch queue on mobile" /> | <img src="docs/assets/screenshots/mobile-pdf.png" width="160" alt="PDF tools on mobile" /> | <img src="docs/assets/screenshots/mobile-image.png" width="160" alt="Image tools on mobile" /> |

<sub>Screenshots use demo data.</sub>

## Run locally

Requires Node.js 20+. ffmpeg is used from `ffmpeg-static` or the system path; the `yt-dlp` binary
ships in `bin/`.

```bash
npm install
npm run dev            # web app on http://localhost:3000
npm test               # unit tests
npm run build          # production build

npm run electron:dev   # desktop app in development
npm run electron:build:mac   # or electron:build:win
```

PDF tools run in the desktop app only; the web version shows a notice for them.

## Responsible use

Only download videos you own or have permission to save, and follow YouTube's Terms of Service.

## Contact

Alvin Ahmad · GitHub [@qalvinahmad](https://github.com/qalvinahmad)

## License

© 2026 Alvin Ahmad. All rights reserved. Shared for portfolio viewing only; please ask before reusing the code.
