/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // El build no depende de ESLint (igual corre tsc, que SI chequea tipos).
  eslint: { ignoreDuringBuilds: true },
  // Sin next/image por ahora (usamos <img> plano) -> no habilitamos el Image Optimizer.
  // Cuando se suban fotos a Supabase Storage y se use next/image, configurar images.remotePatterns aca.
};

export default nextConfig;
