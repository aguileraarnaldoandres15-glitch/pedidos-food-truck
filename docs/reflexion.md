# Reflexión técnica — Pedidos Food Truck

Repaso del proceso completo: desde el esqueleto MERN y las historias `FOOD-01` a `FOOD-05` hasta el deploy en Vercel con MongoDB Atlas. El desarrollo se hizo con Claude Code como asistente, y en [prompts.md](prompts.md) queda registrado cada pedido con las decisiones tomadas.

## 1. Qué funcionó del método de trabajo

### Especificar antes de codificar

Cada etapa siguió el mismo ciclo: primero el asistente explicaba qué había entendido y proponía un plan, yo lo revisaba y ajustaba, y recién después se escribía código. Varias decisiones importantes salieron de esa revisión y no de la primera propuesta:

- Definir el orden del historial (`GET /api/pedidos`, del más reciente al más antiguo) antes de escribir los tests, y no descubrirlo al implementar.
- Usar `findOneAndUpdate` filtrando por el estado actual en `PATCH /api/pedidos/:id/estado`. Así, dos avances simultáneos del mismo pedido no pueden saltear un estado.
- Generar `docs/api.md` **a partir del código y los tests reales**, al cerrar el backend, en lugar de escribirlo antes y que quedara desactualizado.

Las reglas fijas de los tres `CLAUDE.md` (no instalar librerías sin preguntar, no tocar tests que fallan, no ejecutar Git sin aprobación, no escribir secretos) funcionaron como límites. Mantuvieron el alcance de cada etapa y evitaron que el asistente "resolviera" un problema cambiando lo que no debía.

### Pruebas automatizadas como red de seguridad

- **Plan de pruebas primero.** La skill `generar-tests` convirtió los criterios de aceptación de Trello en una tabla de casos y en `it.todo`. Esa tabla fue el alcance: no se agregaron tests ni funcionalidades fuera de ella.
- **Rojo → verde.** En el frontend cada historia arrancó mostrando los tests en rojo. En la corrección del revisor, los 3 problemas de concurrencia de `useOrders` se reprodujeron primero con 6 tests nuevos que fallaban, y recién después se corrigieron.
- **No modificar el test para que pase.** En `FOOD-04`, `App.test.jsx` falló porque su mock no definía `getOrders`. Se corrigió el código (la función se elige dentro del efecto) y el test quedó igual. Esta regla obliga a preguntarse si el que está mal es el código o el test.
- **Vitest con MongoDB en memoria** permitió probar el backend contra una base real, sin depender de un servidor instalado.
- **Playwright** comprobó lo que los tests unitarios no cubren: frontend, backend y MongoDB funcionando juntos en un navegador. La base E2E aislada (el nombre debe terminar en `-e2e` o los tests no arrancan) y los puertos propios evitaron borrar datos de desarrollo por accidente.

El resultado fue pasar de 0 a **214/214 tests en verde** (146 backend, 63 frontend, 5 E2E). Lo más valioso fue poder hacer los cambios del deploy (conexión reutilizable y CORS multi-origen) sin romper ningún comportamiento anterior: `npm run test:all` lo confirmó en cada paso.

### Ramas, PRs y revisión

