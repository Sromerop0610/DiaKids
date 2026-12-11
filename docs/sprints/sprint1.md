# Seguimiento del proyecto y del sprint

**Cómo usar esta plantilla:** en cada reunión, el equipo completa una copia de los apartados 1–7 y la enlaza desde el README de su proyecto. En el apartado 8, cada integrante escribe su propia aportación. Registrad hechos, acuerdos y evidencias comprobables; no marquéis como terminado un trabajo que todavía no se pueda revisar.

## 1. Identificación y estado de partida

- **Equipo:** Equipo 5/DiaKids
- **Fecha de reunión:** 27/11/2026
- **Sprint / ciclo:** 1
- **Integrantes presentes:** Dayron, Abel, Jesús, Sara
- **Integrantes ausentes y cómo se compartirán los acuerdos:** -
- **Propuesta informal (enlace y estado):** [Brainstorming](../propuesta/00-brainstorming.md), disponible en el repositorio; no consta aquí la fecha de entrega ni su revisión.
- **Propuesta formal (enlace y estado):** [Propuesta DiaKids](../PROPUESTA.md) y [documentación de propuesta](../propuesta/); disponibles en el repositorio; no consta aquí la aprobación o revisión formal.
- **¿Repo y Project accesibles para el equipo?:** sí

## 2. Objetivo y alcance vigentes

- **Problema y persona usuaria:** Los niños con diabetes tipo 1 necesitan participar en su autocuidado y sus padres o tutores supervisar su evolución con una herramienta accesible. La propuesta describe la necesidad en [docs/propuesta/01-problema.md](../propuesta/01-problema.md).
- **Objetivo del producto:** Crear una aplicación web clara y accesible para apoyar el seguimiento de la diabetes tipo 1 infantil y la supervisión familiar, sin sustituir el criterio profesional.
- **MVP / resultado mínimo previsto:** Cuentas de niño y tutor, perfiles y vínculo autorizado, registro manual de glucosa y comidas, configuración y flujo de cálculo supervisado, y consulta del historial con permisos.
- **Incluye en este momento:** Preparación del repositorio y entorno común; cliente React, API Express y conexión con MongoDB; una cata que permita comprobar la comunicación cliente–API–base de datos; y backlog para los sprints siguientes.
- **Queda fuera por ahora:** Integración con sensores o bombas, aplicaciones nativas, notificaciones externas, diagnóstico o recomendaciones médicas automáticas y gamificación compleja.
- **Supuestos o preguntas por validar:** Acordar cómo se vinculan tutor y menor; validar profesionalmente la fórmula y sus límites antes de habilitar cálculos; definir la fuente del catálogo de alimentos; confirmar el alcance educativo y comprobar las protecciones de ramas y el tablero.
- **¿Ha cambiado la propuesta o el alcance desde la reunión anterior?:** No consta un cambio aprobado. La primera referencia es la reunión de planificación del 27/11/2026; ver [propuesta](../PROPUESTA.md) y [backlog](../BACKLOG-Y-PLAN.md).

## 3. Revisión desde la última reunión

