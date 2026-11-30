-- migration_v43: cupo de uso y recomendaciones de IA
--
-- >>> SE PUEDE APLICAR YA (después de v42): tablas nuevas, nadie las usa todavía. <<<
-- Todo se escribe desde el servidor (service_role). Idempotente.

BEGIN;

-- user_id NULL = contador global del día
CREATE TABLE IF NOT EXISTS public.ai_usage (
  id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  feature text NOT NULL,
  day     date NOT NULL,
  count   integer NOT NULL DEFAULT 0,
  CONSTRAINT ai_usage_uniq UNIQUE NULLS NOT DISTINCT (user_id, feature, day)
);
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY; -- sin policies: solo service_role
REVOKE ALL ON public.ai_usage FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS public.ai_recommendations (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  feature        text NOT NULL,
  source         text NOT NULL CHECK (source IN ('ai','rules')),
  model          text,
  schema_version smallint NOT NULL DEFAULT 1,
  input          jsonb NOT NULL DEFAULT '{}',
  result         jsonb NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_recommendations_user_idx
  ON public.ai_recommendations (user_id, feature, created_at DESC);
ALTER TABLE public.ai_recommendations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_recommendations FROM anon, authenticated;
GRANT SELECT ON public.ai_recommendations TO authenticated;
DROP POLICY IF EXISTS "ai_recommendations_own_read" ON public.ai_recommendations;
CREATE POLICY "ai_recommendations_own_read" ON public.ai_recommendations
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- Atómica: el ON CONFLICT ... WHERE bloquea la fila, así que requests en
-- paralelo no pueden pasarse del límite. Devuelve 'ok' | 'user' | 'global'.
CREATE OR REPLACE FUNCTION public.consume_ai_quota(
  p_user uuid, p_feature text, p_user_limit int, p_global_limit int)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_day date := (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date;
  v_id  uuid;
BEGIN
  IF p_user IS NULL OR p_user_limit < 1 OR p_global_limit < 1 THEN RETURN 'user'; END IF;

  INSERT INTO public.ai_usage AS u (user_id, feature, day, count)
  VALUES (p_user, p_feature, v_day, 1)
  ON CONFLICT ON CONSTRAINT ai_usage_uniq DO UPDATE SET count = u.count + 1
    WHERE u.count < p_user_limit
  RETURNING id INTO v_id;
  IF v_id IS NULL THEN RETURN 'user'; END IF;

  INSERT INTO public.ai_usage AS u (user_id, feature, day, count)
  VALUES (NULL, p_feature, v_day, 1)
  ON CONFLICT ON CONSTRAINT ai_usage_uniq DO UPDATE SET count = u.count + 1
    WHERE u.count < p_global_limit
  RETURNING id INTO v_id;
  IF v_id IS NULL THEN
    UPDATE public.ai_usage SET count = count - 1
     WHERE user_id = p_user AND feature = p_feature AND day = v_day;
    RETURN 'global';
  END IF;
  RETURN 'ok';
END;
$$;
REVOKE ALL ON FUNCTION public.consume_ai_quota(uuid, text, int, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_quota(uuid, text, int, int) TO service_role;

COMMIT;

-- VERIFICACIÓN (2, false):
-- SELECT
--  (SELECT count(*) FROM pg_tables WHERE schemaname='public' AND tablename IN ('ai_usage','ai_recommendations') AND rowsecurity) AS tablas,
--  has_function_privilege('authenticated','public.consume_ai_quota(uuid,text,int,int)','EXECUTE') AS expuesta;

-- ROLLBACK: DROP FUNCTION public.consume_ai_quota(uuid,text,int,int);
--           DROP TABLE public.ai_recommendations, public.ai_usage;
