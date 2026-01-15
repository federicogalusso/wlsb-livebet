# ADR 08: Motor de criterios configurables basado en datos con enfoque Pipes and Filters

El obligatorio exige criterios configurables que se aplican a los eventos para identificar situaciones en las que no se desea permitir apuestas o en las que se requiere tratamiento especial. La pregunta arquitectónica era cómo diseñar ese mecanismo.

## Decisión

Se decidió implementar un motor de criterios dentro del Core, basado en datos y estructurado como una cadena de filtros que se aplican secuencialmente sobre los eventos y las apuestas. Los criterios se definen de forma configurable en base de datos o en archivos de configuración, en lugar de estar codificados como lógica rígida.

## Justificación

Este enfoque combina modificabilidad y simplicidad. La idea de tratar cada criterio como un filtro que se aplica a los eventos permite agregar, quitar o modificar criterios sin cambiar la estructura general del sistema. La configuración por datos permite que ciertos ajustes se hagan sin recompilar ni redeplegar el servicio, siempre dentro de los límites definidos por el modelo de criterios.

El patrón Pipes and Filters se ajusta bien a esta necesidad, al modelar un flujo de procesamiento donde cada filtro aporta una transformación o verificación. Se descartó implementar criterios completamente codificados en la lógica del Core, porque eso dificultaría su evolución y violaría el atributo de modificabilidad requerido.

También se descartó, por otro lado, un sistema de plugins de código cargados dinámicamente, ya que aunque permitiría máxima flexibilidad, también incrementaría en gran medida la complejidad de empaquetado, despliegue y seguridad, lo que se considera excesivo para el contexto del obligatorio.

## Estado

Implementado.

## Consecuencias

La consecuencia positiva es que el equipo dispone de un mecanismo flexible para adaptar criterios de filtrado a cambios de negocio, con impacto acotado y sin modificar el resto de la arquitectura.

Como consecuencia negativa, la expresividad de los criterios queda limitada a lo que el modelo de configuración permita describir; si se requieren cambios que excedan ese modelo, será necesario modificar el código del motor de criterios, por lo que sigue siendo importante mantener el diseño de ese motor claro y bien documentado.