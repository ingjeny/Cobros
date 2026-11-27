# Cobros

App web para gestionar préstamos y cobros por rutas, con roles de **admin** y **cobrador**. Se adapta al tamaño de la pantalla (iPhone, iPad, Android y PC) y se puede instalar en el celular como una app.

El plan completo y las fases están en [`docs/PLAN.md`](docs/PLAN.md).

## Lo que ya funciona (Fase 1)

- **Registro de negocio y login** por nombre de usuario. Cada negocio ve solo sus datos.
- **Roles**:
  - El admin puede hacer todo, incluso cobrar su propia ruta.
  - El cobrador solo ve las rutas que tiene asignadas.
- **Cobradores**: crear, desactivar y cambiar contraseña.
- **Rutas**: crear rutas y asignar a quién cobra cada una.
- **Clientes**: datos, referencias, orden de visita y calificación.
- **Préstamos** con interés + seguro:
  - Interés sobre el total o mensual.
  - Seguro fijo o en porcentaje, descontado del dinero entregado o sumado al total.
  - Frecuencia diaria, semanal, quincenal o mensual.
  - Plan de cuotas automático que salta domingos y festivos. La cuota se redondea y la última ajusta la diferencia.
  - Aprobación del admin (opcional) para los préstamos que crean los cobradores.
  - Anulación de préstamos.
- **Cobros de hoy**:
  - Lista de la ruta con lo que debe cada cliente hoy y lo atrasado.
  - Registrar un pago o un "no pagó" en 2 toques.
  - Recibo por WhatsApp (por ahora con un enlace `wa.me`; el envío automático con Baileys es de la Fase 3).
- **Pagos**:
  - Se aplican a las cuotas más antiguas primero.
  - Un pago reenviado no se duplica.
  - El admin puede anular pagos.
- **Caja diaria**:
  - Base + cobrado − prestado − gastos = lo que se debe entregar.
  - Registro de gastos y cierre de caja.
  - El admin cuadra o reabre las cajas de todo el equipo.
- **Configuración**: valores por defecto de interés, seguro, cuotas y redondeo, y días festivos.

## Seguridad

Las reglas viven en la base de datos (Postgres con RLS), no solo en las pantallas:
- Un cobrador no puede leer ni modificar clientes o préstamos de otras rutas, aunque llame a la API directamente.
- Los préstamos, cuotas, pagos y cajas solo se modifican a través de funciones de la base de datos (`crear_prestamo`, `registrar_pago`, `cerrar_caja`…), que validan los permisos y que los números cuadren.
- Al crear un préstamo, el servidor vuelve a calcular el total y las cuotas; no confía en lo que mande el navegador.

## Tecnología

- [Next.js 16](https://nextjs.org) + React 19 + Tailwind CSS 4
- [Supabase](https://supabase.com): Postgres, login y RLS
- Pruebas: [Vitest](https://vitest.dev) para el cálculo de préstamos

## Poner a andar

### 1. Crear el proyecto en Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. Aplica la migración `supabase/migrations/20261127000001_inicial.sql`. Puedes pegarla en el **SQL Editor** o usar la CLI:

```bash
npx supabase link --project-ref TU_PROYECTO
```

```bash
npx supabase db push
```

### 2. Variables de entorno

Copia `.env.example` a `.env.local` y llena las llaves de **Project Settings → API**:

```bash
cp .env.example .env.local
```

> `SUPABASE_SECRET_KEY` solo se usa en el servidor para crear usuarios. Nunca la pongas en una variable `NEXT_PUBLIC_`.

### 3. Correr la app

```bash
npm install
```

```bash
npm run dev
```

Abre http://localhost:3000/registro, crea tu negocio y tu usuario admin, y después:
1. **Cobradores**: crea los usuarios de tus cobradores.
2. **Rutas**: crea las rutas y asígnalas (puedes asignarte una a ti).
3. **Clientes** → **Préstamo** → y a cobrar desde **Hoy**.

### Desarrollo con Supabase local (Docker)

```bash
npx supabase start -x studio,realtime,storage-api,edge-runtime,logflare,vector,imgproxy,mailpit,postgres-meta,supavisor
```

El comando muestra la URL y las llaves locales; ponlas en `.env.local`. Para borrar todo y volver a aplicar la migración:

```bash
npx supabase db reset
```

### Pruebas

```bash
npm test
```

```bash
npm run typecheck
```

```bash
npm run lint
```

## Instalar en el celular

- **iPhone/iPad**: abre la app en Safari → botón Compartir → *Agregar a inicio*.
- **Android**: abre la app en Chrome → menú ⋮ → *Instalar app*.

## Desplegar

Recomendado: **Vercel** para la app (conecta el repo y pon las variables de entorno) + **Supabase** para la base de datos. El servicio de WhatsApp (Fase 3) correrá aparte en Railway, Render o un VPS, porque necesita una conexión abierta todo el tiempo.

## Estructura

```
src/
  app/
    (app)/          pantallas con sesión: hoy, clientes, prestamos, caja, rutas, usuarios, configuracion
    login/ registro/
  components/       piezas de interfaz (navegación, formulario de cobro…)
  lib/
    calculo.ts      interés, seguro y plan de cuotas (con pruebas)
    acciones/       Server Actions (lo que pasa al guardar)
    sesion.ts       usuario actual y permisos
supabase/migrations/ esquema, RLS y funciones de la base de datos
docs/PLAN.md         plan completo del proyecto
```
