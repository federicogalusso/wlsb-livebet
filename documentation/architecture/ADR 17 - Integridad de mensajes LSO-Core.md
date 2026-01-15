# ADR 17: Validar la integridad de los mensajes LSO → Core

El flujo asíncrono que va de **LSO Mock → Core** usa RabbitMQ para publicar eventos y actualizaciones de dividendos. En este camino no existe un mecanismo formal que impida que un actor malicioso o un error de red reescriba el payload, por lo que hay que asegurar que el mensaje que consume Core es exactamente el mismo que publicó LSO Mock.

## Decisión

Se agrega un **envelope criptográfico** a cada mensaje enviado por LSO Mock:  
- El payload mantiene su estructura actual (`type`, `event`, `dividends`, `timestamp`, etc.).  
- Se agrega un cabecero/propiedad `signature` que recoge un HMAC-SHA256 calculado sobre el payload serializado (por ejemplo, `JSON.stringify(payload)`) y el timestamp, usando un secreto compartido (`LSO_CORE_SIGNATURE_SECRET`) que se configura por entorno.  
- Opcionalmente se añade una propiedad `nonce` o `requestId` única por mensaje para defender contra replays ligeros.  
- El Core, antes de procesar el mensaje, recalcula la firma, compara con la recibida mediante `crypto.timingSafeEqual` y rechaza el mensaje si no coincide.  
- Los consumidores registran rechazos y, si se detectan muchos fallos, se activa una alerta de integridad para investigar el canal.  
- La infraestructura mantiene el secreto compartido en variables seguras; el LSO Mock no consume la tabla de usuarios ni ningún otro recurso sensible, solo publica mensajes firmados.

## Justificación

- La comunicación asíncrona no pasa por el Gateway, por lo que la integridad debe garantizarse en el propio mensaje.  
- Un HMAC simétrico es simple, eficiente y apropiado para un escenario controlado (ambos servicios son de nuestra plataforma).  
- La firma protege contra adulteración accidental o maliciosa sin introducir latencia significativa.  
- Hacer la validación en Core evita que se procesen eventos corruptos y permite auditar incidentes de integridad rápidamente.

## Estado

Implementado en el LSO Mock y el consumidor de Core: el primero firma cada mensaje con `LSO_CORE_SIGNATURE_SECRET` y el segundo recalcula la firma antes de procesar/divulgar dividendos. Los mensajes con firma inválida ya no son procesados.

## Consecuencias

### Positivas
- Core solo procesa mensajes autenticados, mejorando la confianza en el procesamiento de dividendos y eventos.  
- Se reduce el riesgo de aceptar datos manipulados que podrían alterar odds o reportes financieros.

### Negativas
- Hay que sincronizar secretos entre LSO Mock y Core y rotarlos con cuidado.  
