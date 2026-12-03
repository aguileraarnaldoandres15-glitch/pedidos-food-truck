# Historial de prompts:

Prompt 1 para el Historial:
## Prompt 1 · Inicialización del esqueleto MERN
**Herramienta:** Claude Code (VS Code)  
**Rama:** `chore/setup-mern`

**Prompt utilizado:**
> Necesito inicializar el esqueleto base del proyecto Pedidos Food Truck (stack MERN en JavaScript con ESM) respetando los tres CLAUDE.md. [...] Primero explicame qué entendiste y mostrame el plan completo de archivos y dependencias. Esperá mi aprobación antes de crear nada.

**Plan revisado y ajustes aplicados antes de aprobar:**
- Postergué `mongodb-memory-server` para la etapa de historias del backend (`FOOD-01`).
- Mantuve `middlewares/` vacío para implementar `error.middleware.js` recién en `FOOD-05`.
- Aprobé `@testing-library/jest-dom` y sumé `@testing-library/user-event` para los tests de componentes.
- Dejé `docs/api.md` para generarlo al cerrar el backend a partir del código y los tests reales.
- Pedí explícitamente que `db.js` capture errores sin cerrar el proceso si falta `MONGODB_URI`, para que `GET /api/health` informe `db: "disconnected"`.
- Aprobé luego `@testing-library/dom` (peer dependency necesaria) antes de correr `npm install`.


Prompts 2 Pata el Historial: 
## Prompt 2 · Plan de pruebas del backlog y tests unitarios
**Herramienta:** Claude Code (VS Code) usando la skill `generar-tests` y MCP de Trello  
**Rama:** `chore/test-plan`

**Prompt utilizado:**
> Usá la skill `generar-tests` para crear el plan de pruebas completo del proyecto Pedidos Food Truck a partir de las 5 historias (`FOOD-01` a `FOOD-05`) del tablero de Trello **Pedidos Food Truck**. [...] Primero mostrame la tabla de casos de prueba y el listado de archivos que vas a crear. Esperá mi aprobación antes de escribir nada.

**Plan revisado y ajustes aplicados antes de aprobar:**
- Aprobé el contrato propuesto por Claude (`POST /api/pedidos`, `GET /api/pedidos/pendientes`, `GET /api/pedidos`, `PATCH /api/pedidos/:id/estado` con `{ estado }` en el body para poder probar intentos de saltear o retroceder).
- Definí el orden de `GET /api/pedidos` (`FOOD-04`) por fecha descendente (más reciente primero) y lo sumé a la tabla y a los `it.todo`.
- Pedí agregar casos borde con `null`, `undefined` y valores que no sean objeto en `validateOrder` y `validateOrderForm` para asegurar que nunca lancen excepciones.
- Aprobé crear `backend/src/utils/` y documentar la carpeta en `backend/CLAUDE.md`.

 	Commitie y volví a la rama main, estableci el comando “git checkout -b chore/test-plan” e inicie un nuevo chat con Claude para no mezclar las ventanas de contexto. 


Prompts 3 Para el Historial:

## Prompt 3 · Backend de FOOD-01 (POST /api/pedidos) y base en memoria
**Herramienta:** Claude Code (VS Code) + subagente `revisor` + MCP de Trello  
**Rama:** `feature/FOOD-01-crear-pedido`

**Prompt utilizado:**
> Implementar el backend de la historia `FOOD-01` (crear un pedido vía `POST /api/pedidos`) junto con el entorno de base de datos aislada en memoria para los tests de integración, siguiendo `CLAUDE.md`, `backend/CLAUDE.md` y `docs/test-plan.md`. [...] Primero explicame qué entendiste, mostrame el plan detallado de archivos a crear/modificar y pedime aprobación antes de instalar `mongodb-memory-server` o escribir código.

**Decisiones y revisión con subagente `revisor`:**
- Aprobé instalar `mongodb-memory-server` (`devDependency`) con helper en `backend/test/memoryDb.js` (con `launchTimeout` en 60 s por la primera ejecución de `mongod` en Windows).
- Aprobé unir errores de validación en `error.message` con `". "` y dejar el fallback `500` mínimo en `error.middleware.js`.
- Tras pasar el subagente `revisor`, apliqué mejoras menores: mensajes de Mongoose en español, chequeo `res.headersSent`, `it.each` para casos inválidos de cantidad/precio y actualización de `docs/test-plan.md` y `backend/CLAUDE.md`.
- La tarjeta `FOOD-01` queda en **En curso** hasta completar su CA5 en el frontend.
 
