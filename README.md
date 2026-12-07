# Ñamii API

API REST de Ñamii (descubrimiento de establecimientos de comida y bebidas). Node.js + TypeScript + Express 5 + MySQL.

- **URL de producción (HTTPS):** `https://namii-api.duckdns.org/api/`
- **Estado de la API:** `https://namii-api.duckdns.org/api/health`
- **Infraestructura:** instancia EC2 con Docker, MySQL y HTTPS
- **Documentación de la API:** `openapi.json` (OpenAPI 3 con las 32 operaciones, en la raíz del repositorio; se abre en https://editor.swagger.io o se importa en Postman)
- **App Android:** https://github.com/Eui18/namii-app

## Requisitos

- Node.js 20 o superior
- MySQL 8
- Cuenta de Cloudinary (para las imágenes)
- Proyecto de Firebase con cuenta de servicio (opcional en desarrollo/pruebas; requerido en producción para notificaciones push)

## Ejecución local

1. Instala dependencias:
   ```bash
   npm install
   ```
2. Crea la base de datos (una sola vez, en una base vacía):
   ```bash
   mysql -u <usuario> -p < database/schema.sql
   ```
   Si la base ya existía antes de agregar dispositivos push, ejecuta la migración:
   ```bash
   mysql -u <usuario> -p namii_db < database/migrations/002_device_tokens.sql
   ```
3. Copia `.env.example` a `.env` y completa los valores: base de datos, `JWT_SECRET` de al menos 32 caracteres, credenciales de Cloudinary y, si vas a probar notificaciones push, `GOOGLE_APPLICATION_CREDENTIALS`. No subas el `.env` al repositorio.
4. Inicia en modo desarrollo:
   ```bash
   npm run dev
   ```
   La API queda en `http://localhost:3000/api` (prueba: `GET /api/health`).

## Notificaciones push (Firebase Cloud Messaging)

Cuando un `CLIENTE` envía un mensaje mediante `POST /api/establishments/:id/contact-messages`, la API guarda el mensaje (respondiendo `201` inmediatamente) y notifica por FCM a los dispositivos `ANDROID` registrados del `VENDEDOR` dueño del establecimiento.

- **Título:** `Nuevo mensaje en tu negocio`
- **Cuerpo:** `<nombre>: <mensaje>` con máximo 100 puntos de código Unicode (si supera 100, usa los primeros 99 y agrega `…`, sin cortar emojis).
- **Primer plano vs segundo plano:** con la app en primer plano la notificación local la genera la app Android; en segundo plano o cerrada desde recientes la muestra el sistema. No se garantiza entrega si el usuario forzó la detención de la app desde Ajustes.
- **Tolerancia a fallos:** si Firebase no está configurado o falla, el mensaje se guarda igual y la respuesta `201` no cambia. Los tokens inválidos o no registrados se eliminan de `device_tokens`.

### Endpoints de dispositivos (solo `VENDEDOR`)

Ambos requieren `Authorization: Bearer <token>` de un usuario con rol `VENDEDOR` (`401` sin sesión, `403` con rol `CLIENTE`, `400` si el token FCM o la plataforma son inválidos).

- `PUT /api/devices/token`
  - Cuerpo: `{ "token": "<token FCM>", "platform": "ANDROID" }` (`platform` es opcional, por defecto `ANDROID`; máximo 5 tokens recientes por usuario).
  - Respuesta `200`: `{ "message": "Dispositivo registrado correctamente" }`
- `DELETE /api/devices/token`
  - Cuerpo: `{ "token": "<token FCM>" }` (idempotente).
  - Respuesta `200`: `{ "message": "Dispositivo desvinculado correctamente" }`

### Configuración de cuenta de servicio en el servidor

1. En Firebase Console, ve a **Configuración del proyecto → Cuentas de servicio** y genera una nueva clave privada (JSON).
2. Copia ese archivo JSON al servidor **fuera del repositorio** (por ejemplo `/etc/namii/firebase-service-account.json`).
3. Restringe permisos al usuario que ejecuta la API:
   ```bash
   sudo chown <usuario-api>:<usuario-api> /etc/namii/firebase-service-account.json
   sudo chmod 600 /etc/namii/firebase-service-account.json
   ```
4. En el `.env` del servidor define:
   ```env
   GOOGLE_APPLICATION_CREDENTIALS=/etc/namii/firebase-service-account.json
   ```

## Despliegue detrás de Nginx y HTTPS

1. Compila y arranca:
   ```bash
   npm run build
   npm start
   ```
2. En el `.env` del servidor pon `TRUST_PROXY=true`. Así la API respeta `X-Forwarded-For` y `X-Forwarded-Proto` que envía Nginx, y el límite de intentos usa la IP real del cliente. En desarrollo déjalo en `false`: con `true` y sin proxy real, cualquiera podría falsificar su IP.
3. Usa `deploy/nginx.conf.example` como base: redirige HTTP a HTTPS, usa los certificados de Let's Encrypt (`certbot --nginx`) y reenvía a `127.0.0.1:3000`. En el ejemplo, `TU-DOMINIO` corresponde a `namii-api.duckdns.org`.
4. En el Security Group abre solo los puertos 80 y 443; el 3000 no debe quedar público.

## Scripts y pruebas

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor con recarga automática |
| `npm run build` | Compila a `dist/` |
| `npm start` | Ejecuta la versión compilada |
| `npm test` | Pruebas unitarias (sin MySQL ni Firebase real) |
| `npm run test:integration` | Pruebas de integración contra MySQL (`INTEGRATION_DB_*` e `INTEGRATION_USER_ID`) |


## Endpoints

Todas las rutas llevan el prefijo `/api`. El detalle de cuerpos y respuestas está en `openapi.json`.

| Acceso | Método y ruta |
|---|---|
| Público | `GET /health` |
| Público | `POST /auth/client/register`, `POST /auth/client/login` |
| Público | `POST /auth/seller/register`, `POST /auth/seller/login` |
| Público | `GET /establishments`, `GET /establishments/:id` |
| Público | `GET /establishments/:id/business-hours`, `/products`, `/rating` |
| Con sesión | `GET /users/me` |
| CLIENTE | `GET /establishments/:id/my-rating`, `PUT /establishments/:id/rating` |
| CLIENTE | `POST /establishments/:id/contact-messages` |
| CLIENTE | `GET /favorites`, `POST /favorites/:establishmentId`, `DELETE /favorites/:establishmentId` |
| VENDEDOR | `POST /establishments`, `GET` y `PUT /establishments/my-establishment` |
| VENDEDOR | `PUT` y `DELETE /establishments/my-establishment/cover-photo` |
| VENDEDOR | `PUT /establishments/my-establishment/hours` |
| VENDEDOR | `GET /establishments/my-establishment/contact-messages` |
| VENDEDOR | `POST /products`, `GET /products/my-products` |
| VENDEDOR | `GET`, `PUT` y `DELETE /products/:id`, `PATCH /products/:id/availability` |
| VENDEDOR | `PUT` y `DELETE /devices/token` |

## Roles y seguridad

- Roles: `CLIENTE` y `VENDEDOR`, validados en cada endpoint protegido (401 sin sesión, 403 con rol incorrecto).
- Perfil del usuario autenticado: `GET /api/users/me` (cualquier rol con token válido).
- Autenticación con JWT en el encabezado `Authorization: Bearer <token>`.
- Límite de intentos de inicio de sesión y de mensajes de contacto.