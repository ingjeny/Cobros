-- =============================================================
-- Cobros: esquema inicial (Fase 1)
-- Empresas, usuarios con roles, rutas, clientes, préstamos,
-- cuotas, pagos, no pagos, gastos, cajas y festivos.
-- Todo el dinero se guarda en bigint (pesos, sin decimales).
-- =============================================================

create extension if not exists pgcrypto;

-- -------------------------------------------------------------
-- Tablas
-- -------------------------------------------------------------

create table public.empresas (
  id                              uuid primary key default gen_random_uuid(),
  nombre                          text not null,
  moneda                          text not null default 'COP',
  zona_horaria                    text not null default 'America/Bogota',
  tipo_interes_defecto            text not null default 'total' check (tipo_interes_defecto in ('total', 'periodo')),
  porcentaje_defecto              numeric(6,2) not null default 20 check (porcentaje_defecto >= 0),
  seguro_tipo_defecto             text not null default 'ninguno' check (seguro_tipo_defecto in ('ninguno', 'fijo', 'porcentaje')),
  seguro_valor_defecto            numeric(12,2) not null default 0 check (seguro_valor_defecto >= 0),
  seguro_modo_defecto             text not null default 'descontado' check (seguro_modo_defecto in ('descontado', 'sumado')),
  cuotas_defecto                  int not null default 24 check (cuotas_defecto > 0),
  frecuencia_defecto              text not null default 'diaria' check (frecuencia_defecto in ('diaria', 'semanal', 'quincenal', 'mensual')),
  saltar_domingos                 boolean not null default true,
  redondeo                        int not null default 100 check (redondeo >= 1),
  prestamos_requieren_aprobacion  boolean not null default false,
  created_at                      timestamptz not null default now()
);

create table public.usuarios (
  id          uuid primary key references auth.users (id) on delete cascade,
  empresa_id  uuid not null references public.empresas (id) on delete cascade,
  nombre      text not null,
  usuario     text not null unique,
  telefono    text,
  rol         text not null check (rol in ('admin', 'cobrador')),
  activo      boolean not null default true,
  created_at  timestamptz not null default now()
);
create index on public.usuarios (empresa_id);

create table public.rutas (
  id           uuid primary key default gen_random_uuid(),
  empresa_id   uuid not null references public.empresas (id) on delete cascade,
  nombre       text not null,
  cobrador_id  uuid references public.usuarios (id) on delete set null,
  activa       boolean not null default true,
  created_at   timestamptz not null default now()
);
create index on public.rutas (empresa_id);
create index on public.rutas (cobrador_id);

create table public.clientes (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references public.empresas (id) on delete cascade,
  ruta_id       uuid not null references public.rutas (id),
  nombre        text not null,
  documento     text,
  telefono      text,
  whatsapp      text,
  direccion     text,
  negocio       text,
  lat           double precision,
  lng           double precision,
  referencias   text,
  orden_visita  int not null default 0,
  calificacion  text not null default 'nuevo' check (calificacion in ('nuevo', 'bueno', 'regular', 'moroso')),
  notas         text,
  activo        boolean not null default true,
  creado_por    uuid references public.usuarios (id) on delete set null,
  created_at    timestamptz not null default now()
);
create index on public.clientes (empresa_id);
create index on public.clientes (ruta_id, orden_visita);
create unique index clientes_documento_unico on public.clientes (empresa_id, documento) where documento is not null and documento <> '';

