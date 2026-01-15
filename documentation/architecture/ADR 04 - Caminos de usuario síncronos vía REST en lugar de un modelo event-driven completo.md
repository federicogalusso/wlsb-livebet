# ADR 04: Caminos de usuario síncronos vía REST en lugar de modelo event-driven completo

Al diseñar la interacción entre la interfaz Web y el Core se planteó la alternativa de manejar todas las operaciones mediante eventos asíncronos, haciendo que las acciones del usuario generaran mensajes en colas que luego procesaría el Core, en contraste con el modelo más tradicional de llamadas HTTP sincrónicas.

Actualización (picos 10x): el flujo REST para place bet se retiró; la operación se realiza exclusivamente vía comando asíncrono bet.place publicado en RabbitMQ y procesado de forma idempotente por Core. El estado de la apuesta se consulta vía GET /api/bets/{id}. El resto de caminos de usuario (eventos, balance, historial) sigue por REST.

## Decisión

Se decidió que los caminos de usuario clásicos, tales como autenticarse, cargar saldo, listar eventos, realizar apuestas y consultar saldos, se implementen mediante llamadas HTTP sincrónicas entre la web API y el Core, manteniendo solo los flujos de LSO–Core y Core–Notification sobre mensajería asíncrona.

## Justificación

Las operaciones que el usuario percibe directamente requieren tiempos de respuesta cortos y comportamiento predecible. Una llamada HTTP sencilla, que empieza en la SPA, pasa por la web API y llega al Core, permite devolver un resultado de forma inmediata y ofrece un modelo de programación más simple, tanto para los desarrolladores como para los testers. Esta ruta se alinea con la expectativa de los usuarios de una experiencia interactiva, especialmente al realizar apuestas o consultar su saldo.

En cambio, un modelo event-driven completo implicaría que muchas acciones del usuario se procesen de forma diferida, obligando a diseñar mecanismos adicionales de consulta del estado de las operaciones, lo que aumentaría la complejidad de la interfaz y del backend. Dado que el obligatorio no exige esta complejidad, se optó por reducir el uso de eventos a los flujos técnicos donde aportan valor claro. La alternativa de hacer todos los flujos asíncronos, aunque interesante desde el punto de vista teórico, se consideró innecesariamente complicada para los plazos y objetivos del proyecto.

## Estado

Parcialmente reemplazado. Los caminos de usuario siguen siendo síncronos vía REST excepto la operación de realizar apuestas, cuyo flujo REST fue retirado y reemplazado por el comando asíncrono bet.place documentado en el ADR 18.

## Consecuencias

La principal consecuencia positiva es que los flujos que el usuario experimenta directamente son fáciles de entender, implementar y probar. La latencia se mantiene baja y no se introduce incertidumbre sobre el momento en que una operación se considerará completada.

Como consecuencia negativa, ciertas oportunidades de desacoplamiento extremo y de escalado independiente a nivel de operaciones de usuario no se explotan, pero esta renuncia se considera aceptable dadas las restricciones del proyecto, y no impide que en el futuro se migren operaciones específicas a un esquema más asíncrono si fuera necesario.