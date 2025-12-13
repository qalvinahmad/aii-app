
const ytdl = require('@distube/ytdl-core');
const https = require('https');
const url = 'https://www.youtube.com/watch?v=CZn6OYXeew4';

async function checkUrl(videoUrl) {
    return new Promise((resolve) => {
        const req = https.request(videoUrl, { method: 'HEAD' }, (res) => {
            resolve(res.statusCode);
        });
        req.on('error', () => resolve(500));
        req.end();
    });
}

async function test(name, options) {
    console.log(`Testing config: ${name}...`);
    try {
        const info = await ytdl.getInfo(url, options);
        // Try to find a video format
        const format = info.formats.find(f => f.hasVideo);
        if (!format) {
            console.log(`[SKIP] ${name}: No format found`);
            return;
        }

        const status = await checkUrl(format.url);
        if (status === 200) {
            console.log(`[SUCCESS] ${name}: URL Status ${status}`);
        } else {
            console.log(`[FAIL] ${name}: URL Status ${status}`);
        }

    } catch (e) {
        console.log(`[FAIL] ${name}: ${e.message}`);
    }
}

async function run() {
    // TV_EMBEDDED
    await test('TV_EMBEDDED', {
        agent: ytdl.createAgent(),
        client: { name: 'TV_EMBEDDED' }
    });

    // ANDROID
    await test('ANDROID', {
        agent: ytdl.createAgent(),
        client: { name: 'ANDROID' }
    });
}

run();
