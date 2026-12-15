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

2026-12-15 · #80 · Unidad de los hidratos del catálogo  
Abel eligió guardar cada alimento con los gramos de hidratos de una porción habitual (`carbsPerPortion`) y el texto de esa porción, porque el niño sólo indica cuántas porciones ha comido y el servidor multiplica directamente. Se descartaron guardar por 100 g y el modelo híbrido.  
Ayuda de la IA: comparó las tres formas de guardar los hidratos y el coste de cálculo y redondeo de cada una para la pantalla de DKS-S3-04.

2026-12-15 · #80 · Instantánea de la comida y límites de porciones  
Abel decidió que cada línea de comida copie `foodId`, nombre, texto de porción, `carbsPerPortion`, las porciones y los gramos de hidratos calculados de esa línea, más el total de la comida, para que el historial no cambie al editar el catálogo. Las porciones admiten hasta 2 decimales entre 0,25 y 20; se rechazan 0, negativos, no numéricos y fuera de rango. El total conserva el decimal, redondeado a 2 decimales sólo para evitar errores de coma flotante.  
Ayuda de la IA: propuso los campos de la instantánea y los límites a partir del caso de error de la issue.

2026-12-15 · #80 · Quién crea comidas y cómo llega el menor  
Abel eligió que puedan crear comidas el menor titular y el tutor con vínculo activo, porque con niños pequeños a veces apunta la comida el padre, y que cada comida guarde por separado `childProfileId` y `createdBy`. Si pide un niño, el servidor saca su perfil del token y rechaza un `childProfileId` que no sea el suyo; si pide un tutor, manda `childProfileId` y el servidor exige vínculo activo en `guardianChildLinks`. Se descartaron el id uniforme para todos y dos rutas separadas por rol. Se usa `childProfileId`, como en el resto de modelos.  
Ayuda de la IA: comparó las tres formas de identificar al menor y el coste de permisos y pruebas de cada una para la pantalla de DKS-S3-04.

2026-12-15 · #82 · Alcance y flujo del registro de comidas  
Jesús eligió incluir en DKS-S3-04 tanto al niño/a como al tutor vinculado, con un selector intermedio para elegir al menor cuando el tutor tenga varios perfiles vinculados; el niño/a usa el perfil de su sesión. Se descartaron limitar la issue solo al niño/a y añadir la acción desde la lista de perfiles del tutor.  
Ayuda de la IA: revisó `GET /api/foods`, `POST /api/meals`, `/api/profiles/me` y `/api/profiles/children`, y las decisiones de #80 sobre `childProfileId`.

2026-12-15 · #82 · Cambio de menor y cargas independientes  
Jesús decidió vaciar la selección de alimentos al cambiar de menor para evitar registrar una comida en el perfil equivocado, y cargar por separado los menores/perfil y el catálogo para que cada reintento repita solo la petición fallida. Se descartaron conservar la selección y la carga conjunta.  
Ayuda de la IA: adaptó `MealsPanel`, sus estados de carga y las pruebas para cubrir ambos comportamientos.
