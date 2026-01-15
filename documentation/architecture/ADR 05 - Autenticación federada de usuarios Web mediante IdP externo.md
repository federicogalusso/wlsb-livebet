# ADR 05: Autenticación federada de usuarios Web mediante IdP externo

La plataforma necesitaba un mecanismo de autenticación para los usuarios de la web. Se evaluó si convenía implementar un sistema propio de usuarios y contraseñas o aprovechar un proveedor externo de identidad.

## Decisión

Se decidió implementar autenticación federada mediante un proveedor de identidad externo (IdP), basado en estándares como OAuth2 y OpenID Connect, delegando completamente la gestión de credenciales y flujos de login en dicho proveedor y utilizando tokens (como JWT) para representar la identidad de los usuarios dentro de WLSB.

## Justificación

La autenticación federada reduce significativamente la superficie de ataque del sistema, al evitar almacenar contraseñas y datos sensibles de autenticación en la plataforma propia. El proveedor de identidad suele ofrecer controles avanzados, como protección frente a accesos sospechosos, recuperación de cuentas y autenticación multifactor, que sería costoso replicar en un proyecto académico.

Desde el punto de vista arquitectónico, el uso de tokens estándar facilita la integración con el API Gateway y con el Core, ya que la identidad y los roles del usuario viajan en un formato interoperable. La alternativa de implementar autenticación propia se descartó porque implica mayores responsabilidades en materia de seguridad, cumplimiento y gestión de credenciales, y no aporta un valor diferencial para el obligatorio. También se descartó un modelo completamente anónimo, ya que el dominio de apuestas exige rastrear la identidad de los usuarios para asociar saldos, apuestas y reportes.

## Estado

Rechazado. Esta decisión original fue reemplazada por [ADR 15](ADR 15 - Identidad federada con Identity Provider local.md), que describe el despliegue de un IdP propio dentro de la plataforma WLSB en lugar de depender de un proveedor externo.

## Consecuencias

Este ADR permanece en la documentación como referencia histórica, pero su estado refleja que el equipo optó por la alternativa del IdP local descrita en ADR 15.
