# ADR 09: Encapsulamiento de integraciones externas mediante adapters

El sistema necesita integrarse con varios servicios externos, como el proveedor de identidad, la pasarela de pagos y Slack. Era necesario decidir si el código de integración se dispersaría por el sistema o se encapsularía en componentes específicos.

## Decisión

Se decidió encapsular cada integración externa mediante componentes de tipo adapter, con interfaces claras y contratos bien definidos, de modo que el resto del sistema interactúe con estos componentes sin conocer los detalles de cada proveedor.

## Justificación

Encapsular las integraciones permite cambiar de proveedor, simular servicios externos en entornos de pruebas y centralizar la gestión de errores y de políticas específicas de cada integración. Por ejemplo, la web API ve a la pasarela de pagos como un PaymentAdapter, que puede ser implementado por un proveedor real o un mock para pruebas, sin cambiar la lógica de negocio.

De forma similar, Notification Service ve un NotificationAdapter capaz de enviar mensajes a Slack u otros canales, y la lógica de negocio no necesita saber qué API concreta se está usando.

La alternativa de llamar directamente a las APIs externas desde múltiples lugares del código se descartó porque multiplicaría el acoplamiento, dificultaría las pruebas y haría muy costoso un eventual cambio de proveedor o de protocolo. También se descartó introducir un ESB que centralizara todas las integraciones, ya que ese nivel de infraestructura sería desproporcionado para el tamaño del proyecto.

## Estado

Implementado.

## Consecuencias

La consecuencia positiva es un sistema más modular y flexible frente a cambios de proveedores externos, con un punto único donde gestionar políticas de reintentos, logging y manejo de errores de cada integración.

Como consecuencia negativa, se introduce una capa adicional de abstracción que requiere diseño cuidadoso, y existe el riesgo de que los adapters se conviertan en lugares de complejidad si no se mantienen bien aisladas las preocupaciones de negocio e integración.