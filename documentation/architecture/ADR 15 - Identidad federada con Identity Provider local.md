# ADR 15: Autenticación federada mediante Identity Provider local

Tras el análisis original de ADR 05 (autenticarse mediante un proveedor externo), el equipo decidió desplegar un componente de Identity Provider propio dentro de la plataforma WLSB. Este ADR documenta explicitamente esa decisión y reemplaza el consejo anterior.

## Decisión

Se implementa un **Identity Provider local** que exhibe los flujos y protocolos estándar de **OAuth 2.0 / OpenID Connect** y expone endpoints para autorización (`/api/idp/authorize`), token (`/api/idp/token`) y userinfo. La Web redirige a este IdP para todos los logins de usuarios finales, y el resto de servicios (through el API Gateway) valida los JWT emitidos por dicho IdP. Así se mantiene el modelo de autenticación federada sin depender de terceros.

## Justificación

- Evita dependencia de la disponibilidad, cuotas y políticas de proveedores externos (Google, GitHub, etc.), algo crítico para pruebas, demos y entornos académicos.
- Permite generar y controlar usuarios de prueba sin registrar apps en plataformas ajenas, lo cual facilita pipelines de pruebas automáticas y de integración continua.
- Conserva el modelo federado ya que el IdP sigue emitiendo tokens interoperables, pero además ofrece control completo sobre políticas de expiración, hashing de contraseñas y revocación de tokens.
- El Gateway puede validar tokens de un emisor conocido y centralizado, lo que mejora la coherencia arquitectónica sin multiplicar dependencias externas.

## Estado

Implementado. La documentación técnica del servicio se amplía en [ADR 14](ADR 14 - Local OAuth 2.0 Identity Provider Implementation.md) y en los READMEs de `src/identity-provider`.

## Consecuencias

### Positivas
- La Web mantiene la promesa de “no almacenar contraseñas”, delegando completamente el login al IdP y manteniendo la experiencia federada.
- El equipo puede evolucionar políticas de seguridad, tokens y flujos sin depender de terceros ni exponer credenciales de usuarios fuera de WLSB.
- Se facilita la trazabilidad, el debugging y la automatización de pruebas al tener todo el flujo dentro del mismo ecosistema.

### Negativas
- El IdP local es un servicio adicional que requiere despliegue, monitoreo y fortalecimiento continuo (hashing seguro, validación de redirect URIs, protección contra fuerza bruta, etc.).
- Un fallo del IdP impacta en el acceso de toda la plataforma, por lo que debe tratarse como componente crítico.
