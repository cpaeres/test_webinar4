# Producto: guía de viajes por Colombia

## Objetivo del MVP

Ayudar a una persona a elegir y organizar un viaje a Barranquilla, Bogotá, Medellín, Cali o Cartagena mediante un cuestionario breve. El resultado debe ser una ruta sugerida que explique actividades, duración, presupuesto aproximado y supuestos. La aplicación también ofrece un panel restringido para administración y una vista operativa de errores, uso de IA y hallazgos de seguridad.

## Personas y recorridos

- **Viajero:** indica ciudad de salida, destino preferido o intereses, fechas o duración, número de personas y presupuesto total. Puede revisar la propuesta sin crear una cuenta.
- **Administrador:** inicia sesión, revisa solicitudes e itinerarios y consulta el estado operativo. Las acciones privilegiadas deben estar protegidas por autorización del servidor y políticas de base de datos.
- **Operador:** inspecciona eventos de error, consumo de IA y resultados de análisis de vulnerabilidades, con fecha, fuente y estado. No se deben presentar cifras simuladas como mediciones reales.

## Alcance inicial

1. Interfaz en español adaptable a móvil y escritorio, con cinco destinos visibles y cuestionario accesible.
2. Validación de entradas; generación de itinerario coherente con destino, grupo, intereses y presupuesto. Si no hay servicio de IA configurado, la experiencia debe indicar que usa recomendaciones locales.
3. Persistencia opcional de solicitudes e itinerarios en Supabase. Sin credenciales, el modo local debe seguir permitiendo probar el flujo del viajero.
4. Esquema SQL y políticas RLS para limitar lectura y escritura de datos personales y funciones administrativas.
5. Panel de administración con acceso real basado en rol. Antes de conectar autenticación, ninguna ruta o dato sensible debe aparentar protección por un simple control visual.
6. Vista de observabilidad que distinga datos reales, datos de ejemplo y ausencia de datos; errores, uso de IA y vulnerabilidades deben tener una fuente trazable.

## Criterios de aceptación

| Área | Comprobación |
| --- | --- |
| Destinos | Se muestran Barranquilla, Bogotá, Medellín, Cali y Cartagena; una propuesta se limita a destinos admitidos. |
| Cuestionario | Solicita salida, destino o preferencias, viajeros y presupuesto; entradas inválidas producen mensajes claros. |
| Ruta | Incluye actividades ordenadas, coste aproximado y una advertencia de que precios y disponibilidad se confirman antes de reservar. |
| Administración | El usuario anónimo no puede leer solicitudes privadas ni ejecutar acciones administrativas en Supabase; existe forma documentada de asignar el rol. |
| Observabilidad | Cada indicador muestra fuente, momento de actualización y estado; no confunde muestras con telemetría real. |
| Ingeniería | Instalación reproducible, compilación satisfactoria y prueba funcional del flujo principal. |

## Decisiones y riesgos pendientes

- El proveedor y la clave de IA, el mecanismo de cobro y las reservas reales no están definidos. El MVP puede ofrecer recomendaciones locales y registrar consumo de IA solo cuando exista integración efectiva.
- Los costos de viaje son orientativos; transporte entre ciudades, alojamiento y entradas requieren fuentes y fechas verificables para cotizaciones reales.
- Supabase necesita proyecto, URL y clave pública para persistencia y autenticación. La clave de servicio nunca debe llegar al navegador.
- El análisis de vulnerabilidades necesita una fuente de escaneo (por ejemplo, CI). La vista debe mostrar «sin datos» mientras no exista.

## Auditoría de entrega

Revisión del MVP del 4 de diciembre de 2026:

| Criterio | Resultado | Evidencia / límite |
| --- | --- | --- |
| Cinco destinos y cuestionario | Implementado | `src/App.tsx` ofrece las cinco ciudades, origen, grupo, duración, presupuesto e intereses. |
| Itinerario | Implementado | `src/lib/trips.ts` genera actividades, costo grupal y aviso de gastos excluidos; el cálculo es por reglas locales, sin IA. |
| Persistencia y administración | Parcial | `src/lib/supabase.ts` permite guardar rutas de usuarios autenticados y consultar datos. `src/App.tsx` comprueba rol `admin`; la migración aplica RLS. Falta crear un proyecto Supabase, aplicar la migración, configurar OTP y probar acceso de viajero y administrador contra un proyecto real. Sin configuración, la interfaz señala expresamente «demostración local · sin acceso protegido». |
| Observabilidad | Parcial | El panel distingue errores de sesión, eventos Supabase y ausencia de escáner o proveedor de IA. No hay integración que genere de manera automática eventos de vulnerabilidades, errores centralizados ni consumo de IA. El conteo remoto solo representa registros existentes. |
| Seguridad de eventos | Parcial | La política `events admin insert` restringe escrituras a administradores. Faltan productores de CI y servidor con procedencia verificable para convertir los eventos de vulnerabilidades y consumo de IA en una auditoría fiable. |
| Pruebas | Parcial | QA ejecutó 11 pruebas unitarias de generación de itinerarios con éxito. Falta una prueba integrada de autenticación, RLS y panel contra Supabase configurado. |

No se ha verificado en esta revisión una instalación real de Supabase ni telemetría operativa. Antes de presentar el panel como listo para producción, cerrar los puntos pendientes y repetir los criterios de acceso con identidades de distinto rol.
