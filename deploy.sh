#!/usr/bin/env bash
set -e

# ==============================================================================
# Script de Despliegue Seguro: MiniStack (Dev) vs AWS Real (Prod)
# Autor: Santiago Galán
# ==============================================================================

# Colores para la salida
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STAGE="${1:-dev}"

echo -e "${BLUE}======================================================${NC}"
echo -e "${BLUE}   🚀 Script de Despliegue INVOX Medical - Stage: ${YELLOW}${STAGE}${NC}"
echo -e "${BLUE}======================================================${NC}"

if [ "$STAGE" != "dev" ] && [ "$STAGE" != "prod" ]; then
  echo -e "${RED}Error: Stage no válido '${STAGE}'. Usa 'dev' (MiniStack) o 'prod' (AWS Real).${NC}"
  echo "Uso: ./deploy.sh [dev|prod]"
  exit 1
fi

# ------------------------------------------------------------------------------
# DESPLIEGUE EN DEV (MiniStack Local)
# ------------------------------------------------------------------------------
if [ "$STAGE" == "dev" ]; then
  echo -e "${YELLOW}[1/4] Verificando contenedor Docker de MiniStack...${NC}"
  docker compose up -d

  echo -e "${YELLOW}[2/4] Aíslando entorno (removiendo perfiles de AWS real)...${NC}"
  unset AWS_PROFILE
  unset AWS_SESSION_TOKEN

  echo -e "${YELLOW}[3/4] Compilando backend NestJS...${NC}"
  cd "$ROOT_DIR/backend"
  npm install
  npm run build

  echo -e "${YELLOW}[4/4] Desplegando en MiniStack vía Serverless Framework...${NC}"
  AWS_ENDPOINT_URL=http://localhost:4566 \
  AWS_ACCESS_KEY_ID=test \
  AWS_SECRET_ACCESS_KEY=test \
  AWS_REGION=us-east-1 \
  AWS_DEFAULT_REGION=us-east-1 \
  npx serverless deploy --stage dev

  echo -e "${GREEN}======================================================${NC}"
  echo -e "${GREEN} ✅ Despliegue en MiniStack (Dev) completado con éxito.${NC}"
  echo -e "${GREEN}======================================================${NC}"
  exit 0
fi

# ------------------------------------------------------------------------------
# DESPLIEGUE EN PROD (AWS Real)
# ------------------------------------------------------------------------------
if [ "$STAGE" == "prod" ]; then
  echo -e "${RED}⚠️  ATENCIÓN: Iniciando despliegue de infraestructura en AWS REAL (PROD).${NC}"

  echo -e "${YELLOW}[1/5] Limpiando AWS_ENDPOINT_URL local...${NC}"
  unset AWS_ENDPOINT_URL

  echo -e "${YELLOW}[2/5] Verificando credenciales de AWS...${NC}"
  if ! aws sts get-caller-identity > /dev/null 2>&1; then
    echo -e "${RED}Error: No se detectaron credenciales válidas de AWS. Ejecuta 'aws configure' o define tus variables de entorno de AWS.${NC}"
    exit 1
  fi

  IDENTITY=$(aws sts get-caller-identity --query "Arn" --output text)
  echo -e "${GREEN}Conectado correctamente a AWS como: ${IDENTITY}${NC}"

  echo -e "${YELLOW}[3/5] Compilando backend NestJS...${NC}"
  cd "$ROOT_DIR/backend"
  npm install
  npm run build

  echo -e "${YELLOW}[4/5] Desplegando Backend en AWS Real (stage: prod)...${NC}"
  npx serverless deploy --stage prod

  echo -e "${YELLOW}[5/5] Compilando Frontend Nuxt 3 para producción...${NC}"
  cd "$ROOT_DIR/frontend"
  npm install
  npm run build

  echo -e "${GREEN}======================================================${NC}"
  echo -e "${GREEN} 🎉 Despliegue en AWS Real (Prod) completado con éxito.${NC}"
  echo -e "${GREEN}======================================================${NC}"
  exit 0
fi
