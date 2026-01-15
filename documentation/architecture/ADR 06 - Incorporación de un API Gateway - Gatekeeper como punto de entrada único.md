# ADR 06: Incorporación de un API Gateway / Gatekeeper como punto de entrada único

Otro punto a decidir era si exponer directamente los servicios Web y Core hacia Internet o interponer un componente de borde que actuara como puerta de entrada y filtro de las solicitudes.

## Decisión

Se decidió incorporar un componente de tipo API Gateway o Gatekeeper como punto de entrada ÚNICO y EXCLUSIVO para todas las solicitudes externas hacia la plataforma. Este componente valida tokens, aplica controles básicos de seguridad y encaminamiento, y redirige las peticiones a los servicios internos apropiados.

Actualización (Nov 2025): Se reforzó la arquitectura para que TODOS los servicios (Identity Provider, Web Service, Core Service) sean accesibles ÚNICAMENTE a través del Gateway. Ningún servicio de aplicación expone puertos externos directamente. La comunicación entre servicios internos se mantiene, pero el acceso externo está completamente restringido al Gateway en el puerto 8080.

## Justificación

El API Gateway permite centralizar políticas de seguridad y de control de tráfico, reduciendo la complejidad en los servicios internos. Allí se pueden aplicar validaciones de tokens, límites de tasa de peticiones, sanitización de entradas y reglas de enrutamiento. Esto aporta una primera línea de defensa ante ataques y simplifica la configuración de seguridad en el resto de servicios. Además, facilita la evolución de las APIs expuestas, permitiendo realizar transformaciones o enrutar versiones sin que los clientes conozcan la estructura interna de servicios.

La implementación de Gateway como punto único de acceso:

Elimina múltiples superficies de ataque.

Centraliza la autenticación y autorización.

Simplifica la gestión de CORS y políticas de seguridad.

Facilita el monitoreo y observabilidad del tráfico.

Permite implementar circuit breakers y rate limiting consistentes.

Mejora la trazabilidad de las peticiones.

La alternativa de exponer directamente los servicios internos se descartó por considerar que multiplica los puntos de ataque posibles y obliga a replicar lógica de seguridad en varios lugares. La alternativa de utilizar un bus de servicios más complejo también se descartó, ya que un Gateway sencillo es suficiente para las necesidades del obligatorio y no requiere la infraestructura adicional de un ESB.

Arquitectura implementada:

Internet/Clients → Gateway:8080 → [IDP:3001, Web:3000, Core:3000] (solo red interna)


Rutas expuestas por el Gateway:

/api/idp/* → Identity Provider (OAuth 2.0, autenticación).

/api/web/* → Web Service (operaciones de usuario, apuestas, pagos).

/api/core/* → Core Service (administración, criterios, resultados, reportes).

## Estado

Implementado y reforzado.

## Consecuencias

Como consecuencia positiva, el Gateway mejora significativamente la seguridad al ser el único punto de entrada, simplifica la gestión de APIs, reduce la superficie de ataque, centraliza el logging y monitoreo, y prepara la plataforma para futuras ampliaciones de servicios.

Como consecuencia negativa, introduce un componente adicional que se convierte en punto único de fallo (mitigable con múltiples instancias y load balancer), y agrega una pequeña latencia en las solicitudes, aunque en la práctica este impacto es aceptable en el contexto del proyecto. La necesidad de enrutar todos los servicios a través del Gateway requiere una configuración más detallada pero aporta mayor control y seguridad.