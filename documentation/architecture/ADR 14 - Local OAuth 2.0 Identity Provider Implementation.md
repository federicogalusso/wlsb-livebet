# ADR 14: Implementación de un Identity Provider OAuth 2.0 local

La plataforma requiere autenticación federada para la Web (REQ1) y en **ADR 05** se decidió utilizar un proveedor de identidad externo basado en OAuth 2.0 / OpenID Connect. Inicialmente se consideró usar IdPs públicos (Google, GitHub, etc.), pero esta opción presenta varias desventajas en el contexto del obligatorio:

- Dependencia de la disponibilidad de servicios externos.  
- Necesidad de registrar aplicaciones y administrar credenciales en plataformas de terceros.  
- Límites de uso y cuotas de APIs que pueden afectar pruebas o demos.  
- Cuestiones de privacidad de datos de los usuarios.  
- Mayor complejidad para automatizar pruebas, al requerir cuentas reales.

## Decisión

Se decidió implementar un **Identity Provider (IdP) propio**, desplegado como servicio independiente dentro de la plataforma WLSB, que implementa los estándares **OAuth 2.0** y **OpenID Connect**:

- La **Web** no almacena contraseñas, sino que redirige al IdP para el login.  
- El **IdP local** gestiona usuarios, credenciales (passwords hasheadas) y tokens.  
- La comunicación Web ↔ IdP sigue el flujo de autorización estándar (Authorization Code).  
- El IdP emite **JWT** (access tokens / refresh tokens) que el resto de servicios valida.

## Justificación

Esta decisión balancea los objetivos de seguridad, cumplimiento de los requerimientos y viabilidad en un proyecto académico:

- **Cumple REQ1 y ADR 05** manteniendo el modelo de identidad federada, pero sin depender de proveedores externos.  
- **Evita almacenar contraseñas en la Web**, concentrando la lógica de autenticación en un único servicio dedicado.  
- Permite **control total** sobre usuarios, políticas de expiración, formatos de tokens y flujos de autenticación, sin restricciones de terceros.  
- Facilita las **pruebas automatizadas** y de defensa: se pueden crear usuarios de prueba en el IdP local sin configurar aplicaciones externas.  
- Académicamente, muestra de forma explícita la aplicación de **OAuth 2.0 / OpenID Connect** y JWT dentro de la arquitectura Service-Based.

Se descartó:

- **Usar únicamente IdPs públicos** (Google, GitHub, etc.), porque introduce dependencias externas, complica la demo, y no agrega valor directo al obligatorio.  
- Mantener un esquema de **usuarios/passwords “tradicional” dentro de la Web**, porque contradice el objetivo de autenticación federada y aumenta la superficie de ataque de la Web.

## Estado

Implementado.

## Consecuencias

### Positivas

- La Web sigue el modelo de **“no password”**: delega completamente el login en el IdP.  
- La solución sigue siendo de **identidad federada**, pero el IdP está bajo control del equipo.  
- Se facilita la **trazabilidad y el debugging** de los flujos de autenticación, al tener el IdP en el mismo entorno que el resto de servicios.  
- Mejora la **coherencia arquitectónica**: el Gatekeeper/API Gateway puede validar tokens de un emisor conocido y controlado.  
- Permite en el futuro **agregar proveedores externos** (Google, GitHub) “colgando” del IdP local, sin cambiar la Web ni el Core.

### Negativas

- Se introduce un **servicio adicional** a diseñar, codificar, desplegar y mantener.  
- El equipo es responsable de **implementar correctamente aspectos de seguridad** (hashing de contraseñas, expiración de tokens, validación de redirect URIs, protección frente a ataques de fuerza bruta, etc.).  
- Un error en el IdP puede impactar el acceso a todo el sistema, por lo que se convierte en componente crítico.

