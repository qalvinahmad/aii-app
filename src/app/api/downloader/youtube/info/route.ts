
import { NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';

export async function POST(request: Request) {
    try {
        const { url } = await request.json();

        if (!url) {
            return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
        }

        const ytDlpPath = path.join(/*turbopackIgnore: true*/ process.cwd(), 'bin', 'yt-dlp');

        // Spawn yt-dlp to get JSON info
        const ytDlpProcess = spawn(ytDlpPath, [
            '--dump-json',
            '--no-warnings',
            '--no-playlist',
            '--cookies-from-browser', 'chrome',
            '--force-ipv4',
            url
        ]);

        let outputData = '';
        let errorData = '';

        ytDlpProcess.stdout.on('data', (data) => {
            outputData += data.toString();
        });

        ytDlpProcess.stderr.on('data', (data) => {
            errorData += data.toString();
        });

        const exitCode = await new Promise((resolve) => {
            ytDlpProcess.on('close', resolve);
        });

        if (exitCode !== 0) {
            throw new Error(errorData || 'Failed to fetch video info');
        }

        const info = JSON.parse(outputData);

        // Map formats to frontend expected structure
        const formats = info.formats.map((format: any) => {
            const hasVideo = format.vcodec && format.vcodec !== 'none';
            const hasAudio = format.acodec && format.acodec !== 'none';

            return {
                formatId: format.format_id,
                quality: (format.format_note || format.resolution || 'Unknown') + (!hasAudio && hasVideo ? ' (No Sound)' : ''),
                ext: format.ext,
                filesize: format.filesize || format.filesize_approx || 0,
                type: hasVideo ? 'video' : 'audio',
                hasAudio,
                hasVideo
            };
        });

        // Filter useful formats
        const relevantFormats = formats.filter((f: any) => f.hasAudio || f.hasVideo);

        // Sort: Video+Audio > Video Only > Audio Only
        relevantFormats.sort((a: any, b: any) => {
            if (a.hasVideo && b.hasVideo) {
                const resA = parseInt(a.quality) || 0;
                const resB = parseInt(b.quality) || 0;
                return resB - resA;
            }
            if (a.hasVideo && !b.hasVideo) return -1;
            if (!a.hasVideo && b.hasVideo) return 1;
            return 0;
        });

        // Deduping
        const uniqueFormats: typeof formats = [];
        const seen = new Set();

        for (const f of relevantFormats) {
            const key = `${f.quality}-${f.ext}`;
            if (!seen.has(key)) {
                uniqueFormats.push(f);
                seen.add(key);
            }
        }

        const response = {
            title: info.title,
            thumbnail: info.thumbnail,
            duration: info.duration,
            author: info.uploader,
            formats: uniqueFormats
        };

        return NextResponse.json(response);

    } catch (error: any) {
        console.error('Info Error:', error);
        return NextResponse.json({ error: error.message || 'Failed to get video info' }, { status: 500 });
    }
}
