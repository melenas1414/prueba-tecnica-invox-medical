# INVOX Medical: Nuxt 3 (Materialize 3) + NestJS (Serverless AWS Lambda) + Speechmatics AI + Cypress E2E

**Autor:** Santiago Galán  
**Email:** santiagogalan13@gmail.com  
**GitHub:** [github.com/melenas1414](https://github.com/melenas1414)  
**LinkedIn:** [linkedin.com/in/santiago-galan-tapias](https://linkedin.com/in/santiago-galan-tapias)  
**Plugin / Empresa:** OnlineExpansions ([onlineexpansions.com](https://onlineexpansions.com))  
**Licencia:** GPLv3  

---

## 📋 Descripción y Arquitectura General

Plataforma médica de autenticación, dictado en tiempo real y transcripción batch de archivos con **aislamiento 100% de datos por usuario** y **diseño unificado basado en Materialize / Material Design 3**:

- **Frontend (Nuxt 3 + TypeScript + Vanilla CSS / Materialize 3)**:
  - Rediseño integral basado en la habilidad de diseño Materialize (Material 3): componentes compartidos, tokens CSS unificados, selector de idioma estandarizado (`.option-select`) y elevaciones táctiles (`z-depth-1` a `z-depth-5`).
  - **Barra de Navegación Superior Unificada ([`AppNavbar.vue`](file:///Users/melenas1414/Desarrollo/prueba-tecnica-invox-medical/frontend/components/AppNavbar.vue))**: Presente en todas las páginas para usuarios autenticados, con logotipo, navegación activa, insignia interactiva de usuario y botón de **Cerrar Sesión** con estado de carga.
  - Autenticación directa contra **AWS Cognito** (User Pool & Identity Pool).
  - **Interceptación y Auto-Regeneración de Token (`fetchWithAuth`)**: Ante cualquier respuesta `401 Unauthorized` o `403 Forbidden`, la aplicación intenta regenerar automáticamente el `idToken` mediante `REFRESH_TOKEN_AUTH` en segundo plano sin interrumpir al usuario.
  - Reconocimiento de voz en tiempo real vía WebSocket seguro con Speechmatics (usando tokens efímeros JWT generados por el backend).
  - Subida directa a **AWS S3** sin pasar por los servidores backend mediante Presigned URLs de S3 (para reducir latencia y costes de cómputo).

- **Backend (NestJS sobre AWS Lambda con Serverless Framework)**:
  - Arquitectura serverless basada en **AWS Lambda** + **API Gateway** + **DynamoDB** + **S3**.
  - `CognitoAuthGuard`: Valida los JWTs de Cognito y extrae de forma segura el `userId` (`sub`) de cada usuario.
  - Generador de tokens efímeros de Speechmatics para streaming WebSocket seguro sin exponer API Keys en el cliente.
  - Sistema de transcripción de archivos pesado basado en **Lambda asíncrono (Fire-and-Forget)** para evitar el límite de timeout HTTP de 30 segundos.
  - Búsquedas e in-memory matching optimizados en DynamoDB para consultas y eliminaciones por partición de usuario.

- **Entorno Local**: Docker con [MiniStack](https://ministack.org/) simulando Cognito (`cognito-idp`), DynamoDB (`UsersTable` y `TranscriptionsTable`) y S3 (`UserStorageBucket`).

---

## 📁 Estructura del Monorepo

```text
.
├── package.json                  # Scripts unificados de test y predeploy del workspace
├── frontend/                     # Aplicación Nuxt 3 + TypeScript + Materialize 3
│   ├── components/
│   │   ├── AppNavbar.vue         # Navbar superior global con usuario y logout
│   │   └── AppFooter.vue         # Pie de página compartido con metadatos del autor
│   ├── layouts/
│   │   └── default.vue           # Layout global envuelto en AppNavbar y AppFooter
│   ├── utils/
│   │   ├── cognito.ts            # Cliente directo a AWS Cognito SDK v3 & Refresh Token
│   │   ├── fetchWithAuth.ts     # Interceptor HTTP autenticado con auto-refresh token
│   │   ├── cognito.spec.ts       # Test unitario de utilidades Cognito
│   │   └── fetchWithAuth.spec.ts # Test unitario del interceptor HTTP
│   ├── pages/
│   │   ├── index.vue             # Login, Registro y Hub Dashboard
│   │   ├── profile/edit.vue      # Formulario de Edición de Perfil en DynamoDB
│   │   └── modules/
│   │       ├── dictado.vue       # Dictado Médico en Tiempo Real (WebSocket)
│   │       ├── transcripcion.vue # Transcripción de Archivos Batch (Drag & Drop)
│   │       └── historial.vue     # Historial completo, filtros y descarga de audios de S3
│   ├── cypress/
│   │   ├── e2e/                  # Pruebas End-to-End en Cypress (01_auth, 02_navigation, 03_modules)
│   │   └── config.ts             # Configuración de Cypress
│   ├── test_runner.cjs           # Test runner nativo de Node.js para unit tests del frontend
│   └── package.json
├── backend/                      # API NestJS + TypeScript + Serverless AWS Lambda
│   ├── src/
│   │   ├── auth/                 # Guard Cognito JWT, Perfil del usuario
│   │   ├── dictation/            # Guardado de dictados en vivo y URLs firmadas de S3
│   │   ├── transcription/        # Jobs Batch, Webhook y polling de transcripciones
│   │   ├── speechmatics/         # Autenticación efímera con Speechmatics Realtime API
│   │   ├── aws/                  # Clientes AWS SDK v3 (DynamoDB, S3, Cognito)
│   │   ├── transcription-processor.ts   # Lambda asíncrono para Speechmatics Batch
│   │   ├── transcription-job-checker.ts # Lambda periódico de EventBridge
│   │   └── main.ts               # Handler principal Serverless Express
│   ├── test_runner.js            # Runner de 29 pruebas unitarias NestJS
│   ├── serverless.yml            # Infraestructura Serverless AWS
│   └── package.json
└── README.md
```

---

## 💻 Documentación de Vistas y Módulos Frontend

### 1. Autenticación y Perfil (`/` & `/profile/edit`)
- **Login / Registro**: Formulario Cognito User Pool.
- **Header Global Integrado**: Despliegue automático de la barra superior ([`AppNavbar.vue`](file:///Users/melenas1414/Desarrollo/prueba-tecnica-invox-medical/frontend/components/AppNavbar.vue)) al iniciar sesión.
- **Edición de Perfil (`/profile/edit`)**: Acceso directo al pulsar en el nombre/insignia del usuario en la barra superior. Consulta los datos frescos a `GET /profile/me` y los actualiza en DynamoDB.

### 2. Dictado Médico en Tiempo Real (`/modules/dictado`)
- **Conexión WebSocket Efímera**: Obtiene token JWT efímero (`GET /speechmatics/jwt`) para `wss://eu.rt.speechmatics.com/v2`.
- **Diarización por Hablantes**: Distingue entre **Médico** y **Paciente**.
- **Guardado en 3 Pasos**: Inserta metadatos en DynamoDB, solicita Presigned URL y sube el audio directamente a S3.

### 3. Transcripción de Archivos Batch (`/modules/transcripcion`)
- **Drag & Drop**: Permite subir archivos MP3, WAV, M4A, OGG, MP4, WEBM (máx 20 MB).
- **Procesamiento Asíncrono**: Desacoplado vía Lambda fire-and-forget.

### 4. Historial de Sesiones (`/modules/historial`)
- **Tabla de Registros**: Muestra sesiones de dictado y transcripciones de archivos con estado en tiempo real.
- **Acciones**: Permite copiar texto, descargar audio original de S3 mediante URLs firmadas y eliminar registros individuales o limpiar todo el historial.

---

## 🧪 Pruebas Unitarias y E2E (Cypress)

El proyecto cuenta con cobertura total dividida en tres capas de pruebas:

### 1. Pruebas Unitarias del Backend (29 Tests Pasando)
Cubren todos los módulos NestJS, controladores, servicios, guards JWT de Cognito y handlers Lambda:
```bash
cd backend
npm run test
```

### 2. Pruebas Unitarias del Frontend (10 Tests Pasando)
Validan la inicialización de clientes SDK de Cognito, flujos de `cognitoSignIn`, `cognitoRefreshToken` e interceptor HTTP `fetchWithAuth`:
```bash
cd frontend
npm run test
```

### 3. Pruebas End-to-End (E2E) con Cypress (8 Tests Pasando)
Validan los flujos de interfaz de usuario, navegación entre módulos, autenticación y persistencia con `cy.intercept()` nativo:
```bash
cd frontend

# Ejecutar Cypress en consola (headless)
npx cypress run

# O abrir el panel visual interactivo de Cypress
npx cypress open
```

---

## 🚀 Despliegue Seguro con Pre-Deployment Hook

Para garantizar que ningún código con fallos sea desplegado a producción, el script de despliegue ejecuta automáticamente **todas las pruebas unitarias y E2E antes de autorizar el despliegue a AWS**:

```bash
# Ejecutar toda la batería de pruebas (Backend + Frontend + Cypress E2E)
npm run test:all

# Despliegue seguro a AWS (Ejecutará predeploy automáticamente)
npm run deploy
```

Si cualquiera de las 47 pruebas integradas falla, el despliegue a AWS con Serverless Framework se aborta automáticamente.

---

## ⚙️ Variables de Entorno

### Backend (`backend/.env`)
```env
AWS_ENDPOINT_URL=http://localhost:4566
AWS_REGION=us-east-1
COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
USERS_TABLE_NAME=nestjs-serverless-backend-users-dev
TRANSCRIPTIONS_TABLE_NAME=nestjs-serverless-backend-transcriptions-dev
USER_STORAGE_BUCKET_NAME=nestjs-serverless-backend-user-storage-dev
SPEECHMATICS_API_KEY=tu_clave_speechmatics_aqui
```

### Frontend (`frontend/.env`)
```env
VITE_API_BASE_URL=http://localhost:3333/dev
VITE_AWS_ENDPOINT_URL=http://localhost:4566
VITE_COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
VITE_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
VITE_COGNITO_IDENTITY_POOL_ID=us-east-1:xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```
