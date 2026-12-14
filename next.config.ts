import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Genera una carpeta autosuficiente (.next/standalone) para llevarla tal cual
  // al servidor sin instalar dependencias allá.
  // En Vercel no se usa: allá el empaquetado lo hace la propia plataforma.
  output: process.env.VERCEL ? undefined : "standalone",
};

export default nextConfig;
