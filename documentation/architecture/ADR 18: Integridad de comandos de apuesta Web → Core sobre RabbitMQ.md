# ADR 18: Integridad de comandos de apuesta Web → Core sobre RabbitMQ

La operación place bet se movió desde un endpoint REST sincrónico a un comando asíncrono bet.place publicado en RabbitMQ y consumido por el Core. Esto introduce un nuevo canal de comunicación crítico entre la Web API y el Core que no pasa por el Gateway ni por la capa HTTP clásica. Era necesario decidir cómo garantizar la integridad de estos comandos de apuesta en tránsito.

## Decisión

Se decidió encapsular los comandos de apuesta bet.place en un envelope firmado criptográficamente mediante HMAC-SHA256, usando un secreto simétrico compartido entre Web y Core (RABBITMQ_MESSAGE_SECRET, expuesto como config.security.messageSecret).

El productor Web construye un payload con los campos de negocio del comando (requestId, userId, eventId, betType, amount, requestedAt).
Calcula una firma HMAC-SHA256 sobre la serialización JSON del payload usando el secreto compartido.
Publica en RabbitMQ un objeto { signature, payload } como mensaje.
El consumidor en Core recalcula la firma sobre el payload recibido y compara con la signature.
Si la firma no coincide o el envelope es inválido, el mensaje se descarta y se registra el incidente; solo los mensajes con firma válida se procesan por PlaceBetService.
Justificación
Este esquema protege el canal Web → Core de varios riesgos:

Evita que un actor con acceso al broker pueda inyectar o modificar comandos de apuesta sin conocer el secreto, ya que el Core rechaza mensajes con firma inválida.
Complementa la autenticación y autorización que se hace en HTTP: aunque el comando se ejecute asíncronamente, el Core recibe un mensaje cuya integridad está asegurada punto a punto entre Web y Core.
Reutiliza el patrón ya adoptado para LSO → Core (ver ADR 17), lo que reduce la carga cognitiva: mismo enfoque HMAC, distinta clave y distinto flujo.
Es simple de implementar sobre la infraestructura actual (Node.js + crypto, RabbitMQ), sin introducir PKI ni mecanismos más complejos que no se justifican para el alcance del obligatorio.
Alternativas descartadas:

Confiar únicamente en usuarios/roles de RabbitMQ: protege el broker, pero no evita la adulteración de mensajes en tránsito o por componentes intermedios.
Firmar cada mensaje con JWT u otro token de usuario: complica el formato de los mensajes y no aporta beneficios claros frente a un HMAC simétrico de servicio a servicio.
No hacer validación de integridad y asumir que el broker es completamente confiable: inconsistente con el nivel de control buscado sobre apuestas y saldos.

## Estado

Implementado en Web (BetCommandPublisher) y en Core (startBetCommandsConsumer): la Web firma cada comando bet.place con config.security.messageSecret y el Core verifica la firma antes de pasar a PlaceBetService.

## Consecuencias

### Positivas:

Core solo procesa comandos de apuesta cuya integridad está validada, reduciendo el riesgo de apuestas fraudulentas o manipuladas.
El formato envelope ({ signature, payload }) es extensible y permite incorporar metadatos adicionales en el futuro si fuera necesario (por ejemplo, nonce o requestId adicional).

### Negativas:

Es necesario gestionar y rotar el secreto compartido entre Web y Core con cuidado (configuración de entorno, despliegues coordinados).
El formato de los mensajes queda acoplado a la forma en que se calcula la firma; cambios en la serialización deben hacerse de forma compatible o coordinada en productores y consumidores.