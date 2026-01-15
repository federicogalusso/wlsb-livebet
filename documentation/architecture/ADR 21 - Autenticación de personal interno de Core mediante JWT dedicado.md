# ADR 21: Autenticación de personal interno de Core mediante JWT dedicado

Además de los usuarios finales autenticados vía IdP, la plataforma necesita exponer endpoints internos para personal de la casa (roles `admin` y `fiscal`), por ejemplo para cargar resultados y generar reportes de rentabilidad. Era necesario decidir cómo autenticar estos usuarios internos y cómo propagar esa identidad a través del Gateway hasta el Core.

## Decisión

Se decidió introducir un esquema de **JWT dedicado para personal interno de Core**, con las siguientes características:

- Se usa una clave específica `CORE_JWT_SECRET` para firmar y verificar los tokens de personal interno.
- El Gateway valida estos JWT mediante `core-auth.middleware`, extrayendo `userId`, `email` y `role` (solo `admin` o `fiscal`) y almacenándolos en `req.coreUser`.
- El Gateway propaga esta identidad hacia el Core mediante cabeceras internas (`x-user-id`, `x-user-email`, `x-user-role`) en las llamadas proxy.
- El Core aplica un middleware equivalente (`authenticateCoreUser` y `requireRole`) que:
  - Verifica el JWT en endpoints internos cuando corresponde.
  - Garantiza que solo usuarios con rol adecuado (`admin` o `fiscal`) accedan a operaciones sensibles (por ejemplo, carga de resultados y generación de reportes).
- Este esquema está separado de los JWT emitidos por el Identity Provider para usuarios finales.

## Justificación

- Separa claramente la autenticación de usuarios finales (IdP) de la autenticación de personal interno que opera sobre funciones administrativas del Core.
- Mantiene las credenciales y la semántica de roles internos bajo control del Core, sin mezclar lógica de “staff” con el IdP de usuarios finales.
- Permite que el Gateway centralice la validación de tokens de staff para rutas administrativas, añadiendo trazabilidad y control.
- El uso de un secreto dedicado (`CORE_JWT_SECRET`) reduce el riesgo de confusiones con otros tokens (por ejemplo, los JWT de IdP).

Alternativas descartadas:

- Reutilizar el IdP y sus roles para personal interno: acoplaría innecesariamente la gestión de staff al IdP de usuarios finales y haría más difícil mantener políticas distintas.
- No separar staff de usuarios finales y basarse solo en claims genéricos: haría más frágil la autorización para operaciones de alto impacto (como cierre de eventos y reportes financieros).
- Exponer endpoints administrativos sin JWT propio y solo detrás de red interna: demasiado débil para operaciones de negocio críticas.

## Estado

Implementado en el Gateway (middleware `core-auth.middleware`) y en Core (middleware `auth.middleware` con `authenticateCoreUser` y `requireRole`), usando `CORE_JWT_SECRET` configurado por entorno.

## Consecuencias

### Positivas

- Control fino sobre quién puede realizar operaciones administrativas críticas (admin/fiscal).
- Trazabilidad y auditoría mejorada de acciones de staff al dedicar un flujo de autenticación separado.
- Posible evolución futura independiente del flujo de autenticación de usuarios finales.

### Negativas

- Nuevo tipo de token que hay que gestionar, documentar y rotar de forma segura.
- Mayor complejidad conceptual (usuarios finales vs personal interno) que debe explicarse claramente al equipo.
