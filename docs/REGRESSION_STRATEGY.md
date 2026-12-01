# Estrategia de pruebas de regresión

**Objetivo:** que un módulo nuevo o modificado (por ejemplo, Órdenes) no dañe lo que ya funcionaba (por ejemplo, Autenticación).

## Selección de casos

Los casos de prueba se **etiquetan por módulo** en el nombre de su `describe`:

| Etiqueta | Módulo | Qué protege |
|---|---|---|
| `REG-AUTH` | Usuarios y autenticación | registro, bcrypt, login/JWT, 401, RBAC, modelo User |
| `REG-CATALOG` | Catálogo | productos y categorías, SKU único, validaciones, permisos admin |
| `REG-ORDERS` | Órdenes | total en servidor, stock, rollback, validación de ítems |
| `REG-FLOW` | Flujo extremo a extremo (Big Bang) | integración de todos los módulos |

Criterios usados para decidir qué entra a la suite de regresión:

1. **Criticidad:** seguridad (JWT, roles), dinero (totales) e inventario (stock).
2. **Dependencia:** si un módulo cambia, se ejecutan las etiquetas de los módulos que lo usan o de los que él depende.
3. **Defectos previos:** todo defecto corregido agrega un caso etiquetado para que no reaparezca.

## Matriz: qué ejecutar según lo que cambió

| Cambió... | Comando | Etiquetas |
|---|---|---|
| Autenticación o middlewares | `npm run test:regression` | todas (afecta a todo) |
| Catálogo | `npm run test:regression:tras-cambio-catalogo` | catálogo + órdenes + flujo |
| **Órdenes** | `npm run test:regression:tras-cambio-ordenes` | auth + catálogo + flujo |
| Solo documentación | no aplica | — |

Un cambio en `errorHandler` o utilidades no etiquetadas se cubre con la suite completa (`npm test`).

## Cuándo se ejecuta

- **Local, antes de cada commit:** la regresión del módulo tocado.
- **En cada push/PR (GitHub Actions):** suite completa más el paso `test:regression`, Newman y Selenium.
- **Antes de la entrega:** `npm test`, `npm run newman`, `npm run test:ui` y JMeter; resultados en `docs/RESULTADOS_PRUEBAS.md`.

## Regresión en otras capas

- **Postman/Newman:** la colección completa (19 peticiones) funciona como regresión de contrato de la API.
- **Selenium:** las 6 pruebas de UI protegen login, catálogo y cierre de sesión.
