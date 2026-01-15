# ADR 10: Uso de una única base de datos relacional compartida

En cuanto a persistencia de datos, se planteó la posibilidad de utilizar bases de datos separadas por servicio o incluso distintas tecnologías (por ejemplo, una base relacional para el Core y una base documental para reportes), frente a mantener un único esquema relacional.

## Decisión

Se decidió utilizar una única base de datos relacional compartida para el sistema, con un esquema organizado en tablas que representan usuarios, apuestas, eventos, dividendos, saldos y reportes, entre otros.

## Justificación

Una base de datos relacional centralizada es suficiente para el volumen y complejidad de datos del obligatorio. Ofrece soporte natural para transacciones, integridad referencial y consultas flexibles, lo que simplifica la implementación de operaciones de negocio como la conciliación de apuestas y la generación de reportes.

Mantener un solo esquema reduce la complejidad operativa, ya que no es necesario gestionar múltiples motores de base de datos ni mecanismos complejos de sincronización de datos entre servicios.

La alternativa de bases de datos separadas por servicio se descartó porque aunque podría aportar beneficios en escalabilidad y aislamiento en un contexto de microservicios, en este proyecto aumentaría el esfuerzo de diseño y coordinación sin un beneficio real para el tamaño del sistema. De manera similar, se descartó la introducción de tecnologías NoSQL, porque la estructura de los datos y los requerimientos de consultas se ajustan bien a un modelo relacional y no justifican la curva de aprendizaje ni las consideraciones adicionales que conllevarían.

## Estado

Implementado.

## Consecuencias

Como consecuencia positiva, se simplifica la lógica de persistencia, se facilita la escritura de consultas complejas para reportes y se reducen los riesgos asociados a inconsistencias entre distintos almacenes de datos.

Como consecuencia negativa, el Core y la Web acaban compartiendo el mismo almacén, lo que en un futuro podría limitar estrategias de escalado muy fino o independencia total entre servicios. No obstante, esta limitación se considera aceptable y coherente con la elección de una arquitectura Service-Based y no de microservicios puros.