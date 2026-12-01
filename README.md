# ProyectoOptativa

## Nombre del estudio y frase

- Equipo JASD

- Aplicación para ayudar a niños y familias en el seguimiento de la diabetes.

## Problema

- El problema principal es que las aplicaciones actuales para el control de la diabetes infantil son complejas y poco accesibles, lo que genera una carga constante para los padres y no permite a los niños participar en el seguimiento de su enfermedad. Puedes consultar el [análisis detallado del problema de accesibilidad](https://github.com/Sromerop0610/ProyectoOptativa/blob/main/docs/propuesta/01-problema.md) para más información.

## Equipo

### Integrantes:

- Jesus Gallardo
- Abel Suazo
- Sara Romero
- Dayron Torres 

### Roles

- Jesús: QA y despliegue
- Abel: Database manager
- Sara: frontend lead
- Dayron: backend lead

## Stack

- Proyecto desarrollado usando stack MERN
  -  MongoDB
  -  Express
  -  React
  -  Node

## Cómo arrancarlo desde cero

### Requisitos

- Node.js 24 (el proyecto admite las versiones 24, 25 y 26).
- MongoDB Community instalado y en ejecución en `mongodb://127.0.0.1:27017`.
- Git.

### Instalación

Desde la raíz del proyecto, instala las dependencias de cada parte:

```bash
cd server
npm ci
```

Crea `server/.env` copiando `server/.env.example` (en PowerShell: `Copy-Item .env.example .env`; en macOS/Linux: `cp .env.example .env`). Si MongoDB usa otra dirección, actualiza `MONGODB_URI` en ese archivo.

En otra terminal, desde la raíz:

```bash
cd client
npm ci
```

### Arranque y comprobación

Abre dos terminales desde la raíz del proyecto:

```bash
cd server
npm run dev
```

```bash
cd client
npm run dev
```

Abre <http://127.0.0.1:5173>. La portada consulta `/api/health` a través del proxy de Vite y muestra si responden la API y MongoDB. La API solo empieza a escuchar después de conectarse a MongoDB. También puedes comprobarla directamente:

```bash
curl -i http://127.0.0.1:3000/api/health
```

Con la base de datos disponible, devuelve `200` y `{"status":"ok","db":"up"}`. Si MongoDB deja de responder mientras el servidor sigue activo, devuelve `503` y `{"status":"error","db":"down"}`.

### Pruebas y lint

Ejecuta estos comandos desde cada carpeta:

```bash
npm test
npm run lint
```

En una copia limpia, ejecuta `npm ci`, `npm test` y `npm run lint` tanto en `server/` como en `client/`, y después sigue los pasos de arranque anteriores.

## Enlace al tablero:

https://github.com/users/Sromerop0610/projects/4

## Enlace al contrato

https://github.com/Sromerop0610/ProyectoOptativa/blob/main/docs/CONTRATO.md

## Enlace a la propuesta

https://github.com/Sromerop0610/ProyectoOptativa/tree/main/docs/propuesta

## Backlog y plan de sprints

La propuesta de issues, iteraciones y mapa de datos está en [docs/BACKLOG-Y-PLAN.md](docs/BACKLOG-Y-PLAN.md). Es un borrador local pendiente de revisión del Product Owner y de trasladar al GitHub Project.