Commiteá y mergee a main:
feat: implementar backend de FOOD-01 crear pedido.

git checkout main
git merge feature/FOOD-01-crear-pedido
git push origin main
Prompts 4 Para el Historial:
## Prompt 4 · Backend de FOOD-02 (GET /api/pedidos/pendientes)
**Herramienta:** Claude Code (VS Code) + subagente `revisor` + MCP de Trello  
**Rama:** `feature/FOOD-02-listar-pendientes`

**Prompt utilizado:**
> Implementar el backend de la historia `FOOD-02` (listar pedidos pendientes en orden de llegada vía `GET /api/pedidos/pendientes`), siguiendo `CLAUDE.md`, `backend/CLAUDE.md` y `docs/test-plan.md`. [...] Primero explicame qué entendiste y mostrame el plan detallado de archivos a modificar. Esperá mi aprobación antes de escribir código.

**Decisiones y revisión con subagente `revisor`:**
- Aprobé filtrar los no entregados usando `FINAL_STATUS` y ordenar con `.sort({ fecha: 1, _id: 1 })` para desempatar pedidos con la misma marca temporal.
- Dejé `docs/api.md` para generarlo al cerrar todo el backend y mantuve los casos exactos de `docs/test-plan.md` sin tests extra fuera del plan.
- Tras pasar el subagente `revisor`, exporté `FINAL_STATUS` desde `utils/orderStatus.js`, moví los helpers al inicio de `orders.routes.test.js` y reemplacé el `total` hardcodeado del helper por `calculateTotal`.
- La tarjeta `FOOD-02` queda en **En curso** hasta completar CA4 y CA5 en el frontend.

Commitee y mergeá a main:
feat: implementar backend de FOOD-02 listar pedidos pendientes

git checkout main
git merge feature/FOOD-02-listar-pendientes
git push origin main

Prompts 5 Para el Historial:
## Prompt 5 · Backend de FOOD-03 (PATCH /api/pedidos/:id/estado)
**Herramienta:** Claude Code (VS Code) + subagente `revisor` + MCP de Trello  
**Rama:** `feature/FOOD-03-avanzar-estado`

**Prompt utilizado:**
> Implementar el backend de la historia `FOOD-03` (avanzar el estado de un pedido vía `PATCH /api/pedidos/:id/estado`), siguiendo `CLAUDE.md`, `backend/CLAUDE.md` y `docs/test-plan.md`. [...] Primero explicame qué entendiste y mostrame el plan detallado de archivos a modificar. Esperá mi aprobación antes de escribir código.

**Decisiones y revisión con subagente `revisor`:**
- Aprobé validar `:id` con `mongoose.isObjectIdOrHexString`, validar el body antes de consultar MongoDB y usar `findOneAndUpdate` filtrando por el estado actual con `$set` exclusivo sobre `estado` (evitando modificar `total` o `cliente` y previniendo dobles avances simultáneos).
- Aprobé devolver `400 INVALID_TRANSITION` tanto para estados desconocidos como para pedidos ya `entregado`, reutilizando directamente `validateTransition`.
- Tras pasar el subagente `revisor`, sumé `trim()` sobre `estado` (devolviendo `400 VALIDATION_ERROR` si queda vacío), separé los casos de body inválido con `it.each` junto al chequeo de orden de validación y corregí el conteo en `docs/test-plan.md`.
- La tarjeta `FOOD-03` queda en **En curso** hasta completar el CA5 en el frontend.

Commitee y mergeá a main:
feat: implementar backend de FOOD-03 avanzar estado de pedido
git checkout main
git merge feature/FOOD-03-avanzar-estado
git push origin main

Prompts 6 Para el Historial:
## Prompt 6 · Backend de FOOD-04 (GET /api/pedidos)
**Herramienta:** Claude Code (VS Code) + subagente `revisor` + MCP de Trello  
**Rama:** `feature/FOOD-04-listar-todos`

**Prompt utilizado:**
> Implementar el backend de la historia `FOOD-04` (listar todos los pedidos del historial vía `GET /api/pedidos`), siguiendo `CLAUDE.md`, `backend/CLAUDE.md` y `docs/test-plan.md`. [...] Primero explicame qué entendiste y mostrame el plan detallado de archivos a modificar. Esperá mi aprobación antes de escribir código.

