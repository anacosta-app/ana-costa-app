/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'eydmcdvfncjugjounbwc.supabase.co',
      },
    ],
  },
}

module.exports = nextConfig
