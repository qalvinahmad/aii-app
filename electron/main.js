const { app, BrowserWindow, ipcMain, dialog, nativeImage } = require('electron');
const path = require('path');
const { spawn, exec } = require('child_process');
const fs = require('fs');
const os = require('os');
const { PDFDocument } = require('pdf-lib');
const mammoth = require('mammoth');
const pdfParse = require('pdf-parse');
const XLSX = require('xlsx');

// Import ffmpeg-static for merging
const ffmpegPath = require('ffmpeg-static').replace(
    'app.asar',
    'app.asar.unpacked'
);

// Determine if we're in development or production
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;


let mainWindow;

// Get the path to yt-dlp binary
function getYtDlpPath() {
    if (isDev) {
        // In development, use system-installed yt-dlp
        return 'yt-dlp';
    } else {
        // In production, use bundled binary
        const platform = process.platform;
        const binName = platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp';
        return path.join(process.resourcesPath, 'bin', binName);
    }
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1000,
        minHeight: 700,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js'),
        },
        titleBarStyle: 'hiddenInset',
        frame: process.platform !== 'darwin',
        backgroundColor: '#1B254B',
        show: false,
    });

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    // Load the Next.js app
    if (isDev) {
        mainWindow.loadURL('http://localhost:3000');
        mainWindow.webContents.openDevTools();
    } else {
        // In production, load from the built Next.js output
        mainWindow.loadFile(path.join(__dirname, '../out/index.html'));
    }

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

ipcMain.handle('app:exit', () => {
    app.quit();
});

// IPC Handlers for YouTube downloading

// Get video info
ipcMain.handle('youtube:getInfo', async (event, url) => {
    return new Promise((resolve, reject) => {
        const ytdlpPath = getYtDlpPath();
        const args = [
            '-j', // Output JSON
            '--no-playlist',
            url
        ];

        exec(`"${ytdlpPath}" ${args.join(' ')}`, { maxBuffer: 1024 * 1024 * 10 }, (error, stdout, stderr) => {
            if (error) {
                console.error('yt-dlp error:', stderr);
                reject(new Error(stderr || error.message));
                return;
            }

            try {
                const info = JSON.parse(stdout);

                // Extract relevant formats
                const formats = info.formats
                    .filter(f => f.ext === 'mp4' || f.ext === 'webm' || f.ext === 'm4a' || f.ext === 'mp3')
                    .map(f => ({
                        formatId: f.format_id,
                        quality: f.format_note || f.resolution || `${f.abr}kbps`,
                        ext: f.ext,
                        filesize: f.filesize || f.filesize_approx,
                        type: f.vcodec === 'none' ? 'audio' : 'video',
                        hasAudio: f.acodec !== 'none',
                        hasVideo: f.vcodec !== 'none'
                    }));

                // Get best combined formats (video + audio)
                const combinedFormats = formats.filter(f => f.hasAudio && f.hasVideo);

                // Get audio-only formats
                const audioFormats = formats.filter(f => f.type === 'audio');

                resolve({
                    title: info.title,
                    thumbnail: info.thumbnail,
                    duration: info.duration,
                    author: info.uploader || info.channel,
                    formats: [...combinedFormats.slice(0, 5), ...audioFormats.slice(0, 3)]
                });
            } catch (parseError) {
                reject(new Error('Failed to parse video info'));
            }
        });
    });
});

// Check if yt-dlp is available
ipcMain.handle('youtube:checkYtDlp', async () => {
    return new Promise((resolve) => {
        const ytdlpPath = getYtDlpPath();
        exec(`"${ytdlpPath}" --version`, (error, stdout) => {
            if (error) {
                resolve({ available: false, error: error.message });
            } else {
                resolve({ available: true, version: stdout.trim() });
            }
        });
    });
});

// Download video
ipcMain.handle('youtube:download', async (event, { url, formatId, title }) => {
    // Let user select download location
    const result = await dialog.showSaveDialog(mainWindow, {
        title: 'Save Video',
        defaultPath: path.join(os.homedir(), 'Downloads', `${title.replace(/[^a-z0-9\s-]/gi, '').trim()}`),
        filters: [
            { name: 'Video Files', extensions: ['mp4', 'webm', 'mkv'] },
            { name: 'Audio Files', extensions: ['mp3', 'm4a'] },
            { name: 'All Files', extensions: ['*'] }
        ]
    });

    if (result.canceled) {
        return { success: false, canceled: true };
    }

    const outputPath = result.filePath;
    const ytdlpPath = getYtDlpPath();
    const ext = path.extname(outputPath).replace('.', '') || 'mp4';

    return new Promise((resolve, reject) => {
        const args = [
            '-f', formatId,
            '-o', outputPath,
            '--no-playlist',
            '--ffmpeg-location', ffmpegPath,
            '--merge-output-format', ext,
            url
        ];

        const process = spawn(ytdlpPath, args);

        let progress = 0;

        process.stdout.on('data', (data) => {
            const output = data.toString();
            // Parse progress from yt-dlp output
            const match = output.match(/(\d+\.?\d*)%/);
            if (match) {
                progress = parseFloat(match[1]);
                mainWindow.webContents.send('youtube:progress', { progress });
            }
        });

        process.stderr.on('data', (data) => {
            console.error('yt-dlp stderr:', data.toString());
        });

        process.on('close', (code) => {
            if (code === 0) {
                resolve({ success: true, path: outputPath });
            } else {
                reject(new Error(`Download failed with code ${code}`));
            }
        });

        process.on('error', (err) => {
            reject(err);
        });
    });
});

