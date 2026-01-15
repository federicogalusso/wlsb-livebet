# ADR 11: No adopción de CQRS completo ni separación estricta de modelos de lectura y escritura

Dado que el sistema realiza tanto operaciones de escritura (apuestas, actualizaciones de saldo, resultados) como de lectura intensiva (consultas de saldo, listados de eventos), se analizó si convenía adoptar el patrón CQRS de manera integral.

## Decisión

Se decidió no adoptar un CQRS completo con modelos y almacenes de datos separados para lectura y escritura. En su lugar, se aplicará una separación lógica de comandos y consultas a nivel de código, manteniendo un modelo de datos único y una sola base relacional.

## Justificación

Un CQRS pleno puede ser muy potente en sistemas con cargas de lectura y escritura extremadamente desbalanceadas y con modelos de lectura muy diferentes a los de escritura. Sin embargo, introduce complejidad adicional en la sincronización de datos, el diseño de event sourcing y la operación de múltiples almacenes de datos.

En WLSB, las necesidades de lectura y escritura pueden satisfacerse adecuadamente con un modelo relacional bien diseñado y algunos índices, por lo que el costo de un CQRS completo no se justifica. Se adopta solo la parte conceptual que separa comandos y consultas en clases y servicios distintos, lo que mejora la organización del código sin arrastrar la complejidad de infraestructuras adicionales.

La alternativa de un CQRS completo se descarta, por tanto, por sobreingeniería en el contexto del obligatorio.

## Estado

Implementado.

## Consecuencias

La consecuencia positiva es que se obtiene una separación razonable de responsabilidades en el código, manteniendo un único modelo de datos fácil de mantener y operar.

La consecuencia negativa es que la arquitectura no explota al máximo las posibilidades de optimización de lectura que ofrece CQRS con modelos de lectura específicos; sin embargo, esta renuncia se considera aceptable para el tamaño y los requisitos de la plataforma, y siempre existe la posibilidad de introducir CQRS en áreas concretas si en el futuro se detecta un cuello de botella claro en lecturas.