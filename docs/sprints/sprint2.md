# Seguimiento del proyecto y del sprint

**Cómo usar esta plantilla:** en cada reunión, el equipo completa una copia de los apartados 1–7 y la enlaza desde el README de su proyecto. En el apartado 8, cada integrante escribe su propia aportación. Registrad hechos, acuerdos y evidencias comprobables; no marquéis como terminado un trabajo que todavía no se pueda revisar.

## 1. Identificación y estado de partida

- **Equipo:** Equipo 5/DiaKids
- **Fecha de reunión:** 02/12/2026
- **Sprint / ciclo:** 2
- **Integrantes presentes:** Dayron, Abel, Jesús, Sara
- **Integrantes ausentes y cómo se compartirán los acuerdos:** Ninguno (asistencia completa; los acuerdos quedan registrados en este documento y en el tablero del equipo).
- **Repositorio:** [Sromerop0610/DiaKids](https://github.com/Sromerop0610/DiaKids)
- **GitHub Project:** [Tablero de DiaKids](https://github.com/users/Sromerop0610/projects/4)
- **Propuesta informal (enlace y estado):** [Brainstorming](../propuesta/00-brainstorming.md) — revisada por el equipo; no consta aquí una revisión externa.
- **Propuesta formal (enlace y estado):** [Propuesta DiaKids](../PROPUESTA.md) y [documentación de propuesta](../propuesta/) — entregada el 25/10/2026; no consta aquí la revisión del profesorado.
- **¿Repo y Project accesibles para el equipo?:** sí; no se ha detectado ninguna incidencia de acceso.

## 2. Objetivo y alcance vigentes

- **Problema y persona usuaria:** Niños/as con diabetes tipo 1 y sus tutores necesitan gestionar el seguimiento y cuidado diario de forma sencilla y segura, separando los permisos y datos de cada perfil. Ver el [análisis del problema](../propuesta/01-problema.md).
- **Objetivo del producto:** Ofrecer una aplicación web responsive (DiaKids) donde tutores y menores tengan cuentas diferenciadas, vinculadas de forma segura, para consultar y gestionar su cuidado diario sin sustituir el criterio médico profesional.
- **MVP / resultado mínimo previsto:** Cuentas de niño/a y tutor, perfil infantil vinculado de forma autorizada, registro manual de glucosa y comidas, configuración y flujo de cálculo supervisado y consulta del historial con permisos. En este ciclo se aborda la base de cuentas, roles y vinculación.
- **Incluye en este momento:** Automatización de checks en GitHub Actions (`DKS-S2-01`), registro e inicio de sesión con roles y control de acceso (`DKS-S2-02`), creación y vinculación de perfil infantil con su tutor (`DKS-S2-03`) y pantallas responsive de acceso y alta (`DKS-S2-04`).
- **Queda fuera por ahora:** Integración con sensores o bombas, aplicación nativa, notificaciones push/SMS/email, diagnóstico o recomendación médica automática, gamificación compleja y los módulos funcionales posteriores al alta y vinculación (panel completo de seguimiento diario, métricas históricas).
- **Supuestos o preguntas por validar:**
  - Acordar el mecanismo de sesión/token (JWT en variable de entorno) antes de arrancar `DKS-S2-02`.
  - Aprobar el mecanismo de vinculación tutor-menor (`DKS-S2-03`), recomendándose código/invitación de un solo uso con caducidad sin confiar en un `childId` enviado por el cliente.
  - Trasladar los identificadores `DKS` del backlog a issues reales del Project y confirmar responsables y estimaciones en planning.
- **¿Ha cambiado la propuesta o el alcance desde la reunión anterior?:** no; se mantiene el alcance planificado en el [backlog del Sprint 2](../BACKLOG-Y-PLAN.md).

## 3. Revisión desde la última reunión

| Trabajo previsto (issue/enlace) | Estado real | Qué se ha realizado | Evidencia comprobable (enlace) | Criterio o resultado verificado |
| --- | --- | --- | --- | --- |
| Estructura inicial del proyecto (`client/` y `server/`, salud de API y conexión BD) | Integrado | Configuración base de React/Vite en `client/`, Express/MongoDB en `server/` y vista inicial de bienvenida con verificación de estado (`/api/health`) | [PR #61](https://github.com/Sromerop0610/DiaKids/pull/61) y [PR #67](https://github.com/Sromerop0610/DiaKids/pull/67) | La aplicación arranca en local, responde `/api/health` y verifica la conexión con MongoDB. La PR del servidor se integró después del cierre previsto del Sprint 1. |
| Definición del backlog del Sprint 2 | Preparado | Desglose de las 4 issues (`DKS-S2-01` a `DKS-S2-04`) con criterios de aceptación, casos de error, dependencias y estimaciones | [Backlog y plan](../BACKLOG-Y-PLAN.md), integrado en [PR #64](https://github.com/Sromerop0610/DiaKids/pull/64) | El documento contiene la propuesta; los IDs `DKS` son borradores y al completar este seguimiento solo `DKS-S2-03` tiene issue real ([#71](https://github.com/Sromerop0610/DiaKids/issues/71)). |

- **Resultado demostrable del ciclo:** Base técnica operativa con frontend y backend conectados a MongoDB, backlog del Sprint 2 preparado y tareas del sprint completadas (algunas con algo de retraso respecto a lo previsto).
- **Trabajo que no se terminó y motivo:** Todo el trabajo previsto se completó. El servidor del Sprint 1 se integró después del cierre previsto y algunas tareas del Sprint 2 necesitaron más tiempo del estimado, pero se terminaron.
- **¿Qué aprendimos o qué cambió nuestra comprensión?:** Es imprescindible automatizar primero las comprobaciones de `lint` y `test` en CI (`DKS-S2-01`) para evitar romper `develop` al integrar en paralelo autenticación, vinculación y vistas responsive. También conviene corregir los tests de cliente desactualizados antes de exigir el check verde en los PR y ajustar mejor las estimaciones cuando haya dependencias entre tareas.

## 4. Incidencias, riesgos y decisiones

| Incidencia, riesgo o cambio | Efecto en el objetivo, alcance o calendario | Decisión / alternativa elegida y motivo | Responsable del siguiente paso | Fecha de comprobación | Enlace |
| --- | --- | --- | --- | --- | --- |
| Dependencia encadenada entre tareas (`DKS-S2-01` → `DKS-S2-02` → `DKS-S2-03` y `DKS-S2-04`) | Riesgo de bloqueo en el desarrollo frontend y de vinculación si se espera a terminar el backend | Trabajar con mocks en `DKS-S2-04` hasta que las rutas estén integradas y priorizar `DKS-S2-01` como bloqueante al inicio del sprint | Sara / Abel | 04/12/2026 | [PR #69](https://github.com/Sromerop0610/DiaKids/pull/69) / [backlog DKS-S2-04](../BACKLOG-Y-PLAN.md) |
| Necesidad de definir el mecanismo de sesión/token y el de vinculación tutor-menor | Puede generar retrabajo o fallos de seguridad si cada parte implementa criterios distintos | Usar JWT con secretos exclusivamente en `.env` (`DKS-S2-02`) y validar en planning el vínculo mediante invitación/código de un solo uso con caducidad (`DKS-S2-03`) | Jesús / Dayron | 03/12/2026 | [PR #70](https://github.com/Sromerop0610/DiaKids/pull/70) / [issue #71](https://github.com/Sromerop0610/DiaKids/issues/71) |
| El check de cliente de la CI quedó en rojo por un test preexistente (`client/tests/App.test.jsx` esperaba el encabezado `DiaKids`) | Retrasó la validación del workflow, pero quedó resuelto y las ejecuciones posteriores terminaron en verde | Corregir el test para que coincida con el contenido actual de la portada, sin relajar las comprobaciones | Sara | 11/12/2026 | [PR #69](https://github.com/Sromerop0610/DiaKids/pull/69) |

## 5. Retrospectiva breve

- **Mantener:** Buena coordinación del equipo para repartir responsabilidades equilibradas (1 issue principal por integrante) y definir criterios de error claros desde el inicio.
- **Cambiar:** No fusionar PRs con checks rojos. El primer workflow (`DKS-S2-01`) reveló un test de cliente desactualizado; se corrigió para poder dejar la CI en verde.
- **Probar en el próximo ciclo:** Mantener el check verde y la revisión de otro compañero antes de fusionar; responsable Sara, comprobando el resultado en los PR del Sprint 2.

## 6. Plan del siguiente sprint o ciclo

- **Fechas previstas:** desde el 02/12/2026 hasta el 08/12/2026.
- **Objetivo del sprint (un resultado útil y verificable):** Disponer de un flujo completo y verificado de registro, inicio de sesión con roles (`tutor` y `nino`), vinculación segura entre tutor y menor y pantallas responsive de acceso, respaldado por integración continua automática en cada PR.
- **Qué queda fuera de este sprint:** Funcionalidades posteriores al registro y vinculación (gestión de registros médicos/diarios del menor, estadísticas y notificaciones).

| Orden | Issue / resultado | Por qué contribuye al objetivo | Dependencias | Responsable(s) inicial(es) | Estimación / tamaño | Cómo se comprobó |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | `DKS-S2-01` · Automatizar comprobaciones de cliente y servidor | Garantiza calidad y evita regresiones al integrar código de todo el equipo en `develop` | Ninguna (prioridad bloqueante) | Sara | 2–4 h | Completado. Workflow de GitHub Actions configurado para ejecutar `npm ci`, `npm run lint` y `npm test` en `client/` y `server/` en cada PR. |
| 2 | `DKS-S2-02` · Registrar e iniciar sesión con roles de niño y tutor | Separa cuentas, datos y permisos de `tutor` y `nino` de forma segura | `DKS-S2-01` | Jesús | 3–4 h | Completado. Registro y login operativos para ambos roles, contraseñas hasheadas y rutas protegidas con control `401`/`403`. |
| 3 | `DKS-S2-03` · Crear perfil infantil y vincularlo con su tutor | Permite al tutor gestionar el perfil del menor de forma autorizada | `DKS-S2-02` | Dayron | 3–4 h | Completado (con algo de retraso; confirmado por el equipo). Perfil infantil creado y vinculado con su tutor de forma autorizada. |
| 4 | `DKS-S2-04` · Crear pantallas responsive de acceso y alta de perfiles | Permite a tutores y niños acceder y darse de alta desde móvil con mensajes claros | `DKS-S2-02` y `DKS-S2-03` (mocks iniciales) | Abel | 3–4 h | Completado (con algo de retraso; confirmado por el equipo). Pantallas responsive de acceso y alta implementadas e integradas con el flujo real. |

- **¿El trabajo seleccionado es abordable con el tiempo y recursos disponibles?:** sí; motivo: son 4 tareas acotadas de 2–4 h cada una (11–16 h en total), repartidas equitativamente entre los 4 integrantes del equipo.
- **¿Qué debemos aclarar o dividir antes de empezar?:**
  - Acordar el formato del token/sesión (`DKS-S2-02`) y el mecanismo de vinculación por código/invitación (`DKS-S2-03`).
  - Trasladar los IDs `DKS` a issues reales del Project y confirmar responsables y estimaciones.
  - Si `DKS-S2-02` excede las 4 horas previstas, dividirla en dos subtareas: autenticación y control de permisos.
- **Próxima revisión:** 11/12/2026 — revisión de cierre del Sprint 2: workflow de CI, registro/login con roles, vinculación tutor-menor y pantallas responsive completados; algunas tareas se cerraron con retraso.

## 7. Acuerdos y actualización del tablero

- [x] Issues seleccionados vinculados al objetivo.
- [x] Prioridades y dependencias actualizadas.
- [x] Responsables iniciales y colaboración visibles.
- [x] Estados del Project coinciden con la situación real.
- [x] Bloqueos anotados con siguiente paso.
- [x] Documentación enlazada y actualizada, sin mantener copias contradictorias.
- [x] Fecha de revisión comunicada a quienes no estuvieron.

**Acuerdos que debe recordar el equipo:**
- Ningún secreto o clave de sesión puede subirse al repositorio; deben ir únicamente en `.env`.
- Ningún PR se fusionará en `develop` sin pasar las comprobaciones automáticas de CI (`lint` y `test` en `client/` y `server/`) y sin revisión de otro compañero.
- Antes de dar una tarea por terminada debe existir evidencia verificable (issue/PR/resultado probado) y, si aplica, el check de CI en verde.
- Todo el trabajo del sprint se completó; algunas tareas se cerraron con retraso por dependencias entre ellas.

## 8. Aportación individual

Cada integrante completa su fila. La asignación de un issue no sustituye a explicar qué aportó cada persona ni a enlazar la evidencia.

| Estudiante | Aportación propia concreta | Evidencia / enlace | Decisión o problema que puede explicar | Siguiente paso |
| --- | --- | --- | --- | --- |
| **Sara** | Configuración del workflow de GitHub Actions (`DKS-S2-01`) para ejecutar `npm ci`, `npm run lint` y `npm test` en `client/` y `server/` en cada PR | [PR #69](https://github.com/Sromerop0610/DiaKids/pull/69) | Cómo garantizar que cualquier fallo en dependencias, linter o tests marque el check en rojo sin ocultarlo | Comprobar que los siguientes PRs mantienen el workflow en verde |
| **Jesús** | Implementación de registro e inicio de sesión con roles `tutor` y `nino`, hash de contraseñas, sesión JWT y middlewares de autenticación/rol (`DKS-S2-02`) | [PR #70](https://github.com/Sromerop0610/DiaKids/pull/70) | Separación de requisitos por rol (`email` obligatorio solo en `tutor`, `username` único global) y respuestas `401`/`403` sin filtrar existencia de cuentas | Dar soporte para integrar la autenticación con la vinculación y las vistas |
| **Dayron** | Implementación de la creación de perfil infantil y su vinculación con el tutor (`DKS-S2-03`) | [Issue #71](https://github.com/Sromerop0610/DiaKids/issues/71) y confirmación del equipo | Mecanismo de vínculo seguro y autorizado entre tutor y menor, evitando confiar en datos enviados por el cliente | Revisar casos límite de vinculación y cubrirlos con pruebas |
| **Abel** | Implementación de las pantallas responsive de acceso y alta de perfiles (`DKS-S2-04`) | [Backlog DKS-S2-04](../BACKLOG-Y-PLAN.md) y confirmación del equipo | Uso de formularios claros y responsive para facilitar el alta/login y mostrar errores comprensibles | Pulir la integración visual con los flujos reales y revisar accesibilidad |

**Nota de seguimiento:** este documento se completó con la evidencia disponible a 11/12/2026. Todas las tareas del Sprint 2 quedaron completadas, algunas con retraso respecto a la fecha prevista.

La plantilla registra el proceso y ayuda a organizar el proyecto. No se obtiene una nota por rellenarla, contar issues o registrar horas; el profesorado revisará evidencias y aportaciones según los criterios publicados.