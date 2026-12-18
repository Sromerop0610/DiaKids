# Backlog y plan de sprints · DiaKids

**Estado:** propuesta lista para revisar en planning y trasladar al GitHub Project.  
**IDs DKS:** identificadores de borrador, no son números de issue de GitHub.  
**Equipo:** Sara (Frontend Lead), Dayron (Backend Lead), Abel (Database Manager), Jesús (QA y despliegue). El responsable indicado es una sola persona; los demás pueden apoyar y revisar.

**Tablero del equipo:** [GitHub Projects · DiaKids](https://github.com/users/Sromerop0610/projects/4)

## Alcance priorizado

El MVP se basa en `docs/propuesta/02-viabilidad-tecnica.md` y `docs/propuesta/03-objetivos-y-alcance.md`:

1. Cuentas de niño/a y tutor, perfiles infantiles y vínculo autorizado entre ellos.
2. Registro manual de glucosa y comidas.
3. Parámetros de cálculo configurados por el tutor y flujo de cálculo, confirmación y registro de bolus.
4. Consulta del historial del menor por su tutor.
5. Interfaz web mobile-first, control de permisos y pruebas.

**No entra en este plan:** integración con sensores o bombas, app nativa, push/SMS/email, diagnóstico o recomendación médica automática, ni avatar/desbloqueables. El quiz educativo aparece como futuro/COULD en un documento y como objetivo de validación en otro; se deja como *stretch* hasta que el Product Owner confirme alcance y capacidad. Los recordatorios in-app y el resumen semanal son SHOULD, no deben retrasar el MVP.

## Calendario y campo Sprint

Configurar en el GitHub Project el campo de iteración **Sprint** con estos valores. Cada sprint cierra a las 23:59 del último día:

| Iteración | Fechas |
|---|---|
| Sprint 2 | mié 2/12/2026 – mar 8/12/2026 |
| Sprint 3 | mié 9/12/2026 – mar 15/12/2026 |
| Sprint 4 | mié 16/12/2026 – jue 7/1/2027 |
| Sprint 5 | vie 8/1/2027 – jue 14/1/2027 |
| Sprint 6 | vie 15/1/2027 – jue 21/1/2027 |
| Sprint 7 | vie 22/1/2027 – jue 28/1/2027 |
| Sprint 8 | vie 29/1/2027 – jue 4/2/2027 |
| Sprint 9 | vie 5/2/2027 – jue 11/2/2027 |

Cada issue debe tener una única persona asignada, prioridad, etiqueta (`feature`, `quality`, `security` o `stretch`) e iteración `Sprint`. No asignar una issue a más de un sprint. El sprint 9 queda para errores, pruebas y documentación: no se empieza funcionalidad nueva.

## Issues listas para el Sprint 2

Estas cuatro issues son la propuesta para empezar el miércoles 2/12. Las estimaciones son iniciales

### DKS-S2-01 · Automatizar comprobaciones de cliente y servidor
- **Tipo:** Tarea técnica · **Prioridad:** bloqueante · **Responsable:** Sara · **Sprint:** 2
- **Qué hay que hacer:** Añadir GitHub Actions para ejecutar `npm ci`, `npm run lint` y `npm test` en `client/` y `server/` al abrir o actualizar un PR.
- **Hecha cuando:** Los cuatro comandos se ejecutan en CI; un fallo hace fallar el workflow; un PR verde muestra las comprobaciones superadas.
- **Error:** Una dependencia o prueba que falle deja el check rojo y explica qué comando falló; no se marca verde ocultando el error.
- **Estimación:** 2–4 h.

### DKS-S2-02 · Registrar e iniciar sesión con roles de niño y tutor
- **Tipo:** Funcionalidad · **Prioridad:** MUST · **Responsable:** Jesús · **Sprint:** 2
- **Quién / qué necesita:** Niño/a y tutor necesitan una cuenta propia e iniciar sesión para que sus datos y permisos estén separados.
- **Hecha cuando:** Se puede registrar e iniciar sesión como ambos roles; el servidor valida los datos y la contraseña se almacena con hash, nunca en texto claro; las rutas protegidas identifican al usuario y su rol.
- **Error:** Credenciales incorrectas o datos inválidos no crean sesión ni revelan si una cuenta concreta existe; una ruta protegida sin sesión responde 401 y un rol no autorizado, 403.
- **Dependencias:** DKS-S2-01. Acordar mecanismo de sesión/token y guardar secretos solo en variables de entorno.
- **Estimación:** 3–4 h; dividir en autenticación y permisos si excede el límite.

### DKS-S2-03 · Crear perfil infantil y vincularlo con su tutor
- **Tipo:** Funcionalidad · **Prioridad:** MUST · **Responsable:** Dayron · **Sprint:** 2
- **Quién / qué necesita:** Un tutor necesita crear el perfil del menor y obtener acceso autorizado a sus datos.
- **Hecha cuando:** El perfil queda ligado a una cuenta infantil; se crea una relación tutor-menor consultable por el servidor; solo un tutor autorizado puede leerla o gestionarla.
- **Error:** Un vínculo inválido, caducado o ya utilizado se rechaza; usuarios ajenos no pueden consultar ni vincular el perfil.
- **Dependencias:** DKS-S2-02. **Decisión para el planning:** aprobar el mecanismo de vínculo. Recomendación: invitación/código de un solo uso con caducidad; no confiar en un `childId` enviado por el navegador como prueba de permiso.
- **Estimación:** 3–4 h.

### DKS-S2-04 · Crear pantallas responsive de acceso y alta de perfiles
- **Tipo:** Funcionalidad · **Prioridad:** MUST · **Responsable:** Abel · **Sprint:** 2
- **Quién / qué necesita:** Niño/a y tutor necesitan entrar y completar el alta desde un móvil con instrucciones claras.
- **Hecha cuando:** Hay formularios de alta e inicio de sesión para ambos perfiles; validación y mensajes accesibles; tras autenticarse se muestra el estado/perfil correcto y no una pantalla en blanco.
- **Error:** Errores de validación, credenciales incorrectas y API no disponible muestran mensajes comprensibles, conservan lo que sea seguro conservar y permiten reintentar.
- **Dependencias:** DKS-S2-02 y DKS-S2-03; usar mocks hasta que las rutas estén integradas.
- **Estimación:** 3–4 h.

## Backlog propuesto por sprint

Los detalles de cada historia siguen el formato de la plantilla **Funcionalidad** (quién, qué necesita, criterios de aceptación y caso de error). Las tareas de infraestructura pueden usar la plantilla **Tarea**.

### Sprint 3 · Registro manual de glucosa y comidas

#### DKS-S3-01 · Guardar una lectura manual de glucosa
- **Responsable:** Dayron · **Prioridad:** MUST · **Etiqueta:** `feature`
- **Quién / qué:** El niño/a necesita guardar una lectura para consultar su registro.
- **Aceptación:** Guarda valor, unidad y fecha/hora; cada lectura referencia al menor y al autor; solo el menor titular o un tutor vinculado puede crearla; aparece en la API y persiste tras reiniciar.
- **Error:** Rechaza valores vacíos/no numéricos, unidad ausente y usuarios sin permiso; no persiste el dato rechazado.
- **Dependencias:** DKS-S2-02, DKS-S2-03. **Estimación:** 2–4 h.

#### DKS-S3-02 · Registrar glucosa desde una pantalla móvil
- **Responsable:** Sara · **Prioridad:** MUST · **Etiqueta:** `feature`
- **Quién / qué:** El niño/a necesita introducir una lectura de forma sencilla desde el móvil.
- **Aceptación:** Formulario con unidad explícita, validación, confirmación de guardado y lectura accesible con teclado/lector.
- **Error:** Si el servidor falla o rechaza el dato, se informa sin mostrar éxito falso ni perder silenciosamente lo escrito.
- **Dependencias:** DKS-S3-01. **Estimación:** 2–4 h.

#### DKS-S3-03 · Mantener un catálogo inicial de alimentos y guardar comidas
- **Responsable:** Abel · **Prioridad:** MUST · **Etiqueta:** `feature`
- **Quién / qué:** El niño/a necesita anotar alimentos e hidratos asociados a una comida.
- **Aceptación:** Una comida conserva hora, autor, menor, porciones y una instantánea del nombre y carbohidratos usados; el historial no cambia si después se edita el catálogo; la fuente/criterio de los datos del catálogo queda documentada.
- **Error:** No acepta porciones o carbohidratos no válidos ni permite crear registros para menores ajenos.
- **Dependencias:** DKS-S2-03. **Estimación:** 3–4 h.

#### DKS-S3-04 · Elegir alimentos y guardar una comida
- **Responsable:** Sara · **Prioridad:** MUST · **Etiqueta:** `feature`
- **Quién / qué:** El niño/a necesita seleccionar alimentos y cantidades con controles visuales y claros.
- **Aceptación:** Permite añadir/quitar alimentos, revisar el resumen y confirmar; muestra confirmación solo tras respuesta satisfactoria.
- **Error:** Catálogo vacío, entrada inválida o API no disponible producen mensajes y permiten corregir o reintentar.
- **Dependencias:** DKS-S3-03. **Estimación:** 2–4 h.

### Sprint 4 · Parámetros del tutor y cálculo seguro

#### DKS-S4-01 · Configurar parámetros por perfil infantil
- **Responsable:** Jesús · **Prioridad:** MUST · **Etiqueta:** `feature`, `security`
- **Quién / qué:** Un tutor autorizado necesita configurar los parámetros de cálculo del menor a su cargo.
- **Aceptación:** Parámetros ligados a un menor; solo tutores vinculados pueden crear/editar; cada cambio conserva autor y fecha/versión; unidades y campos se validan en servidor.
- **Error:** Un menor ajeno, datos incompletos o valores inválidos no producen cambios.
- **Dependencias:** DKS-S2-03. **Estimación:** 3–4 h.

#### DKS-S4-02 · Acordar y probar la regla de cálculo antes de implementarla
- **Responsable:** Sara · **Prioridad:** bloqueante para el cálculo · **Etiqueta:** `security`
- **Quién / qué:** El equipo necesita una regla explícita y verificable para que la aplicación no invente una dosis.
- **Aceptación:** Product Owner y equipo documentan la fórmula, unidades, límites y fuente profesional fiable; hay casos de prueba revisados independientemente; no se habilita el cálculo con datos clínicos reales antes de esa revisión.
- **Error:** Si faltan parámetros o hay unidades incompatibles, se detiene el cálculo y se explica qué falta; nunca se ofrece una cifra por defecto.
- **Dependencias:** DKS-S4-01. **Decisión obligatoria:** no asumir factores ni valores médicos desde el código o esta planificación. **Estimación:** 2 h de investigación y validación documentada.

#### DKS-S4-03 · Implementar el servicio de cálculo aprobado
- **Responsable:** Abel · **Prioridad:** MUST · **Etiqueta:** `feature`, `security`
- **Quién / qué:** El niño/a necesita que el servidor calcule usando únicamente la regla y parámetros acordados por el equipo.
- **Aceptación:** El cálculo usa la versión de parámetros del menor; la lógica está aislada y tiene pruebas con casos de referencia revisados; el servidor valida unidades, límites y permiso, y no acepta una cifra calculada por el navegador como resultado válido.
- **Error:** Sin parámetros, con configuración desactualizada o datos fuera de los límites acordados, rechaza el cálculo y no devuelve una dosis parcial ni por defecto.
- **Dependencias:** DKS-S4-01 y aprobación completa de DKS-S4-02. Si la regla no se valida, no se implementa ni se simula el cálculo.
- **Estimación:** 3–4 h tras validar la regla.

#### DKS-S4-04 · Mostrar el flujo visual de cálculo al menor
- **Responsable:** Dayron · **Prioridad:** MUST · **Etiqueta:** `feature`
- **Quién / qué:** El niño/a necesita introducir los datos acordados y revisar el resultado de forma clara antes de confirmarlo.
- **Aceptación:** Interfaz paso a paso, unidades visibles, resumen de entradas y parámetros utilizados; no se presenta la cifra como diagnóstico ni recomendación médica.
- **Error:** Si faltan datos, el servidor no está disponible o rechaza el cálculo, no se muestra un resultado anterior como si fuera actual.
- **Dependencias:** DKS-S4-03 (se puede adelantar con mocks tras acordar el contrato). **Estimación:** 2–3 h.

#### DKS-S4-05 · Confirmar y guardar el cálculo en el historial
- **Responsable:** Sara (UI de confirmación/cancelación y tests) + Dayron (endpoint de guardado en historial sin duplicados) · **Prioridad:** MUST · **Etiqueta:** `feature`, `quality`
- **Quién / qué:** El usuario necesita decidir explícitamente si guardar el cálculo realizado.
- **Aceptación:** No se guarda antes de confirmación; al confirmar se conserva el menor, autor, fecha, entradas y versión de parámetros/regla aplicada; los tests verifican la cancelación y el guardado.
- **Error:** Si el guardado falla, no se anuncia éxito ni se duplica automáticamente el registro al reintentar.
- **Dependencias:** Contrato JSON acordado (el endpoint y la UI se pueden desarrollar en paralelo con mocks). **Estimación:** 1–2 h cada parte (3–4 h en total).

### Sprint 5 · Historial y supervisión del tutor

#### DKS-S5-01 · Consultar historial del menor con permisos
- **Responsable:** Dayron · **Prioridad:** MUST · **Etiqueta:** `feature`, `security`
- **Quién / qué:** El tutor necesita consultar las lecturas, comidas y cálculos confirmados del menor vinculado.
- **Aceptación:** API devuelve registros ordenados por fecha y paginados; verifica vínculo activo en servidor; el menor consulta solo sus datos; los cálculos muestran la versión de parámetros aplicada.
- **Error:** Sin sesión responde 401, sin vínculo 403/404 y una página fuera de rango devuelve lista vacía, no un error interno.
- **Dependencias:** DKS-S3-01, DKS-S3-03, DKS-S2-03. **Estimación:** 2–4 h.

#### DKS-S5-02 · Ver historial en el panel familiar
- **Responsable:** Sara · **Prioridad:** MUST · **Etiqueta:** `feature`
- **Quién / qué:** El tutor necesita identificar las lecturas, comidas y cálculos confirmados recientes sin navegar por pantallas complejas.
- **Aceptación:** Muestra fecha, hora, unidad y alimento/cantidad; filtros por periodo y vista adaptable; distingue claramente ausencia de registros de fallo de carga y permite ver el historial de cálculos guardados.
- **Error:** Un fallo de API muestra estado recuperable y no datos de otro perfil.
- **Dependencias:** DKS-S5-01. **Estimación:** 3–4 h.

#### DKS-S5-03 · Probar permisos de acceso a datos de menores
- **Responsable:** Jesús · **Prioridad:** MUST · **Etiqueta:** `security`, `quality`
- **Quién / qué:** El equipo necesita demostrar que un usuario no puede leer o cambiar datos de otra familia.
- **Aceptación:** Tests cubren niño titular, tutor vinculado, tutor no vinculado y usuario anónimo para perfiles, lecturas, comidas y parámetros; checks pasan en CI.
- **Error:** Toda petición no autorizada falla cerrada; no devuelve datos personales en el cuerpo o logs.
- **Dependencias:** DKS-S2-02, DKS-S2-03 y endpoints de S3–S5. **Estimación:** 2–4 h.

### Sprint 6 · Validación de tareas principales

#### DKS-S6-01 · Mejorar la portada y navegación hacia tareas diarias
- **Responsable:** Sara · **Prioridad:** MUST · **Etiqueta:** `feature`
- **Quién / qué:** Niño/a y tutor necesitan llegar a registrar o consultar datos desde una portada simple.
- **Aceptación:** Accesos distintos por rol a registro, calculadora e historial; navegación usable a 320 px y con teclado; no expone enlaces no autorizados.
- **Error:** Si el perfil no está completo, explica el paso pendiente y no deja entrar en una tarea que requiere ese dato.
- **Dependencias:** S2–S5. **Estimación:** 2–4 h.

#### DKS-S6-02 · Validar recorridos con datos ficticios
- **Responsable:** Jesús · **Prioridad:** MUST · **Etiqueta:** `quality`
- **Quién / qué:** El equipo necesita comprobar los recorridos de niño/a y tutor con personas de prueba sin usar datos de salud reales.
- **Aceptación:** Guion cubre alta/vínculo, lectura, comida, cálculo confirmado e historial; registra tiempos, bloqueos y resultados anonimizados; objetivo OE1: al menos 3 de 4 niños registran correctamente en menos de 120 segundos sin ayuda; objetivo OE3: al menos 3 de 4 tutores localizan e interpretan el último registro en menos de 90 segundos.
- **Error:** Si un participante no puede completar una tarea, se registra como fallo y no se sustituye por una explicación del moderador.
- **Dependencias:** S2–S5. Usar cuentas y datos ficticios; realizar cualquier prueba con menores con autorización y supervisión adecuadas. **Estimación:** 2–4 h más disponibilidad de participantes.

### Sprint 7 · Mejoras condicionadas a capacidad

#### DKS-S7-01 · Completar una actividad educativa breve
- **Responsable:** Sara · **Prioridad:** STRETCH (OE2) · **Etiqueta:** `stretch`
- **Quién / qué:** El niño/a necesita aprender conceptos básicos mediante contenido comprensible.
- **Aceptación:** Contenido educativo revisado por el equipo, lenguaje adecuado y una actividad breve de cinco preguntas; objetivo OE2: al menos 3 de 4 participantes infantiles responden correctamente 3 o más preguntas.
- **Error:** Si el contenido no carga, se puede reintentar y no se pierde el progreso.
- **Dependencias:** Product Owner confirma que el módulo educativo entra en el MVP. No sustituye consejo profesional.
- **Estimación:** 2–4 h.

#### DKS-S7-02 · Guardar resultado de actividad sin gamificación compleja
- **Responsable:** Abel · **Prioridad:** STRETCH (OE4) · **Etiqueta:** `stretch`
- **Quién / qué:** El niño/a necesita ver que completó una actividad, y el tutor poder supervisar esa actividad.
- **Aceptación:** Guarda actividad, fecha y resultado mínimo necesario; objetivo OE4: al menos 3 de 4 participantes completan autónomamente una actividad de seguimiento y otra educativa y reciben el reconocimiento previsto; no registra datos de salud como recompensa ni incorpora avatar, niveles o compras.
- **Error:** Reintentos no duplican resultados y una cuenta no puede ver el progreso de otra.
- **Dependencias:** DKS-S7-01 y decisión de alcance del PO. **Estimación:** 2–4 h.

#### DKS-S7-03 · Configurar recordatorios dentro de la aplicación
- **Responsable:** Dayron · **Prioridad:** SHOULD · **Etiqueta:** `stretch`
- **Quién / qué:** Un tutor necesita configurar recordatorios que el menor pueda consultar al entrar.
- **Aceptación:** Tutor vinculado configura y desactiva horarios; el menor ve sus recordatorios; zona horaria y días se muestran claramente.
- **Error:** Hora inválida o usuario no autorizado no guarda cambios; sin conexión se informa y se permite reintentar.
- **Dependencias:** PO confirma prioridad tras Must; es in-app, no push/SMS/email. **Estimación:** 3–4 h.

### Sprint 8 · Cierre funcional y calidad

#### DKS-S8-01 · Completar pruebas de integración de los recorridos
- **Responsable:** Dayron · **Prioridad:** MUST · **Etiqueta:** `quality`
- **Quién / qué:** El equipo necesita demostrar que cliente, API y MongoDB completan un recorrido de extremo a extremo.
- **Aceptación:** Prueba reproducible de lectura y comida; tutor autorizado ve el historial; casos de error de API y base de datos documentados; CI ejecuta pruebas aisladas y repetibles.
- **Error:** Un servicio desconectado genera estado visible; la prueba no depende de credenciales ni datos personales reales.
- **Dependencias:** S2–S5. **Estimación:** 3–4 h.

#### DKS-S8-02 · Corregir accesibilidad y diseño mobile-first
- **Responsable:** Sara · **Prioridad:** MUST · **Etiqueta:** `quality`
- **Quién / qué:** Niño/a y tutor necesitan completar los recorridos en móvil y con tecnologías de asistencia.
- **Aceptación:** Formularios etiquetados, foco visible, contraste revisado, errores anunciados y controles táctiles suficientes; revisión en móvil y escritorio.
- **Error:** Ningún estado esencial se comunica solo con color; errores no desplazan el foco de forma inesperada.
- **Dependencias:** S2–S7. **Estimación:** 2–4 h.

#### DKS-S8-03 · Revisar privacidad, configuración y datos de prueba
- **Responsable:** Abel · **Prioridad:** MUST · **Etiqueta:** `security`
- **Quién / qué:** El equipo necesita evitar exponer credenciales o información de salud.
- **Aceptación:** Sin secretos en Git; `.env.example` no tiene valores reales; datos de tests son ficticios; permisos se validan en servidor; README explica variables y límites del prototipo.
- **Error:** Configuración incompleta falla con mensaje claro y no registra secretos en logs.
- **Dependencias:** S2–S7. **Estimación:** 2–4 h.

#### DKS-S8-04 · Verificar instalación desde un clon limpio
- **Responsable:** Jesús · **Prioridad:** MUST · **Etiqueta:** `quality`
- **Quién / qué:** Otra persona del equipo necesita reproducir la instalación siguiendo únicamente el README.
- **Aceptación:** En clon limpio ejecuta `npm ci`, `npm run lint` y `npm test` en ambas carpetas, configura MongoDB, arranca cliente/servidor y prueba la portada; anota sistema operativo y resultado en la issue.
- **Error:** Cada fallo se documenta con pasos y salida relevante; no se marca terminado hasta resolverlo o dejar un bloqueo explícito.
- **Dependencias:** README actualizado, DKS-S8-01 y DKS-S8-03. **Estimación:** 2–4 h.

### Sprint 9 · Estabilización y defensa

#### DKS-S9-01 · Resolver errores bloqueantes y regresiones
- **Responsable:** Jesús · **Prioridad:** MUST · **Etiqueta:** `quality`
- **Quién / qué:** El equipo necesita una versión estable para la defensa.
- **Aceptación:** Casos críticos de login, permisos, registro, cálculo confirmado e historial probados; bugs con prioridad alta resueltos; PR revisados y CI verde.
- **Error:** No se añade alcance nuevo; lo no esencial se registra para después de la defensa.
- **Dependencias:** Bugs detectados en Sprint 8. **Estimación:** 2–4 h, replanificar según incidencias.

#### DKS-S9-02 · Preparar documentación y demostración reproducible
- **Responsable:** Sara · **Prioridad:** MUST · **Etiqueta:** `quality`
- **Quién / qué:** El equipo necesita enseñar el recorrido del MVP sin datos reales.
- **Aceptación:** Guion corto cubre perfil infantil, tutor, registros e historial; se usan cuentas y datos ficticios; instrucciones de arranque y limitaciones están actualizadas.
- **Error:** Si la demo no puede usar MongoDB, se explica el bloqueo; no se presenta un mock como persistencia real.
- **Dependencias:** DKS-S9-01. **Estimación:** 2–4 h.

## Mapa de datos propuesto

Los documentos de salud pertenecen al menor y se referencian por `childId`; cada petición comprueba autenticación y vínculo activo en el servidor. No se confía en el identificador que envíe el cliente. Mantener el mínimo de información, usar datos ficticios para pruebas y no guardar resultados médicos hasta que el usuario confirme.

| Entidad / colección | Datos principales | Relación y decisión | Consulta que justifica el diseño |
|---|---|---|---|
| `users` | `name`, `email` normalizado, `passwordHash`, `role` (`child`/`guardian`), `createdAt` | Una cuenta por persona; credenciales separadas del perfil infantil. | Login por email único; comprobar rol antes de servir endpoints. Índice único en email. |
| `childProfiles` | `userId`, apodo, fecha mínima necesaria, `createdAt` | Referencia 1:1 al usuario infantil; no incrustar datos del tutor. | Cargar perfil del menor desde la cuenta y no copiar credenciales. Índice único en `userId`. |
| `guardianChildLinks` | `guardianId`, `childProfileId`, `status`, `createdAt`, `revokedAt` | Colección aparte para relación N:M, revocación y varias personas cuidadoras; referencias a `users` y `childProfiles`. | Autorizar “¿este tutor puede leer este menor?” con vínculo activo. Índices por tutor/estado y menor/estado. |
| `linkInvitations` (si se aprueba el código) | `childProfileId`, `tokenHash`, `expiresAt`, `usedAt`, `createdBy` | Invitaciones efímeras separadas del perfil; guardar hash del token y eliminar/expirar registros usados. | Canjear una invitación una sola vez; índice TTL por `expiresAt`. |
| `glucoseRecords` | `childId`, `createdBy`, `value`, `unit`, `measuredAt`, `createdAt` | Una lectura por documento; referencias para historia y autoría. | Obtener últimas lecturas de un menor por fecha. Índice compuesto `{ childId, measuredAt: -1 }`. |
| `meals` | `childId`, `createdBy`, `consumedAt`, `items[]` con nombre y carbohidratos usados | Referencia al menor; incrustar una instantánea pequeña de alimentos/porciones para que el historial no cambie si cambia el catálogo. | Consultar la comida completa de un menor por fecha. Índice `{ childId, consumedAt: -1 }`. |
| `calculatorSettings` | `childId`, parámetros, unidades, `version`, `updatedBy`, `updatedAt` | Un documento versionado por cambio y referencias al menor y tutor; conservar versiones usadas por cálculos confirmados. | Cargar configuración vigente por menor y explicar qué versión se utilizó. Validar permisos y unidades. |
| `bolusRecords` | `childId`, `createdBy`, entradas, resultado confirmado, `settingsVersion`, `createdAt` | Documento independiente, enlazado por referencia a menor y autor; guardar solo tras confirmación explícita. | Historial/auditoría sin modificar lecturas o comidas originales. Índice `{ childId, createdAt: -1 }`. |
| `educationContent` / `quizAttempts` | Contenido público; intento con `childId`, actividad, respuestas/resultados mínimos y fecha | Contenido compartido; intentos separados y referenciados al menor si el PO aprueba el módulo. | Cargar contenido común sin duplicarlo y consultar progreso por menor. |
| `reminders` | `childId`, `createdBy`, hora, días, `enabled` | Documento separado por horario y menor; no emite notificaciones externas en este alcance. | Consultar próximos recordatorios y permitir al tutor editarlos/revocarlos. Solo si se aprueba el SHOULD. |

### Restricciones y decisiones de datos

- Los cuidadores acceden a registros de un menor únicamente mediante un `guardianChildLinks` activo; niños acceden a su propio perfil.
- No guardar email del tutor duplicado en registros; usar identificadores de referencia.
- Mantener los alimentos consumidos como instantáneas dentro de `meals.items[]`, porque el historial debe preservar los valores empleados en ese momento.
- No incrustar listas ilimitadas de glucosas, comidas o cálculos dentro del perfil: crecen sin límite y se consultan/paginan por fecha.
- Incluir `createdBy` para distinguir quién registró un dato; registrar también las fechas con zona horaria/UTC.
- Las cuentas, lecturas, alimentos y resultados de tests de desarrollo deben ser ficticios. El prototipo no es un sistema clínico.
- No definir fórmula, factores, límites ni alimentos terapéuticos por intuición. La funcionalidad de bolus queda bloqueada hasta acordar fuente y casos de prueba revisados por el equipo.

## Decisiones para aprobar en planning

1. **Mecanismo de vinculación tutor-menor:** aceptar o sustituir la invitación/código de un solo uso propuesto en DKS-S2-03.
2. **Cálculo de bolus:** identificar fuente, unidades y validación profesional; no se puede estimar ni programar una fórmula no confirmada.
3. **Educación y puntos:** decidir si el quiz/resultado forma parte del MVP o queda como stretch; no implementar avatar ni recompensas complejas.
4. **Catálogo de alimentos:** decidir fuente, alcance inicial y atribución de los datos de hidratos.
5. **Product Owner y responsable de cada issue:** los nombres sugeridos son responsables técnicos según `docs/propuesta/04-recursos.md`; deben confirmarse en planning.

## Definition of Done para las issues

- Criterios verificables y caso de error cubiertos por pruebas.
- Lint y tests pertinentes en verde; sin secretos ni datos reales.
- Cambios integrados en `develop` mediante PR revisado y aprobado por otra persona; nadie integra su propio PR.
- Campo `Sprint`, responsable, prioridad y estado del tablero actualizados.
- En Sprint 9, documentación y demo reproducibles desde un clon limpio.
