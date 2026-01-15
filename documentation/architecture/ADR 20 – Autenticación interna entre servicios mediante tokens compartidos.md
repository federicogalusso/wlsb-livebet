# ADR 20: Autenticación interna entre servicios mediante tokens compartidos

La plataforma expone varios servicios HTTP internos (Web, Core, Identity Provider) que se comunican entre sí y a través del Gateway. Era necesario decidir cómo proteger estos endpoints internos para que no pudieran ser invocados directamente desde el exterior o por clientes no autorizados, incluso aunque conocieran las URLs internas.

## Decisión

Se decidió utilizar **tokens de servicio compartidos** transmitidos en el encabezado `x-service-token` para autenticar la comunicación entre servicios internos:

- El Gateway envía un `x-service-token` en todas las llamadas que proxyan hacia Web, Core e Identity Provider.
- Web, al invocar al Core vía HTTP, también incluye `x-service-token` usando el mismo secreto configurado.
- Los servicios Web y Core exponen un middleware (`enforceServiceToken`) que:
  - Lee `x-service-token` en cada request (excepto `/health`).
  - Valida que el token recibido coincida con alguno de los valores configurados (`SERVICE_TOKEN` o `PROXY_SERVICE_TOKEN`).
  - Rechaza con `401 Unauthorized` cualquier petición que no incluya un token válido.

Estas claves se configuran mediante variables de entorno y no se exponen a clientes externos; solo las conocen el Gateway y los servicios internos autorizados.

## Justificación

- Aísla los endpoints internos de accesos directos: aunque alguien descubra la URL de Core o Web, no podrá invocarla sin el token de servicio correcto.
- Reforza el rol del Gateway como punto de entrada único: los clientes externos nunca ven ni manejan `x-service-token`; solo el Gateway y los servicios internos lo utilizan.
- Es una solución simple de implementar en Node/Express, consistente con el tamaño del proyecto y alineada con la filosofía de evitar sobreingeniería.
- Permite rotar los tokens de servicio a través de configuración sin cambiar el código.

Alternativas descartadas:

- No proteger las APIs internas más allá de la red interna Docker: se descartó porque un error de configuración de red o un puerto expuesto accidentalmente dejaría endpoints internos sin protección.
- Introducir mutual TLS entre servicios: se consideró excesivo para el contexto del obligatorio, ya que aumenta considerablemente la complejidad operativa.
- Reutilizar tokens de usuario finales para autenticar servicios: mezcla conceptos (identidad de usuario vs identidad de servicio) y complica la lógica de autorización en los servicios internos.

## Estado

Implementado: Web y Core validan el encabezado `x-service-token` mediante `enforceServiceToken`, y el Gateway y Web incluyen el token de servicio configurado al llamar a servicios internos.

## Consecuencias

### Positivas

- Los endpoints internos quedan protegidos por un secreto de servicio, reduciendo la superficie de ataque.
- La lógica de autenticación interna es clara, centralizada y fácil de auditar (un middleware por servicio).

### Negativas

- Es necesario gestionar y rotar los tokens de servicio de forma coordinada entre Gateway y servicios internos.
- El mecanismo no provee autenticación mutua fuerte ni cifrado de transporte por sí mismo; sigue siendo necesario confiar en la red interna y en HTTPS donde aplique.
