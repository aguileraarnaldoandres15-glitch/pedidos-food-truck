# Reflexión — Pedidos Food Truck

Hice todo el proyecto con Claude Code en VS Code y siempre con el mismo ciclo: Claude explicaba qué había entendido y proponía un plan, yo lo ajustaba, y recién ahí se escribía código.

## 1. ¿Qué decisiones tomaste vos y cuáles tomó Claude?

Claude propuso la mayor parte del diseño técnico: el contrato de la API, la arquitectura del frontend (`api.js` → `useOrders` → `OrdersPage` → componentes), el `findOneAndUpdate` filtrando por el estado actual para evitar dobles avances y la conexión reutilizable para Vercel. Yo definí el alcance y los criterios: el orden del historial (más reciente primero), los casos borde con `null` y `undefined`, el botón "Quitar ítem N", postergar `mongodb-memory-server` hasta `FOOD-01`, la opción A para el punto de entrada en Vercel y qué sugerencias del revisor descartar. El despliegue en Atlas y Vercel lo hice yo directamente desde los paneles.

## 2. ¿Qué error o problema encontraste en lo que generó Claude y cómo lo detectaste?

El más importante fueron tres condiciones de carrera en `useOrders.js`: crear o avanzar un pedido mientras se cambiaba de vista, y un único `advancingId` para varios avances a la vez. Los 57 tests estaban en verde, así que no aparecían solos: los detecté al pasar el subagente `revisor` sobre `frontend/src`, que además marcó otros seis problemas (contraste, fecha inválida, `min` del precio, entre otros). Antes de corregirlos pedí reproducirlos con 6 tests nuevos que fallaran. Otro error fue el script `test:all` que generó Claude: al ejecutarlo, el backend fallaba porque con `--prefix` `mongodb-memory-server` buscaba el binario en la raíz, y se corrigió entrando con `cd` a cada app.

## 3. ¿Qué prompt funcionó mejor y por qué?

El Prompt 17, para corregir los puntos del revisor. Funcionó porque acotaba el alcance (solo los puntos 1 al 9, sin observaciones opcionales), exigía escribir primero los tests de las condiciones de carrera y mostrarlos en rojo, y prohibía modificar tests existentes para hacerlos pasar. Con esas reglas no quedó margen para arreglos que escondieran el problema: terminó con 63/63 tests en verde y el build compilando.

## 4. Si empezaras de nuevo, ¿qué harías distinto en la forma de organizarte?

Usaría Pull Requests desde la primera historia: el backend lo mergeé directo a `main` en local y solo los E2E y el deploy pasaron por PR. Llevaría `docs/prompts.md` con un formato fijo desde el principio. Y armaría un checklist de deploy antes de publicar: el `MongoParseError` (un `/` mal copiado y una contraseña con caracteres especiales) y la confusión de verificar `/api/health` en la URL de un deploy anterior en lugar del dominio de producción me habrían costado mucho menos.
