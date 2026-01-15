# ADR 02: Definición de límites de servicio

La plataforma WLSB reúne varias funcionalidades (autenticación federada, listado de eventos, gestión de apuestas, procesamiento de criterios, generación de reportes y notificaciones). Para mantener dominio claro y facilitar despliegues aislados se analizó cómo distribuir estas responsabilidades entre servicios.

## Decisión

Se decidió adoptar una arquitectura basada en servicios que dividen las responsabilidades de la siguiente forma:

- **Identity Provider**: se encarga exclusivamente de la autenticación y emisión de tokens JWT/OAuth, expone el flujo de inicio de sesión y mantiene su propio almacenamiento de usuarios.
- **Gateway**: actúa como único punto de entrada público (sin incluir lso-mock ya que es un servicio externo), valida tokens y enruta las peticiones hacia los servicios internos (`web`, `core`, `identity-provider`, `notifications`), además de hacer de fachada para la plataforma.
- **Web**: expone las APIs enfocadas en el usuario final (consulta de eventos, ubicación de apuestas, balance, pagos) y consume la capa de negocio (`core`) con token de servicio.
- **Core**: contiene la lógica de negocio crítica (procesamiento de eventos, criterios, apuestas, conexión con RabbitMQ, reportes y cache). Este servicio accede a MySQL/Redis y recibe mensajes de LSO Mock.
- **Notification**: agnóstico al dominio de negocio, se ocupa solo de recibir reportes desde Core y publicarlos en canales externos (ej. Slack).
- **LSO Mock**: genera eventos y dividendos simulados, publica comandos en RabbitMQ y puede regenerar lotes completos, pero no expone APIs de negocio a usuarios reales.

Los servicios se comunican sobre HTTP para los caminos de usuario (Web ↔ Core, Web ↔ Identity) y mediante RabbitMQ para los flujos técnicos críticos (LSO → Core y Core → Notification). Esta separación permite contener la complejidad, aplicar políticas de seguridad propias (tokens de servicio internos) y escalar cada servicio conforme a sus propias necesidades.

## Justificación

Separar las responsabilidades en servicios independientes facilita el aislamiento de datos sensibles (credenciales en el Identity Provider) y de lógica pesada (Core). El Gateway evita que cada consumidor de la plataforma tenga que entender todos los endpoints internos y permite centralizar validaciones transversales (tokens, CORS, logging). La Web se enfoca en la experiencia del usuario y delega la lógica al Core para no duplicar criterios ni estados. La decisión también refuerza la estrategia de ADR12 (colas para LSO y reportes) y ADR04 (maduración de flujos REST/HTTP cuando es necesario) porque la comunicación asincrónica queda limitada a los componentes que realmente la necesitan.

## Estado

Implementado.

## Consecuencias

Ventajas:
- Cada equipo puede trabajar con más claridad sobre su servicio y el modelo de despliegue.
- La separación reduce la superficie de ataque: el Identity Provider y el Core sólo son accesibles desde el Gateway o canales internos.
- Los servicios específicos como Notification o LSO Mock pueden escalar de forma independiente y no afectan al resto del ecosistema.

Desventajas:
- Aumenta la complejidad operativa al tener más contenedores/servicios que coordinar, desplegar y monitorear.
- Requiere mantener sincronizados los tokens internos entre Web, Core y Gateway para los endpoints privados.
- Las decisiones de diseño cruzadas (por ejemplo, criterios dinámicos que involucran Web + Core) necesitan más coordinación y pruebas de integración.
