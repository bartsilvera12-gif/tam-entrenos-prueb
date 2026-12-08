-- EntreNos: fecha de nacimiento en el perfil.
-- La tabla debe estar vacía (la columna es obligatoria y no tiene valor por defecto).
-- La base rechaza a quien no tenía 18 años cumplidos el día en que creó su cuenta.

begin;

alter table entrenos.perfiles
  add column if not exists fecha_nacimiento date not null;

alter table entrenos.perfiles
  drop constraint if exists perfiles_mayor_de_18;
alter table entrenos.perfiles
  add constraint perfiles_mayor_de_18
  check (fecha_nacimiento <= ((creado_en at time zone 'America/Asuncion')::date - interval '18 years'));

commit;
