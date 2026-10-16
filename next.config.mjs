/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Direcciones IP desde las que otras personas pueden abrir la app en modo desarrollo (pnpm dev).
  // Sin esto, Next bloquea los archivos JavaScript y los botones no funcionan.
  // Si cambia la IP de tu PC (ipconfig), actualízala aquí y reinicia el servidor.
  allowedDevOrigins: ['172.16.50.87'],
}

export default nextConfig
