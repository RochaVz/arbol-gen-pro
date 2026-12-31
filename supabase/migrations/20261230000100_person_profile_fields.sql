-- Campos opcionales ampliados para la ficha familiar.
-- Esta migración agrega columnas sin modificar ni borrar datos existentes.

alter table public.persons add column if not exists second_name text;
alter table public.persons add column if not exists nickname text;
alter table public.persons add column if not exists occupation text;
alter table public.persons add column if not exists characteristics text;
alter table public.persons add column if not exists hobbies text;