**Decisiones y revisión con subagente `revisor`:**
- Aprobé implementar `listOrders()` sin filtro de estado, ordenando con `.sort({ fecha: -1, _id: -1 }).lean()` en simetría con `listPendingOrders()`.
- El subagente `revisor` no encontró bloqueantes y solo marcó mejoras opcionales/estilo (test de desempate por `_id` y `expect.arrayContaining`), que decidí no aplicar para mantener el alcance exacto de `docs/test-plan.md`.
- La tarjeta `FOOD-04` queda en **En curso** hasta completar CA2 a CA4 en el frontend.

Commitee y mergeá a main:
feat: implementar backend de FOOD-04 listar todos los pedidos
git checkout main
git merge feature/FOOD-04-listar-todos
git push origin main

Prompts 7 Para la Historia:
## Prompt 7 · Backend de FOOD-05 (manejo uniforme de errores y 404 global)
**Herramienta:** Claude Code (VS Code) + subagente `revisor` + MCP de Trello  
**Rama:** `feature/FOOD-05-manejo-errores`

**Prompt utilizado:**
> Implementar el backend de la historia `FOOD-05` (manejo uniforme de respuestas, rutas inexistentes, JSON malformado y errores inesperados), siguiendo `CLAUDE.md`, `backend/CLAUDE.md` y `docs/test-plan.md`. [...] Primero explicame qué entendiste y mostrame el plan detallado de archivos a crear/modificar. Esperá mi aprobación antes de escribir código.

**Decisiones y revisión con subagente `revisor`:**
- Aprobé centralizar `notFoundMiddleware` (`404 NOT_FOUND`) en `error.middleware.js`, capturar JSON malformado (`entity.parse.failed`) con `400 VALIDATION_ERROR` sin texto del parser y actualizar el mensaje del `500 INTERNAL_ERROR` a `"Error interno del servidor. Intentá de nuevo más tarde"`.
- Decidí no mapear `CastError`/`ValidationError` de Mongoose para evitar código muerto sin tests, dado que el service valida `:id`, payload y transiciones antes de consultar la base.
- Tras pasar el subagente `revisor`, sumé la aserción sobre el spy de `console.error` (verificando que no loguee secretos) y alineé el ejemplo de JSON malformado en `docs/test-plan.md`.
- Backend finalizado con 120/120 tests en verde y 0 `it.todo`. La tarjeta `FOOD-05` queda en **En curso** hasta completar CA3 y CA4 en el frontend.

Commitee y mergeá a main:
feat: implementar backend de FOOD-05 manejo uniforme de errores
git checkout main
git merge feature/FOOD-05-manejo-errores
git push origin main

Prompts 8 Para el Historial:
## Prompt 8 · Documentación del contrato real de la API (`docs/api.md`)
**Herramienta:** Claude Code (VS Code)  
**Rama:** `docs/api-contract`

**Prompt utilizado:**
> Generar el archivo `docs/api.md` documentando el contrato real completo de la API del proyecto **Pedidos Food Truck**, tomando como única fuente de verdad el código implementado y los tests de integración en verde de `backend/`. [...] Primero mostrame el índice propuesto y confirmame que leíste los endpoints y códigos reales. Esperá mi aprobación antes de crear `docs/api.md`.

**Decisiones aplicadas:**
- Validé el índice de 9 secciones cubriendo los 5 endpoints reales, el modelo `Pedido`, la máquina de estados, el catálogo cerrado de 5 códigos de error y el orden de validaciones de `PATCH /api/pedidos/:id/estado`.
- Incluí en "Límites conocidos" el comportamiento ante MongoDB desconectado (aclarando que no está cubierto por tests de integración) y elegí ejemplos con método, ruta y bloques JSON limpios sin `curl`.

Commitee y mergee a main:
docs: documentar contrato real de la API en docs/api.md
git checkout main
git merge docs/api-contract
git push origin main


# Frontend

Prompts 9 Para el Historial:
## Prompt 9 · Verificación inicial del contexto del frontend
**Herramienta:** Claude Code (VS Code) + MCP de Trello  
**Rama:** `feature/frontend-pedidos`

**Prompt utilizado:**
> Leé las 5 tarjetas (`FOOD-01` a `FOOD-05`) del tablero de Trello **Pedidos Food Truck** por MCP, `CLAUDE.md`, `frontend/CLAUDE.md`, `docs/api.md`, `docs/test-plan.md` y los archivos actuales de `frontend/src/`. [...] Primero explicame qué entendiste. No escribas código ni modifiques archivos hasta que lo apruebe.

