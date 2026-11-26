# Brie Lite: front en Cloudflare Pages + API en Render

## Cómo queda

- Carpeta `frontend/`: el sitio estático (HTML, CSS, JS, íconos, PWA). Va a Cloudflare Pages.
- Raíz del repo (`app.js`, `src/`, `package.json`): solo la API. Sigue en Render, con la misma configuración de siempre.
- El front llama a la API por su dirección completa. Esa dirección está en un solo archivo: `frontend/js/config.js`.

## Qué cambió

Frontend:
- `public/` pasa a llamarse `frontend/`.
- `cocina.html` y `reparto.html` salen de `src/views/` y pasan a `frontend/`. Ya no las protege el servidor con la cookie: las protege el login de pantalla, y los datos los protege la API (token y rol en cada pedido), igual que antes.
- Nuevo `js/config.js` con la URL de la API. Todas las páginas lo cargan antes de `api.js`.
- `api.js`: usa `API_URL`. Los enlaces a `/cocina` y `/reparto` pasan a `cocina.html` y `reparto.html`. Se sacó el destino `/admin`.
- `navbar.js`: se sacaron los enlaces de admin.
- `sw.js`: versión `brie-v3`, para que los celulares descarten la caché vieja.
- Nuevos `_headers` (cabeceras de seguridad y sin caché para sw.js y config.js) y `_redirects` (`/panel` lleva a cocina y `/admin` al inicio).
- Se borraron `js/cocina.js`, `js/stock.js`, `js/menu.js`, `js/reportes.js` y `js/permisos.js`. Ninguna página los usaba y llamaban a endpoints de administración.

Backend:
- `app.js` ya no sirve HTML ni `public/`: queda solo la API. En `/` y `/health` responde un JSON de estado.
- `src/config/env.js`: `CORS_ORIGIN` es obligatorio en producción. Si falta, el servidor no arranca. Así solo tu front de Cloudflare puede usar la API.
- `authController.js`: ya no se crea la cookie `sb_token` (con el front en otro dominio no sirve). El token sigue viajando como `Authorization: Bearer`, igual que antes.
- Se borró `src/middleware/paginaAuth.js`.
- El límite horario de pedidos y la lista blanca de rutas Lite no cambian.

No hay dependencias nuevas, así que no hace falta `npm install`.

## Paso 1: copiar el zip y limpiar

1. Copiá el contenido del zip encima de tu carpeta `brie-lite`.
2. Borrá a mano lo que ya no va (el zip no puede borrarlo por vos):
   - la carpeta `public/`
   - la carpeta `src/views/`
   - el archivo `src/middleware/paginaAuth.js`
3. Revisá la línea de `frontend/js/config.js`. Si tu servicio Lite en Render no es `https://brieservices.onrender.com`, poné la dirección correcta (sin barra al final).
4. Subí todo a GitHub (commit y push).

## Paso 2: crear el sitio en Cloudflare Pages

1. Entrá a https://dash.cloudflare.com y andá a Workers & Pages, botón Create.
2. Elegí la pestaña Pages (si te ofrece Workers, buscá el enlace para deployar con Pages) y después Connect to Git.
3. Autorizá GitHub y elegí el repo `ice01man/brie-lite`.
4. Configuración del build:
   - Production branch: `main`
   - Framework preset: None
   - Build command: `exit 0`
   - Build output directory: `/`
   - Root directory (advanced): `frontend`
5. Save and Deploy. Al terminar te da una URL del tipo `https://brie-lite.pages.dev`. Anotala.

Cada push a `main` vuelve a publicar el sitio solo.

## Paso 3: configurar Render

1. En Render, abrí el servicio Lite y entrá a Environment.
2. Agregá esta variable:
   - `CORS_ORIGIN` = la URL de Cloudflare del paso 2, por ejemplo `https://brie-lite.pages.dev`
   - Si después sumás un dominio propio, van los dos separados por coma: `https://brie-lite.pages.dev,https://pedidos.brie.com.ar`
3. Revisá que sigan estando `MONGODB_URI`, `MONGODB_DB`, `JWT_SECRET` y `NODE_ENV=production`.
4. Build y Start no cambian: `npm install` y `npm start`. Root directory vacío.
5. Health Check Path (en Settings): `/health`.
6. Guardá. Render vuelve a deployar.

## Paso 4: probar

1. Abrí `https://<tu-api>.onrender.com/` en el navegador. Tiene que mostrar `{"ok":true,...}`.
2. Abrí la URL de Cloudflare: inicio, menú, login.
3. Entrá con un cliente (va a Hacer pedido), con cocina (va a cocina.html) y con reparto (va a reparto.html).
4. Si el menú aparece vacío o el login dice "Failed to fetch":
   - El plan gratis de Render se duerme. El primer pedido puede tardar cerca de un minuto. Esperá y recargá.
   - Si sigue fallando, abrí la consola del navegador (F12). Si dice "CORS", la URL de `CORS_ORIGIN` no coincide exacto con la de Cloudflare (revisá https y que no tenga barra final).

## Probar en tu máquina

- Terminal 1, en la raíz: `npm run dev` (API en el puerto 3000).
- Terminal 2: `cd frontend` y `npx serve -l 5500`, o Live Server de VS Code en el puerto 5500.
- Abrí http://localhost:5500. `config.js` detecta localhost y usa la API local sola.
- Sin `NODE_ENV=production`, la API acepta localhost:5500 y localhost:8080 aunque no definas `CORS_ORIGIN`.

## A tener en cuenta

- Quien tenga la app instalada desde la URL vieja de Render tiene que desinstalarla e instalarla de nuevo desde la URL de Cloudflare. La PWA queda atada al dominio.
- Las fotos de los platos que en la base estén como `/img/...` las sirve ahora Cloudflare. Las que son URLs completas no cambian.
- Dominio propio: en Cloudflare Pages, Custom domains. Después agregalo a `CORS_ORIGIN` en Render.
