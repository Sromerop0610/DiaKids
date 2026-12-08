# DiaKids

Aplicación web para ayudar a niños y familias en el seguimiento de la diabetes.
El proyecto usa MongoDB, Express, React y Node.js.

## Equipo

- Jesús Gallardo — QA y despliegue
- Abel Suazo — Database Manager
- Sara Romero — Frontend Lead
- Dayron Torres — Backend Lead

## Requisitos

- Git.
- Node.js 24, recomendado por la guía del proyecto. Los paquetes declaran compatibilidad con Node.js 24, 25 y 26.
- MongoDB Community instalado y en ejecución en `mongodb://127.0.0.1:27017`.
- MongoDB Shell (`mongosh`).

### Iniciar MongoDB

Si el servicio ya está en ejecución, pasa a la comprobación. Si no:

- **Windows:** inicia el servicio «MongoDB» desde Servicios de Windows o en PowerShell como administrador:

  ```powershell
  Start-Service MongoDB
  ```

- **macOS** (instalación Homebrew de MongoDB 9.0):

  ```bash
  brew services start mongodb-community@9.0
  ```

- **Ubuntu:**

  ```bash
  sudo systemctl start mongod
  ```

Comprueba MongoDB antes de arrancar la API:

```bash
mongosh "mongodb://127.0.0.1:27017" --eval "db.runCommand({ ping: 1 })"
```

La respuesta debe incluir `{ ok: 1 }`. Sigue la [guía oficial de instalación de MongoDB](https://www.mongodb.com/docs/manual/installation/) y la [guía de instalación de mongosh](https://www.mongodb.com/docs/mongodb-shell/install/) para tu sistema operativo.

## Instalación desde un clon

Clona el repositorio y entra en su carpeta:

```bash
git clone https://github.com/Sromerop0610/DiaKids.git
cd DiaKids
```

Instala las dependencias del servidor:

```bash
cd server
npm ci
```

Crea `server/.env` a partir del ejemplo. En PowerShell:

```powershell
Copy-Item .env.example .env
```

En macOS/Linux:

```bash
cp .env.example .env
```

El ejemplo configura `MONGODB_URI=mongodb://127.0.0.1:27017/diakids` y `PORT=3000`. Si MongoDB está en otra dirección, cambia `MONGODB_URI` en `server/.env`. No subas ese archivo al repositorio.

En otra terminal, desde la raíz del clon, instala las dependencias del cliente:

```bash
cd client
npm ci
```

## Arranque

Comprueba que MongoDB sigue activo. Abre dos terminales desde la raíz del repositorio.

Terminal 1:

```bash
cd server
npm run dev
```

El servidor se conecta a MongoDB antes de escuchar en `127.0.0.1:3000`. Si falta `MONGODB_URI` o la conexión inicial falla, termina con un mensaje de error.

Terminal 2:

```bash
cd client
npm run dev
```

Vite sirve la portada en <http://127.0.0.1:5173> y reenvía `/api` a Express. Si el puerto 5173 ya está ocupado, Vite falla en vez de cambiar silenciosamente a otro puerto.

## Comprobación de la cata

Con MongoDB, Express y Vite activos, consulta la API directamente:

```bash
curl.exe -i http://127.0.0.1:3000/api/health
curl.exe -i http://127.0.0.1:3000/api/no-existe
```

En PowerShell usa `curl.exe`; en macOS/Linux puedes usar `curl` en los mismos comandos. La primera petición devuelve `200` y `{"status":"ok","db":"up"}`. La segunda devuelve `404` con un cuerpo JSON. En la portada, la petición relativa `/api/health` muestra:

| Situación | Resultado HTTP de `/api/health` | Mensaje de la portada |
|---|---:|---|
| API y MongoDB disponibles | `200`, `{"status":"ok","db":"up"}` | «La API responde y MongoDB también.» |
| Express activo, MongoDB no disponible | `503`, `{"status":"error","db":"down"}` | «La API responde, pero MongoDB no está disponible.» |
| Express no disponible | Error del proxy (habitualmente `500`) | «No se ha podido consultar la API.» |

Para comprobar los dos últimos estados manualmente, mantén Vite abierto y detén MongoDB para el `503`; después vuelve a iniciarlo, detén Express y recarga para comprobar el error de conexión. En las herramientas del navegador, pestaña **Red**, verifica que la URL es `http://127.0.0.1:5173/api/health` y que los estados son `200`, `503` y error del proxy, respectivamente. Al parar Express la página de React debe seguir visible.

## Pruebas y lint

Ejecuta cada comando desde la carpeta indicada:

```bash
cd server
npm test
npm run lint
```

```bash
cd client
npm test
npm run lint
```

Las pruebas del servidor ejercitan el contrato `200`, `503` y el `404` JSON; las del cliente cubren las respuestas `200`, `503`, el error de conexión y las respuestas inesperadas.

**Reproducción desde un clon limpio:** este README describe los pasos, pero todavía no se ha registrado una ejecución realizada por otra persona desde un clon limpio. Esa comprobación sigue pendiente; no se considera evidencia de que se haya reproducido correctamente hasta que un compañero la complete y deje el resultado en la issue correspondiente.

## Documentación del proyecto

- [Propuesta](docs/PROPUESTA.md)
- [Contrato](docs/CONTRATO.md)
- [Propuesta local de backlog, sprints y mapa de datos](docs/BACKLOG-Y-PLAN.md)
- [Tablero GitHub Projects](https://github.com/users/Sromerop0610/projects/4)
