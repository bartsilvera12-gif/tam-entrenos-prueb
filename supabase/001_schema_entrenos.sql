-- EntreNos: schema, tablas y permisos.
-- Todo vive dentro del schema "entrenos". No toca auth.users ni ningún otro schema:
-- no crea triggers ni funciones fuera de "entrenos".
--
-- Después de ejecutarlo hay que exponer el schema en la API de Supabase
-- (PGRST_DB_SCHEMAS / "Exposed schemas"), o el sitio no podrá leerlo.

begin;

create schema if not exists entrenos;

-- Perfil de cada cliente. La fila la crea el propio usuario al iniciar sesión.
create table if not exists entrenos.perfiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  correo        text not null,
  mayor_de_edad boolean not null check (mayor_de_edad),
  creado_en     timestamptz not null default now()
);

-- Suscripciones. Las carga y activa el equipo al confirmar el pago.
create table if not exists entrenos.suscripciones (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid not null references entrenos.perfiles (id) on delete cascade,
  plan        text not null check (plan in ('semanal', 'mensual')),
  monto       integer not null check (monto > 0),
  estado      text not null default 'pendiente'
              check (estado in ('pendiente', 'activa', 'vencida', 'cancelada')),
  activada_en timestamptz,
  vence_en    timestamptz,
  creado_en   timestamptz not null default now()
);
create index if not exists suscripciones_usuario_idx
  on entrenos.suscripciones (usuario_id, vence_en desc);

-- Conversación. Una sola por cliente: los mensajes se agrupan por usuario_id.
create table if not exists entrenos.mensajes (
  id         bigint generated always as identity primary key,
  usuario_id uuid not null references entrenos.perfiles (id) on delete cascade,
  autor      text not null check (autor in ('cliente', 'amara')),
  texto      text not null check (char_length(texto) between 1 and 4000),
  creado_en  timestamptz not null default now()
);
create index if not exists mensajes_usuario_idx
  on entrenos.mensajes (usuario_id, creado_en);

-- Seguridad por fila: cada cliente ve solo lo suyo.
alter table entrenos.perfiles      enable row level security;
alter table entrenos.suscripciones enable row level security;
alter table entrenos.mensajes      enable row level security;

drop policy if exists perfil_propio_leer on entrenos.perfiles;
create policy perfil_propio_leer on entrenos.perfiles
  for select to authenticated using (id = auth.uid());

drop policy if exists perfil_propio_crear on entrenos.perfiles;
create policy perfil_propio_crear on entrenos.perfiles
  for insert to authenticated with check (id = auth.uid());

drop policy if exists suscripcion_propia_leer on entrenos.suscripciones;
create policy suscripcion_propia_leer on entrenos.suscripciones
  for select to authenticated using (usuario_id = auth.uid());

drop policy if exists mensajes_propios_leer on entrenos.mensajes;
create policy mensajes_propios_leer on entrenos.mensajes
  for select to authenticated using (usuario_id = auth.uid());

-- El cliente solo puede escribir como "cliente" y con una suscripción vigente.
drop policy if exists mensajes_propios_enviar on entrenos.mensajes;
create policy mensajes_propios_enviar on entrenos.mensajes
  for insert to authenticated
  with check (
    usuario_id = auth.uid()
    and autor = 'cliente'
    and exists (
      select 1
      from entrenos.suscripciones s
      where s.usuario_id = auth.uid()
        and s.estado = 'activa'
        and s.vence_en > now()
    )
  );

-- Permisos mínimos. Los visitantes sin sesión (anon) no reciben nada.
grant usage on schema entrenos to authenticated;
grant select, insert on entrenos.perfiles      to authenticated;
grant select         on entrenos.suscripciones to authenticated;
grant select, insert on entrenos.mensajes      to authenticated;

-- El equipo (activar planes, responder como Amara) opera con service_role.
grant usage on schema entrenos to service_role;
grant all on all tables    in schema entrenos to service_role;
grant all on all sequences in schema entrenos to service_role;

commit;