**Verificación realizada:**
- Claude leyó las 5 tarjetas de la lista "En curso", los dos `CLAUDE.md`, el contrato de `docs/api.md`, el plan de pruebas y el estado real de `frontend/src` (solo `App.jsx`, `orderFormValidation.js` y los 22 `it.todo` de componentes).
- Detectó dos puntos a resolver antes de codificar: los tests de `OrderForm` hablaban de "llamar a `api.createOrder`" aunque los componentes no pueden llamar a la API, y `App.test.jsx` iba a llamar al backend real porque Vitest carga `frontend/.env`.

Prompts 10 Para el Historial:
## Prompt 10 · Plan global del frontend
**Herramienta:** Claude Code (VS Code)  
**Rama:** `feature/frontend-pedidos`

**Prompt utilizado:**
> Diseñar e implementar el frontend completo de **Pedidos Food Truck** para las historias `FOOD-01` a `FOOD-05` del tablero de Trello, convirtiendo los 22 `it.todo` de componentes en tests reales en verde y conectando la interfaz con la API real. [...] Primero, solo el plan: árbol de archivos, props y eventos de cada componente, mapeo de llamadas a los endpoints de `docs/api.md`, cómo se resuelven los 4 estados en ambas vistas, cómo se simula `services/api.js` en los tests y orden propuesto de historias. Esperá mi aprobación antes de escribir código.

**Plan revisado y ajustes aplicados antes de aprobar:**
- Aprobé la arquitectura `services/api.js` → `hooks/useOrders.js` → `pages/OrdersPage.jsx` → componentes que solo reciben props (`OrderForm`, `OrderList`, `OrderCard`), con CSS plano y sin librerías nuevas.
- Aprobé agregar `vi.mock('./services/api.js')` en `App.test.jsx` para aislarlo de la red sin cambiar lo que comprueba.
- Aprobé probar `OrderForm` pasándole `api.createOrder` simulada como `onSubmit`.
- Pedí incluir el botón accesible "Quitar ítem N" cuando hay más de un ítem.
- Decidí no agregar tests fuera de los 22 `it.todo` planificados.
- Orden de trabajo: `FOOD-02`, `FOOD-01`, `FOOD-05`, `FOOD-03`, `FOOD-04`, de a una historia por vez (tests en rojo → implementación mínima → verde → prueba en el navegador y commit).

Prompts 11 Para el Historial:
## Prompt 11 · Frontend de FOOD-02 (listado de pendientes y estados de pantalla)
**Herramienta:** Claude Code (VS Code) + MCP de Trello  
**Rama:** `feature/frontend-pedidos`

**Prompt utilizado:**
> Arrancá únicamente con el **Paso 1: historia `FOOD-02`** (mostrar listado de pedidos pendientes y los estados de cargando, vacío y error). [...] Convertí los 4 `it.todo` de `FOOD-02` en tests reales, ejecutá `npm test` y mostrame que fallan, implementá lo mínimo necesario, dejá un comentario en la tarjeta `FOOD-02` y detenete para que lo pruebe en el navegador y haga el commit.

**Decisiones aplicadas:**
- `api.js` con un helper `request` que devuelve `data`, convierte `{ error }` en un `Error` con el `message` del contrato y da mensajes en español ante fallas de red.
- `useOrders` con estados `loading` / `error` / `success` (el vacío se deriva de la lista vacía) y descarte de respuestas tras desmontar.
- El mock de `App.test.jsx` devuelve una promesa pendiente para que la pantalla quede en "Cargando pedidos…" sin actualizaciones posteriores al test.
- Resultado: 39 tests en verde y 18 `it.todo`.

Prompts 12 Para el Historial:
## Prompt 12 · Frontend de FOOD-01 (formulario para crear pedidos)
**Herramienta:** Claude Code (VS Code) + MCP de Trello  
**Rama:** `feature/frontend-pedidos`

**Prompt utilizado:**
> Continuá únicamente con el **Paso 2: historia `FOOD-01`** (formulario para crear pedidos con uno o varios ítems). [...] Implementá lo mínimo necesario: `createOrder` en `services/api.js`, `OrderForm.jsx` + `OrderForm.css` (con botón "Agregar ítem" y botón accesible "Quitar ítem N" cuando hay más de 1 ítem, sin mostrar ni enviar `total`) y `addOrder` en `useOrders.js` conectado a `OrdersPage.jsx`.