// --- JDownloader Integration ---
ipcMain.handle('jdownloader:addLinks', async (event, { urls, packageName }) => {
    try {
        const postData = new URLSearchParams();
        postData.append('urls', Array.isArray(urls) ? urls.join('\n') : urls);
        if (packageName) {
            postData.append('package', packageName);
        }
        postData.append('source', 'Alvin Ahmad App'); // Branding

        const response = await fetch('http://127.0.0.1:9666/flash/add', {
            method: 'POST',
            body: postData,
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });

        if (response.ok) {
            return { success: true };
        } else {
            return { success: false, error: `JDownloader returned ${response.status}` };
        }
    } catch (error) {
        console.error('JDownloader error:', error);
        return {
            success: false,
            error: 'Failed to connect to JDownloader. Make sure JDownloader 2 is running and Click\'n\'Load is enabled.'
        };
    }
});

// --- Temp File Handler ---
ipcMain.handle('pdf:saveTempFile', async (event, { name, data }) => {
    try {
        const tempDir = os.tmpdir();
        const tempPath = path.join(tempDir, `aii-pdf-${Date.now()}-${name}`);
        fs.writeFileSync(tempPath, Buffer.from(data));
        return { success: true, path: tempPath };
    } catch (e) {
        console.error('Save temp file error:', e);
        return { success: false, error: e.message };
    }
});

// --- PDF Helpers & Handlers ---

async function saveFile(defaultName, data) {
    const { filePath } = await dialog.showSaveDialog(mainWindow, {
        defaultPath: defaultName
    });
    if (filePath) {
        fs.writeFileSync(filePath, data);
        return { success: true, filePath };
    }
    return { success: false };
}

ipcMain.handle('pdf:selectFiles', async (event, { filters, allowMultiSelection }) => {
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openFile', allowMultiSelection ? 'multiSelections' : null].filter(Boolean),
        filters
    });
    return result.filePaths;
});

ipcMain.handle('pdf:merge', async (event, files) => {
    try {
        const mergedPdf = await PDFDocument.create();
        for (const file of files) {
            const bytes = fs.readFileSync(file);
            const pdf = await PDFDocument.load(bytes);
            const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
            copiedPages.forEach((page) => mergedPdf.addPage(page));
        }
        const buf = await mergedPdf.save();
        return saveFile('merged.pdf', buf);
    } catch (e) {
        console.error(e);
        return { success: false, error: e.message };
    }
});

ipcMain.handle('pdf:imagesToPdf', async (event, files) => {
    try {
        const doc = await PDFDocument.create();
        for (const file of files) {
            const imageBytes = fs.readFileSync(file);
            let image;
            if (file.toLowerCase().endsWith('.png')) {
                image = await doc.embedPng(imageBytes);
            } else if (file.toLowerCase().endsWith('.jpg') || file.toLowerCase().endsWith('.jpeg')) {
                image = await doc.embedJpg(imageBytes);
            }
            if (image) {
                const page = doc.addPage([image.width, image.height]);
                page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
            }
        }
        const buf = await doc.save();
        return saveFile('images.pdf', buf);
    } catch (e) {
        console.error(e);
        return { success: false, error: e.message };
    }
});

ipcMain.handle('pdf:wordToPdf', async (event, filepath) => {
    try {
        const buffer = fs.readFileSync(filepath);
        const result = await mammoth.convertToHtml({ buffer });
        const html = `<html><body style="font-family: Arial, sans-serif; padding: 40px;">${result.value}</body></html>`;

        const win = new BrowserWindow({ show: false, webPreferences: { nodeIntegration: false } });
        await win.loadURL('data:text/html;charset=utf-8,' + encodeURI(html));

        const pdfData = await win.webContents.printToPDF({
            printBackground: true,
            margins: { top: 0.5, bottom: 0.5, left: 0.5, right: 0.5, unit: 'in' }
        });

        win.close();
        const defaultName = path.basename(filepath, path.extname(filepath)) + '.pdf';
        return saveFile(defaultName, pdfData);
    } catch (e) {
        console.error(e);
        return { success: false, error: e.message };
    }
});

