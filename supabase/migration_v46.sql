-- migration_v46: límite de intentos para el alta libre
--
-- >>> SE PUEDE APLICAR YA (después de v45): tabla nueva que nadie usa <<<
-- >>> todavía. El código de la Fase 2 la empieza a usar.               <<<
--
-- Para qué: con el alta libre abierta, cualquiera puede crear cuentas en loop.
-- Supabase Auth tiene sus propios límites, pero son por proyecto y no nos
-- dejan contar ni ver nada. Esto da un tope propio, medible y ajustable.
--
-- `key` guarda un hash de la IP, nunca la IP: alcanza para contar repeticiones
-- y no deja un registro de quién entró desde dónde (ver lib/rateLimit.ts).
--
-- Mismo patrón que `consume_ai_quota` (v43): contador diario, escrito sólo
-- desde el servidor, atómico vía ON CONFLICT con WHERE.
--
-- Idempotente.

BEGIN;

CREATE TABLE IF NOT EXISTS public.rate_limits (
  id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket  text NOT NULL,
  key     text NOT NULL,
  day     date NOT NULL,
  count   integer NOT NULL DEFAULT 0,
  CONSTRAINT rate_limits_uniq UNIQUE (bucket, key, day)
);

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY; -- sin policies: sólo service_role
REVOKE ALL ON public.rate_limits FROM anon, authenticated;

CREATE INDEX IF NOT EXISTS rate_limits_day_idx ON public.rate_limits (day);

-- Devuelve true si el intento entra dentro del tope, false si ya se pasó.
-- El contador se incrementa sólo cuando entra, así que un rechazo no empuja
-- la ventana hacia adelante.
CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_bucket text, p_key text, p_limit int)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_day date := (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date;
  v_id  uuid;
BEGIN
  IF p_key IS NULL OR p_key = '' OR p_limit < 1 THEN RETURN false; END IF;

  INSERT INTO public.rate_limits AS r (bucket, key, day, count)
  VALUES (p_bucket, p_key, v_day, 1)
  ON CONFLICT ON CONSTRAINT rate_limits_uniq DO UPDATE SET count = r.count + 1
    WHERE r.count < p_limit
  RETURNING id INTO v_id;

  RETURN v_id IS NOT NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_rate_limit(text, text, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(text, text, int) TO service_role;

COMMIT;

-- VERIFICACIÓN (1, 0, 1):
-- SELECT
--  (SELECT count(*) FROM information_schema.tables WHERE table_schema='public'
--     AND table_name='rate_limits') AS tabla,
--  (SELECT count(*) FROM pg_policies WHERE tablename='rate_limits') AS policies,
--  (SELECT count(*) FROM pg_proc WHERE proname='consume_rate_limit') AS funcion;

-- ROLLBACK:
-- DROP FUNCTION IF EXISTS public.consume_rate_limit(text, text, int);
-- DROP TABLE IF EXISTS public.rate_limits;
