/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // IP del PC para abrir la app desde otros equipos en pnpm dev (cambiarla si cambia la IP)
  allowedDevOrigins: ['172.16.50.87'],
}

export default nextConfig
