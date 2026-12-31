-- =====================================================================
-- Ferre Vertikal · Ganancia por categoría
-- Precio = costo x (1 + ganancia %). El costo ya incluye IVA.
-- Se ejecuta una vez en Supabase → SQL Editor, después de setup.sql. Se puede repetir sin perder datos.
-- No cambia ningún precio por sí solo: los precios cambian al aplicar desde el panel.
--
-- Los porcentajes NO van en la tabla categories: esa tabla es pública y, con el precio
-- y el porcentaje, cualquiera podría calcular cuánto cuestan los productos.
-- =====================================================================

-- El id 00000000-… representa a los productos sin categoría.
create table if not exists public.category_margins (
  category_id uuid primary key,
  markup_pct  numeric(6,2) not null check (markup_pct between 0 and 500),
  updated_at  timestamptz not null default now()
);

-- Cada vez que se aplican ganancias queda guardado el precio anterior, para poder deshacer.
create table if not exists public.price_runs (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  created_by   uuid,
  margins      jsonb not null,             -- lo que se aplicó: {"id de categoría": porcentaje}
  prev_margins jsonb not null,             -- lo que había antes
  changed      int not null default 0,
  undone_at    timestamptz
);
create table if not exists public.price_run_items (
  run_id     bigint not null references public.price_runs (id) on delete cascade,
  product_id uuid   not null references public.products (id) on delete cascade,
  old_price  numeric(12,2) not null,
  new_price  numeric(12,2) not null,
  primary key (run_id, product_id)
);

alter table public.category_margins enable row level security;
alter table public.price_runs       enable row level security;
alter table public.price_run_items  enable row level security;
revoke all on public.category_margins, public.price_runs, public.price_run_items from anon, authenticated;

create or replace function public.price_with_markup(p_cost numeric, p_markup numeric)
returns numeric language sql immutable as $$
  select greatest(0.01, round(p_cost * (1 + p_markup / 100), 2));
$$;

-- Resumen para el panel: una fila por categoría, con un producto de ejemplo.
-- by_hand = productos cuyo precio no es el que sale de la ganancia guardada (sin ganancia guardada: el costo).
create or replace function public.margins_overview()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then raise exception 'Solo un administrador puede ver las ganancias'; end if;
  return jsonb_build_object(
    'categories', (
      select coalesce(jsonb_agg(to_jsonb(r) - 'orden' order by r.orden, r.name), '[]'::jsonb) from (
        select k.id, k.name, k.icon, k.orden, m.markup_pct,
          count(p.id) filter (where p.cost > 0) as products,
          count(p.id) filter (where p.cost > 0 and p.price > 0 and p.price <> public.price_with_markup(p.cost, coalesce(m.markup_pct, 0))) as by_hand,
          count(p.id) filter (where not (p.cost > 0)) as no_cost,
          (select jsonb_build_object('name', e.name, 'cost', e.cost, 'price', e.price)
             from public.products e
             where coalesce(e.category_id, '00000000-0000-0000-0000-000000000000') = k.id and e.cost > 0
             order by e.is_active desc, (e.price = public.price_with_markup(e.cost, coalesce(m.markup_pct, 0))) desc, (e.cost >= 1) desc, e.is_featured desc, e.stock desc, e.id limit 1) as example
        from (
          select c.id, c.name, c.icon, c.sort_order as orden from public.categories c
          union all select '00000000-0000-0000-0000-000000000000'::uuid, 'Sin categoría', 'materiales', 2147483647
        ) k
        left join public.category_margins m on m.category_id = k.id
        left join public.products p on coalesce(p.category_id, '00000000-0000-0000-0000-000000000000') = k.id
        group by k.id, k.name, k.icon, k.orden, m.markup_pct
        having count(p.id) > 0
      ) r),
    'last_run', (
      select jsonb_build_object('id', id, 'created_at', created_at, 'changed', changed)
      from public.price_runs where undone_at is null order by id desc limit 1)
  );