| Trabajo previsto (issue/enlace) | Estado real | Qué se ha realizado | Evidencia comprobable (enlace) | Criterio o resultado verificado |
| --- | --- | --- | --- | --- |
| 1 · Entorno de cada persona | Realizado según la confirmación del equipo; falta enlazar la evidencia individual | Preparación conjunta del entorno. La plantilla del sprint pide que cada persona aporte la salida de `comprobar-registro.mjs` y el ping a MongoDB. | [Criterios del Sprint 1](https://ies-rafael-alberti.github.io/DAWFS-26-27/proyectos/sprints/sprint-1.html); los comentarios con las salidas individuales no están enlazados en este seguimiento. | El equipo indica que se hizo; no se puede comprobar aquí la salida de cada integrante ni el `ok: 1` de MongoDB. |
| 2 · Reglas del estudio | Integrado el 1/12/2026 | Incorporación de las reglas del estudio, skills y plantillas. El estado de la protección de ramas requiere comprobarse en GitHub. | [PR #60](https://github.com/Sromerop0610/DiaKids/pull/60) | La PR está integrada en `develop`; no se verificó en este seguimiento la configuración de protección de `main` y `develop`. |
| 3 · Servidor | Integrado el 4/12/2026, después del cierre previsto del sprint | Servidor Express, conexión a MongoDB, endpoint de salud y pruebas para los estados de base de datos disponible/no disponible y rutas inexistentes. | [PR #67](https://github.com/Sromerop0610/DiaKids/pull/67) | La implementación y sus pruebas están en la PR; la integración se produjo tres días después del cierre del 1/12. |
| 4 · Cliente | Integrado el 1/12/2026 | Cliente React/Vite, proxy `/api`, prueba de componente y configuración de pruebas. | [PR #61](https://github.com/Sromerop0610/DiaKids/pull/61) | La PR está integrada en `develop`; su contenido incorpora el cliente y la configuración prevista. |
| 5 · La cata | Integrado el 1/12/2026; falta evidencia enlazada de clon limpio | Trabajo de la portada que consulta el estado de la API y MongoDB, junto con la preparación de la demostración. | [PR #64](https://github.com/Sromerop0610/DiaKids/pull/64) y [criterios de la cata](https://ies-rafael-alberti.github.io/DAWFS-26-27/proyectos/sprints/sprint-1.html#5-la-cata) | La PR está integrada. No consta aquí el registro de otra persona reproduciendo los pasos desde un clon limpio ni la salida real con MongoDB. |
| 6 · Backlog y plan de sprints | Preparado en el repositorio; traslado al Project no comprobado | Elaboración del backlog, dependencias, mapa de datos y propuesta de trabajo para los sprints siguientes. | [Backlog y plan](../BACKLOG-Y-PLAN.md), integrado junto con la cata en [PR #64](https://github.com/Sromerop0610/DiaKids/pull/64) | El documento contiene la propuesta; los IDs `DKS` son borradores y no prueban que todas las issues estén creadas y asignadas en GitHub Projects. |

- **Resultado demostrable del ciclo:** El repositorio cuenta con cliente y servidor y una portada preparada para consultar `/api/health`; hay pruebas de los estados de salud y un backlog documentado. La prueba real desde un clon limpio no está enlazada aquí.
- **Trabajo que no se terminó y motivo:** El servidor quedó integrado después de la fecha de cierre prevista. No consta el motivo. Tampoco se enlazaron las evidencias individuales del punto 1, la comprobación de protecciones de ramas ni la reproducción de la cata desde un clon limpio.
- **¿Qué aprendimos o qué cambió nuestra comprensión?:** La cata depende de coordinar cliente, API y MongoDB, y conviene probar por separado los estados de éxito y error. El historial de PRs también muestra que integrar el servidor después del cierre afecta a la comprobación conjunta del resultado.

## 4. Incidencias, riesgos y decisiones

| Incidencia, riesgo o cambio | Efecto en el objetivo, alcance o calendario | Decisión / alternativa elegida y motivo | Responsable del siguiente paso | Fecha de comprobación | Enlace |
| --- | --- | --- | --- | --- | --- |
| La PR del servidor se integró el 4/12, tres días después del cierre previsto | Retrasó la integración del servidor respecto al calendario y condicionó la verificación completa de la cata | La PR se integró después; el motivo del retraso y una decisión formal no constan en la evidencia revisada | Sara, cometió un error al incorporar su parte antes que Jesús, y cuando Jesús hizo su parte pisó la de Sara. Hubo que rehacerlo | Integración comprobable el 4/12/2026; causa pendiente de confirmar | [PR #67](https://github.com/Sromerop0610/DiaKids/pull/67) |
| No están enlazadas las pruebas personales del punto 1, la revisión de protecciones, ni la reproducción desde un clon limpio | No permite verificar todos los criterios de aceptación del sprint solo con este documento | Mantener los estados como no comprobados hasta enlazar evidencias; no asumir que la ausencia de enlace significa que no se hicieron | Todo el equipo | Próxima revisión del seguimiento | [Criterios del Sprint 1](https://ies-rafael-alberti.github.io/DAWFS-26-27/proyectos/sprints/sprint-1.html) |

## 5. Retrospectiva breve

**Nota:** no se encontró un acta de retrospectiva. Los siguientes puntos son propuestas derivadas de la evidencia del repositorio y deben validarse con el equipo; no se presentan como acuerdos ya tomados.

- **Mantener:** Asignar responsables por tarea y mantener el trabajo integrado mediante pull requests; las PR #60, #61, #64 y #67 dejan cambios revisables.
- **Cambiar:** Integrar antes del cierre las piezas que dependen unas de otras y enlazar en el seguimiento las pruebas de entorno y de clon limpio. La PR del servidor se integró después de la fecha prevista.
- **Probar en el próximo ciclo:** Hacer una comprobación de integración a mitad del sprint y reservar una sesión de clon limpio antes del cierre. Responsable propuesto: Jesús para coordinar la comprobación; verificar el resultado con una lista de pasos y enlaces a las salidas.

## 6. Plan del siguiente sprint o ciclo

- **Fechas previstas:** desde el 2/12/2026 hasta el 8/12/2026.
- **Objetivo del sprint (un resultado útil y verificable):** Dejar preparada la base para iniciar los recorridos de niño y tutor: automatización de comprobaciones, cuentas y roles, vínculo de perfil infantil con tutor y pantallas de acceso/alta responsive.
- **Qué queda fuera de este sprint:** Registro de glucosa y comidas, historial, calculadora de bolus, recordatorios y otras funcionalidades posteriores. La fórmula de cálculo no debe implementarse sin una fuente y validación acordadas.

| Orden | Issue / resultado | Por qué contribuye al objetivo | Dependencias | Responsable(s) inicial(es) | Estimación / tamaño | Cómo se comprobará |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | DKS-S2-01 · Automatizar comprobaciones | Da una señal común de calidad para cada PR antes de integrar | Cliente y servidor instalables | Sara | 2–4 h | CI ejecuta `npm ci`, `npm run lint` y `npm test` en ambas carpetas; un fallo hace fallar el check. |
| 2 | DKS-S2-02 · Registro e inicio de sesión con roles | Separa las cuentas y permisos de niños y tutores | DKS-S2-01; acordar sesión/token y variables de entorno | Jesús | 3–4 h | Pruebas de alta/login para ambos roles; datos inválidos no crean sesión; rutas protegidas responden según autenticación y rol. |
| 3 | DKS-S2-03 · Perfil infantil y vínculo con tutor | Establece la relación de autorización necesaria para los datos del menor | DKS-S2-02; decidir mecanismo de vínculo | Dayron | 3–4 h | Se puede consultar el vínculo autorizado; un vínculo inválido o un usuario ajeno se rechaza. |
| 4 | DKS-S2-04 · Pantallas responsive de acceso y alta | Permite completar los recorridos desde móvil y ofrece mensajes comprensibles | DKS-S2-02 y DKS-S2-03; usar mocks mientras falte integración | Abel | 3–4 h | Probar formularios, validación, mensajes accesibles, estados de API y visualización a ancho móvil. |

- **¿El trabajo seleccionado es abordable con el tiempo y recursos disponibles?:** Revisar en planning; el backlog estima 11–16 horas en total y no hay datos de disponibilidad individual en este seguimiento.
- **¿Qué debemos aclarar o dividir antes de empezar?:** Aprobar el mecanismo de vínculo tutor–menor, decidir el mecanismo de sesión/token, confirmar responsables y estimaciones en planning, y trasladar los IDs de borrador a issues reales del Project.
- **Próxima revisión:** 9/12/2026, al cierre previsto del Sprint 2; mostrar checks de CI, flujos de alta/login y vínculo, pantallas en móvil, pruebas de error y estado actualizado del Project.

## 7. Acuerdos y actualización del tablero

- [ ] Issues seleccionados vinculados al objetivo — el documento contiene IDs `DKS` de borrador; falta comprobar las issues reales.
- [x] Prioridades y dependencias documentadas en [BACKLOG-Y-PLAN.md](../BACKLOG-Y-PLAN.md); actualización del Project no comprobada.
- [x] Responsables iniciales visibles en el backlog; colaboración en el Project no comprobada.
- [ ] Estados del Project coinciden con la situación real — no se verificó el tablero.
- [x] Bloqueos y preguntas por validar anotados en este seguimiento y en el backlog.
- [ ] Documentación enlazada y actualizada desde el README — el README no enlaza esta copia del seguimiento.
- [ ] Fecha de revisión comunicada a quienes no estuvieron — no hay evidencia enlazada.

**Acuerdos que debe recordar el equipo:**

- Integrar cambios mediante PR revisada y no considerar una tarea verificada sin su evidencia.
- Antes de empezar Sprint 2, convertir los IDs `DKS` en issues reales, confirmar responsables y actualizar el Project.
- Resolver las decisiones de autenticación y vínculo tutor–menor; mantener el cálculo de bolus bloqueado hasta validar su regla.
- La retrospectiva y los aspectos marcados como no comprobados deben confirmarse con el equipo; este documento no registra esos acuerdos como hechos.

## 8. Aportación individual

Cada integrante completa su fila. La asignación de un issue no sustituye a explicar qué aportó cada persona ni a enlazar la evidencia.

| Estudiante | Aportación propia concreta | Evidencia / enlace | Decisión o problema que puede explicar | Siguiente paso |
| --- | --- | --- | --- | --- |
| Dayron | Trabajo compartido del punto 1 y responsable del punto 2, reglas del estudio | [PR #60](https://github.com/Sromerop0610/DiaKids/pull/60). La evidencia individual de instalación no está enlazada. | Reglas de trabajo, convenciones del agente y flujo de PR; confirmar el estado de las protecciones de ramas. | DKS-S2-03 · perfil infantil y vínculo con tutor. |
| Jesús | Trabajo compartido del punto 1 y responsable del punto 3, servidor | [PR #67](https://github.com/Sromerop0610/DiaKids/pull/67). La evidencia individual de instalación no está enlazada. | Conexión del servidor con MongoDB, respuesta de `/api/health` y casos de prueba; explicar la integración posterior al cierre. | DKS-S2-02 · registro e inicio de sesión con roles. |
| Abel | Trabajo compartido del punto 1 y responsable del punto 4, cliente | [PR #61](https://github.com/Sromerop0610/DiaKids/pull/61). La evidencia individual de instalación no está enlazada. | Proxy de Vite hacia la API y pruebas del cliente. | DKS-S2-04 · pantallas responsive de acceso y alta. |
| Sara | Trabajo compartido del punto 1 y responsable de los puntos 5 y 6, cata y backlog | [PR #64](https://github.com/Sromerop0610/DiaKids/pull/64). La evidencia individual de instalación y del clon limpio no está enlazada. | Recorrido de la cata entre cliente, API y MongoDB; orden, dependencias y alcance del backlog. | DKS-S2-01 · automatizar comprobaciones de cliente y servidor. |

La plantilla registra el proceso y ayuda a organizar el proyecto. No se obtiene una nota por rellenarla, contar issues o registrar horas; el profesorado revisará evidencias y aportaciones según los criterios publicados.