**Decisiones aplicadas:**
- El test de remontado (simula recarga) ya pasaba por `FOOD-02`, como se había anticipado en el plan.
- Formulario controlado con etiquetas accesibles por ítem ("Nombre del ítem N", etc.), ids estables por fila y `noValidate`; los datos se normalizan con `validateOrderForm` antes de enviarlos.
- El pedido creado se agrega al final de los pendientes (orden de llegada); el formulario se limpia al crear y conserva los datos si falla.
- Resultado: 43 tests en verde y 14 `it.todo`.

Prompts 13 Para el Historial:
## Prompt 13 · Frontend de FOOD-05 (errores de validación y de la API en el formulario)
**Herramienta:** Claude Code (VS Code) + MCP de Trello  
**Rama:** `feature/frontend-pedidos`

**Prompt utilizado:**
> Continuá únicamente con el **Paso 3: historia `FOOD-05`** (mensajes de error de validación junto a los campos y mensajes de error de la API en el formulario). [...] Mostrar los errores de `validateOrderForm` junto a cada campo con `aria-invalid` y `aria-describedby`, limpiar el error al corregir/reintentar, y mostrar en un `role="alert"` el `message` cuando `onSubmit` falla (conservando los datos cargados).

**Decisiones aplicadas:**
- Cada error se muestra debajo de su campo y se anuncia como descripción accesible del input.
- Al quitar un ítem se descartan los errores de ítems para que no queden en la fila equivocada.
- Resultado: 46 tests en verde y 11 `it.todo`.

Prompts 14 Para el Historial:
## Prompt 14 · Frontend de FOOD-03 (avanzar el estado de un pedido)
**Herramienta:** Claude Code (VS Code) + MCP de Trello  
**Rama:** `feature/frontend-pedidos`

**Prompt utilizado:**
> Continuá únicamente con el **Paso 4: historia `FOOD-03`** (avanzar el estado de un pedido secuencialmente: `recibido` → `en preparación` → `listo` → `entregado`). [...] `updateOrderStatus(id, estado)` en `services/api.js`, `src/utils/orderStatus.js` con `ORDER_STATUSES` y `getNextStatus(estado)`, botón "Avanzar a {siguiente}" en `OrderCard.jsx` y `advanceOrder`, `advancingId` y `actionError` en `useOrders.js`.

**Decisiones aplicadas:**
- La interfaz solo ofrece el estado siguiente (no permite saltear ni retroceder); un pedido `entregado` no tiene botón.
- El botón queda deshabilitado mientras responde la API; si falla, el `message` se muestra arriba de la lista sin ocultar los pedidos.
- Se agregó la constante `DELIVERED_STATUS` en `orderStatus.js` para no repetir el texto del estado final.
- Resultado: 51 tests en verde y 6 `it.todo`.

Prompts 15 Para el Historial:
## Prompt 15 · Frontend de FOOD-04 (listado completo y selector de vistas)
**Herramienta:** Claude Code (VS Code) + MCP de Trello  
**Rama:** `feature/frontend-pedidos`

**Prompt utilizado:**
> Continuá con el **Paso 5 (última historia): `FOOD-04`** (ver el historial completo de pedidos con selector Pendientes/Todos, 4 estados en ambas vistas y etiquetas diferenciadas por estado). [...] Deberían quedar 57/57 pasando y 0 `it.todo`.

**Decisiones aplicadas:**
- El test de etiqueta de estado de `OrderList` ya pasaba desde `FOOD-02`, como se había anticipado en el plan.
- Selector accesible (`role="group"`, `aria-label="Vista"`, `aria-pressed`), título y mensaje de vacío por vista, y estados diferenciados con texto + color.
- `App.test.jsx` falló porque su mock no define `getOrders`: siguiendo la regla de no modificar tests, se corrigió el código (la función se elige dentro del efecto) y decidí dejar `App.test.jsx` como estaba.
- Resultado: 57/57 tests en verde, 0 `it.todo` y `npm run build` compilando.

Prompts 16 Para el Historial:
## Prompt 16 · Auditoría del frontend con el subagente `revisor`
**Herramienta:** Claude Code (VS Code) + subagente `revisor`  
**Rama:** `feature/frontend-pedidos`

**Prompt utilizado:**
> Ahora usá el subagente `revisor` para revisar todo `frontend/src` contra las reglas del `CLAUDE.md` raíz y de `frontend/CLAUDE.md` (y el contrato de `docs/api.md`). [...] Listá cada problema con archivo, línea y sugerencia. No apliques cambios, no ejecutes comandos de Git ni modifiques Trello.

