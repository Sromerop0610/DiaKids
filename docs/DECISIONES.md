# Decisiones

2026-12-11 · #71 · Vinculación tutor-menor  
El estudio eligió la opción A: el tutor crea el perfil pendiente y recibe un código de un solo uso; el niño/a canjea el código desde su cuenta y el servidor crea el vínculo tutor-menor. Se descartaron que el niño/a generase el código y que el tutor crease directamente la cuenta infantil.  
Ayuda de la IA: comparó los flujos, revisó la dependencia DKS-S2-02 y propuso invitaciones con hash, caducidad y consumo atómico.

2026-12-14 · #77 · Roles y alcance de las pantallas de acceso  
Abel decidió mantener `nino`/`tutor` en el contrato y no tocar el backend, porque las issues anteriores ya están integradas; en el cliente se mostrará un aviso claro ante un rol desconocido. El alcance de #77 se limita a acceso, alta, vinculación y listado, sin edición ni desvinculación. Se empieza por un vertical de login para asentar mobile-first, accesibilidad, validaciones y errores.  
Ayuda de la IA: revisó el contrato real del servidor y el cliente, comparó mantener los roles frente a migrarlos y ordenó el alcance según los criterios de la issue.

2026-12-14 · #77 · Formulario de registro: rol y contraseña  
Abel aprobó sustituir el desplegable de rol por dos opciones visibles (Niño/a y Tutor/a) y añadir un botón de mostrar u ocultar la contraseña, sin campo de confirmación, porque el servidor no lo pide. Las validaciones del cliente replican las del servidor y los errores de duplicado se muestran junto al campo afectado.  
Ayuda de la IA: comparó el formulario con el contrato de `authController.register` y propuso las dos alternativas de menor alcance.

2026-12-14 · #77 · Rol desconocido, encabezados y foco al cambiar de vista  
Abel aprobó mostrar un aviso con salida propia cuando el rol no se reconoce, pasar login, registro y dashboard a `h1` con foco en el encabezado al cambiar de vista y actualizar el título del documento por vista.  
Ayuda de la IA: revisó `App`, `Dashboard` y los paneles, detectó la pantalla vacía de `ProfilesPanel` y el foco perdido al desmontar el botón pulsado.

2026-12-14 · #77 · Mensaje de error 5xx y cierre del alcance  
Abel decidió un mensaje propio para los errores 5xx con opción de reintentar en login y registro, conservar el apodo si falla el alta y alinear el foco del enlace de marca. Se descartó el `ErrorBoundary`; lo de `nino`/`tutor` y el alcance sin edición ni desvinculación se anotará en la pull request.  
Ayuda de la IA: contrastó los criterios de la issue con la rama, detectó el mensaje genérico de `api.js` y propuso el cambio mínimo.