create table public.prestamos (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references public.empresas (id) on delete cascade,
  cliente_id       uuid not null references public.clientes (id),
  monto            bigint not null check (monto > 0),
  tipo_interes     text not null check (tipo_interes in ('total', 'periodo')),
  porcentaje       numeric(6,2) not null check (porcentaje >= 0),
  interes          bigint not null check (interes >= 0),
  seguro_tipo      text not null check (seguro_tipo in ('ninguno', 'fijo', 'porcentaje')),
  seguro_valor     numeric(12,2) not null default 0,
  seguro           bigint not null default 0 check (seguro >= 0),
  seguro_modo      text not null check (seguro_modo in ('descontado', 'sumado')),
  entregado        bigint not null check (entregado > 0),
  total_pagar      bigint not null check (total_pagar > 0),
  pagado           bigint not null default 0,
  num_cuotas       int not null check (num_cuotas > 0),
  frecuencia       text not null check (frecuencia in ('diaria', 'semanal', 'quincenal', 'mensual')),
  fecha_inicio     date not null,
  saltar_domingos  boolean not null default true,
  estado           text not null default 'activo' check (estado in ('pendiente', 'activo', 'pagado', 'anulado')),
  fecha_desembolso date,
  desembolsado_por uuid references public.usuarios (id) on delete set null,
  fecha_pagado     date,
  notas            text,
  creado_por       uuid references public.usuarios (id) on delete set null,
  aprobado_por     uuid references public.usuarios (id) on delete set null,
  created_at       timestamptz not null default now()
);
create index on public.prestamos (empresa_id, estado);
create index on public.prestamos (cliente_id);
create index on public.prestamos (desembolsado_por, fecha_desembolso);

create table public.cuotas (
  id           uuid primary key default gen_random_uuid(),
  prestamo_id  uuid not null references public.prestamos (id) on delete cascade,
  numero       int not null,
  fecha        date not null,
  valor        bigint not null check (valor > 0),
  pagado       bigint not null default 0,
  estado       text not null default 'pendiente' check (estado in ('pendiente', 'parcial', 'pagada')),
  unique (prestamo_id, numero)
);
create index on public.cuotas (prestamo_id, fecha);

create table public.pagos (
  id           uuid primary key default gen_random_uuid(),
  empresa_id   uuid not null references public.empresas (id) on delete cascade,
  prestamo_id  uuid not null references public.prestamos (id),
  usuario_id   uuid references public.usuarios (id) on delete set null,
  fecha        date not null,
  fecha_hora   timestamptz not null default now(),
  monto        bigint not null check (monto > 0),
  nota         text,
  lat          double precision,
  lng          double precision,
  client_uuid  uuid unique,
  anulado      boolean not null default false,
  anulado_por  uuid references public.usuarios (id) on delete set null,
  motivo_anulacion text
);
create index on public.pagos (prestamo_id);
create index on public.pagos (usuario_id, fecha);

create table public.no_pagos (
  id           uuid primary key default gen_random_uuid(),
  prestamo_id  uuid not null references public.prestamos (id) on delete cascade,
  usuario_id   uuid references public.usuarios (id) on delete set null,
  fecha        date not null,
  fecha_hora   timestamptz not null default now(),
  motivo       text not null
);
create index on public.no_pagos (prestamo_id, fecha);

create table public.gastos (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.empresas (id) on delete cascade,
  usuario_id  uuid not null references public.usuarios (id) on delete cascade,
  fecha       date not null,
  categoria   text not null default 'otro',
  monto       bigint not null check (monto > 0),
  nota        text,
  created_at  timestamptz not null default now()
);
create index on public.gastos (usuario_id, fecha);

create table public.cajas (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.empresas (id) on delete cascade,
  usuario_id  uuid not null references public.usuarios (id) on delete cascade,
  fecha       date not null,
  base        bigint not null default 0 check (base >= 0),
  cobrado     bigint,
  prestado    bigint,
  gastos      bigint,
  esperado    bigint,
  entregado   bigint,
  diferencia  bigint,
  estado      text not null default 'abierta' check (estado in ('abierta', 'cerrada', 'cuadrada')),
  nota        text,
  cerrada_at  timestamptz,
  cuadrada_por uuid references public.usuarios (id) on delete set null,
  unique (usuario_id, fecha)
);

create table public.festivos (
  empresa_id   uuid not null references public.empresas (id) on delete cascade,
  fecha        date not null,
  descripcion  text,
  primary key (empresa_id, fecha)
);

-- -------------------------------------------------------------
-- Funciones de apoyo para permisos
-- -------------------------------------------------------------

