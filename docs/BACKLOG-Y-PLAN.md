# Backlog y plan de sprints · DiaKids

**Estado:** borrador local listo para revisión del Product Owner y del equipo; todavía no son issues ni campos actualizados en GitHub.
**Revisado:** 8 de diciembre de 2026.
**Fuentes:** `docs/propuesta/02-viabilidad-tecnica.md`, `docs/propuesta/03-objetivos-y-alcance.md`, `docs/propuesta/04-recursos.md` y calendario oficial de [Sprints](https://ies-rafael-alberti.github.io/DAWFS-26-27/proyectos/sprints/index.html#calendario).

## Alcance del MVP

El MVP se limita a los requisitos marcados **MUST** en la propuesta y al recorrido mínimo que esta describe:

1. Cuentas e inicio de sesión para niño/a y tutor, con permisos por rol.
2. Creación del perfil infantil por el tutor y vínculo autorizado tutor-menor.
3. Registro manual de glucosa.
4. Registro de comidas y de los datos nutricionales que se usarán en el cálculo.
5. Configuración de los parámetros de cálculo por el tutor.
6. Flujo de cálculo de bolus para el niño/a, con confirmación explícita antes de guardar el resultado.
7. El recorrido incluye que el tutor consulte los registros del menor. La propuesta lo etiqueta **SHOULD** en su lista de requisitos, pero también lo incluye en el «recorrido mínimo». Por decisión del solicitante, se incluye en este plan del MVP y se deja esa discrepancia pendiente de ratificación del Product Owner en el tablero.
8. Las pantallas, API, persistencia, permisos y casos de error forman parte de cada funcionalidad vertical; no se planifican como tareas separadas por capa.

**Bloqueo de seguridad clínica:** el cálculo aparece como MUST, pero la propuesta no especifica una fórmula aprobada, sus unidades, límites ni fuente clínica. Se planifica primero una decisión y revisión documentada. No se debe mostrar, guardar ni simular una dosis real hasta aprobarla y disponer de casos de prueba revisados. La funcionalidad de cálculo queda condicionada a esa aprobación.

**Fuera del MVP de este plan:** cuestionarios/contenido educativo (COULD), recordatorios y alertas (SHOULD), informes semanales (SHOULD), avatares/recompensas (WON'T), sensores o bombas, notificaciones externas y diagnósticos o recomendaciones médicas. No se incorporan funcionalidades opcionales como si estuvieran acordadas.

## Estado remoto comprobable y límite de acceso

El repositorio remoto es `Sromerop0610/DiaKids`. La lista pública de issues permite comprobar que la issue abierta **#66, «configuracion de estructura y servidor»**, está asignada a Jesús, en Todo y sin descripción; no es la tarea de automatización pedida. También aparecen la #65 de protección de ramas y la #54 de seguimiento del proyecto. La #63 de backlog figura cerrada, pero no contiene las historias del MVP como issues funcionales.

La página de GitHub Projects solicita iniciar sesión en esta sesión. No se ha podido leer el campo de iteración, sus fechas existentes ni el contenido completo del tablero. No se han creado issues, editado issues remotas, cambiado asignaciones, etiquetas, prioridades ni iteraciones. Las propuestas siguientes están redactadas localmente para copiar/revisar en GitHub; antes de crear historias hay que cotejarlas otra vez con el tablero y evitar duplicados.

La issue técnica «Automatizar las comprobaciones del proyecto» no aparece en la lista pública de issues abiertas consultada y queda preparada aquí como primera tarea del sprint 2. La issue #66 no se ha sobrescrito ni cerrado.

> **Aviso de calendario:** según la fecha de esta revisión (8/12/2026), el sprint 2 oficial termina hoy. Se conservan las fechas oficiales solicitadas, pero el Product Owner debe confirmar en GitHub si las issues aún pueden entrar en esa iteración o si hay que replanificarlas. No se ha cambiado el tablero.

## Calendario oficial

| Iteración | Fechas oficiales |
|---|---|
| Sprint 2 | mié 2/12/2026 – mar 8/12/2026 |
| Sprint 3 | mié 9/12/2026 – mar 15/12/2026 |
| Sprint 4 | mié 16/12/2026 – jue 7/1/2027 |
| Sprint 5 | vie 8/1/2027 – jue 14/1/2027 |
| Sprint 6 | vie 15/1/2027 – jue 21/1/2027 |
| Sprint 7 | vie 22/1/2027 – jue 28/1/2027 |
| Sprint 8 | vie 29/1/2027 – jue 4/2/2027 |
| Sprint 9 | vie 5/2/2027 – jue 11/2/2027 |

Se toman del [calendario oficial](https://ies-rafael-alberti.github.io/DAWFS-26-27/proyectos/sprints/index.html#calendario), incluido el sprint 4 extendido hasta el 7/1. Hay que comprobar que coinciden con las iteraciones configuradas en GitHub antes de asignarles issues.

## Issues propuestas para el sprint 2

Las tres propuestas siguientes son el orden de trabajo: primero automatización y luego funcionalidades completas. Responsables y estimaciones son propuestas para que el equipo las confirme en planning. Cada funcionalidad incluye pantalla, API y MongoDB; se debe reducir/dividir el alcance en cortes verticales si la estimación acordada supera cuatro horas.

### DKS-S2-00 · Automatizar las comprobaciones del proyecto

- **Plantilla:** Tarea.
- **Prioridad propuesta:** primera tarea técnica / bloqueante para integrar PR.
- **Responsable sugerido:** Jesús (QA y despliegue).
- **Iteración propuesta:** Sprint 2.
- **Etiquetas sugeridas:** `quality`.
- **Qué hay que hacer:** Añadir un workflow de GitHub Actions que, al abrir y actualizar un PR, ejecute en `client/` y `server/` `npm ci`, `npm run lint` y `npm test`. No debe ocultar ni ignorar fallos.
- **Cómo se sabe que está hecho:** los comandos de ambas partes aparecen como checks del PR; un fallo de instalación, lint o pruebas deja el workflow en rojo; un workflow correcto termina en verde.
- **Caso de error:** una dependencia o prueba que falla hace fallar el check correspondiente y deja visible qué trabajo falló.
- **Estimación inicial:** 2–4 h, a confirmar en planning.

### DKS-S2-01 · Crear cuenta e iniciar sesión como niño/a o tutor

- **Plantilla:** Funcionalidad (`.github/ISSUE_TEMPLATE/funcionalidad.md`).
- **Prioridad propuesta:** MUST.
- **Responsable sugerido:** Abel (Database Manager).
- **Iteración propuesta:** Sprint 2.
- **Etiquetas sugeridas:** `feature`, `security`.
- **Quién lo necesita:** El niño/a y su padre, madre o tutor.
- **Qué necesita:** Como niño/a o tutor, necesito crear mi cuenta e iniciar sesión con mi rol para acceder a las pantallas y datos que me corresponden.
- **Criterios de aceptación:**
  - [ ] El alta y el inicio de sesión funcionan desde la interfaz responsive y están respaldados por rutas de Express y persistencia MongoDB.
  - [ ] El servidor valida los datos, almacena la contraseña con hash y crea una sesión/autenticación segura usando el mecanismo acordado por el equipo.
  - [ ] La sesión identifica el rol en el servidor; cada rol llega a su inicio y las rutas protegidas no confían en un rol enviado por el navegador.
  - [ ] La persona puede cerrar la sesión; la contraseña y los secretos nunca aparecen en respuestas ni logs.
- **Caso de error:** datos inválidos, credenciales incorrectas o API no disponible muestran un mensaje recuperable y no crean sesión. Una petición anónima recibe 401 y un rol sin permiso, 403.
- **Dependencias:** DKS-S2-00; decisión del equipo sobre mecanismo de sesión y almacenamiento de secretos.
- **Estimación inicial:** 2–4 h, a confirmar en planning.

### DKS-S2-02 · Crear el perfil infantil y vincularlo con su tutor

- **Plantilla:** Funcionalidad.
- **Prioridad propuesta:** MUST.
- **Responsable sugerido:** Dayron (Backend Lead).
- **Iteración propuesta:** Sprint 2.
- **Etiquetas sugeridas:** `feature`, `security`.
- **Quién lo necesita:** Un tutor y el niño/a a su cargo.
- **Qué necesita:** Como tutor, necesito crear el perfil infantil y establecer un vínculo autorizado para que el menor pueda usar la aplicación y yo pueda acompañar su seguimiento.
- **Criterios de aceptación:**
  - [ ] El tutor crea el perfil desde una pantalla y queda persistido en MongoDB, asociado a la cuenta infantil correspondiente.
  - [ ] El vínculo tutor-menor se crea mediante el mecanismo que apruebe el Product Owner; el equipo documenta cómo se autoriza, caduca/revoca si corresponde y evita reutilización.
  - [ ] El servidor comprueba identidad, rol y vínculo en cada operación protegida; conocer o enviar un identificador de menor no concede acceso.
  - [ ] El menor y el tutor ven el perfil/vínculo correcto en sus pantallas.
- **Caso de error:** una invitación/vinculación inválida, caducada o ya utilizada, un perfil duplicado o una petición de un usuario ajeno se rechaza sin revelar datos del menor.
- **Dependencias:** DKS-S2-01. Decidir el mecanismo de vinculación antes de implementarlo; no asumir que pasar un `childId` basta como autorización.
- **Estimación inicial:** 2–4 h, a confirmar en planning.

## Plan de sprints 2–9

Las funcionalidades de este plan son cortes verticales. Cada una debe terminar con interfaz, API y persistencia integradas; quien figure como responsable es una sola persona propuesta y el equipo puede revisar/apoyar.

### Sprint 2 · Identidad y vínculo familiar

Trabajo: DKS-S2-00, DKS-S2-01 y DKS-S2-02, en ese orden. Al cierre debe poderse crear una cuenta, entrar con el rol correcto y acceder al perfil infantil autorizado. La capacidad del sprint debe revisarse por la fecha de revisión indicada arriba.

### Sprint 3 · Registro manual de glucosa

#### DKS-S3-01 · Registrar una lectura de glucosa

- **Plantilla:** Funcionalidad · **Prioridad:** MUST · **Responsable sugerido:** Dayron · **Etiqueta:** `feature` · **Iteración:** Sprint 3.
- **Quién lo necesita:** El niño/a (y su tutor vinculado, para acompañarlo).
- **Qué necesita:** Como niño/a, quiero introducir una lectura de glucosa para que quede guardada en mi seguimiento.
- **Criterios de aceptación:**
  - [ ] Una pantalla móvil permite introducir valor, unidad y momento de la lectura; confirma el guardado solo tras una respuesta satisfactoria.
  - [ ] La API valida y guarda el registro en MongoDB asociado al menor y al autor de la operación.
  - [ ] Solo el menor titular o una persona tutora vinculada puede acceder a la operación.
- **Caso de error:** valor vacío/no numérico, unidad ausente, sesión inválida, usuario sin vínculo o fallo del servidor no guardan datos ni muestran éxito; se informa de cómo corregir/reintentar.
- **Dependencias:** DKS-S2-01 y DKS-S2-02. **Estimación inicial:** 2–4 h.

### Sprint 4 · Registro de comidas y nutrición

#### DKS-S4-01 · Registrar una comida con sus datos nutricionales

- **Plantilla:** Funcionalidad · **Prioridad:** MUST · **Responsable sugerido:** Sara · **Etiqueta:** `feature` · **Iteración:** Sprint 4.
- **Quién lo necesita:** El niño/a y el tutor vinculado.
- **Qué necesita:** Como niño/a, quiero anotar una comida y sus datos nutricionales para conservar lo que he comido y disponer de los datos previstos para el cálculo.
- **Criterios de aceptación:**
  - [ ] La interfaz permite anotar la comida, alimento(s), cantidad y datos nutricionales introducidos; no depende de un catálogo o fuente de alimentos que la propuesta no haya acordado.
  - [ ] La API valida y guarda la comida en MongoDB ligada al menor y al autor.
  - [ ] El historial conserva una instantánea de los nombres/cantidades/valores nutricionales usados al registrar esa comida.
- **Caso de error:** cantidades o valores ausentes/no válidos, usuario no autorizado o API caída no crean el registro y se muestran como error recuperable.
- **Dependencias:** DKS-S2-01 y DKS-S2-02. En planning, acordar cómo se expresan las unidades sin inventar datos del catálogo. **Estimación inicial:** 2–4 h.

### Sprint 5 · Parámetros de cálculo del tutor

#### DKS-S5-01 · Configurar los parámetros de cálculo del menor

- **Plantilla:** Funcionalidad · **Prioridad:** MUST · **Responsable sugerido:** Abel · **Etiquetas:** `feature`, `security` · **Iteración:** Sprint 5.
- **Quién lo necesita:** El padre, madre o tutor vinculado.
- **Qué necesita:** Como tutor, quiero guardar y consultar la configuración de cálculo de un menor autorizado para que el flujo posterior use la configuración aprobada para ese perfil.
- **Criterios de aceptación:**
  - [ ] El tutor configura desde una pantalla los parámetros acordados por el equipo; estos se guardan en MongoDB para el menor.
  - [ ] La API valida los datos y autoriza en el servidor solo al tutor vinculado.
  - [ ] El menor puede consultar lo necesario para el flujo previsto, pero no modificar la configuración.
  - [ ] La configuración usada puede identificarse en el historial del cálculo.
- **Caso de error:** usuario no vinculado, rol infantil intentando modificar, datos incompletos/unidades incompatibles o fallo de API no cambian la configuración y muestran un error comprensible.
- **Dependencias:** DKS-S2-01 y DKS-S2-02. Los valores y campos concretos se acuerdan con la funcionalidad; no se inventan en este mapa. **Estimación inicial:** 2–4 h.

#### DKS-S5-02 · Aprobar y probar la regla de cálculo de bolus

- **Plantilla:** Tarea.
- **Prioridad propuesta:** bloqueante antes de habilitar DKS-S7-01.
- **Responsable sugerido:** Dayron, con revisión del Product Owner y del equipo.
- **Etiqueta sugerida:** `security`.
- **Iteración propuesta:** Sprint 5.
- **Qué hay que hacer:** Acordar y documentar una fuente autorizada, fórmula, unidades, límites y casos de referencia revisados por el equipo para el alcance educativo del proyecto.
- **Cómo se sabe que está hecho:** existe una decisión aprobada y trazable, pruebas de referencia revisadas y condiciones explícitas para no calcular cuando falte una entrada o parámetro.
- **Caso de error:** mientras falte cualquier aprobación, entrada, unidad o parámetro, el sistema no devuelve ni guarda una dosis, tampoco una cifra por defecto.
- **Estimación inicial:** 2–4 h de análisis/revisión, sujeta a disponibilidad de una fuente competente.

### Sprint 6 · Historial familiar

#### DKS-S6-01 · Consultar el historial del menor con permisos

- **Plantilla:** Funcionalidad · **Prioridad propuesta:** MUST del recorrido mínimo (la propuesta también lo etiqueta SHOULD) · **Responsable sugerido:** Sara · **Etiquetas:** `feature`, `security` · **Iteración:** Sprint 6.
- **Quién lo necesita:** El tutor vinculado y el niño/a titular.
- **Qué necesita:** Como tutor, quiero consultar los registros del menor para localizar e interpretar su seguimiento; como niño/a, quiero consultar mis propios registros.
- **Criterios de aceptación:**
  - [ ] Una pantalla presenta lecturas y comidas del menor de forma comprensible y adaptable a móvil/escritorio.
  - [ ] La API consulta MongoDB por menor, ordena por fecha y pagina cuando haga falta; el flujo de pantalla distingue lista vacía de error de carga.
  - [ ] El servidor permite al menor consultar sus datos y al tutor solo los de menores con vínculo activo.
  - [ ] Los registros de cálculo confirmados se incorporan a la vista cuando DKS-S7-01 esté completada.
- **Caso de error:** sin sesión responde 401, sin vínculo no devuelve datos ajenos y un error de base de datos se muestra como fallo recuperable, no como una lista vacía.
- **Dependencias:** DKS-S3-01, DKS-S4-01 y DKS-S2-02; la sección de cálculos depende además de DKS-S7-01. **Estimación inicial:** 2–4 h.

### Sprint 7 · Cálculo y confirmación de bolus

#### DKS-S7-01 · Calcular, revisar y guardar un bolus confirmado

- **Plantilla:** Funcionalidad · **Prioridad:** MUST, bloqueada por aprobación clínica · **Responsable sugerido:** Dayron · **Etiquetas:** `feature`, `security` · **Iteración propuesta:** Sprint 7.
- **Quién lo necesita:** El niño/a con apoyo del tutor.
- **Qué necesita:** Como niño/a, quiero introducir los datos acordados y revisar el resultado antes de confirmar si se guarda, para seguir el recorrido de cálculo descrito en la propuesta.
- **Criterios de aceptación:**
  - [ ] La pantalla muestra entradas, unidades, configuración utilizada y un resultado únicamente si DKS-S5-02 está aprobada.
  - [ ] La API calcula en el servidor con la regla aprobada, verifica permisos y persiste en MongoDB solo después de confirmación explícita.
  - [ ] El registro permite identificar al menor, al autor, la fecha y la versión de configuración/regla utilizada.
  - [ ] La pantalla explica que el prototipo no da diagnósticos ni sustituye el criterio profesional.
- **Caso de error:** sin regla aprobada, parámetros o unidades válidas, sin vínculo o ante fallo de cálculo/guardado, no se presenta una dosis por defecto, no se persiste un resultado y no se muestra éxito falso.
- **Dependencias:** DKS-S2-01, DKS-S2-02, DKS-S4-01 y aprobación completa de DKS-S5-02. **Estimación inicial:** 2–4 h después de validar la regla.
- **Regla de planificación:** si DKS-S5-02 no está aprobada, DKS-S7-01 permanece bloqueada; se dedica la capacidad a pruebas/permisos de funcionalidades MVP ya terminadas. No se simula el cálculo para cerrar el sprint.

### Sprint 8 · Recorridos integrados y validación

#### DKS-S8-01 · Verificar los recorridos completos y los permisos

- **Plantilla:** Tarea.
- **Responsable sugerido:** Jesús.
- **Prioridad y etiqueta sugeridas:** MUST / `quality`, `security`.
- **Iteración:** Sprint 8.
- **Qué hay que hacer:** Ejecutar y mantener pruebas reproducibles que recorran alta/inicio, vínculo, lectura, comida, configuración, historial y cálculo confirmado solo si está desbloqueado. Comprobar la integración cliente–API–MongoDB y permisos con datos ficticios.
- **Cómo se sabe que está hecho:** casos correctos y fallos importantes están automatizados/documentados; los checks del proyecto pasan; la pantalla distingue errores de API/base de datos y ausencia de registros.
- **Caso de error:** un servicio caído o un usuario no autorizado produce un error controlado y no muestra datos ni confirmaciones falsos.
- **Dependencias:** historias terminadas de S2–S7. **Estimación inicial:** 2–4 h.

#### DKS-S8-02 · Validar accesibilidad y recorridos mobile-first

- **Plantilla:** Tarea.
- **Responsable sugerida:** Sara.
- **Prioridad y etiqueta sugerida:** MUST / `quality`.
- **Iteración:** Sprint 8.
- **Qué hay que hacer:** Comprobar los mismos recorridos integrados en tamaños móviles y escritorio, teclado y lector de pantalla; registrar resultados anonimizados de usabilidad conforme a los objetivos aprobados y a las autorizaciones aplicables.
- **Cómo se sabe que está hecho:** acciones y errores son comprensibles sin depender solo del color; los recorridos no se rompen en el móvil; incidencias críticas se convierten en tareas priorizadas.
- **Caso de error:** un fallo de accesibilidad o un participante que no completa una tarea se registra como fallo y no se sustituye por ayuda no prevista.
- **Dependencias:** pantallas de S2–S7. No usar datos de salud reales en pruebas de desarrollo. **Estimación inicial:** 2–4 h, más el tiempo de participantes si se realizan pruebas con usuarios.

### Sprint 9 · Cierre, pruebas y documentación (sin funcionalidades nuevas)

#### DKS-S9-01 · Corregir errores y regresiones de cierre

- **Plantilla:** Tarea · **Responsable sugerido:** Jesús · **Etiqueta:** `quality` · **Iteración:** Sprint 9.
- **Qué hay que hacer:** Resolver incidencias bloqueantes detectadas hasta Sprint 8 y volver a probar los recorridos existentes.
- **Cómo se sabe que está hecho:** errores prioritarios resueltos, PR revisadas y checks verdes.
- **Caso de error:** no se añade alcance; lo no esencial se documenta como trabajo posterior.
- **Dependencias:** resultados de S8. **Estimación:** ajustar según incidencias.

#### DKS-S9-02 · Actualizar documentación y preparar la demostración

- **Plantilla:** Tarea · **Responsable sugerida:** Sara · **Etiqueta:** `quality` · **Iteración:** Sprint 9.
- **Qué hay que hacer:** Actualizar las instrucciones de instalación, variables, limitaciones y guion de demostración del recorrido que realmente se haya completado.
- **Cómo se sabe que está hecho:** documentación coincide con el código; se prepara una demo con cuentas y datos ficticios, indicando requisitos y bloqueos existentes.
- **Caso de error:** si falta un servicio, se explica el bloqueo; no se presenta una respuesta simulada como persistencia real.
- **Dependencias:** DKS-S9-01. **Estimación:** 2–4 h.

## Mapa de datos

Mapa conceptual, sin definir campos concretos: estos se deciden con cada funcionalidad, como recomienda la guía de UD1.

| Entidad principal | Relación y decisión de modelado | Consulta que justifica la decisión | Titularidad y acceso |
|---|---|---|---|
| Cuenta de usuario | Una cuenta identifica a una persona y se enlaza con su perfil infantil si corresponde. Mantenerla separada del perfil y de los registros de salud. | Inicio de sesión y comprobación de rol; no se necesitan cargar todos los registros para autenticar. | Cada persona es titular de su cuenta. Las credenciales y sesiones son privadas de esa persona. |
| Perfil infantil | Enlace uno a uno con la cuenta del niño/a. No incrustar perfiles de tutores. | Al iniciar sesión, cargar el perfil infantil asociado sin duplicar credenciales. | El perfil y sus datos de seguimiento pertenecen al menor; el tutor tiene acceso delegado mediante vínculo activo. |
| Vínculo tutor-menor | Entidad de relación aparte entre cuentas tutoras y perfiles infantiles; no incrustar una lista que dificulte revocar o consultar relaciones. | Consultar qué menores puede ver un tutor y quiénes pueden acceder a un menor antes de cada operación. | Relación compartida entre tutor y menor; el servidor revoca/valida permisos. El mecanismo de alta queda por decidir por el PO. |
| Lectura de glucosa | Cada lectura se enlaza con el perfil infantil y con quien la registró; no se incrustan lecturas ilimitadas en el perfil. | Consultar/paginar las últimas lecturas de un menor ordenadas por fecha. | El dato de salud pertenece al menor, aunque lo haya introducido otra persona autorizada. |
| Comida y valores nutricionales | La comida se enlaza al perfil infantil; los elementos y valores usados se incrustan como instantánea de esa comida, no como catálogo no acordado. | Mostrar una comida completa en el historial y conservar los valores de aquel momento si una referencia cambia. | El registro pertenece al menor; el autor puede ser el niño/a o una persona autorizada. |
| Configuración de cálculo | Se enlaza con el perfil infantil y con el tutor que la administra; las versiones necesarias se conservan de forma identificable. | Obtener la configuración vigente para calcular y localizar la versión usada en una operación anterior. | Configuración asociada al menor y administrada por tutores autorizados. Solo un tutor vinculado puede cambiarla. |
| Registro de cálculo/bolus | Documento enlazado con el perfil infantil, autor y versión de configuración/regla; no se incrusta una lista ilimitada en el perfil. Solo se crea después de la confirmación. | Mostrar el historial cronológico y saber con qué versión se produjo el resultado. | Dato de salud del menor, visible solo para el menor y tutores vinculados; se guarda únicamente con confirmación explícita. |

Reglas transversales: consultar siempre por menor y comprobar titularidad/vínculo en el servidor; no confiar en identificadores del cliente; minimizar datos personales; usar UTC/fechas inequívocas; usar únicamente cuentas y datos ficticios en desarrollo. No se decide aquí un catálogo alimentario, entidades de educación o recordatorios porque no forman parte del alcance MUST confirmado.

## Definition of Ready/Done para trasladar al tablero

- Cada historia funcional usa la plantilla «Funcionalidad»: quién lo necesita, qué necesita, aceptación verificable y al menos un caso de error.
- Cada issue tiene una sola persona responsable, prioridad, etiqueta e iteración, una vez confirmadas en planning.
- Cada sprint termina con una funcionalidad vertical que integra pantalla, API y MongoDB; ninguna issue funcional se limita a una capa.
- El sprint 9 queda reservado a errores, pruebas y documentación: no se inicia funcionalidad.
- El Product Owner confirma la inclusión del historial por la contradicción SHOULD/recorrido mínimo y el equipo documenta el bloqueo de seguridad clínica del cálculo.
- No crear las issues remotas ni mover elementos del proyecto hasta contrastar este borrador con el tablero autenticado y evitar duplicados.