**Resultado de la revisión:**
- Sin problemas en los 6 puntos pedidos: llamadas a la API fuera de `api.js`, URLs o secretos, estados de pantalla, tests por clases CSS, nombres accesibles y contrato.
- 9 problemas a corregir: 3 condiciones de carrera en `useOrders.js` (avanzar o crear mientras se cambia de vista, y un único `advancingId`), `FieldError` como segundo componente en `OrderForm.jsx`, robustez de `api.js` (body no objeto y `VITE_API_URL` sin validar), fecha inválida en `format.js`, contraste insuficiente en dos textos grises y `min="0"` en el precio.
- Dejé afuera las observaciones opcionales y las sugerencias que contradecían decisiones previas (crear `api.test.js` y completar el mock de `App.test.jsx`).

Prompts 17 Para el Historial:
## Prompt 17 · Corrección de los puntos 1 al 9 del revisor
**Herramienta:** Claude Code (VS Code)  
**Rama:** `feature/frontend-pedidos`

**Prompt utilizado:**
> Corregí únicamente los puntos **1 al 9** del informe del revisor (dejemos afuera todas las observaciones opcionales y las sugerencias descartadas). [...] Para los puntos 1, 2 y 3, primero escribí los tests que reproduzcan cada uno de esos tres casos, ejecutá `npm test` y mostrame que fallan. Después implementá las correcciones. [...] Al terminar, corré `npm test` y `npm run build` y mostrame el resultado completo (sin modificar ningún test existente para hacerlo pasar).

**Decisiones aplicadas:**
- 6 tests nuevos de concurrencia en `OrdersPage.test.jsx`, todos en rojo antes de corregir.
- `useOrders` lee la vista vigente con un `useRef`, descarta errores de acciones iniciadas en otra vista, vuelve a pedir la lista si se crea un pedido mientras carga, evita duplicados por `_id` y usa un `Set` de `advancingIds`.
- `FieldError.jsx` extraído; `api.js` valida que el body sea un objeto y normaliza/valida `VITE_API_URL`; `format.js` devuelve "Fecha no disponible"; contraste AA con `#4b5563`; precio con `min="0.01"`.
- Resultado: 63/63 tests en verde y `npm run build` compilando, sin modificar tests existentes.


# Integración full-stack y E2E 

Prompts 18 Para el Historial:
## Prompt 18 · Verificación del proyecto para la integración full-stack
**Herramienta:** Claude Code (VS Code)  
**Rama:** `main`

**Prompt utilizado:**
> Verificá el estado del proyecto para la integración full-stack y los tests end-to-end (Clase 7). No modifiques ningún archivo ni toques Trello. [...] Ejecutá `npm test` en `backend/` y en `frontend/` [...], revisá los `.env`, el `.gitignore`, los `.env.example`, el CORS, el historial de Git de los `.env`, la rama actual y si tengo instalado `gh`. Cerrá cualquier proceso que quede corriendo.

**Verificación realizada:**
- 120/120 tests del backend y 63/63 del frontend en verde.
- `.env` presentes, con todas las variables definidas e ignorados por Git; `.env.example` completos; CORS configurado para `http://localhost:5173`; ningún `.env` en el historial.
- Rama `main` sin cambios pendientes. `gh` (GitHub CLI) no está instalado.

Prompts 19 Para el Historial:
## Prompt 19 · Plan de tests end-to-end con Playwright
**Herramienta:** Claude Code (VS Code)  
**Rama:** `main`

**Prompt utilizado:**
> Agregar tests end-to-end con Playwright que prueben los recorridos principales de las historias `FOOD-01` a `FOOD-05` con frontend, backend y MongoDB reales funcionando juntos en un navegador real. [...] Base de datos aislada (`pedidos-food-truck-e2e`) configurada por variable de entorno [...]. Mostrame el plan completo y esperá mi aprobación antes de instalar Playwright o escribir archivos.

