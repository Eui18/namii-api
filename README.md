# Ñamii API

API REST de Ñamii (descubrimiento de establecimientos de comida y bebidas). Node.js + TypeScript + Express 5 + MySQL.

- **URL de producción (HTTPS):** `https://<TU-DOMINIO>/api` (completar cuando esté desplegada)
- **Documentación de la API:** `openapi.json` (OpenAPI 3; se abre en https://editor.swagger.io o se importa en Postman)
- **App Android:** https://github.com/Eui18/namii-app

## Requisitos

- Node.js 20 o superior
- MySQL 8
- Cuenta de Cloudinary (para las imágenes)

## Ejecución local

1. Instala dependencias:
   ```bash
   npm install
   ```
2. Crea la base de datos (una sola vez, en una base vacía):
   ```bash
   mysql -u <usuario> -p < database/schema.sql
   ```
3. Copia `.env.example` a `.env` y completa los valores: base de datos, `JWT_SECRET` de al menos 32 caracteres y credenciales de Cloudinary. No subas el `.env` al repositorio.
4. Inicia en modo desarrollo:
   ```bash
   npm run dev
   ```
   La API queda en `http://localhost:3000/api` (prueba: `GET /api/health`).

## Despliegue detrás de Nginx y HTTPS

1. Compila y arranca:
   ```bash
   npm run build
   npm start
   ```
2. En el `.env` del servidor pon `TRUST_PROXY=true`. Así la API respeta `X-Forwarded-For` y `X-Forwarded-Proto` que envía Nginx, y el límite de intentos usa la IP real del cliente. En desarrollo déjalo en `false`: con `true` y sin proxy real, cualquiera podría falsificar su IP.
3. Usa `deploy/nginx.conf.example` como base: redirige HTTP a HTTPS, usa los certificados de Let's Encrypt (`certbot --nginx`) y reenvía a `127.0.0.1:3000`. Reemplaza `TU-DOMINIO`.
4. En el Security Group abre solo los puertos 80 y 443; el 3000 no debe quedar público.

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor con recarga automática |
| `npm run build` | Compila a `dist/` |
| `npm start` | Ejecuta la versión compilada |
| `npm test` | Pruebas unitarias y de integración |

## Estructura

```
src/
  routes/        rutas y middlewares de autenticación y rol
  controllers/   lectura de la petición y respuesta HTTP
  services/      reglas de negocio
  repositories/  acceso a MySQL (interfaz + implementación)
  dtos/ models/ utils/ middlewares/ config/ container/
tests/           pruebas de servicios, rutas y utilidades
database/        schema.sql
deploy/          ejemplo de configuración de Nginx
```

## Roles y seguridad

- Roles: `CLIENTE` y `VENDEDOR`, validados en cada endpoint protegido (401 sin sesión, 403 con rol incorrecto).
- Perfil del usuario autenticado: `GET /api/users/me` (cualquier rol con token válido).
- Autenticación con JWT en el encabezado `Authorization: Bearer <token>`.
- Límite de intentos de inicio de sesión y de mensajes de contacto.
