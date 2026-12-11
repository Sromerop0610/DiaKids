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