**Plan revisado y ajustes aplicados antes de aprobar:**
- El MCP de Trello no conectó: el plan se armó con `docs/test-plan.md` y el código real; decidí no reconectarlo hasta después del PR.
- Claude verificó que dotenv 18 no pisa variables ya definidas (salvo con `DOTENV_OVERRIDE`) y que Vite prioriza las variables del proceso sobre `frontend/.env`.
- Aprobé puertos propios para e2e (backend `3001`, frontend `5174`) con `reuseExistingServer: false`, para no reutilizar nunca un servidor de desarrollo conectado a `pedidos-food-truck`.
- Aprobé `@playwright/test` y `mongodb` en la raíz (el driver hace falta para vaciar y cargar la base e2e, porque la API no tiene endpoint de borrado) y la descarga de Chromium.

Prompts 20 Para el Historial:
## Prompt 20 · Implementación de los tests end-to-end
**Herramienta:** Claude Code (VS Code)  
**Rama:** `main` (sin commits todavía)

**Prompt utilizado:**
> Apruebo el plan completo [...]. No toques nada en `backend/`, `frontend/` ni los tests existentes. Si algún test e2e falla, no modifiques el test para hacerlo pasar: diagnosticá primero si el problema está en el código o en el test [...]. Al terminar, corré `npm run test:e2e` y después `npm run test:all` [...].

**Decisiones aplicadas:**
- `e2e/` con `playwright.config.js`, fixtures `db` (espera `db: "connected"` en `/api/health`) y `cleanDb` (vacía `pedidos` antes de cada test), y un spec por historia buscando por rol, etiqueta y texto accesible.
- La URI e2e se rechaza si el nombre de la base no termina en `-e2e` (verificado: con `pedidos-food-truck` Playwright no arranca).
- Los 5 e2e pasaron en el primer intento. `test:all` falló al principio en el backend: con `npm test --prefix backend`, npm fija `INIT_CWD` en la raíz y `mongodb-memory-server` buscaba el binario en la caché de la raíz y empezaba a descargarlo (timeout del `beforeAll`). No era un error del código ni de los tests: se corrigió el script para entrar con `cd` a cada app.
- Resultado: 120/120 backend, 63/63 frontend y 5/5 e2e en verde con `npm run test:all`, sin cambios en `backend/`, `frontend/` ni en los tests existentes.

# Deploy en Vercel

Prompts 21 Para el Historial:
## Prompt 21 · Revisión del proyecto para publicar en Vercel con MongoDB Atlas
**Herramienta:** Claude Code (VS Code)  
**Rama:** `main`

**Prompt utilizado:**
> Revisá si el proyecto está listo para publicarse en producción en Vercel (como dos proyectos separados: `frontend/` y `backend/`) con MongoDB Atlas. No modifiques ningún archivo, no ejecutes comandos de Git que cambien el estado ni toques Trello. [...] Buscá URLs, puertos o credenciales fijas [...], verificá las variables de entorno y los `.env.example`, revisá en el historial de Git que nunca se haya subido un `.env` ni ningún secreto, revisá cómo se conecta `backend/` a MongoDB [...] y ejecutá `npm run test:all`. Decime qué habría que cambiar antes de publicar, ordenado por importancia.

**Verificación realizada:**
- Sin credenciales en el código. Únicos valores fijos: los defaults de `PORT` y `CORS_ORIGIN` en `env.js`. Ningún `.env` ni secreto en los 19 commits del historial (todas las ramas).
- Claude consultó la documentación vigente de Vercel para Express: detecta `app`, `index` o `server` en la raíz o en `src/`, sin prioridad documentada. El backend tenía dos candidatos (`src/app.js` sin conexión a la base y `src/server.js`).
- `connectDB` se llamaba una sola vez al arrancar, sin reintentos: en serverless una instancia podía quedar sin base hasta reciclarse.
- `test:all`: 120/120 backend, 63/63 frontend y 5/5 e2e en verde.

Prompts 22 Para el Historial:
## Prompt 22 · Plan de preparación para el deploy en Vercel
**Herramienta:** Claude Code (VS Code)  
**Rama:** `chore/deploy-vercel`

**Prompt utilizado:**
> Armá un plan concreto para resolver los puntos 1, 2, 4 y 6 de tu informe [...]: punto de entrada inequívoco (sin tocar `server.js` como arranque local), `connectDB` que reutilice la conexión si `readyState === 1`, reutilice la promesa en curso y reintente si falló; conexión asegurada antes de `/api/pedidos` y en `GET /api/health`; `CORS_ORIGIN` con uno o varios orígenes; validación de variables críticas en producción; `.env.example` completos; verificación del build del frontend y tabla de variables para Vercel. Mostrame el plan primero y esperá mi aprobación.

