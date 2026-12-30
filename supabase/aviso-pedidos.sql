-- Correo a los jefes por cada pedido. Se puede ejecutar varias veces.
-- La base avisa a la web (api/aviso.js) y la web envía el correo; los destinatarios están en Vercel, no aquí.
create extension if not exists pg_net;

alter table public.orders add column if not exists avisado_at timestamptz;

-- Entrega el pedido UNA sola vez para enviar el correo; después devuelve null.
create or replace function public.claim_order_notice(p_code text)
returns jsonb language sql volatile security definer set search_path = public as $$
  update public.orders o set avisado_at = now()
  where o.code = p_code and o.avisado_at is null and o.created_at > now() - interval '2 days'
    and o.status in ('nuevo', 'pagado', 'pago_por_verificar')
  returning to_jsonb(o) - 'id' - 'payment'
$$;
revoke all on function public.claim_order_notice(text) from public;
grant execute on function public.claim_order_notice(text) to anon, authenticated;

create or replace function public.avisar_pedido()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(url := 'https://ferrevertikal.vercel.app/api/aviso',
                        body := jsonb_build_object('code', new.code), timeout_milliseconds := 30000);
  return null;
exception when others then
  raise warning 'aviso de pedido %: %', new.code, sqlerrm; -- un fallo del correo nunca impide el pedido
  return null;
end $$;
revoke all on function public.avisar_pedido() from public, anon, authenticated;

create or replace trigger orders_avisar after insert on public.orders for each row
  when (new.status = 'nuevo') execute function public.avisar_pedido();
-- Con tarjeta se avisa cuando el pago entra, no antes
create or replace trigger orders_avisar_pago after update of status on public.orders for each row
  when (old.status = 'pendiente_pago' and new.status in ('pagado', 'pago_por_verificar') and new.avisado_at is null)
  execute function public.avisar_pedido();
