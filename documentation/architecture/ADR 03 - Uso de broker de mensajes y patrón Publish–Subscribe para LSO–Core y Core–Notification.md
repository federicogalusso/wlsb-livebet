# ADR 03: Uso de broker de mensajes y patrón Publish–Subscribe para LSO–Core y Core–Notification

Uno de los puntos críticos del sistema era decidir cómo integrar LSO Mock con el Core para el envío de dividendos minuto a minuto y cómo hacer llegar los reportes de rentabilidad al servicio de notificaciones. Las alternativas iban desde llamadas HTTP directas hasta el uso de colas o topics en un broker de mensajes.

## Decisión

Se decidió utilizar un broker de mensajes y el patrón Publish–Subscribe para conectar a LSO Mock con WLSB Core y a WLSB Core con Notification Service. LSO Mock publica eventos y actualizaciones de dividendos en un topic al que Core se suscribe, y Core publica mensajes de reporte en otro topic del que Notification Service es suscriptor.

## Justificación

El uso de un broker de mensajes aporta varias ventajas para estos flujos. En primer lugar, desacopla temporalmente a productores y consumidores. LSO Mock puede seguir publicando actualizaciones aunque el Core esté temporalmente fuera de servicio, ya que los mensajes se almacenan en la cola y se consumen posteriormente, lo que contribuye directamente a la disponibilidad y a la integridad de los datos.

En segundo lugar, permite escalar horizontalmente el Core y Notification Service, ya que varias instancias pueden consumir del mismo topic, repartiendo la carga y mejorando la performance. En tercer lugar, facilita la incorporación de nuevos consumidores en el futuro, por ejemplo servicios de analítica o auditoría, sin modificar ni a LSO ni al Core.

La alternativa de integrar LSO Mock y Slack mediante llamadas HTTP directas fue descartada porque acoplaría fuertemente la disponibilidad de los servicios: si el Core o Slack se encuentran caídos en el momento de la llamada, la información se perdería o requeriría reintentos manuales complejos. Por otra parte, una arquitectura completamente event-driven en la que todas las interacciones pasaran por el broker se descartó por sobreingeniería, porque complicaría innecesariamente los flujos interactivos de usuario que se benefician de llamadas HTTP sincrónicas.

## Estado

Implementado.

## Consecuencias

Como consecuencia positiva, el broker de mensajes mejora la tolerancia a fallos, facilita el escalado horizontal del procesamiento y prepara el terreno para eventuales extensiones donde otros servicios consuman las mismas publicaciones.

Como consecuencia negativa, introduce un componente adicional en la infraestructura que debe ser instalado, configurado, monitoreado y mantenido. Además, los desarrolladores deben considerar la eventual consistencia en estos flujos asíncronos y gestionar posibles escenarios de mensajes duplicados o fuera de orden, lo que agrega cierta complejidad de razonamiento en comparación con un modelo puramente sincrónico.