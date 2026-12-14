// Configuración de PM2 para PRISMA fácil: mantiene la app corriendo y la
// reinicia si se cae o se pasa de memoria. Las variables secretas se leen de
// shared/web.env. Corre en su propio puerto (3001), aparte de PRISMA (3000).
const base = process.env.FACIL_BASE || "/var/www/prisma-facil";

module.exports = {
  apps: [
    {
      name: "prisma-facil",
      cwd: `${base}/current`,
      script: "server.js",
      interpreter_args: `--env-file=${base}/shared/web.env`,
      env: {
        NODE_ENV: "production",
        PORT: process.env.FACIL_PORT || "3001",
        HOSTNAME: "127.0.0.1", // solo Caddy (en el mismo servidor) puede llegar a la app
      },
      max_memory_restart: "500M",
      kill_timeout: 8000,
    },
  ],
};
