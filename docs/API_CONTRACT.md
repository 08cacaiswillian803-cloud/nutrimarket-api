# Contrato de API — NutriMarket

Base URL local: `http://localhost:3000`. Los cuerpos JSON deben usar `Content-Type: application/json`. Los endpoints privados usan `Authorization: Bearer <JWT>`.

## Autenticación

### `POST /api/auth/register`
```json
{"name":"María Pérez","email":"maria@example.com","password":"ClaveSegura123!","phone":"3000000000"}
```
Respuesta `201`: `{ "message": "Cuenta creada", "token": "...", "user": { "_id": "...", "name": "...", "email": "...", "role": "client" } }`. No se acepta el campo role en registro.

### `POST /api/auth/login`
```json
{"email":"cliente@nutrimarket.test","password":"Cliente123!"}
```
Respuesta `200` con token y usuario sin password. Credenciales incorrectas: `401 INVALID_CREDENTIALS`.

### `GET /api/auth/me` y `GET /api/users/me`
Devuelven el usuario asociado al token. `PATCH /api/users/me` acepta `name` y/o `phone`; no permite cambiar el rol ni el correo.

## Catálogo

### `GET /api/products?q=protein&category=<categoryId>&page=1&limit=20`
Devuelve `{ data: [...], pagination: { page, limit, total, pages } }`. Solo productos activos. Query de texto opcional y filtro por categoría.

### Administración de productos
`POST /api/products` (admin):
```json
{"sku":"NM-WHEY-004","name":"Proteína Whey","description":"Descripción","category":"<categoryId>","price":129900,"stock":20}
```
`PATCH /api/products/:id` permite actualizar campos; `PATCH /api/products/:id/deactivate` desactiva sin borrar el histórico. Categorías siguen un patrón similar bajo `/api/categories`.

## Órdenes

`POST /api/orders` (cliente autenticado):
```json
{"items":[{"productId":"<productId>","quantity":2}]}
```
El precio y el nombre se obtienen desde la base de datos. El cliente no puede indicar el total. Respuesta `201` guarda una instantánea de SKU, nombre, precio unitario, cantidad y subtotal. La orden es una simulación; no procesa una tarjeta ni un cobro real. Stock se descuenta en transacción MongoDB.

- `GET /api/orders/mine`: historial del usuario del token.
- `GET /api/orders/:id`: solo dueño o admin.
- `GET /api/orders`: todas las órdenes, solo admin.

## Códigos frecuentes

| HTTP | Uso |
|---|---|
| 200 | Consulta o actualización exitosa |
| 201 | Recurso creado |
| 401 | Token ausente/inválido o credenciales incorrectas |
| 403 | Rol insuficiente o intento de consultar orden ajena |
| 404 | Ruta/recurso inexistente |
| 409 | Correo/SKU/categoría duplicado o stock insuficiente |
| 422 | Validaciones de entrada fallidas |
| 500 | Error inesperado; no expone detalles internos |

Formato de error: `{ "error": { "code": "...", "message": "...", "details": [] } }`. Los detalles aparecen para fallos de validación.
