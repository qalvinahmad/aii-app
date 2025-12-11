# yt-dlp Binaries

This folder will contain the yt-dlp binaries for each platform when building for production.

## Setup

### For Development
Install yt-dlp on your system:

**macOS:**
```bash
brew install yt-dlp
```

**Windows:**
```bash
winget install yt-dlp
# or download from https://github.com/yt-dlp/yt-dlp/releases
```

### For Production Build
Download the binaries and place them in this folder:

1. Download from: https://github.com/yt-dlp/yt-dlp/releases
2. For macOS: Place `yt-dlp` (the Unix binary) here
3. For Windows: Place `yt-dlp.exe` here

The electron-builder will automatically include these in the packaged app.
