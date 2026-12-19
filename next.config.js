/** @type {import('next').NextConfig} */

const nextConfig = {
  basePath: process.env.NEXT_PUBLIC_BASE_PATH,
  assetPrefix: process.env.NEXT_PUBLIC_BASE_PATH,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'i.ibb.co',
      },
      {
        protocol: 'https',
        hostname: 'scontent.fotp8-1.fna.fbcdn.net',
      },
    ],
    // Make ENV
    unoptimized: true,
  },
  // The YouTube API routes run the bundled yt-dlp binary at runtime.
  outputFileTracingIncludes: {
    '/api/downloader/youtube/*': ['./bin/yt-dlp'],
  },
  turbopack: {
    root: process.cwd(),
  },
};

// module.exports = withTM(nextConfig);
module.exports = nextConfig;
