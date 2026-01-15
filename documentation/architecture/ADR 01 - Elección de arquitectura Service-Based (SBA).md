# ADR 01: Elección de arquitectura Service-Based (SBA)

En el diseño de WLSB se evaluaron distintas alternativas arquitectónicas considerando los atributos de calidad requeridos en el obligatorio, las restricciones de tiempo del curso y el tamaño del equipo. Las opciones principales consideradas fueron un monolito modular, una arquitectura completamente de microservicios, un enfoque event-driven puro y una arquitectura basada en servicios (Service-Based).

## Decisión

Se decidió adoptar una arquitectura Service-Based (SBA), en la cual se implementa un conjunto reducido de servicios agrupados por responsabilidad funcional: WLSB Web, WLSB Core, LSO Mock y Notification Service. Cada servicio agrupa funcionalidades afines, puede evolucionar y desplegarse de forma relativamente independiente y se comunica con el resto mediante APIs claras y, en algunos casos, mediante mensajería asíncrona.

## Justificación

La arquitectura SBA ofrece un equilibrio adecuado entre modularidad y simplicidad. Por un lado permite separar responsabilidades con alto potencial de cambio, como la lógica de negocio central en el Core o la integración con LSO, sin tener que enfrentarse a la complejidad operativa de manejar decenas de microservicios. Por otro lado, evita el acoplamiento excesivo de un monolito, ya que cada servicio puede tener su propio ciclo de despliegue, configuración y escalado.

Esta elección favorece atributos de calidad como modificabilidad y deployability, al permitir que cambios específicos se aíslen dentro de un servicio, y favorece la disponibilidad al posibilitar que fallos en un servicio no tumben la totalidad de la plataforma.

La alternativa del monolito modular se descartó porque no representaba adecuadamente el escenario del obligatorio, que distingue explícitamente distintas plataformas y exige integraciones externas claras. Además, un monolito complica la adopción de distintas estrategias de seguridad, disponibilidad y escalado para cada dominio.

La alternativa de microservicios puros se descartó por considerarse sobreingeniería para el contexto de tres personas y un proyecto académico, ya que requeriría infraestructuras de orquestación, monitoreo y automatización mucho más sofisticadas. Finalmente, un enfoque event-driven completo también fue descartado porque aumentaría la dificultad de razonamiento y debugging y podría introducir latencia innecesaria en flujos interactivos donde una llamada HTTP directa resulta suficiente y más simple.

## Estado

Implementado.

## Consecuencias

Como consecuencia positiva, la arquitectura Service-Based permite alinear los servicios con áreas de responsabilidad claras, facilita el despliegue progresivo y permite aplicar tácticas de calidad específicas a cada componente sin que toda la plataforma tenga que adoptar el máximo nivel de complejidad. También simplifica el razonamiento sobre el sistema, ya que el número de servicios se mantiene manejable.

Como consecuencia negativa, algunas decisiones quedan fijadas a nivel de servicio y pueden dificultar una futura transición a microservicios completamente independientes con bases de datos propias. Además, la arquitectura requiere disciplina para definir límites de servicio claros y evitar que aparezcan acoplamientos ocultos entre servicios que erosionen la modularidad buscada.