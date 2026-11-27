# Cobros: plan del proyecto

App web para gestionar préstamos y cobros por rutas, con roles de admin y cobrador, cuotas automáticas, caja diaria y avisos por WhatsApp.

## 1. Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Plataforma | **Web adaptable + PWA** | Una sola app que funciona en iPhone, iPad, Android y PC. Se "instala" desde el navegador con un ícono en la pantalla. No hay que pasar por App Store ni Play Store. |
| Frontend y backend | **Next.js (TypeScript) + Tailwind** | Diseño adaptable a cualquier pantalla, rápido de construir. |
| Base de datos y login | **Supabase (Postgres + Auth)** | Login, roles y seguridad por fila incluidos. Respaldos automáticos. |
| WhatsApp | **Baileys** en un servicio aparte | Ver sección 6. |
| Sin internet | **Sí, en la fase 3** | Los pagos se guardan en el celular y se sincronizan cuando vuelve la señal. Desde el inicio se diseña pensando en eso. |
| Moneda | Sin decimales, configurable (COP por defecto) | |

## 2. Roles

### Admin: puede hacer **todo**
Muchos admins trabajan solos, así que el admin **también cobra**: puede tener su propia ruta, registrar pagos y cerrar su caja como un cobrador. Además:
- Crea y desactiva cobradores, crea rutas y las asigna.
- Crea, aprueba, renueva, edita y anula préstamos.
- Corrige pagos (cada cambio queda en el historial de auditoría).
- Configura tasas, seguro, frecuencias, festivos y WhatsApp.
- Ve todos los reportes y cuadra la caja de cada cobrador.

### Cobrador: solo su ruta
- Ve la **lista del día** de su ruta: a quién cobrar, cuánto y quién está atrasado.
- Registra pagos, abonos y "no pagó" con motivo.
- Crea clientes y préstamos. Si el admin lo exige en la configuración, el préstamo queda **pendiente de aprobación**.
- Registra sus gastos y cierra su caja del día.
- No ve las otras rutas ni los reportes globales, y no borra nada.

> Si más adelante hace falta un rol de supervisor (ve varias rutas sin poder configurar), se agrega sin cambiar la estructura.

## 3. Cálculo del préstamo: porcentaje + seguro

Datos que se piden al crear un préstamo:
- **Monto** prestado
- **Interés**: porcentaje sobre el total (por defecto) o porcentaje por periodo (ej. 10% mensual), configurable
- **Seguro**: valor fijo o porcentaje del monto, opcional
- **Cómo se cobra el seguro**:
  - *Descontado*: se le entrega menos dinero al cliente.
  - *Sumado*: se agrega al total a pagar.
- **Número de cuotas** y **frecuencia**: diaria, semanal, quincenal o mensual
- **Días que no se cobra**: domingos y festivos por defecto, configurable por ruta

### Ejemplo
$100.000 al 20%, seguro del 5%, 24 cuotas diarias:

| | Seguro descontado | Seguro sumado |
|---|---|---|
| Cliente recibe | $95.000 | $100.000 |
| Interés | $20.000 | $20.000 |
| Seguro | $5.000 | $5.000 |
| **Total a pagar** | **$120.000** | **$125.000** |
| Cuota | $5.000 | $5.200 × 23 + $5.400 la última |

Reglas:
- La cuota se redondea a la centena y **la última cuota ajusta la diferencia**.
- Las fechas de las cuotas se generan solas y saltan los días sin cobro.
- La **ganancia** del préstamo es el interés más el seguro, y aparece separada en los reportes.

## 4. Módulos

1. **Clientes**: nombre, documento, teléfono y WhatsApp, dirección, negocio, ubicación GPS, foto, referencias, orden de visita en la ruta, calificación (bueno, regular, moroso) e historial de préstamos.
2. **Préstamos**: creación con vista previa del plan de cuotas. Estados: `pendiente → activo → pagado`, más `vencido`, `castigado` y `anulado`. **Renovación**: un préstamo nuevo que descuenta el saldo del anterior.
3. **Pagos**: pago de cuota, abono parcial, pago adelantado o pago total. Los pagos se aplican a las cuotas más antiguas primero. Si no pagó, se registra el motivo. Se guarda la hora y la ubicación.
4. **Rutas**: cada ruta tiene clientes, cobrador asignado (puede ser el admin) y días de cobro. La lista del día se ordena por orden de visita y muestra el total esperado frente a lo cobrado.
5. **Caja diaria**: base entregada + cobrado − prestado − gastos = **efectivo a entregar**. El admin la cuadra y la diferencia queda registrada.
6. **Gastos**: gasolina, comida y otros, por persona y por día.
7. **Mora**: días de atraso, recargo por mora opcional y lista de morosos.
8. **Reportes**: cartera activa, cobrado frente a esperado (por ruta, cobrador o fecha), ganancia (interés y seguro), préstamos nuevos, morosidad y utilidad neta (ganancia − gastos).
9. **Configuración**: tasas y seguro por defecto, frecuencias, festivos, montos mínimos y máximos, si los préstamos requieren aprobación, plantillas de WhatsApp.
10. **Auditoría**: quién creó, editó o anuló qué cosa y cuándo.

