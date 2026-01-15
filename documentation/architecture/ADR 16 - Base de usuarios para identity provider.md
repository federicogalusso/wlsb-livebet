# ADR 16: Base de usuarios dedicada para el Identity Provider local

Como parte de la instancia del obligatorio, se decidió implementar un servicio de identidad federada que centraliza el login de usuarios y emite tokens JWT. Para que ese servicio pueda autenticar identidades humanas, es imprescindible mantener un almacenamiento propio de usuarios con credenciales y metadatos asociados.

## Decisión

Se crea una base de usuarios relacional dedicada donde se almacenan emails, contraseñas hasheadas, roles y metadatos mínimos de los usuarios. Ese repositorio no se expone ni se comparte directamente con los demás servicios de la plataforma. El Identity Provider es el único servicio autorizado a interactuar con dicha tabla durante la ejecución normal. Los demás servicios solo consumen los tokens emitidos por el IdP o referencias indirectas (por ejemplo, `x-user-id` en cabeceras) y nunca leen directamente el negocio de usuarios.

## Justificación

- Garantiza que el IdP pueda validar credenciales y gestionar políticas de seguridad (locking, expiraciones, salting) sin duplicar ese dato sensible en múltiples servicios.
- Aísla la superficie de ataque al permitir que la tabla de usuarios quede encapsulada en el servicio autorizado, permitiendo la aplicación de controles específicos (logging, rate limiting, hashing).
- Mantiene el modelo Service-Based: el resto de servicios no necesitan conocer la estructura interna del IdP ni se ven afectados por cambios en la tabla de usuarios.
- Facilita la auditoría y el despliegue en entornos académicos, porque se puede manejar un set controlado de usuarios de prueba sin propagar esa información al resto del ecosistema.

## Estado

Implementado. La tabla de usuarios existe en la base compartida, pero las restricciones de acceso y las capas de infraestructura aseguran que solo el Identity Provider realice consultas o modificaciones en la misma.

## Consecuencias

### Positivas
- Control completo del ciclo de vida de usuarios y credenciales dentro del IdP (creación, hashing, revocación, bloqueo).
- Mayor seguridad y trazabilidad al tener un único punto que toca datos sensibles.

### Negativas
- La disponibilidad del IdP se vuelve crítica, ya que cualquier fallo impide operaciones de login y bloqueo. Esa dependencia ya está documentada en ADR 15.
- Se requiere disciplina para evitar que otros servicios se conecten accidentalmente a la tabla; por eso se monitorean accesos y se limitan las credenciales de base de datos del resto de servicios.