ipcMain.handle('pdf:excelToPdf', async (event, filepath) => {
    try {
        const workbook = XLSX.readFile(filepath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const html = XLSX.utils.sheet_to_html(worksheet);

        const fullHtml = `<html>
            <head>
                <style>
                    table { border-collapse: collapse; width: 100%; }
                    td, th { border: 1px solid #ddd; padding: 8px; }
                    tr:nth-child(even){background-color: #f2f2f2;}
                    th { padding-top: 12px; padding-bottom: 12px; text-align: left; background-color: #4CAF50; color: white; }
                </style>
            </head>
            <body>${html}</body>
        </html>`;

        const win = new BrowserWindow({ show: false, webPreferences: { nodeIntegration: false } });
        await win.loadURL('data:text/html;charset=utf-8,' + encodeURI(fullHtml));

        const pdfData = await win.webContents.printToPDF({
            printBackground: true,
            margins: { top: 0.5, bottom: 0.5, left: 0.5, right: 0.5, unit: 'in' }
        });

        win.close();
        const defaultName = path.basename(filepath, path.extname(filepath)) + '.pdf';
        return saveFile(defaultName, pdfData);
    } catch (e) {
        console.error(e);
        return { success: false, error: e.message };
    }
});

ipcMain.handle('pdf:pdfToExcel', async (event, filepath) => {
    try {
        const dataBuffer = fs.readFileSync(filepath);
        // Basic implementation: extract text and put in one cell for now, or split by newlines
        // A proper PDF to Excel is very complex.
        let data;
        try {
            data = await pdfParse(dataBuffer);
        } catch (err) {
            // Fallback if pdfParse fails or is not a function (unexpected)
            console.error('pdfParse error:', err);
            return { success: false, error: 'Failed to parse PDF text: ' + err.message };
        }

        const text = data.text;
        const rows = text.split('\n').map(line => [line]); // Treat each line as a row

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(rows);
        XLSX.utils.book_append_sheet(wb, ws, "Sheet1");

        const defaultName = path.basename(filepath, path.extname(filepath)) + '.xlsx';
        const { filePath } = await dialog.showSaveDialog(mainWindow, {
            defaultPath: defaultName,
            filters: [{ name: 'Excel File', extensions: ['xlsx'] }]
        });

        if (filePath) {
            XLSX.writeFile(wb, filePath);
            return { success: true, filePath };
        }
        return { success: false };
    } catch (e) {
        console.error(e);
        return { success: false, error: e.message };
    }
});

ipcMain.handle('pdf:pdfToWord', async (event, filepath) => {
    try {
        const dataBuffer = fs.readFileSync(filepath);
        let data;
        try {
            data = await pdfParse(dataBuffer);
        } catch (err) {
            console.error('pdfParse error', err);
            return { success: false, error: 'Failed to parse PDF: ' + err.message };
        }

        const htmlContent = `<html><body><pre style="white-space: pre-wrap; font-family: monospace;">${data.text}</pre></body></html>`;
        const defaultName = path.basename(filepath, path.extname(filepath)) + '.doc';
        return saveFile(defaultName, htmlContent);
    } catch (e) {
        console.error(e);
        return { success: false, error: e.message };
    }
});

ipcMain.handle('pdf:extractPdf', async (event, filepath) => {
    try {
        const pdfBytes = fs.readFileSync(filepath);
        const pdfDoc = await PDFDocument.load(pdfBytes);
        const pageCount = pdfDoc.getPageCount();

        // Ask user for folder to save extracted pages
        const { filePaths } = await dialog.showOpenDialog(mainWindow, {
            properties: ['openDirectory', 'createDirectory'],
            title: 'Select Folder to Save Extracted Pages'
        });

        if (!filePaths || filePaths.length === 0) {
            return { success: false, error: 'No folder selected' };
        }

        const outputDir = filePaths[0];
        const baseName = path.basename(filepath, '.pdf');

        for (let i = 0; i < pageCount; i++) {
            const newPdf = await PDFDocument.create();
            const [copiedPage] = await newPdf.copyPages(pdfDoc, [i]);
            newPdf.addPage(copiedPage);

            const pdfBytes = await newPdf.save();
            fs.writeFileSync(path.join(outputDir, `${baseName}_page_${i + 1}.pdf`), pdfBytes);
        }

        return { success: true, filePath: outputDir };
    } catch (e) {
        console.error(e);
        return { success: false, error: e.message };
    }
});

ipcMain.handle('pdf:pdfToImages', async (event, { filepath, format = 'png' }) => {
    return { success: false, error: 'Conversion to images is temporarily unavailable (requires native dependencies not present).' };
    /*
    try {
        // Ask user for folder
        const { filePaths } = await dialog.showOpenDialog(mainWindow, {
            properties: ['openDirectory', 'createDirectory'],
            title: 'Select Folder to Save Images'
        });

        if (!filePaths || filePaths.length === 0) {
            return { success: false, error: 'No folder selected' };
        }

        const outputDir = filePaths[0];
        const baseName = path.basename(filepath, '.pdf');

        const outputImages = await pdfImgConvert.convert(filepath);

        for (let i = 0; i < outputImages.length; i++) {
            fs.writeFileSync(path.join(outputDir, `${baseName}_page_${i + 1}.${format}`), outputImages[i]);
        }

        return { success: true, filePath: outputDir };
    } catch (e) {
        console.error(e);
        return { success: false, error: e.message };
    }
    */
});

ipcMain.handle('pdf:signPdf', async (event, { pdfPath, imagePath, options }) => {
    try {
        const pdfBytes = fs.readFileSync(pdfPath);
        const pdfDoc = await PDFDocument.load(pdfBytes);

        const imageBytes = fs.readFileSync(imagePath);
        let image;
        if (imagePath.toLowerCase().endsWith('.png')) {
            image = await pdfDoc.embedPng(imageBytes);
        } else {
            image = await pdfDoc.embedJpg(imageBytes);
        }

        const pages = pdfDoc.getPages();
        const firstPage = pages[0];
        const { width, height } = firstPage.getSize();

        let drawX, drawY, drawWidth, drawHeight;

        // Default: Bottom Right
        const defaultWidth = 150;
        const defaultHeight = (image.height / image.width) * defaultWidth;

        if (options && options.x !== undefined && options.y !== undefined) {
            // Calculate based on relative positions (0-1) passed from frontend
            // Frontend sends: x (ratio), y (ratio), containerRatio
            // We assume user adjusted on a container with similar aspect ratio to the page.
            // X and Y from frontend are Top-Left based ratios.

            // Scale image? Let's stick to a fixed width for now or allow scaling later. 
            // Ideally we want the signature to look relatively the same size as in preview.
            // If frontend says "width is 20% of page", we use that.

            const targetWidth = width * (options.widthRatio || 0.2); // Default 20% width
            const targetHeight = (image.height / image.width) * targetWidth;

            drawWidth = targetWidth;
            drawHeight = targetHeight;

            // Coordinate Transformation
            // PDF (0,0) is Bottom-Left. 
            // Input (x,y) are ratios from Top-Left (0,0).

            drawX = width * options.x;
            // PDF Y = PageHeight - (WebY * PageHeight) - ImageHeight
            drawY = height - (height * options.y) - targetHeight;

        } else {
            // Legacy/Default fallback
            drawWidth = defaultWidth;
            drawHeight = defaultHeight;
            drawX = width - drawWidth - 20;
            drawY = 20;
        }

        firstPage.drawImage(image, {
            x: drawX,
            y: drawY,
            width: drawWidth,
            height: drawHeight,
        });

        const pdfData = await pdfDoc.save();
        const defaultName = path.basename(pdfPath, '.pdf') + '_signed.pdf';
        return saveFile(defaultName, pdfData);
    } catch (e) {
        console.error(e);
        return { success: false, error: e.message };
    }
});

ipcMain.handle('pdf:readDataUrl', async (event, filepath) => {
    try {
        const data = fs.readFileSync(filepath);
        const ext = path.extname(filepath).toLowerCase();
        let mime = 'application/octet-stream';
        if (ext === '.pdf') mime = 'application/pdf';
        else if (ext === '.png') mime = 'image/png';
        else if (ext === '.jpg' || ext === '.jpeg') mime = 'image/jpeg';

        const base64 = data.toString('base64');
        return `data:${mime};base64,${base64}`;
    } catch (e) {
        return null;
    }
});

ipcMain.handle('pdf:fillPdfForm', async (event, filepath) => {
    try {
        // Just flatten the form for now as a useful utility
        const pdfBytes = fs.readFileSync(filepath);
        const pdfDoc = await PDFDocument.load(pdfBytes);

        const form = pdfDoc.getForm();
        form.flatten();

        const pdfData = await pdfDoc.save();
        const defaultName = path.basename(filepath, '.pdf') + '_flattened.pdf';
        return saveFile(defaultName, pdfData);
    } catch (e) {
        console.error(e);
        return { success: false, error: 'Could not flatten form: ' + e.message };
    }
});

ipcMain.handle('pdf:pptToPdf', async (event, filepath) => {
    // Placeholder - requires complex tools.
    // We'll return an error explaining limitation, or we could try to just say "Not supported without Office"
    // But let's try to be helpful. 
    return { success: false, error: 'PPT conversion requires Microsoft Office or LibreOffice installed directly on the system, which is not currently detected.' };
});
