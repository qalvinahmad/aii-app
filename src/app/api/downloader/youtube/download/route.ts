
import { NextResponse } from 'next/server';
import { spawn, execSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import os from 'os';

// Find ffmpeg in system - try multiple locations
function findFfmpeg(): string | null {
    const possiblePaths = [
        '/opt/homebrew/bin/ffmpeg', // macOS ARM (Homebrew)
        '/usr/local/bin/ffmpeg',    // macOS Intel / Linux
        '/usr/bin/ffmpeg',          // Linux system
    ];

    for (const p of possiblePaths) {
        if (fs.existsSync(/*turbopackIgnore: true*/ p)) {
            return p;
        }
    }

    // Try to find via 'which' command
    try {
        const result = execSync('which ffmpeg', { encoding: 'utf8' }).trim();
        if (result && fs.existsSync(/*turbopackIgnore: true*/ result)) {
            return result;
        }
    } catch (e) {
        // which command failed
    }

    return null;
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const url = searchParams.get('url');
    const itag = searchParams.get('itag');
    const title = searchParams.get('title') || 'video';

    if (!url) {
        return NextResponse.json({ error: 'Missing URL parameter' }, { status: 400 });
    }

    // Find ffmpeg
    const ffmpegLocation = findFfmpeg();
    if (!ffmpegLocation) {
        return NextResponse.json({
            error: 'ffmpeg not found on system. Please install ffmpeg.',
            hint: 'Run: brew install ffmpeg (on macOS) or apt install ffmpeg (on Linux)'
        }, { status: 500 });
    }

    console.log('[YouTube Download] Using ffmpeg at:', ffmpegLocation);

    const tempDir = os.tmpdir();
    const uniqueId = Math.random().toString(36).substr(2, 9);
    const tempFilePath = path.join(tempDir, `download-${uniqueId}.%(ext)s`);
    const ytDlpPath = path.join(/*turbopackIgnore: true*/ process.cwd(), 'bin', 'yt-dlp');

    try {
        const headers = new Headers();
        const safeTitle = title.replace(/[^a-z0-9\s\-_]/gi, '_').trim() || 'video';

        // ALWAYS download best video + best audio and merge them
        // This ensures every download has both video AND audio
        let formatString: string;

        if (itag && itag !== 'best') {
            // User selected a specific format - but we still want audio
            // So we request: selectedFormat + bestaudio, with fallback to best
            formatString = `${itag}+bestaudio/bestvideo+bestaudio/best`;
        } else {
            // Default: best video + best audio merged
            formatString = 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio/best';
        }

        const args = [
            '-f', formatString,
            '-o', tempFilePath,
            '--no-playlist',
            '--no-warnings',
            '--merge-output-format', 'mp4', // Always merge to mp4 for compatibility
            '--cookies-from-browser', 'chrome',
            '--force-ipv4',
        ];

        // Specify ffmpeg location for merging (CRITICAL for audio merge)
        args.push('--ffmpeg-location', ffmpegLocation);

        // Add the URL at the end
        args.push(url);

        console.log(`[YouTube Download] Starting download with yt-dlp`);
        console.log(`[YouTube Download] Format: ${formatString}`);
        console.log(`[YouTube Download] Output: ${tempFilePath}`);

        const ytDlpProcess = spawn(ytDlpPath, args);

        let errorData = '';
        let outputData = '';

        ytDlpProcess.stderr.on('data', (data) => {
            const str = data.toString();
            errorData += str;
            console.log('[yt-dlp stderr]', str);
        });

        ytDlpProcess.stdout.on('data', (data) => {
            const str = data.toString();
            outputData += str;
            console.log('[yt-dlp stdout]', str);
        });

        const exitCode = await new Promise((resolve) => {
            ytDlpProcess.on('close', resolve);
        });

        if (exitCode !== 0) {
            console.error('[YouTube Download] yt-dlp failed with exit code:', exitCode);
            throw new Error(`Download failed: ${errorData || outputData}`);
        }

        // Find the actual output file
        // yt-dlp replaces %(ext)s with the actual extension
        let finalFilePath = '';

        // Method 1: Parse from stdout for merged file
        const mergeMatch = outputData.match(/Merging formats into "(.+?)"/);
        if (mergeMatch && mergeMatch[1] && fs.existsSync(/*turbopackIgnore: true*/ mergeMatch[1])) {
            finalFilePath = mergeMatch[1];
            console.log('[YouTube Download] Found merged file:', finalFilePath);
        }

        // Method 2: Check for already existed or destination
        if (!finalFilePath) {
            const destMatch = outputData.match(/\[download\] Destination: (.+)/);
            if (destMatch && destMatch[1]) {
                const destPath = destMatch[1].trim();
                if (fs.existsSync(/*turbopackIgnore: true*/ destPath)) {
                    finalFilePath = destPath;
                    console.log('[YouTube Download] Found destination file:', finalFilePath);
                }
            }
        }

        // Method 3: Already downloaded check
        if (!finalFilePath) {
            const alreadyMatch = outputData.match(/\[download\] (.+?) has already been downloaded/);
            if (alreadyMatch && alreadyMatch[1] && fs.existsSync(/*turbopackIgnore: true*/ alreadyMatch[1])) {
                finalFilePath = alreadyMatch[1];
                console.log('[YouTube Download] Found already downloaded file:', finalFilePath);
            }
        }

        // Method 4: Search temp directory for our file
        if (!finalFilePath) {
            const files = fs.readdirSync(/*turbopackIgnore: true*/ tempDir);
            const match = files.find(f => f.startsWith(`download-${uniqueId}`));
            if (match) {
                finalFilePath = path.join(tempDir, match);
                console.log('[YouTube Download] Found file by prefix:', finalFilePath);
            }
        }

        if (!finalFilePath || !fs.existsSync(/*turbopackIgnore: true*/ finalFilePath)) {
            console.error('[YouTube Download] Could not find output file');
            console.error('[YouTube Download] stdout:', outputData);
            console.error('[YouTube Download] stderr:', errorData);
            throw new Error('Output file not found after download. Check server logs.');
        }

        // Get file info
        const stats = fs.statSync(/*turbopackIgnore: true*/ finalFilePath);
        const finalExt = path.extname(finalFilePath).replace('.', '') || 'mp4';
        const filenameForBrowser = `${safeTitle}.${finalExt}`;

        console.log(`[YouTube Download] Serving file: ${finalFilePath} (${stats.size} bytes)`);

        headers.set('Content-Disposition', `attachment; filename="${filenameForBrowser}"`);
        headers.set('Content-Type', finalExt === 'webm' ? 'video/webm' : 'video/mp4');
        headers.set('Content-Length', stats.size.toString());

        const fileStream = fs.createReadStream(/*turbopackIgnore: true*/ finalFilePath);

        // Cleanup after stream ends
        fileStream.on('close', () => {
            try {
                if (fs.existsSync(/*turbopackIgnore: true*/ finalFilePath)) {
                    fs.unlinkSync(/*turbopackIgnore: true*/ finalFilePath);
                    console.log('[YouTube Download] Cleaned up temp file');
                }
            } catch (e) {
                console.error('[YouTube Download] Cleanup error:', e);
            }
        });

        return new Response(fileStream as any, { headers });

    } catch (error: any) {
        console.error('[YouTube Download] Error:', error);

        // Cleanup any temp files
        const files = fs.readdirSync(/*turbopackIgnore: true*/ tempDir);
        files.filter(f => f.startsWith(`download-${uniqueId}`)).forEach(f => {
            try { fs.unlinkSync(/*turbopackIgnore: true*/ path.join(tempDir, f)); } catch (e) { }
        });

        return NextResponse.json({
            error: error.message || 'Download failed',
            hint: 'Make sure ffmpeg is available and yt-dlp is up to date.'
        }, { status: 500 });
    }
}
