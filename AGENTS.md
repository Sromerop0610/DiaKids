# AGENTS.md · DiaKids

DiaKids es una aplicación web para niños con diabetes tipo 1 y sus padres o tutores que permite registrar la glucosa y consultar su evolución, con supervisión desde la cuenta vinculada del adulto.

## Proyecto y estructura

El repositorio tiene dos proyectos npm independientes: `client/` para React con Vite y `server/` para Express con Mongoose y MongoDB. En el servidor, usa esta distribución:

| Carpeta | Responsabilidad |
| --- | --- |
| `server/src/routes/` | Define los endpoints y conecta cada ruta con sus middlewares y su controlador. Empieza aquí al añadir una ruta de API. |
| `server/src/controllers/` | Procesa las peticiones y prepara las respuestas HTTP. |
| `server/src/models/` | Define los esquemas y modelos de Mongoose. |
| `server/src/middlewares/` | Aplica la autenticación, los permisos, la validación reutilizable y el manejo centralizado de errores. |
| `server/src/config/` | Configura la conexión a MongoDB y los ajustes del servidor. |

## Comandos y pruebas

Ejecuta cada comando desde el directorio indicado, relativo a la raíz del repositorio. Usa dos terminales para levantar cliente y servidor.

| Directorio | Arrancar | Probar | Pasar el linter |
| --- | --- | --- | --- |
| `client/` | `npm run dev` | `npm test` | `npm run lint` |
| `server/` | `npm run dev` | `npm test` | `npm run lint` |

Guarda las pruebas de interfaz en `client/tests/` y las de API en `server/tests/`. Los comandos y las carpetas de pruebas son convenciones propuestas para el arranque del proyecto. Contrasta los comandos con los scripts de cada `package.json` y confirma las carpetas con el estudio al preparar el proyecto. Si falta un script, indica cuál y deja constancia de la comprobación pendiente.

Antes de entregar un cambio, ejecuta las pruebas y después el linter de cada proyecto afectado. Cada cambio de API debe incluir una prueba del caso correcto y al menos una del error contemplado en la issue o de una denegación de permisos. Para un recurso protegido de DiaKids, un caso de denegación es que un tutor intente consultar los registros de un menor con el que no está vinculado.

## Configuración común

- El servidor lee `PORT` y usa `3000` por defecto. El cliente usa el puerto `5173`.
- El servidor lee la conexión a MongoDB de `MONGODB_URI` en `server/.env`.
- La cata consulta `GET /api/health`. Debe recibir HTTP `200` cuando MongoDB esté disponible y HTTP `503` cuando falle la conexión. Con el servidor en el puerto por defecto, compruébalo con `curl -i http://localhost:3000/api/health` en ambos estados, usando una base de pruebas.

## Estilo e idioma

- Usa JavaScript con módulos ES (`import` y `export`). Escribe en español las explicaciones al equipo y en inglés los nombres de código, las rutas de API y los mensajes de commit.
- Para documentación, toma `server/README.md` como referencia de estilo: títulos breves y listas por responsabilidad. Cuando exista código, el estudio elegirá un fichero JavaScript de referencia.

## Datos y seguridad

- Amplía el modelo de Mongoose según las consultas que necesite cada funcionalidad. Valida las entradas en el servidor y pasa los errores al middleware central, que debe evitar devolver trazas o detalles internos.
- Comprueba en el servidor los permisos sobre cada recurso privado antes de leerlo o modificarlo. Para los registros de un menor, verifica la identidad, el rol (`child` o `guardian`) y la relación con ese perfil. El menor accede a sus propios registros y el tutor a los de los menores que tiene vinculados, según los permisos de la operación.
- Usa datos ficticios en las pruebas, los ejemplos y las demostraciones. Guarda los secretos en `.env` y mantenlo fuera de Git. En `.env.example` incluye únicamente nombres de variables y valores de ejemplo. Las sesiones del agente se registran: mantén las credenciales, los datos personales y los datos de salud reales fuera del chat.

## Git y permisos

- **Siempre.** Trabaja en una rama `feature/<n.º>-<tarea>` creada desde `develop` para cada issue. Revisa sus criterios de aceptación y el estado de Git antes de editar. El estudio decide el diseño y el alcance, y el agente implementa lo aprobado. Si queda una decisión abierta, usa `[PREGUNTA]` para pedir la propuesta del estudio y espera su respuesta antes de editar. Comunica las comprobaciones realizadas y las pendientes al entregar el cambio.
- **Con permiso previo.** Pide autorización para añadir dependencias, cambiar el contrato de la API o el modelo de datos, borrar datos o ficheros, modificar trabajo ajeno o tocar `AGENTS.md`, las skills o la CI. Haz commit o push solo si el estudio te lo pide expresamente.
- **Integración.** Abre una pull request hacia `develop` cuando lo autorice el estudio. La integración requiere la revisión de otra persona del equipo. Comprueba en la revisión los criterios de aceptación de la issue y las convenciones del proyecto.
- **Prohibido.** No publiques secretos, credenciales ni datos personales. No desactives pruebas, reglas del linter ni controles de acceso para conseguir que un cambio pase. No integres directamente en `develop` o `main`.

## Skills

Carga y aplica siempre la skill `metodo-dawfs` de `.opencode/skills/metodo-dawfs/SKILL.md`
antes de diseñar, implementar, dividir trabajo en issues o depurar en este proyecto.
Si no puedes cargarla, avisa al estudio y espera a que esté disponible antes de
continuar con esa tarea.

- Carga y aplica `security-best-practices` siempre que la tarea toque entradas de usuario, autenticación, permisos o datos.
- Carga `mongodb-schema-design` al diseñar o revisar esquemas de Mongoose, índices o patrones de consulta de MongoDB.
- Carga `web-design-guidelines` al diseñar o revisar pantallas, formularios y componentes de React, especialmente su accesibilidad y su uso en móvil.
- Carga `webapp-testing` al verificar recorridos de usuario o reproducir fallos de interfaz en el navegador. Usa una instancia local y datos ficticios.
- Carga `gh-fix-ci` cuando el estudio pida diagnosticar un fallo de GitHub Actions en una pull request. Revisa los logs y presenta la causa y la propuesta al equipo. Pide permiso antes de editar la CI.
- Carga `pino` al añadir o revisar los logs de Express. Registra el método, el patrón de ruta, el estado HTTP, la duración y un identificador de petición generado por el servidor. Mantén fuera de los logs las mediciones de glucosa, los identificadores de menores, los cuerpos de las peticiones, las cookies, los tokens y las credenciales.

Consulta [.opencode/skills/FUENTES.md](.opencode/skills/FUENTES.md) para conocer el origen, la versión, la licencia y el motivo de cada elección.
