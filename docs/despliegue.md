# Desarrollo y despliegue

## Desarrollo local

Requiere Node.js 22 y npm. Desde la raíz del repositorio:

```sh
npm ci
cp .env.example .env.local
npm run dev
```

La planificación de viajes funciona con datos locales sin credenciales. Para conectar una instancia de Supabase, complete `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en `.env.local` con los valores públicos de su proyecto. No ponga la clave `service_role` ni otras credenciales privadas en variables `VITE_`: Vite las incluye en el navegador.

## Supabase

Antes de habilitar persistencia, cree un proyecto Supabase y aplique las migraciones de `supabase/migrations/` en orden. Active el proveedor de autenticación que vaya a usar y cree los usuarios administradores mediante un proceso controlado del lado del servidor. Compruebe las políticas RLS con una cuenta viajera y otra administradora antes de registrar datos reales. La clave anónima es pública; las políticas RLS controlan el acceso.

## Publicación web

Ejecute `npm ci`, `npm test` y `npm run build`. Publique el contenido de `dist/` en un hosting estático con fallback de SPA a `index.html` si se usan rutas del navegador. Configure las dos variables `VITE_` en el servicio de compilación solo cuando Supabase esté listo. Cada cambio de variables requiere volver a compilar el frontend.

## Control operativo

El flujo de CI comprueba pruebas, compilación y vulnerabilidades altas o críticas en dependencias de producción. Revise también alertas de dependencias del repositorio. Para observabilidad de errores, vulnerabilidades y consumo de IA, registre eventos sin datos personales ni secretos y otorgue acceso a métricas solo al rol administrador. Un contador local o datos de ejemplo no equivalen a telemetría real; se debe conectar la fuente de eventos antes de usar el panel para operación.