**Plan revisado y ajustes aplicados antes de aprobar:**
- Claude verificó que la documentación de Vercel no permite fijar el archivo de entrada ni define qué pasa con varios candidatos, y que la de `.vercelignore` no aclara si aplica a deploys desde GitHub.
- Elegí la **opción A**: `src/app.js` como punto de entrada, conexión asegurada dentro de la app (funciona igual si Vercel eligiera `server.js`) y `backend/.vercelignore` excluyendo `src/server.js`, que no se modifica.
- Sin conexión a la base se mantiene `500 INTERNAL_ERROR` para no alterar el contrato de `docs/api.md`.
- Aprobé 3 archivos de tests nuevos, la actualización de `docs/api.md` y `backend/CLAUDE.md` y el registro de estos prompts. Sin librerías nuevas (se descartó `@vercel/functions`).

Prompts 23 Para el Historial:
## Prompt 23 · Implementación de la preparación para el deploy
**Herramienta:** Claude Code (VS Code)  
**Rama:** `chore/deploy-vercel` (sin commits todavía)

**Prompt utilizado:**
> Apruebo el plan completo [...]. No instales ninguna librería, no cambies reglas de negocio ni modifiques los tests existentes. Al terminar, ejecutá `npm run test:all` y la verificación de compilación de `frontend/` en carpeta temporal buscando que no quede ningún `localhost` y que figure la URL de ejemplo.

**Decisiones aplicadas:**
- `config/db.js`: `connectDB` reutiliza la conexión abierta (`readyState === 1`, también la de `mongodb-memory-server`), comparte el intento en curso, reintenta si el anterior falló y nunca rechaza ni registra la URI.
- `middlewares/database.middleware.js` (`requireDatabase`) montado en `/api/pedidos`; `GET /api/health` intenta conectar y responde siempre `200` con `db: "connected" | "disconnected"`.
- `config/env.js`: `parseOrigins` (uno o varios orígenes por coma) y validación de `MONGODB_URI` y `CORS_ORIGIN` con `NODE_ENV=production` o `VERCEL=1`, nombrando solo las variables que faltan.
- `.env.example` del backend y del frontend con formatos de ejemplo (local, Atlas y Vercel), aviso de no versionar secretos y `E2E_MONGODB_URI` documentada como opcional.
- Un test nuevo falló al principio: `vi.resetModules()` volvía a registrar el modelo `Pedido` en la instancia única de Mongoose (`OverwriteModelError`). Era un problema del test nuevo, no del código: se corrigió quitando el modelo antes de recargar la app.
- Resultado: 146/146 backend (26 tests nuevos), 63/63 frontend y 5/5 e2e en verde con `npm run test:all`. El build del frontend con `VITE_API_URL` de ejemplo no contiene `localhost` y sí la URL de ejemplo.

# Entrega final

Prompts 24 Para el Historial:
## Prompt 24 · Documentación de cierre (README, reflexión y bitácora)
**Herramienta:** Claude Code (VS Code)  
**Rama:** `docs/entrega-final`

**Prompt utilizado:**
> El despliegue en producción ya está funcionando y verificado con pruebas de humo [...]. Necesito cerrar la documentación del proyecto en la rama `docs/entrega-final`: actualizar `README.md` en la raíz [...], crear o completar `docs/reflexion.md` con una reflexión técnica concreta y honesta sobre el proceso completo [...] y registrar esta etapa final en `docs/prompts.md`. No modifiques código de la app ni tests, no agregues secretos ni URLs con credenciales, y no ejecutes comandos de Git ni toques Trello.

**Decisiones aplicadas:**
- `README.md` nuevo en la raíz: descripción, enlaces a producción (frontend, API y `/api/health`), stack, árbol del monorepo, instalación y ejecución en local, tabla de suites (`npm run test:all`: 214/214 = 146 backend + 63 frontend + 5 E2E), variables de entorno de backend, frontend y E2E con formatos de ejemplo para local y Vercel, y notas de deploy.
- `docs/reflexion.md` nuevo, en tres partes: método de trabajo (especificaciones previas, tests con Vitest y Playwright, ramas, PRs y subagente `revisor`), aprendizajes del paso a serverless (conexión reutilizable, CORS multi-origen, base aislada con usuario `readWrite` dedicado, `MongoParseError` y URL de preview congelada) y mejoras para una próxima iteración.
- Los datos salieron de los `package.json`, los `.env.example`, `backend/src/config/`, `e2e/` y esta bitácora. No se modificó código de la app, tests ni `docs/api.md`.
