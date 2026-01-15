# ADR 07: Uso del patrón en capas dentro de cada servicio

Dentro de cada servicio era necesario decidir cómo organizar el código para separar responsabilidades y facilitar la mantenibilidad.

## Decisión

Se decidió aplicar el patrón en capas en cada uno de los servicios principales, separando controladores de API o endpoints, lógica de aplicación, dominio y acceso a datos o infraestructura externa.

## Justificación

El patrón en capas facilita la localización de cambios y favorece la comprensión del sistema. Las reglas de negocio se concentran en la capa de dominio y en la capa de aplicación, lo que permite modificarlas sin afectar la forma de exposición de las APIs ni la tecnología concreta de persistencia o mensajería.

Las integraciones con base de datos, broker de mensajes, Slack o pasarela de pagos se concentran en la capa de infraestructura, que puede evolucionar o ser reemplazada sin impactar el núcleo de negocio. Esta separación también favorece las pruebas unitarias, ya que las capas superiores pueden testearse utilizando dobles de prueba para las capas inferiores.

Se descartó un modelo sin capas claras, ya sea por mezcla de lógicas en controladores o por acoplar directamente infraestructura y dominio, porque tiende a producir código difícil de mantener y probar, especialmente a medida que crece la base de código. También se descartaron patrones más exóticos, como arquitecturas hexagonales completamente formales, porque la variante en capas resulta suficiente y más sencilla de aplicar en el tiempo disponible.

## Estado

Implementado.

## Consecuencias

La principal consecuencia positiva es que los cambios en reglas de negocio, APIs o infraestructura se pueden acotar a capas específicas, reduciendo el riesgo de efectos colaterales no deseados.

Como efecto negativo, el patrón introduce cierta verbosidad y capas adicionales que, para casos muy simples, pueden parecer innecesarias; sin embargo, esta sobrecarga se considera aceptable a cambio de la claridad y estructura que aporta al proyecto completo.