## 5. Modelo de datos (tablas principales)

```
usuarios        id, nombre, telefono, rol(admin|cobrador), activo
rutas           id, nombre, cobrador_id → usuarios, dias_cobro, activa
clientes        id, ruta_id, nombre, documento, telefono, whatsapp, direccion,
                negocio, lat, lng, foto_url, referencias, orden_visita,
                calificacion, notas, activo
prestamos       id, cliente_id, ruta_id, monto, tipo_interes(total|periodo),
                porcentaje, interes, seguro_tipo(fijo|porcentaje), seguro_valor,
                seguro_monto, seguro_modo(descontado|sumado), entregado,
                total_pagar, num_cuotas, frecuencia, fecha_inicio,
                saltar_domingos, estado, renovado_de → prestamos,
                creado_por, aprobado_por, created_at
cuotas          id, prestamo_id, numero, fecha, valor, pagado, estado
pagos           id, prestamo_id, usuario_id, fecha_hora, monto, tipo,
                nota, lat, lng, client_uuid (para sincronizar sin internet), anulado
no_pagos        id, prestamo_id, usuario_id, fecha, motivo
gastos          id, usuario_id, fecha, categoria, monto, nota
cajas           id, usuario_id, fecha, base, cobrado, prestado, gastos,
                esperado, entregado, diferencia, estado(abierta|cerrada|cuadrada)
festivos        fecha, descripcion
configuracion   clave, valor
wa_mensajes     id, cliente_id, tipo, texto, estado, enviado_at
auditoria       id, usuario_id, accion, tabla, registro_id, antes, despues, fecha
```

La seguridad se aplica en la base de datos con políticas por fila (RLS): un cobrador **solo puede leer y escribir datos de sus rutas**, aunque intente acceder por fuera de la app.

## 6. WhatsApp

### Baileys o whatsapp-web.js
Ninguna de las dos es oficial: las dos conectan un número normal de WhatsApp escaneando un QR, y **las dos pueden causar un bloqueo del número** si se envía mucho o hay reportes. Elegimos **Baileys** porque:
- No necesita un navegador Chrome escondido. whatsapp-web.js usa Puppeteer, que es más pesado y se cae más.
- Consume poca memoria y sirve en un servidor barato.
- Es TypeScript y está mantenido activamente.

Medidas de seguridad:
- Usar un **número dedicado** al negocio, no el personal.
- Sesión cifrada y guardada en el servidor, nunca en el navegador.
- **Límite de envíos** con pausas aleatorias entre mensajes y solo a clientes con número registrado.
- Cola de mensajes con reintentos. Si WhatsApp se cae, la app sigue funcionando.
- Más adelante se puede migrar a la **API oficial de Meta (Cloud API)** sin cambiar el resto de la app. Esa es la única opción sin riesgo de bloqueo, pero cobra por mensaje.

### Arquitectura
Baileys necesita una conexión abierta todo el tiempo, así que corre como un **servicio Node aparte** (en Railway, Render o un VPS). La app web le pide los envíos a través de la base de datos o de un endpoint protegido. El admin conecta el número escaneando un QR en **Configuración → WhatsApp**.

### Usos
- Recibo automático al registrar un pago: valor pagado, saldo y cuotas restantes.
- Plan de cuotas al crear el préstamo.
- Recordatorio de la cuota (opcional, por la mañana).
- Aviso de mora a los X días.
- Resumen diario al admin: cobrado, prestado, gastos y caja de cada cobrador.

## 7. Diseño adaptable

- **Celular (cobrador en la calle)**: botones grandes, lista del día como pantalla principal, registrar un pago en 2 toques, barra de navegación abajo.
- **iPad o tablet**: lista y detalle lado a lado.
- **PC (admin)**: menú lateral, tablas y reportes.
- PWA instalable en iPhone (Safari → Compartir → Agregar a inicio) y en Android.
- Modo oscuro y textos legibles al sol.

## 8. Fases

**Fase 1: base (MVP)**
- Proyecto, login y roles (admin y cobrador) con RLS
- Rutas y cobradores
- Clientes
- Préstamos con interés + seguro y plan de cuotas automático
- Pagos y lista del día
- Caja diaria

**Fase 2: control**
- Gastos, mora y recargos, renovaciones
- Reportes y auditoría
- Configuración completa y festivos

**Fase 3: WhatsApp y calle**
- Servicio de Baileys: conexión por QR, recibos, recordatorios y resumen diario
- Modo sin internet con sincronización
- Mapa de la ruta

**Fase 4: extras**
- Exportar a Excel y PDF, respaldos, impresora Bluetooth de recibos, rol de supervisor
