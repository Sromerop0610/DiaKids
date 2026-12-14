# Decisiones

2026-12-11 · #71 · Vinculación tutor-menor  
El estudio eligió la opción A: el tutor crea el perfil pendiente y recibe un código de un solo uso; el niño/a canjea el código desde su cuenta y el servidor crea el vínculo tutor-menor. Se descartaron que el niño/a generase el código y que el tutor crease directamente la cuenta infantil.  
Ayuda de la IA: comparó los flujos, revisó la dependencia DKS-S2-02 y propuso invitaciones con hash, caducidad y consumo atómico.

2026-12-14 · #76 · Lecturas de glucosa  
El estudio aprobó guardar cada lectura en `glucoseRecords` con `childProfileId`, `createdBy`, `value`, `unit`, `measuredAt` y `createdAt`, e indexar `{ childProfileId: 1, measuredAt: -1 }` para consultar las lecturas de un menor ordenadas por fecha. Se descartó `childId` para mantener la coherencia con `guardianChildLinks` y `childProfiles`.  
Ayuda de la IA: revisó el mapa de datos del backlog, comparó ambos nombres de campo y comprobó la creación del índice con MongoDB real.
