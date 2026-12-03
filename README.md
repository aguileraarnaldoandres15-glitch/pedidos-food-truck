# Pedidos Food Truck

Aplicación web full-stack para gestionar los pedidos de un food truck. Permite:

- **Crear pedidos** con uno o varios ítems. El `total` se calcula siempre en el backend e ignora cualquier total que envíe el cliente.
- **Avanzar el estado** de cada pedido en orden estricto: `recibido` → `en preparación` → `listo` → `entregado`. No se puede saltear ni retroceder un estado, ni avanzar un pedido ya entregado.
- **Listar los pedidos pendientes** en orden de llegada y **ver el historial completo**, del más reciente al más antiguo.
- **Mostrar errores claros y en español**, tanto de validación del formulario como de la API.

Las historias de usuario (`FOOD-01` a `FOOD-05`) y sus criterios de aceptación están en el tablero de Trello **Pedidos Food Truck**.

## Producción

| Servicio | URL |
| --- | --- |
| Frontend (Vercel) | https://pedidos-food-truck-web.vercel.app |
| Backend / API (Vercel) | https://pedidos-food-truck-app.vercel.app/api |
| Health check | https://pedidos-food-truck-app.vercel.app/api/health |
| Base de datos | MongoDB Atlas: base aislada `pedidos-food-truck`, con un usuario dedicado con rol `readWrite` solo sobre esa base |

El health check responde `200` aunque la base no esté disponible e informa el estado de la conexión:

```json
{ "data": { "status": "ok", "db": "connected" } }
```

## Stack tecnológico

| Capa | Tecnologías |
| --- | --- |
| Frontend | React 19 + Vite 8, CSS plano |
| Backend | Node.js (≥ 22.12) + Express 5 + Mongoose 9 |
| Base de datos | MongoDB (local para desarrollo y E2E, Atlas en producción) |
| Tests | Vitest + Supertest + `mongodb-memory-server` (backend), Vitest + Testing Library + jsdom (frontend), Playwright (E2E) |
| Deploy | Vercel (dos proyectos separados: `backend/` y `frontend/`) |

Todo el código está en JavaScript con ESM (`import`/`export`), sin TypeScript.

## Arquitectura del monorepo

```
pedidos-food-truck/
├── backend/          API REST (Express + Mongoose)
│   ├── src/
│   │   ├── app.js            App Express; punto de entrada en Vercel
│   │   ├── server.js         Arranque local (excluido en Vercel con .vercelignore)
│   │   ├── config/           Variables de entorno y conexión reutilizable a MongoDB
│   │   ├── routes/           Rutas /api/health y /api/pedidos
│   │   ├── controllers/      Traducen request ↔ response
│   │   ├── services/         Lógica de negocio (total, transiciones de estado)
│   │   ├── models/           Modelo Pedido
│   │   ├── middlewares/      Conexión a la base, 404 y manejo uniforme de errores
│   │   └── utils/            Validaciones, cálculo de total y máquina de estados
│   └── test/                 Base en memoria para los tests de integración
├── frontend/         Interfaz React + Vite
│   └── src/
│       ├── services/api.js   Única puerta de salida HTTP (usa VITE_API_URL)
│       ├── hooks/            useOrders: estado y acciones de pedidos
│       ├── pages/            OrdersPage: vistas Pendientes / Todos
│       ├── components/       OrderForm, OrderList, OrderCard, FieldError
│       └── utils/            Validación del formulario, formato y estados
├── e2e/              Tests end-to-end con Playwright (frontend + backend + MongoDB reales)
└── docs/             Contrato de la API, plan de pruebas, historial de prompts y reflexión
```

Cada app tiene su propio `package.json` y su `.env.example`. La raíz solo contiene Playwright y el script `test:all`.

El contrato completo de la API (endpoints, formato `{ data }` / `{ error: { code, message } }` y códigos de error) está en [docs/api.md](docs/api.md).

## Cómo correrlo en local

### Requisitos

- Node.js **22.12 o superior**.
- MongoDB escuchando en `localhost:27017`, o una URI de Atlas propia.

### 1. Instalar dependencias

```bash
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
npm install                          # Playwright y driver de MongoDB para los E2E
npx playwright install chromium      # Navegador para los E2E (solo la primera vez)
```

### 2. Configurar variables de entorno

Copiá los ejemplos y completá tus valores. Los `.env` reales no se versionan.

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Con los valores de ejemplo, el backend usa `mongodb://localhost:27017/pedidos-food-truck` y el frontend apunta a `http://localhost:3000/api`.

### 3. Levantar backend y frontend