- Una rama por historia o tarea (`feature/FOOD-0X-...`, `docs/...`, `chore/...`) y un chat nuevo por etapa, para no mezclar contextos.
- El subagente `revisor` revisó cada etapa contra los `CLAUDE.md`. En el frontend encontró 9 problemas reales, entre ellos 3 condiciones de carrera, contraste insuficiente y una fecha inválida sin manejar. También propuso cambios que contradecían decisiones previas, y los descarté de forma explícita.
- Las últimas etapas (E2E y deploy) entraron a `main` por Pull Request (#1 y #2) y no por merge local. Así queda un registro revisable de cada cambio grande.

## 2. Aprendizajes de pasar de local a serverless (Vercel + Atlas)

### Reutilización de la conexión

En local, `server.js` conecta una vez al arrancar y la conexión vive mientras corre el proceso. En Vercel no hay un proceso permanente: cada instancia arranca sin conexión, puede atender varios requests y después se recicla. Llamar a `connectDB` una sola vez y sin reintentos podía dejar una instancia sin base hasta que se reciclara.

La solución fue un `connectDB` que:

- reutiliza la conexión si ya está abierta (`readyState === 1`);
- comparte la promesa en curso si llegan varios requests a la vez, así no se abren conexiones en paralelo;
- reintenta si el intento anterior falló;
- nunca rechaza la promesa y solo registra el **tipo** de error, nunca la URI.

Con el middleware `requireDatabase` delante de `/api/pedidos`, la conexión se asegura en cada request sin cambiar el contrato de la API. Además, `src/app.js` quedó como único punto de entrada en Vercel (`server.js` excluido en `.vercelignore`), porque Vercel detecta varios candidatos y su documentación no define cuál elige.

### CORS multi-origen

En local alcanzaba un solo origen (`http://localhost:5173`). En Vercel conviven el dominio de producción y las URLs de preview, así que `CORS_ORIGIN` pasó a aceptar varios orígenes separados por coma. Se normalizan los espacios y la barra final, porque un origen nunca termina en `/` y un error de tipeo bloquearía todos los requests. También se agregó una validación al arrancar: en producción, la API no levanta si falta `MONGODB_URI` o `CORS_ORIGIN`. Es mejor que falle al iniciar con un mensaje claro que responder errores de CORS imposibles de diagnosticar desde el navegador.

### Aislamiento de la base con un usuario dedicado

El cluster de Atlas es compartido, así que el proyecto usa una base propia (`pedidos-food-truck`) y un usuario con rol `readWrite` **solo sobre esa base**. Si la credencial se filtrara, el daño quedaría limitado a este proyecto. Es la misma idea que ya aplicaba en local con la base `-e2e` de Playwright: cada entorno tiene sus propios datos y no puede tocar los de otro.

### Problemas resueltos en vivo durante el deploy

- **`MongoParseError`.** El driver de MongoDB tira este error al interpretar la cadena de conexión, antes de intentar conectarse por la red. Por eso el problema estaba en el valor de `MONGODB_URI` cargado en Vercel, no en Atlas ni en el código. Como `db.js` registra solo el nombre del error, el log mostró `MongoParseError` sin exponer la URI, y eso alcanzó para saber dónde buscar. La causa fue doble:
  1. un carácter `/` mal copiado en la URI;
  2. caracteres especiales sin codificar en la contraseña del usuario de Atlas.

  Se resolvió cambiando la contraseña a un formato estrictamente alfanumérico, recreando `MONGODB_URI` en Vercel en una sola línea limpia y ejecutando un Redeploy, porque Vercel solo aplica las variables nuevas en un deploy nuevo. Aprendizaje: la URI es frágil a cualquier carácter de más. Conviene armarla en un solo paso, con una contraseña que no necesite codificarse, y verificarla antes de cargarla.
- **URL de preview congelada.** Después del Redeploy, `/api/health` parecía seguir fallando, como si el cambio de variable no hubiera tenido efecto. No era un problema de configuración: desde el navegador se estaba recargando la URL inmutable de un deploy anterior (`*-glmici3y9.vercel.app`) en lugar del dominio de producción (`pedidos-food-truck-app.vercel.app`). En Vercel, cada deploy tiene una URL propia que siempre sirve ese build con las variables que tenía en ese momento, así que ningún cambio posterior se iba a ver ahí. Al consultar el dominio de producción, `/api/health` respondió `db: "connected"`. Aprendizaje: antes de concluir que un cambio no funcionó, hay que confirmar qué deploy se está mirando.

Las pruebas de humo contra producción confirmaron el deploy, con `/api/health` respondiendo `db: "connected"`.

## 3. Qué mejoraría en una próxima iteración

- **CI en GitHub Actions** que ejecute `npm run test:all` en cada PR, con un servicio de MongoDB para los E2E. Hoy la suite está en verde, pero depende de que alguien la corra en local antes de mergear.
- **Pruebas de humo automatizadas contra producción.** Un spec de Playwright, apuntado a la URL desplegada, que solo lea `/api/health` y la pantalla inicial sin escribir datos. Así no dependería de verificarlo a mano después de cada deploy.
- **Checklist de deploy en el repositorio**, con el orden de carga de variables, lo que exige un redeploy (cambio de variables, `VITE_API_URL` compilada) y la verificación final siempre contra el dominio de producción, nunca contra la URL de un deploy puntual. Con esa lista, los dos problemas en vivo se habrían resuelto antes.
- **Validar el formato de `MONGODB_URI` al arrancar**, además de que exista, con un mensaje propio que nombre la variable sin mostrar su valor.
- **Mapear los errores de conexión a la base** a un código específico (por ejemplo `503`) en lugar del `500 INTERNAL_ERROR` genérico. Hoy no se hace para no cambiar el contrato documentado, pero ayudaría a diagnosticar.
- **Seguridad básica de una API pública:** no tiene autenticación ni límite de requests, algo aceptable para el alcance del integrador pero no para un uso real.
- **Ordenar `docs/prompts.md` desde el principio** con un formato fijo por entrada, y registrar también los incidentes del deploy en el momento en que ocurren.
