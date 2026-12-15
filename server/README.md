# Módulo Backend (`/server`)

En esta carpeta se desarrollará el servidor, la lógica de negocio y la API REST utilizando **Node.js**, **Express** y **MongoDB**.

## Contenido y estructura futura
* **API REST:** Rutas y controladores para recibir y enviar la información de los usuarios.
* **Base de datos:** Modelos de datos y esquemas en MongoDB (usuarios, registros de glucosa, etc.).
* **Seguridad y Lógica:** Autenticación de usuarios, validaciones y tratamiento de los datos.
* **Configuración:** Variables de entorno y ajustes del servidor.

## Variables de entorno

Copia `.env.example` a `.env` y ajusta los valores. No versiones `.env`.

| Variable | Uso |
| --- | --- |
| `MONGODB_URI` | Conexión a la base de datos. |
| `PORT` | Puerto del servidor; `3000` por defecto. |
| `JWT_SECRET` | Secreto para firmar los tokens de sesión. |
| `JWT_EXPIRES_IN` | Duración del token; `1h` por defecto. |
| `LINK_CODE_SECRET` | Secreto de al menos 16 caracteres para hashear los códigos de vinculación. |

## Catálogo inicial de alimentos

El catálogo vive en la colección `foods` y se carga con:

```bash
npm run seed:foods
```

- Requiere `MONGODB_URI` en `server/.env`; el script asegura antes los índices del modelo.
- Es idempotente: hace `upsert` por `slug` con `$setOnInsert`, así que repetirlo no duplica alimentos ni pisa una edición manual del catálogo.

## API de alimentos y comidas

Las rutas de esta sección exigen sesión (`Authorization: Bearer <token>`), aceptan los roles `nino` y `tutor`, y responden con `Cache-Control: no-store`. Los errores tienen la forma `{ "status": "error", "message": "…", "code": "…" }`; el `401` de sesión sólo lleva `status` y `message`.

### `GET /api/foods`

Devuelve el catálogo ordenado por comida (`desayuno`, `fruta`, `comida`, `merienda`) y, dentro de cada una, por nombre.

```json
{
  "status": "ok",
  "foods": [
    {
      "id": "…",
      "slug": "leche-entera-vaso",
      "name": "Leche entera",
      "category": "desayuno",
      "portionLabel": "1 vaso (200 ml)",
      "carbsPerPortion": 10
    }
  ]
}
```

- Sin sesión o con token no válido: `401`.
- Catálogo vacío: `200` con `foods: []`.

### `POST /api/meals`

Guarda una comida con una instantánea de los alimentos usados.

```json
{
  "childProfileId": "…",
  "eatenAt": "2026-12-15T11:30:00.000Z",
  "items": [{ "foodId": "…", "portions": 1.5 }]
}
```

- `eatenAt`: fecha ISO-8601 con hora y zona horaria (`Z` o `±hh:mm`), no futura.
- `items`: entre 1 y 30 líneas; `portions` es un número entre `0.25` y `20` (se redondea a 2 decimales).
- `childProfileId`: lo envía el tutor para indicar el menor vinculado; el niño lo omite porque el servidor saca su perfil del token, y se rechaza si indica otro perfil.
- Cada línea sólo aporta `foodId` y `portions`: `name`, `portionLabel` y `carbsPerPortion` se copian del catálogo del servidor. La línea guarda además `carbs` (porciones × hidratos por porción, redondeado a 2 decimales) y la comida guarda `totalCarbs` como suma de las líneas ya redondeadas. Si después se edita el alimento en el catálogo, la comida guardada no cambia.

Respuesta `201`:

```json
{
  "status": "ok",
  "meal": {
    "id": "…",
    "childProfileId": "…",
    "createdBy": "…",
    "eatenAt": "2026-12-15T11:30:00.000Z",
    "items": [
      {
        "foodId": "…",
        "name": "Manzana",
        "portionLabel": "1 manzana mediana (150 g)",
        "carbsPerPortion": 15,
        "portions": 1.5,
        "carbs": 22.5
      }
    ],
    "totalCarbs": 22.5,
    "createdAt": "2026-12-15T12:00:00.000Z"
  }
}
```

- `401` sin sesión o con token no válido.
- `403 NOT_AUTHORIZED` si el usuario no tiene el rol o el niño indica otro `childProfileId`.
- `404 PROFILE_NOT_FOUND` si el tutor no tiene vínculo activo con el menor.
- `400 INVALID_CHILD_PROFILE`, `400 INVALID_MEAL` o `400 UNKNOWN_FOOD` si falta un dato, no es válido o el alimento no está en el catálogo; en esos casos no se guarda nada.

### Fuente y criterio del catálogo

Los 18 alimentos de `src/data/initialFoods.js` son **datos ficticios de prototipo**, inspirados en el orden de magnitud de las tablas públicas de raciones de hidratos (Fundación para la Diabetes, SED). No se copian de una tabla concreta y **no son de uso clínico** ni sirven para calcular dosis.

## Pruebas de integración con MongoDB

Las pruebas de `tests/integration/` se ejecutan solo si existe `MONGODB_URI_TEST`. La base indicada debe ser de pruebas: el test crea una base derivada con sufijo único y la elimina al terminar.

Con una instancia temporal en el puerto `27018`:

```bash
mkdir -p /tmp/opencode/diakids-mongo
mongod --dbpath /tmp/opencode/diakids-mongo --port 27018 \
  --bind_ip 127.0.0.1 --logpath /tmp/opencode/diakids-mongo.log --fork

MONGODB_URI_TEST=mongodb://127.0.0.1:27018/diakids_test \
JWT_SECRET=test-secret \
LINK_CODE_SECRET=test-link-code-secret-1234567890 \
npm test

mongod --dbpath /tmp/opencode/diakids-mongo --shutdown
```

Sin `MONGODB_URI_TEST`, las pruebas unitarias siguen ejecutándose y las de integración se omiten.
