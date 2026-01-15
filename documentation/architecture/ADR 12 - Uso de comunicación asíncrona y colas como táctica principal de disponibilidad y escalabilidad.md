# ADR 12: Uso de comunicación asíncrona y colas como táctica principal de disponibilidad y escalabilidad

La plataforma necesita tolerar fallos de componentes y soportar picos de carga en ciertas partes del sistema. Se evaluaron varias tácticas para mejorar disponibilidad y escalabilidad.

## Decisión

Se decidió utilizar comunicación asíncrona mediante colas y topics en un broker de mensajes como táctica principal para mejorar la disponibilidad y la escalabilidad en los flujos de actualización de dividendos y generación de reportes, en lugar de adoptar tácticas más complejas como replicación geográfica, voting entre réplicas o mecanismos avanzados de high availability.

## Justificación

El uso de colas permite aislar a productores y consumidores de fallos temporales y picos de carga. Si LSO Mock publica dividendos y el Core está saturado o caído, los mensajes se acumulan en la cola y se procesan posteriormente. De forma similar, si Notification Service o Slack fallan temporalmente, los mensajes de reporte pueden reintentarse sin impactar al resto del sistema. 

Esta táctica es relativamente sencilla de implementar y entender, y responde de forma directa a los requisitos de no perder información y de tolerar fallos parciales. Las alternativas de replicación avanzada, voting y otras formas sofisticadas de high availability se descartaron por ser desproporcionadas para un proyecto académico, ya que requieren una infraestructura compleja y un esfuerzo de diseño y operación que excede el alcance del curso. Se prefirió concentrar el esfuerzo en una buena configuración del broker y en estrategias de reintento y logging adecuadas.

## Estado

Implementado.

## Consecuencias

La consecuencia positiva es una mejora clara en disponibilidad y capacidad de absorber picos de carga en los flujos asíncronos críticos, con un costo de implementación moderado. 

La consecuencia negativa es que se introduce eventual consistencia en estos flujos, por lo que algunos datos pueden no reflejar de inmediato la última actualización hasta que los mensajes se procesen. Esto obliga a los desarrolladores y a los usuarios a entender que ciertas vistas del sistema, especialmente las relacionadas con reportes, son eventualmente consistentes y no necesariamente instantáneas.