end $$;

-- p_margins: {"id de categoría": porcentaje}. p_by_hand = cambiar también los precios puestos a mano.
create or replace function public.apply_margins(p_margins jsonb, p_by_hand boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_run bigint; v_n int;
begin
  if auth.uid() is not null and not public.is_admin() then raise exception 'Solo un administrador puede cambiar precios'; end if;
  if jsonb_typeof(p_margins) is distinct from 'object' or p_margins = '{}'::jsonb then raise exception 'No hay ganancias para aplicar'; end if;
  if exists (select 1 from jsonb_each(p_margins) where jsonb_typeof(value) <> 'number')
     or exists (select 1 from jsonb_each_text(p_margins) where value::numeric not between 0 and 500) then
    raise exception 'La ganancia debe estar entre 0 y 500 %%';
  end if;
  perform pg_advisory_xact_lock(hashtext('ferrevertikal:precios'));

  insert into public.price_runs (created_by, margins, prev_margins)
  values (auth.uid(), p_margins, (
    select jsonb_object_agg(k.key, m.markup_pct) from jsonb_object_keys(p_margins) k(key)
    left join public.category_margins m on m.category_id = k.key::uuid))
  returning id into v_run;

  insert into public.price_run_items (run_id, product_id, old_price, new_price)
  select v_run, p.id, p.price, n.price
  from jsonb_each_text(p_margins) x
  join public.products p on coalesce(p.category_id, '00000000-0000-0000-0000-000000000000') = x.key::uuid and p.cost > 0
  left join public.category_margins m on m.category_id = x.key::uuid
  cross join lateral (select public.price_with_markup(p.cost, round(x.value::numeric, 2)) as price) n
  where p.price <> n.price
    and (p_by_hand or p.price = 0 or p.price = public.price_with_markup(p.cost, coalesce(m.markup_pct, 0)));

  update public.products p set price = i.new_price
  from public.price_run_items i where i.run_id = v_run and i.product_id = p.id;
  get diagnostics v_n = row_count;

  insert into public.category_margins (category_id, markup_pct)
  select key::uuid, value::numeric from jsonb_each_text(p_margins)
  on conflict (category_id) do update set markup_pct = excluded.markup_pct, updated_at = now();

  update public.price_runs set changed = v_n where id = v_run;
  return jsonb_build_object('id', v_run, 'changed', v_n);
end $$;

-- Deshace el último cambio. Respeta los precios que alguien editó después.
create or replace function public.undo_margins(p_run bigint)
returns int language plpgsql security definer set search_path = public as $$
declare v_run public.price_runs%rowtype; v_n int;
begin
  if auth.uid() is not null and not public.is_admin() then raise exception 'Solo un administrador puede cambiar precios'; end if;
  perform pg_advisory_xact_lock(hashtext('ferrevertikal:precios'));
  select * into v_run from public.price_runs where undone_at is null order by id desc limit 1;
  if v_run.id is distinct from p_run then raise exception 'Ese cambio ya no es el último. Actualiza la página.'; end if;

  update public.products p set price = i.old_price
  from public.price_run_items i where i.run_id = p_run and i.product_id = p.id and p.price = i.new_price;
  get diagnostics v_n = row_count;

  delete from public.category_margins where category_id in (select key::uuid from jsonb_each(v_run.prev_margins) where value = 'null'::jsonb);
  update public.category_margins m set markup_pct = x.value::numeric, updated_at = now()
  from jsonb_each_text(v_run.prev_margins) x where x.key::uuid = m.category_id and x.value is not null;
  update public.price_runs set undone_at = now() where id = p_run;
  return v_n;
end $$;

revoke all on function public.margins_overview(), public.apply_margins(jsonb, boolean), public.undo_margins(bigint) from public, anon;
grant execute on function public.margins_overview(), public.apply_margins(jsonb, boolean), public.undo_margins(bigint) to authenticated;

select 'Listo: ganancia por categoría instalada' as resultado;
