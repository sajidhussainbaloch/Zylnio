/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    '@zylnio/api',
    '@zylnio/ai',
    '@zylnio/config',
    '@zylnio/database',
    '@zylnio/types',
    '@zylnio/ui',
  ],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'i.ytimg.com' },
      { protocol: 'https', hostname: 'yt3.ggpht.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'avatars.githubusercontent.com' },
    ],
  },
};

module.exports = nextConfig;
