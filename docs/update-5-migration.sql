-- Zanpakuto: Soulbound Worlds — Update 5: the world keeps going when the host leaves
-- While the owner is not hosting, the player standing in for them (the game picks one) can save the shared world,
-- so what everyone builds and breaks meanwhile is kept. Additive only: one new function, no table changes.
-- Safe by design: only members can call it, only while the owner's hosting tab has been silent for 20 seconds,
-- and never with a world older than the one already saved (the block-change number may only go up).

CREATE OR REPLACE FUNCTION public.mp_standin_save_world(p_world uuid, p_data jsonb, p_day integer)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  w public.mp_worlds%ROWTYPE;
  v bigint;
BEGIN
  IF auth.uid() IS NULL OR NOT public.mp_is_member(p_world) THEN RAISE EXCEPTION 'not a member' USING ERRCODE = '42501'; END IF;
  IF octet_length(p_data::text) > 4000000 THEN RAISE EXCEPTION 'world too large' USING ERRCODE = '54000'; END IF;
  SELECT * INTO w FROM public.mp_worlds WHERE id = p_world FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not a member' USING ERRCODE = '42501'; END IF;
  IF w.host_session IS NOT NULL AND w.host_seen > now() - interval '20 seconds' THEN
    RAISE EXCEPTION 'host is online' USING ERRCODE = '55006';
  END IF;
  IF coalesce((w.data ->> 'tileSeq')::bigint, 0) > coalesce((p_data ->> 'tileSeq')::bigint, 0) THEN
    RAISE EXCEPTION 'stale world save' USING ERRCODE = '40001';
  END IF;
  UPDATE public.mp_worlds
     SET data = p_data, day = greatest(1, coalesce(p_day, day)), version = version + 1, updated_at = now()
   WHERE id = p_world
  RETURNING version INTO v;
  RETURN v;
END $$;

REVOKE ALL ON FUNCTION public.mp_standin_save_world(uuid, jsonb, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mp_standin_save_world(uuid, jsonb, integer) TO authenticated;
