# ADR 13: Estrategia de despliegue basada en contenedores y pipelines de CI/CD simples

Quedaba por decidir cómo empaquetar y desplegar los servicios y qué nivel de automatización de despliegue era razonable para el proyecto.

## Decisión

Se decidió empaquetar los servicios en contenedores y construir pipelines de integración y despliegue continuos relativamente simples que automaticen la construcción, los tests básicos y el despliegue a entornos de prueba o demo, sin introducir orquestadores complejos ni estrategias avanzadas como blue–green o canary deployment.

## Justificación

El uso de contenedores permite que cada servicio se ejecute con sus dependencias incluidas, facilitando la reproducción de entornos en diferentes máquinas y reduciendo problemas de “funciona en mi máquina”. Un pipeline de CI/CD sencillo que compile, ejecute tests automatizados y despliegue contenedores a un entorno de pruebas cubre las necesidades del proyecto y permite demostrar prácticas modernas de desarrollo sin sobrecargar al equipo. 

La alternativa de desplegar todo de forma manual, aunque viable, se descartó porque dificulta la repetibilidad de los despliegues y aumenta el riesgo de errores humanos. Por otro lado, la alternativa de introducir un orquestador como Kubernetes, junto con estrategias avanzadas de despliegue, se descartó por considerarse excesiva para el tamaño del sistema y para los objetivos del obligatorio, ya que el esfuerzo de configuración y operación de estas herramientas no se justifica en un contexto académico limitado.

## Estado

Implementado.

## Consecuencias

La consecuencia positiva es que el equipo puede desplegar y actualizar servicios de manera consistente y repetible, integrando las pruebas automatizadas en el flujo de trabajo diario y reduciendo el riesgo de regresiones. 

Como consecuencia negativa, la solución no explota las capacidades más avanzadas de orquestación y autoescalado que ofrecerían plataformas más complejas; sin embargo, esta limitación se considera aceptable y coherente con la elección general de evitar sobreingeniería en el proyecto.
