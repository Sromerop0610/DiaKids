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

## Endpoint `POST /api/glucose`

Registra una lectura manual de glucosa. Requiere `Authorization: Bearer <token>` con rol `nino` o `tutor`. El autor se obtiene del token; un `createdBy` enviado en el cuerpo se ignora.

El menor no envía `childProfileId`: el servidor usa el perfil vinculado a su cuenta. El tutor sí lo envía para elegir uno de los perfiles infantiles que tiene vinculados.

| Campo | Tipo | Obligatorio | Descripción |
| --- | --- | --- | --- |
| `childProfileId` | `string` | Solo `tutor` | Identificador del perfil infantil vinculado. El menor no debe enviarlo; si lo envía, se ignora. |
| `value` | `number` | Sí | Glucosa medida; número finito y positivo. No se convierten cadenas ni booleanos. |
| `unit` | `string` | Sí | Unidad admitida: `mg/dL` o `mmol/L`. |
| `measuredAt` | `string` | Sí | Fecha y hora en ISO 8601 con zona horaria, por ejemplo `2026-12-14T09:45:00.000Z`. |

Respuesta `201`:

```json
{
  "status": "ok",
  "record": {
    "id": "674000000000000000000001",
    "childProfileId": "674000000000000000000002",
    "createdBy": "674000000000000000000003",
    "value": 120,
    "unit": "mg/dL",
    "measuredAt": "2026-12-14T09:45:00.000Z",
    "createdAt": "2026-12-14T09:46:00.000Z"
  }
}
```

Petición correcta de un tutor:

```bash
curl -i -X POST http://localhost:3000/api/glucose \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN_TUTOR" \
  -d '{
    "childProfileId": "674000000000000000000002",
    "value": 120,
    "unit": "mg/dL",
    "measuredAt": "2026-12-14T09:45:00.000Z"
  }'
```

Petición correcta del menor: sin `childProfileId`.

```bash
curl -i -X POST http://localhost:3000/api/glucose \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN_NINO" \
  -d '{
    "value": 6.7,
    "unit": "mmol/L",
    "measuredAt": "2026-12-14T09:45:00.000Z"
  }'
```

Petición incorrecta: `value` es booleano, no un número.

```bash
curl -i -X POST http://localhost:3000/api/glucose \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN_NINO" \
  -d '{
    "value": true,
    "unit": "mg/dL",
    "measuredAt": "2026-12-14T09:45:00.000Z"
  }'
```

Errores principales:

| Estado | Código | Situación |
| --- | --- | --- |
| `400` | `INVALID_GLUCOSE_RECORD` | Falta un campo, el tutor no envía un `childProfileId` con formato válido, o el valor, la unidad o la fecha no son válidos. No se guarda nada. |
| `401` | — | Falta el token o no es válido. |
| `403` | — | El rol del token no es `nino` ni `tutor`. |
| `404` | `PROFILE_NOT_FOUND` | El menor no tiene perfil vinculado a su cuenta, o el perfil del tutor no existe o no tiene vínculo activo. No se guarda nada. |

No se han definido límites clínicos de glucosa. Este endpoint solo registra; no interpreta ni recomienda dosis. La consulta del historial (`GET /api/glucose`) queda para otra fase.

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
