#!/bin/bash
set -euo pipefail

RED='\e[0;31m'
GREEN='\e[0;32m'
YELLOW='\e[0;33m'
NC='\e[0m'

APP_SLUG="${APP_SLUG:-yassir-app}"
APP_DIR="${APP_DIR:-$HOME/${APP_SLUG}}"
CONTAINER_NAME="${CONTAINER_NAME:-${APP_SLUG//-/_}}"
IMAGE_NAME="${IMAGE_NAME:-sidjamyl/${APP_SLUG}-image:latest}"
HOST_PORT="${HOST_PORT:-3000}"
CONTAINER_PORT="${CONTAINER_PORT:-3000}"
ENV_FILE="${ENV_FILE:-$APP_DIR/.env}"
BACKUP_DIR="${BACKUP_DIR:-$APP_DIR/backups}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_FILE="${BACKUP_DIR}/backup_${APP_SLUG}_${TIMESTAMP}.sql"
DB_PORT="${DB_PORT:-3306}"
APP_URL="${APP_URL:-http://localhost:${HOST_PORT}}"
PRE_MIGRATION_SCRIPT="${PRE_MIGRATION_SCRIPT:-prisma/pre-migration.js}"
PRISMA_SCHEMA_PATH="${PRISMA_SCHEMA_PATH:-./prisma/schema.prisma}"

require_var() {
  local name="$1"
  if [ -z "${!name:-}" ]; then
    echo -e "${RED}Variable obligatoire manquante: ${name}${NC}"
    exit 1
  fi
}

require_var DB_HOST
require_var DB_USER
require_var DB_PASS
require_var DB_NAME

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}DEPLOIEMENT ${APP_SLUG}${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

echo -e "${YELLOW}[1/10] Pull de la nouvelle image...${NC}"
docker pull "${IMAGE_NAME}" || { echo -e "${RED}Erreur pull image${NC}"; exit 1; }
echo -e "${GREEN}Image recuperee${NC}"

echo -e "${YELLOW}[2/10] Backup de la base de donnees...${NC}"
mkdir -p "${BACKUP_DIR}"
echo -e "  Host: ${DB_HOST}:${DB_PORT} | DB: ${DB_NAME}"

docker run --rm --network host mysql:8 \
  mysqldump -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USER}" -p"${DB_PASS}" \
  --single-transaction --routines --triggers \
  "${DB_NAME}" > "${BACKUP_FILE}" 2>/dev/null

if [ -s "${BACKUP_FILE}" ]; then
  BACKUP_SIZE="$(du -h "${BACKUP_FILE}" | cut -f1)"
  echo -e "${GREEN}Backup sauvegarde: ${BACKUP_FILE} (${BACKUP_SIZE})${NC}"
else
  echo -e "${RED}Backup vide ou echoue${NC}"
  rm -f "${BACKUP_FILE}"
  exit 1
fi

echo -e "${YELLOW}[3/10] Arret de l'ancien conteneur...${NC}"
docker stop "${CONTAINER_NAME}" 2>/dev/null || true
docker rm "${CONTAINER_NAME}" 2>/dev/null || true
echo -e "${GREEN}Ancien conteneur nettoye${NC}"

echo -e "${YELLOW}[4/10] Lancement du nouveau conteneur...${NC}"
docker run -d \
  --name "${CONTAINER_NAME}" \
  -p "${HOST_PORT}:${CONTAINER_PORT}" \
  --env-file "${ENV_FILE}" \
  "${IMAGE_NAME}"

echo -e "${YELLOW}[5/10] Attente du demarrage (15s)...${NC}"
sleep 15

if ! docker ps | grep -q "${CONTAINER_NAME}"; then
  echo -e "${RED}Le conteneur n'a pas demarre. Logs:${NC}"
  docker logs "${CONTAINER_NAME}"
  exit 1
fi
echo -e "${GREEN}Conteneur demarre${NC}"

echo -e "${YELLOW}[6/10] Pre-migration des donnees...${NC}"
docker exec "${CONTAINER_NAME}" node "${PRE_MIGRATION_SCRIPT}" || {
  echo -e "${RED}Pre-migration echouee${NC}"
  echo -e "${RED}Restaurez le backup: ${BACKUP_FILE}${NC}"
  exit 1
}
echo -e "${GREEN}Pre-migration terminee${NC}"

echo -e "${YELLOW}[7/10] Synchronisation du schema Prisma...${NC}"
docker exec "${CONTAINER_NAME}" npx prisma db push --accept-data-loss --schema="${PRISMA_SCHEMA_PATH}" || {
  echo -e "${RED}Prisma db push a echoue${NC}"
  echo -e "${RED}Restaurez le backup: ${BACKUP_FILE}${NC}"
  exit 1
}
echo -e "${GREEN}Schema Prisma synchronise${NC}"

echo -e "${YELLOW}[8/10] Regeneration du client Prisma...${NC}"
docker exec "${CONTAINER_NAME}" npx prisma generate --schema="${PRISMA_SCHEMA_PATH}"
echo -e "${GREEN}Client Prisma regenere${NC}"

echo -e "${YELLOW}[9/10] Redemarrage du conteneur...${NC}"
docker restart "${CONTAINER_NAME}" >/dev/null
sleep 10

if docker ps | grep -q "${CONTAINER_NAME}"; then
  echo -e "${GREEN}Conteneur redemarre avec succes${NC}"
else
  echo -e "${RED}Echec apres redemarrage. Logs:${NC}"
  docker logs "${CONTAINER_NAME}"
  exit 1
fi

echo -e "${YELLOW}[10/10] Nettoyage des images inutilisees...${NC}"
docker image prune -f >/dev/null 2>&1
echo -e "${GREEN}Nettoyage termine${NC}"

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}DEPLOIEMENT REUSSI${NC}"
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}URL      : ${APP_URL}${NC}"
echo -e "${GREEN}Backup   : ${BACKUP_FILE}${NC}"
echo -e "${GREEN}Image    : ${IMAGE_NAME}${NC}"
echo ""
