#!/usr/bin/env bash
# Prepara PRISMA fácil en el MISMO servidor donde ya corre PRISMA (ya tiene
# Node, PM2 y Caddy instalados). Se ejecuta una sola vez, con el usuario normal
# (ubuntu), que debe poder usar sudo:
#
#   bash setup-server.sh <dominio>     ej.: bash setup-server.sh facil.177-71-169-144.sslip.io
#
# No toca PRISMA: crea su propia carpeta (/var/www/prisma-facil), agrega UN
# bloque al Caddyfile (sin borrar el de PRISMA) y deja la plantilla de variables.
# Se puede volver a ejecutar sin romper nada.
set -euo pipefail

DOMINIO="${1:?uso: bash setup-server.sh <dominio>   (ej.: facil.177-71-169-144.sslip.io)}"
BASE="${FACIL_BASE:-/var/www/prisma-facil}"
PUERTO="${FACIL_PORT:-3001}"
USUARIO="$(id -un)"
SUDO=""
[ "$(id -u)" -ne 0 ] && SUDO="sudo"

command -v node >/dev/null 2>&1 || { echo "Falta Node: instala primero PRISMA con su setup-server.sh"; exit 1; }
command -v pm2 >/dev/null 2>&1 || { echo "Falta PM2: instala primero PRISMA con su setup-server.sh"; exit 1; }
command -v caddy >/dev/null 2>&1 || { echo "Falta Caddy: instala primero PRISMA con su setup-server.sh"; exit 1; }

echo "==> 1/3 Carpetas y variables"
$SUDO mkdir -p "$BASE/releases" "$BASE/shared"
$SUDO chown -R "$USUARIO:$USUARIO" "$BASE"

if [ ! -f "$BASE/shared/web.env" ]; then
  cat > "$BASE/shared/web.env" <<ENV
# Variables de PRISMA fácil en este servidor. Completa los valores y guarda.
# Este archivo NO está en GitHub y solo lo puede leer el usuario del servidor.
NODE_ENV=production
APP_URL=https://$DOMINIO

# Mismo Supabase que PRISMA (así las cuentas, cursos, libros y actividades son los mismos)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Dirección de PRISMA: a donde llevan los enlaces de comprar un libro, la membresía y el perfil
NEXT_PUBLIC_PRISMA_URL=https://177-71-169-144.sslip.io
ENV
  chmod 600 "$BASE/shared/web.env"
  echo "   Creé $BASE/shared/web.env: HAY QUE COMPLETARLO antes del primer despliegue."
else
  echo "   $BASE/shared/web.env ya existe: no lo toco."
fi

echo "==> 2/3 Publicación (Caddy): agrego el bloque de $DOMINIO sin tocar el de PRISMA"
if ! grep -q "^$DOMINIO " /etc/caddy/Caddyfile 2>/dev/null; then
  $SUDO tee -a /etc/caddy/Caddyfile >/dev/null <<CADDY

$DOMINIO {
	encode zstd gzip
	reverse_proxy 127.0.0.1:$PUERTO
}
CADDY
else
  echo "   El bloque de $DOMINIO ya estaba: no lo repito."
fi
$SUDO caddy validate --config /etc/caddy/Caddyfile >/dev/null
$SUDO systemctl reload caddy

echo "==> 3/3 Listo"
echo
echo "PRISMA fácil quedó preparado para $DOMINIO. Siguientes pasos:"
echo "  1) Completa las variables:  nano $BASE/shared/web.env"
echo "  2) Sube un cambio a la rama main del repositorio de PRISMA fácil: el despliegue corre solo."
echo "  3) En Supabase (Authentication → URL Configuration → Redirect URLs) agrega: https://$DOMINIO/**"