create or replace function public.mi_empresa() returns uuid
language sql stable security definer set search_path = public as $$
  select empresa_id from usuarios where id = auth.uid() and activo
$$;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select rol = 'admin' from usuarios where id = auth.uid() and activo), false)
$$;

create or replace function public.puede_ruta(p_ruta uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from rutas r
    where r.id = p_ruta
      and r.empresa_id = mi_empresa()
      and (es_admin() or r.cobrador_id = auth.uid())
  )
$$;

create or replace function public.puede_cliente(p_cliente uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select puede_ruta((select ruta_id from clientes where id = p_cliente))
$$;

create or replace function public.puede_prestamo(p_prestamo uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select puede_cliente((select cliente_id from prestamos where id = p_prestamo))
$$;

-- Fecha de hoy en la zona horaria de la empresa
create or replace function public.hoy() returns date
language sql stable security definer set search_path = public as $$
  select (now() at time zone coalesce(
    (select zona_horaria from empresas where id = mi_empresa()), 'America/Bogota'))::date
$$;

-- -------------------------------------------------------------
-- Seguridad por fila (RLS)
-- -------------------------------------------------------------

alter table public.empresas  enable row level security;
alter table public.usuarios  enable row level security;
alter table public.rutas     enable row level security;
alter table public.clientes  enable row level security;
alter table public.prestamos enable row level security;
alter table public.cuotas    enable row level security;
alter table public.pagos     enable row level security;
alter table public.no_pagos  enable row level security;
alter table public.gastos    enable row level security;
alter table public.cajas     enable row level security;
alter table public.festivos  enable row level security;

-- Empresas: todos ven la suya, solo el admin la edita
create policy empresas_select on public.empresas for select to authenticated
  using (id = mi_empresa());
create policy empresas_update on public.empresas for update to authenticated
  using (id = mi_empresa() and es_admin()) with check (id = mi_empresa());

-- Usuarios: se ven los de la misma empresa; el admin los edita.
-- Los usuarios nuevos se crean desde el servidor con la llave de servicio.
create policy usuarios_select on public.usuarios for select to authenticated
  using (empresa_id = mi_empresa());
create policy usuarios_update on public.usuarios for update to authenticated
  using (empresa_id = mi_empresa() and es_admin()) with check (empresa_id = mi_empresa());

-- Rutas: el admin ve y gestiona todas; el cobrador solo ve las suyas
create policy rutas_select on public.rutas for select to authenticated
  using (empresa_id = mi_empresa() and (es_admin() or cobrador_id = auth.uid()));
create policy rutas_admin on public.rutas for all to authenticated
  using (empresa_id = mi_empresa() and es_admin())
  with check (empresa_id = mi_empresa() and es_admin());

-- Clientes: quien tenga acceso a la ruta puede ver, crear y editar
create policy clientes_select on public.clientes for select to authenticated
  using (puede_ruta(ruta_id));
create policy clientes_insert on public.clientes for insert to authenticated
  with check (empresa_id = mi_empresa() and puede_ruta(ruta_id));
create policy clientes_update on public.clientes for update to authenticated
  using (puede_ruta(ruta_id))
  with check (empresa_id = mi_empresa() and puede_ruta(ruta_id));
create policy clientes_delete on public.clientes for delete to authenticated
  using (empresa_id = mi_empresa() and es_admin());

-- Préstamos, cuotas, pagos y no pagos: solo lectura directa.
-- Toda escritura pasa por las funciones de abajo, que validan.
create policy prestamos_select on public.prestamos for select to authenticated
  using (puede_cliente(cliente_id));
create policy cuotas_select on public.cuotas for select to authenticated
  using (puede_prestamo(prestamo_id));
create policy pagos_select on public.pagos for select to authenticated
  using (puede_prestamo(prestamo_id));
create policy no_pagos_select on public.no_pagos for select to authenticated
  using (puede_prestamo(prestamo_id));

-- Gastos: cada quien los suyos; el admin ve todos
create policy gastos_select on public.gastos for select to authenticated
  using (empresa_id = mi_empresa() and (es_admin() or usuario_id = auth.uid()));
create policy gastos_insert on public.gastos for insert to authenticated
  with check (empresa_id = mi_empresa() and usuario_id = auth.uid() and fecha = hoy());
create policy gastos_delete on public.gastos for delete to authenticated
  using (empresa_id = mi_empresa() and (es_admin() or (usuario_id = auth.uid() and fecha = hoy())));

-- Cajas: lectura; la escritura pasa por funciones
create policy cajas_select on public.cajas for select to authenticated
  using (empresa_id = mi_empresa() and (es_admin() or usuario_id = auth.uid()));

-- Festivos: todos leen, el admin gestiona
create policy festivos_select on public.festivos for select to authenticated
  using (empresa_id = mi_empresa());
create policy festivos_admin on public.festivos for all to authenticated
  using (empresa_id = mi_empresa() and es_admin())
  with check (empresa_id = mi_empresa() and es_admin());

-- -------------------------------------------------------------
-- Lógica de préstamos
-- -------------------------------------------------------------

-- Reparte lo pagado entre las cuotas en orden y actualiza el estado del préstamo.
create or replace function public.recalcular_prestamo(p_prestamo uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_pagado bigint;
  v_total  bigint;
begin
  select coalesce(sum(monto), 0) into v_pagado
    from pagos where prestamo_id = p_prestamo and not anulado;

  update cuotas c
     set pagado = x.pag,
         estado = case when x.pag >= c.valor then 'pagada'
                       when x.pag > 0 then 'parcial'
                       else 'pendiente' end
    from (
      select id, greatest(0, least(valor, v_pagado - (sum(valor) over (order by numero) - valor))) as pag
        from cuotas where prestamo_id = p_prestamo
    ) x
   where c.id = x.id;

  select total_pagar into v_total from prestamos where id = p_prestamo;

  update prestamos
     set pagado = v_pagado,
         estado = case
                    when estado in ('pendiente', 'anulado') then estado
                    when v_pagado >= v_total then 'pagado'
                    else 'activo' end,
         fecha_pagado = case when v_pagado >= v_total then coalesce(fecha_pagado, hoy()) else null end
   where id = p_prestamo;
end;
$$;

-- Inserta las cuotas que vienen en JSON: [{"numero":1,"fecha":"2026-11-28","valor":5000}, ...]
create or replace function public._insertar_cuotas(p_prestamo uuid, p_cuotas jsonb, p_total bigint, p_num int)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_suma bigint;
  v_cant int;
begin
  select coalesce(sum((c->>'valor')::bigint), 0), count(*) into v_suma, v_cant
    from jsonb_array_elements(p_cuotas) c;
  if v_cant <> p_num then
    raise exception 'El número de cuotas (%) no coincide con el préstamo (%)', v_cant, p_num;
  end if;
  if v_suma <> p_total then
    raise exception 'La suma de las cuotas (%) no coincide con el total a pagar (%)', v_suma, p_total;
  end if;

  insert into cuotas (prestamo_id, numero, fecha, valor)
  select p_prestamo, (c->>'numero')::int, (c->>'fecha')::date, (c->>'valor')::bigint
    from jsonb_array_elements(p_cuotas) c;
end;
$$;

-- Crea un préstamo con su plan de cuotas.
-- p: {cliente_id, monto, tipo_interes, porcentaje, interes, seguro_tipo, seguro_valor,
--     seguro, seguro_modo, entregado, total_pagar, num_cuotas, frecuencia,
--     fecha_inicio, saltar_domingos, notas}
create or replace function public.crear_prestamo(p jsonb, p_cuotas jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id        uuid;
  v_cliente   uuid := (p->>'cliente_id')::uuid;
  v_monto     bigint := (p->>'monto')::bigint;
  v_interes   bigint := (p->>'interes')::bigint;
  v_seguro    bigint := coalesce((p->>'seguro')::bigint, 0);
  v_modo      text := p->>'seguro_modo';
  v_entregado bigint := (p->>'entregado')::bigint;
  v_total     bigint := (p->>'total_pagar')::bigint;
  v_estado    text;
begin
  if not puede_cliente(v_cliente) then
    raise exception 'No tienes acceso a este cliente';
  end if;
  if v_entregado <> (v_monto - (case when v_modo = 'descontado' then v_seguro else 0 end)) then
    raise exception 'El valor entregado no cuadra con el monto y el seguro';
  end if;
  if v_total <> (v_monto + v_interes + (case when v_modo = 'sumado' then v_seguro else 0 end)) then
    raise exception 'El total a pagar no cuadra con el monto, el interés y el seguro';
  end if;

  if not es_admin() and (select prestamos_requieren_aprobacion from empresas where id = mi_empresa()) then
    v_estado := 'pendiente';
  else
    v_estado := 'activo';
  end if;

  insert into prestamos (
    empresa_id, cliente_id, monto, tipo_interes, porcentaje, interes,
    seguro_tipo, seguro_valor, seguro, seguro_modo, entregado, total_pagar,
    num_cuotas, frecuencia, fecha_inicio, saltar_domingos, estado,
    fecha_desembolso, desembolsado_por, notas, creado_por, aprobado_por
  ) values (
    mi_empresa(), v_cliente, v_monto, p->>'tipo_interes', (p->>'porcentaje')::numeric, v_interes,
    p->>'seguro_tipo', coalesce((p->>'seguro_valor')::numeric, 0), v_seguro, v_modo, v_entregado, v_total,
    (p->>'num_cuotas')::int, p->>'frecuencia', (p->>'fecha_inicio')::date,
    coalesce((p->>'saltar_domingos')::boolean, true), v_estado,
    case when v_estado = 'activo' then hoy() end,
    case when v_estado = 'activo' then auth.uid() end,
    nullif(p->>'notas', ''), auth.uid(),
    case when v_estado = 'activo' then auth.uid() end
  ) returning id into v_id;

  perform _insertar_cuotas(v_id, p_cuotas, v_total, (p->>'num_cuotas')::int);
  return v_id;
end;
$$;

-- El admin aprueba un préstamo pendiente. Las cuotas se regeneran desde la fecha de aprobación.
create or replace function public.aprobar_prestamo(p_prestamo uuid, p_fecha_inicio date, p_cuotas jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  v record;
begin
  if not es_admin() or not puede_prestamo(p_prestamo) then
    raise exception 'Solo el admin puede aprobar préstamos';
  end if;
  select * into v from prestamos where id = p_prestamo for update;
  if v.estado <> 'pendiente' then
    raise exception 'El préstamo no está pendiente';
  end if;

  delete from cuotas where prestamo_id = p_prestamo;
  perform _insertar_cuotas(p_prestamo, p_cuotas, v.total_pagar, v.num_cuotas);

  update prestamos
     set estado = 'activo', fecha_inicio = p_fecha_inicio,
         fecha_desembolso = hoy(), desembolsado_por = auth.uid(), aprobado_por = auth.uid()
   where id = p_prestamo;
end;
$$;

-- El admin anula un préstamo (solo si no tiene pagos válidos).
create or replace function public.anular_prestamo(p_prestamo uuid, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() or not puede_prestamo(p_prestamo) then
    raise exception 'Solo el admin puede anular préstamos';
  end if;
  if exists (select 1 from pagos where prestamo_id = p_prestamo and not anulado) then
    raise exception 'El préstamo tiene pagos. Anula primero los pagos.';
  end if;
  update prestamos
     set estado = 'anulado',
         notas = trim(coalesce(notas, '') || E'\nAnulado: ' || coalesce(p_motivo, ''))
   where id = p_prestamo;
end;
$$;

-- Registra un pago y lo aplica a las cuotas. Es idempotente con p_client_uuid
-- (si el celular reenvía el mismo pago, no se duplica).
create or replace function public.registrar_pago(
  p_prestamo uuid, p_monto bigint, p_nota text default null,
  p_lat double precision default null, p_lng double precision default null,
  p_client_uuid uuid default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id    uuid;
  v_prest record;
begin
  if p_client_uuid is not null then
    select id into v_id from pagos where client_uuid = p_client_uuid;
    if found then return v_id; end if;
  end if;

  if not puede_prestamo(p_prestamo) then
    raise exception 'No tienes acceso a este préstamo';
  end if;
  select * into v_prest from prestamos where id = p_prestamo for update;
  if v_prest.estado <> 'activo' then
    raise exception 'El préstamo no está activo';
  end if;
  if p_monto is null or p_monto <= 0 then
    raise exception 'El valor del pago debe ser mayor a cero';
  end if;
  if p_monto > v_prest.total_pagar - v_prest.pagado then
    raise exception 'El pago (%) es mayor que el saldo (%)', p_monto, v_prest.total_pagar - v_prest.pagado;
  end if;

  insert into pagos (empresa_id, prestamo_id, usuario_id, fecha, monto, nota, lat, lng, client_uuid)
  values (v_prest.empresa_id, p_prestamo, auth.uid(), hoy(), p_monto, nullif(p_nota, ''), p_lat, p_lng, p_client_uuid)
  returning id into v_id;

  perform recalcular_prestamo(p_prestamo);
  return v_id;
end;
$$;

-- El admin anula un pago mal registrado.
create or replace function public.anular_pago(p_pago uuid, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_prestamo uuid;
begin
  select prestamo_id into v_prestamo from pagos where id = p_pago and not anulado;
  if v_prestamo is null then
    raise exception 'Pago no encontrado o ya anulado';
  end if;
  if not es_admin() or not puede_prestamo(v_prestamo) then
    raise exception 'Solo el admin puede anular pagos';
  end if;
  update pagos set anulado = true, anulado_por = auth.uid(), motivo_anulacion = p_motivo where id = p_pago;
  perform recalcular_prestamo(v_prestamo);
end;
$$;

-- El cliente no pagó hoy: se deja registro con el motivo.
create or replace function public.registrar_no_pago(p_prestamo uuid, p_motivo text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if not puede_prestamo(p_prestamo) then
    raise exception 'No tienes acceso a este préstamo';
  end if;
  insert into no_pagos (prestamo_id, usuario_id, fecha, motivo)
  values (p_prestamo, auth.uid(), hoy(), coalesce(nullif(trim(p_motivo), ''), 'Sin motivo'))
  returning id into v_id;
  return v_id;
end;
$$;

-- -------------------------------------------------------------
-- Lista del día
-- -------------------------------------------------------------

-- Préstamos activos con cuotas por cobrar hasta hoy, o que ya pagaron hoy.
-- p_ruta null = todas las rutas a las que tengo acceso.
create or replace function public.lista_dia(p_ruta uuid default null)
returns table (
  prestamo_id     uuid,
  cliente_id      uuid,
  cliente_nombre  text,
  telefono        text,
  direccion       text,
  negocio         text,
  ruta_id         uuid,
  ruta_nombre     text,
  orden_visita    int,
  valor_cuota     bigint,
  cuota_hoy       bigint,
  atrasado        bigint,
  cuotas_atrasadas int,
  dias_atraso     int,
  saldo           bigint,
  pagado_hoy      bigint,
  no_pago_hoy     text
)
language sql stable security definer set search_path = public as $$
  with h as (select hoy() as d)
  select p.id, c.id, c.nombre, coalesce(c.whatsapp, c.telefono), c.direccion, c.negocio,
         r.id, r.nombre, c.orden_visita,
         (select cu.valor from cuotas cu where cu.prestamo_id = p.id and cu.estado <> 'pagada' order by cu.numero limit 1),
         coalesce((select sum(cu.valor - cu.pagado) from cuotas cu, h where cu.prestamo_id = p.id and cu.fecha = h.d), 0)::bigint,
         coalesce((select sum(cu.valor - cu.pagado) from cuotas cu, h where cu.prestamo_id = p.id and cu.fecha < h.d), 0)::bigint,
         (select count(*) from cuotas cu, h where cu.prestamo_id = p.id and cu.fecha < h.d and cu.estado <> 'pagada')::int,
         coalesce((select max(h.d) - min(cu.fecha) from cuotas cu, h where cu.prestamo_id = p.id and cu.fecha < h.d and cu.estado <> 'pagada'), 0)::int,
         p.total_pagar - p.pagado,
         coalesce((select sum(pg.monto) from pagos pg, h where pg.prestamo_id = p.id and pg.fecha = h.d and not pg.anulado), 0)::bigint,
         (select np.motivo from no_pagos np, h where np.prestamo_id = p.id and np.fecha = h.d order by np.fecha_hora desc limit 1)
    from prestamos p
    join clientes c on c.id = p.cliente_id
    join rutas r on r.id = c.ruta_id
    cross join h
   where p.empresa_id = mi_empresa()
     and puede_ruta(r.id)
     and (p_ruta is null or r.id = p_ruta)
     and (
       (p.estado = 'activo' and exists (
          select 1 from cuotas cu where cu.prestamo_id = p.id and cu.fecha <= h.d and cu.estado <> 'pagada'))
       or exists (select 1 from pagos pg where pg.prestamo_id = p.id and pg.fecha = h.d and not pg.anulado)
     )
   order by r.nombre, c.orden_visita, c.nombre
$$;

-- -------------------------------------------------------------
-- Caja diaria
-- -------------------------------------------------------------

-- Totales del día de un usuario (cobrado, prestado, gastos).
create or replace function public.resumen_caja(p_usuario uuid, p_fecha date)
returns table (base bigint, cobrado bigint, prestado bigint, gastos bigint, esperado bigint, estado text, entregado bigint, diferencia bigint)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_base bigint; v_cob bigint; v_pres bigint; v_gas bigint; v_caja record;
begin
  if not (p_usuario = auth.uid() or (es_admin() and exists (
            select 1 from usuarios where id = p_usuario and empresa_id = mi_empresa()))) then
    raise exception 'No tienes acceso a esta caja';
  end if;
  select * into v_caja from cajas where usuario_id = p_usuario and fecha = p_fecha;
  if v_caja.estado in ('cerrada', 'cuadrada') then
    return query select v_caja.base, v_caja.cobrado, v_caja.prestado, v_caja.gastos, v_caja.esperado,
                        v_caja.estado, v_caja.entregado, v_caja.diferencia;
    return;
  end if;
  v_base := coalesce(v_caja.base, 0);
  select coalesce(sum(monto), 0) into v_cob from pagos where usuario_id = p_usuario and fecha = p_fecha and not anulado;
  select coalesce(sum(entregado), 0) into v_pres from prestamos
   where desembolsado_por = p_usuario and fecha_desembolso = p_fecha and estado <> 'anulado';
  select coalesce(sum(monto), 0) into v_gas from gastos where usuario_id = p_usuario and fecha = p_fecha;
  return query select v_base, v_cob, v_pres, v_gas, v_base + v_cob - v_pres - v_gas,
                      coalesce(v_caja.estado, 'abierta'), null::bigint, null::bigint;
end;
$$;

-- Fija la base del día (dinero con el que sale el cobrador).
-- El cobrador puede fijar la suya mientras la caja esté abierta; el admin la de cualquiera.
create or replace function public.fijar_base(p_usuario uuid, p_fecha date, p_base bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (p_usuario = auth.uid() or (es_admin() and exists (
            select 1 from usuarios where id = p_usuario and empresa_id = mi_empresa()))) then
    raise exception 'No tienes acceso a esta caja';
  end if;
  if p_base < 0 then raise exception 'La base no puede ser negativa'; end if;
  insert into cajas (empresa_id, usuario_id, fecha, base)
  values (mi_empresa(), p_usuario, p_fecha, p_base)
  on conflict (usuario_id, fecha) do update set base = excluded.base
   where cajas.estado = 'abierta';
  if not found then
    raise exception 'La caja ya está cerrada';
  end if;
end;
$$;

-- Cierra la caja de hoy del usuario actual con el efectivo que entrega.
create or replace function public.cerrar_caja(p_entregado bigint, p_nota text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  r record;
  v_fecha date := hoy();
begin
  select * into r from resumen_caja(auth.uid(), v_fecha);
  if r.estado <> 'abierta' then raise exception 'La caja ya está cerrada'; end if;
  insert into cajas (empresa_id, usuario_id, fecha, base, cobrado, prestado, gastos, esperado,
                     entregado, diferencia, estado, nota, cerrada_at)
  values (mi_empresa(), auth.uid(), v_fecha, r.base, r.cobrado, r.prestado, r.gastos, r.esperado,
          p_entregado, p_entregado - r.esperado, 'cerrada', nullif(p_nota, ''), now())
  on conflict (usuario_id, fecha) do update
    set cobrado = excluded.cobrado, prestado = excluded.prestado, gastos = excluded.gastos,
        esperado = excluded.esperado, entregado = excluded.entregado, diferencia = excluded.diferencia,
        estado = 'cerrada', nota = excluded.nota, cerrada_at = now();
end;
$$;

-- El admin revisa y cuadra una caja cerrada, o la reabre para corregir.
create or replace function public.cuadrar_caja(p_caja uuid, p_reabrir boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() or not exists (select 1 from cajas where id = p_caja and empresa_id = mi_empresa()) then
    raise exception 'Solo el admin puede cuadrar cajas';
  end if;
  if p_reabrir then
    update cajas set estado = 'abierta', cobrado = null, prestado = null, gastos = null, esperado = null,
                     entregado = null, diferencia = null, cerrada_at = null, cuadrada_por = null
     where id = p_caja;
  else
    update cajas set estado = 'cuadrada', cuadrada_por = auth.uid() where id = p_caja and estado = 'cerrada';
    if not found then raise exception 'La caja debe estar cerrada para cuadrarla'; end if;
  end if;
end;
$$;

-- -------------------------------------------------------------
-- Permisos de ejecución
-- -------------------------------------------------------------

revoke execute on function public.recalcular_prestamo(uuid) from public, anon, authenticated;
revoke execute on function public._insertar_cuotas(uuid, jsonb, bigint, int) from public, anon, authenticated;

revoke execute on function public.crear_prestamo(jsonb, jsonb) from public, anon;
revoke execute on function public.aprobar_prestamo(uuid, date, jsonb) from public, anon;
revoke execute on function public.anular_prestamo(uuid, text) from public, anon;
revoke execute on function public.registrar_pago(uuid, bigint, text, double precision, double precision, uuid) from public, anon;
revoke execute on function public.anular_pago(uuid, text) from public, anon;
revoke execute on function public.registrar_no_pago(uuid, text) from public, anon;
revoke execute on function public.lista_dia(uuid) from public, anon;
revoke execute on function public.resumen_caja(uuid, date) from public, anon;
revoke execute on function public.fijar_base(uuid, date, bigint) from public, anon;
revoke execute on function public.cerrar_caja(bigint, text) from public, anon;
revoke execute on function public.cuadrar_caja(uuid, boolean) from public, anon;

grant execute on function public.crear_prestamo(jsonb, jsonb) to authenticated;
grant execute on function public.aprobar_prestamo(uuid, date, jsonb) to authenticated;
grant execute on function public.anular_prestamo(uuid, text) to authenticated;
grant execute on function public.registrar_pago(uuid, bigint, text, double precision, double precision, uuid) to authenticated;
grant execute on function public.anular_pago(uuid, text) to authenticated;
grant execute on function public.registrar_no_pago(uuid, text) to authenticated;
grant execute on function public.lista_dia(uuid) to authenticated;
grant execute on function public.resumen_caja(uuid, date) to authenticated;
grant execute on function public.fijar_base(uuid, date, bigint) to authenticated;
grant execute on function public.cerrar_caja(bigint, text) to authenticated;
grant execute on function public.cuadrar_caja(uuid, boolean) to authenticated;