En dos terminales:

```bash
cd backend
npm run dev        # API en http://localhost:3000/api
```

```bash
cd frontend
npm run dev        # Interfaz en http://localhost:5173
```

Para verificar la API: `http://localhost:3000/api/health` debería responder `db: "connected"`.

## Pruebas

| Suite | Comando | Tests |
| --- | --- | --- |
| Backend (unitarios + integración con MongoDB en memoria) | `cd backend && npm test` | 146 |
| Frontend (componentes, hook, página y utilidades) | `cd frontend && npm test` | 63 |
| End-to-end (Playwright + Chromium) | `npm run test:e2e` (desde la raíz) | 5 |
| **Todas en secuencia** | `npm run test:all` (desde la raíz) | **214** |

Estado actual: **214/214 tests en verde** con `npm run test:all`.

Notas:

- Los tests del backend no necesitan MongoDB instalado: usan `mongodb-memory-server`. La primera ejecución descarga el binario de `mongod` y puede tardar.
- Los E2E necesitan MongoDB real. Playwright levanta su propio backend (puerto `3001`) y frontend (puerto `5174`), y nunca reutiliza los servidores de desarrollo.
- Los E2E usan una base aparte, `pedidos-food-truck-e2e`, que vacían antes de cada test. Se puede cambiar con `E2E_MONGODB_URI`, pero el nombre de la base debe terminar en `-e2e`. Si no, los tests se cancelan para no borrar otra base.
- El plan de pruebas con los casos por historia está en [docs/test-plan.md](docs/test-plan.md).

## Variables de entorno

Solo nombres y formato de ejemplo. Los valores reales se cargan en el `.env` local (no versionado) o en **Settings → Environment Variables** de cada proyecto de Vercel.

### Backend (`backend/.env` / proyecto Vercel del backend)

| Variable | Obligatoria | Local (ejemplo) | Vercel (formato) |
| --- | --- | --- | --- |
| `PORT` | No (por defecto `3000`) | `3000` | No se usa |
| `MONGODB_URI` | Sí en producción | `mongodb://localhost:27017/pedidos-food-truck` | `mongodb+srv://<usuario>:<contraseña>@<cluster>.<id>.mongodb.net/pedidos-food-truck?retryWrites=true&w=majority` |
| `CORS_ORIGIN` | Sí en producción | `http://localhost:5173` | `https://<frontend>.vercel.app` (uno o varios orígenes separados por coma, sin barra final) |

- En producción (`NODE_ENV=production` o en Vercel, que define `VERCEL=1`) la API no arranca si falta `MONGODB_URI` o `CORS_ORIGIN`. El error nombra solo la variable que falta, nunca su valor.
- Si la contraseña de Atlas tiene caracteres especiales (`@`, `:`, `/`, `?`, `#`, `%`), hay que codificarlos en formato URL dentro de la URI.

### Frontend (`frontend/.env` / proyecto Vercel del frontend)

| Variable | Obligatoria | Local (ejemplo) | Vercel (formato) |
| --- | --- | --- | --- |
| `VITE_API_URL` | Sí | `http://localhost:3000/api` | `https://<backend>.vercel.app/api` (dominio de producción, sin barra final) |

- Vite incluye esta variable en el código que se compila, así que es pública: nunca debe contener secretos.
- Se lee al compilar. Si cambia, hay que volver a desplegar el frontend.

### Solo para E2E (opcional)

| Variable | Dónde se define | Por defecto |
| --- | --- | --- |
| `E2E_MONGODB_URI` | En la terminal, al correr `npm run test:e2e` o `npm run test:all` | `mongodb://127.0.0.1:27017/pedidos-food-truck-e2e` |

## Deploy en Vercel

Son dos proyectos de Vercel conectados al mismo repositorio, cada uno con su **Root Directory**:

- **Backend** (`backend/`): Vercel detecta la app Express en `src/app.js`. `src/server.js` queda excluido con `backend/.vercelignore`. La conexión a MongoDB se abre en el primer request de cada instancia y se reutiliza en los siguientes.
- **Frontend** (`frontend/`): preset Vite (`npm run build`, salida `dist/`), con `VITE_API_URL` apuntando al dominio de producción del backend.

## Documentación

- [docs/api.md](docs/api.md): contrato real de la API.
- [docs/test-plan.md](docs/test-plan.md): plan de pruebas por historia.
- [docs/prompts.md](docs/prompts.md): historial de prompts del desarrollo asistido con Claude Code.
- [docs/reflexion.md](docs/reflexion.md): reflexión técnica sobre el proceso.
