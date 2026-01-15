# ADR 19: Uso de Redis como caché distribuida para sesiones, balances y eventos

El sistema debe soportar consultas frecuentes de eventos, balances y operaciones autenticadas sin sobrecargar la base de datos relacional ni degradar la experiencia de usuario. Surgió la necesidad de decidir si confiar únicamente en la base de datos y caches en memoria locales de cada servicio, o introducir un caché compartido.

## Decisión

Se decidió utilizar Redis como caché distribuida compartida por los servicios Web y Core para:

Cachear listas de eventos (habilitados, en vivo) y detalles de eventos en Core, mediante claves del tipo event:<id> y events:enabled / events:live.
Cachear balances de usuario en Web, con claves balance:<userId> y TTL corto.
Almacenar tokens de refresco de sesión (refresh_token:<token>) tanto en Web como en Core, con un TTL consistente con la duración del refresh token.
Cada servicio mantiene un cliente Redis sencillo y utiliza TTLs bajos (decenas de segundos o minutos) para limitar la obsolescencia de los datos. Ante errores de Redis, el comportamiento por defecto es registrar logs y degradar con gracia, consultando la fuente de verdad (base de datos o lógica de negocio) cuando es posible.

## Justificación

Redis ofrece latencias muy bajas y operaciones sencillas de clave–valor, adecuadas para listas de eventos, balances y tokens.
Un caché distribuido compartido es coherente con la arquitectura Service-Based: evita duplicar caches ad hoc en memoria por instancia y permite invalidaciones desde el servicio que modifica los datos.
Los TTLs cortos limitan el riesgo de mostrar información obsoleta (por ejemplo, cambios recientes de odds o balances) sin requerir mecanismos complejos de invalidación en todos los casos.
Para tokens de refresco, Redis permite invalidar sesiones de forma centralizada (eliminar claves) sin necesidad de tablas específicas adicionales ni lógica compleja en la base de datos.

## Alternativas descartadas

No usar caché y depender solo de MySQL: simplifica la infraestructura pero puede generar mayor carga en la base de datos y tiempos de respuesta innecesariamente altos en listas de eventos de alta frecuencia.
Caches en memoria por servicio (por ejemplo, Map en cada proceso): complican la coherencia cuando hay varias instancias y no sobreviven a reinicios de procesos o despliegues.
Introducir un sistema de cache más complejo (por ejemplo, soluciones distribuidas con clustering avanzado): considerado excesivo para el tamaño del proyecto y el entorno del obligatorio.

## Estado
Implementado:

En Core mediante EventCacheService para eventos y listas de eventos, apoyado en getRedisClient.
En Web mediante BalanceCacheService para balances y TokenCacheService para tokens de refresco, usando un cliente Redis común.
En Core también se utiliza TokenCacheService para gestionar tokens de refresco en su propio contexto.

## Consecuencias

### Positivas:

Reducción de latencia y carga sobre MySQL para consultas frecuentes de eventos y balances.
Mecanismo centralizado para invalidar cachés de eventos y listas cuando cambian odds o estado de los eventos.
Gestión simple de sesiones y refresh tokens con expiración controlada vía TTL.
### Negativas:

Redis se convierte en un componente adicional de infraestructura a desplegar, monitorear y mantener.
Es necesario diseñar con cuidado las claves y TTLs para evitar inconsistencias visibles para el usuario (por ejemplo, balances levemente desactualizados) y ajustar según comportamiento observado en pruebas de carga.