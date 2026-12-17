-- Zanpakuto: Soulbound Worlds — Multiplayer Phase 1
-- Shared worlds, join codes, per-player characters and private realtime channels.
--
-- Additive only: the existing `worlds` table (single-player saves) is not touched.
-- Clients never write these tables directly. Every write goes through a SECURITY DEFINER
-- function below, which checks who is calling (auth.uid()) and refuses stale saves.

-- ---------------------------------------------------------------- tables

CREATE TABLE public.mp_worlds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  wielder text NOT NULL,
  join_code text NOT NULL UNIQUE CHECK (join_code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  max_players integer NOT NULL DEFAULT 4 CHECK (max_players BETWEEN 2 AND 8),
  -- { "save": SaveData, "tileSeq": number }: the host's world, seed + tile diff (generate() is never stored)
  data jsonb NOT NULL,
  day integer NOT NULL DEFAULT 1,
  -- bumped on every save; a save that names an older version is refused
  version bigint NOT NULL DEFAULT 1,
  -- the one browser tab currently hosting, and when it last checked in
  host_session uuid,
  host_seen timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mp_worlds_owner_idx ON public.mp_worlds (owner_id);

CREATE TABLE public.mp_members (
  world_id uuid NOT NULL REFERENCES public.mp_worlds (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('host', 'guest')),
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 20),
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_seen timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (world_id, user_id)
);
CREATE INDEX mp_members_user_idx ON public.mp_members (user_id, last_seen DESC);

CREATE TABLE public.mp_characters (
  world_id uuid NOT NULL REFERENCES public.mp_worlds (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  -- CharSave: appearance, race, level, attributes, inventory, skills, quests, position
  data jsonb NOT NULL,
  version bigint NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (world_id, user_id)
);

-- failed and successful join attempts, so join codes cannot be guessed by brute force
CREATE TABLE public.mp_join_attempts (
  user_id uuid NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mp_join_attempts_idx ON public.mp_join_attempts (user_id, at DESC);

-- ---------------------------------------------------------------- helpers

CREATE OR REPLACE FUNCTION public.mp_is_member(p_world uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.mp_members m WHERE m.world_id = p_world AND m.user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.mp_new_code()
RETURNS text LANGUAGE plpgsql VOLATILE SET search_path = public AS $$
DECLARE
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  i int;
BEGIN
  LOOP
    code := '';
    FOR i IN 1..6 LOOP
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.mp_worlds WHERE join_code = code);
  END LOOP;
  RETURN code;
END $$;

CREATE OR REPLACE FUNCTION public.mp_clean_name(p_name text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT left(btrim(regexp_replace(coalesce(p_name, ''), '[^[:alnum:] _.\-]', '', 'g')), 20);
$$;

-- ---------------------------------------------------------------- row level security
-- Members may read their worlds and members; a player reads only their own character.
-- There are no INSERT/UPDATE/DELETE policies: writes happen only through the functions below.

ALTER TABLE public.mp_worlds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mp_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mp_characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mp_join_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members read their worlds" ON public.mp_worlds FOR SELECT TO authenticated USING (public.mp_is_member(id));
CREATE POLICY "Members read fellow members" ON public.mp_members FOR SELECT TO authenticated USING (public.mp_is_member(world_id));
CREATE POLICY "Players read own character" ON public.mp_characters FOR SELECT TO authenticated USING (user_id = auth.uid());

GRANT SELECT ON public.mp_worlds, public.mp_members, public.mp_characters TO authenticated;
GRANT ALL ON public.mp_worlds, public.mp_members, public.mp_characters, public.mp_join_attempts TO service_role;

-- ---------------------------------------------------------------- functions (the only way to write)

-- Create a shared world. The caller becomes its owner and host.
CREATE OR REPLACE FUNCTION public.mp_create_world(p_name text, p_wielder text, p_data jsonb, p_day integer, p_display_name text, p_max_players integer DEFAULT 4)
RETURNS TABLE (world_id uuid, join_code text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  w uuid;
  c text;
  nm text := public.mp_clean_name(p_display_name);
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '42501'; END IF;
  IF nm = '' THEN RAISE EXCEPTION 'name required' USING ERRCODE = '22023'; END IF;
  IF (SELECT count(*) FROM public.mp_worlds WHERE owner_id = uid) >= 20 THEN RAISE EXCEPTION 'too many worlds' USING ERRCODE = '54000'; END IF;
  IF octet_length(p_data::text) > 4000000 THEN RAISE EXCEPTION 'world too large' USING ERRCODE = '54000'; END IF;
  c := public.mp_new_code();
  INSERT INTO public.mp_worlds (owner_id, name, wielder, join_code, max_players, data, day)
  VALUES (uid, left(btrim(p_name), 40), p_wielder, c, greatest(2, least(4, coalesce(p_max_players, 4))), p_data, greatest(1, coalesce(p_day, 1)))
  RETURNING id INTO w;
  INSERT INTO public.mp_members (world_id, user_id, role, display_name) VALUES (w, uid, 'host', nm);
  RETURN QUERY SELECT w, c;
END $$;

-- Join with a code. Rate limited to 10 attempts a minute per player.
-- An unknown code returns NULL rather than raising, so the attempt stays recorded (an error would roll it back).
CREATE OR REPLACE FUNCTION public.mp_join_world(p_code text, p_display_name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  w public.mp_worlds%ROWTYPE;
  nm text := public.mp_clean_name(p_display_name);
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '42501'; END IF;
  IF nm = '' THEN RAISE EXCEPTION 'name required' USING ERRCODE = '22023'; END IF;
  DELETE FROM public.mp_join_attempts WHERE at < now() - interval '10 minutes';
  IF (SELECT count(*) FROM public.mp_join_attempts WHERE user_id = uid AND at > now() - interval '1 minute') >= 10 THEN
    RAISE EXCEPTION 'too many attempts' USING ERRCODE = '54000';
  END IF;
  INSERT INTO public.mp_join_attempts (user_id) VALUES (uid);
  SELECT * INTO w FROM public.mp_worlds WHERE join_code = upper(btrim(p_code));
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF EXISTS (SELECT 1 FROM public.mp_members WHERE world_id = w.id AND user_id = uid) THEN
    UPDATE public.mp_members SET display_name = nm, last_seen = now() WHERE world_id = w.id AND user_id = uid;
    RETURN w.id;
  END IF;
  IF (SELECT count(*) FROM public.mp_members WHERE world_id = w.id) >= w.max_players THEN
    RAISE EXCEPTION 'world is full' USING ERRCODE = '54000';
  END IF;
  INSERT INTO public.mp_members (world_id, user_id, role, display_name) VALUES (w.id, uid, 'guest', nm);
  RETURN w.id;
END $$;

-- The owner's tab claims the right to host. Refused while another tab of theirs checked in within 20 s.
CREATE OR REPLACE FUNCTION public.mp_claim_host(p_world uuid, p_session uuid, p_force boolean DEFAULT false)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE w public.mp_worlds%ROWTYPE;
BEGIN
  SELECT * INTO w FROM public.mp_worlds WHERE id = p_world FOR UPDATE;
  IF NOT FOUND OR w.owner_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'only the owner can host' USING ERRCODE = '42501'; END IF;
  IF NOT p_force AND w.host_session IS NOT NULL AND w.host_session <> p_session AND w.host_seen > now() - interval '20 seconds' THEN
    RAISE EXCEPTION 'already hosted in another tab' USING ERRCODE = '55006';
  END IF;
  UPDATE public.mp_worlds SET host_session = p_session, host_seen = now() WHERE id = p_world;
  UPDATE public.mp_members SET last_seen = now() WHERE world_id = p_world AND user_id = auth.uid();
  RETURN w.version;
END $$;

-- The host's tab says it is still here.
CREATE OR REPLACE FUNCTION public.mp_host_heartbeat(p_world uuid, p_session uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.mp_worlds SET host_seen = now()
   WHERE id = p_world AND owner_id = auth.uid() AND host_session = p_session;
  RETURN FOUND;
END $$;

-- The host stops hosting (leaving the world).
CREATE OR REPLACE FUNCTION public.mp_release_host(p_world uuid, p_session uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.mp_worlds SET host_session = NULL, host_seen = NULL
   WHERE id = p_world AND owner_id = auth.uid() AND host_session = p_session;
$$;

-- Save the shared world. Only the hosting tab, and only on top of the version it last saw.
CREATE OR REPLACE FUNCTION public.mp_save_world(p_world uuid, p_session uuid, p_expected bigint, p_data jsonb, p_day integer)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v bigint;
BEGIN
  IF octet_length(p_data::text) > 4000000 THEN RAISE EXCEPTION 'world too large' USING ERRCODE = '54000'; END IF;
  UPDATE public.mp_worlds
     SET data = p_data, day = greatest(1, coalesce(p_day, day)), version = version + 1, updated_at = now(), host_seen = now()
   WHERE id = p_world AND owner_id = auth.uid() AND host_session = p_session AND version = p_expected
  RETURNING version INTO v;
  IF v IS NULL THEN RAISE EXCEPTION 'stale world save' USING ERRCODE = '40001'; END IF;
  RETURN v;
END $$;

-- Save the caller's own character in a world they belong to. p_expected = 0 creates it.
CREATE OR REPLACE FUNCTION public.mp_save_character(p_world uuid, p_expected bigint, p_data jsonb)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  v bigint;
BEGIN
  IF uid IS NULL OR NOT public.mp_is_member(p_world) THEN RAISE EXCEPTION 'not a member' USING ERRCODE = '42501'; END IF;
  IF octet_length(p_data::text) > 500000 THEN RAISE EXCEPTION 'character too large' USING ERRCODE = '54000'; END IF;
  IF p_expected = 0 THEN
    INSERT INTO public.mp_characters (world_id, user_id, data) VALUES (p_world, uid, p_data)
    ON CONFLICT (world_id, user_id) DO NOTHING
    RETURNING version INTO v;
  ELSE
    UPDATE public.mp_characters SET data = p_data, version = version + 1, updated_at = now()
     WHERE world_id = p_world AND user_id = uid AND version = p_expected
    RETURNING version INTO v;
  END IF;
  IF v IS NULL THEN RAISE EXCEPTION 'stale character save' USING ERRCODE = '40001'; END IF;
  UPDATE public.mp_members SET last_seen = now() WHERE world_id = p_world AND user_id = uid;
  RETURN v;
END $$;

-- Host settings: player limit and a fresh join code (the old code stops working at once).
CREATE OR REPLACE FUNCTION public.mp_update_settings(p_world uuid, p_max_players integer, p_new_code boolean)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.mp_worlds WHERE id = p_world AND owner_id = auth.uid()) THEN
    RAISE EXCEPTION 'only the owner can change settings' USING ERRCODE = '42501';
  END IF;
  UPDATE public.mp_worlds
     SET max_players = greatest(2, least(4, coalesce(p_max_players, max_players))),
         join_code = CASE WHEN p_new_code THEN public.mp_new_code() ELSE join_code END
   WHERE id = p_world
  RETURNING join_code INTO c;
  RETURN c;
END $$;

-- Leave a world for good (guests), or delete it (owner).
CREATE OR REPLACE FUNCTION public.mp_leave_world(p_world uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.mp_worlds WHERE id = p_world AND owner_id = auth.uid()) THEN
    DELETE FROM public.mp_worlds WHERE id = p_world;
  ELSE
    DELETE FROM public.mp_characters WHERE world_id = p_world AND user_id = auth.uid();
    DELETE FROM public.mp_members WHERE world_id = p_world AND user_id = auth.uid();
  END IF;
END $$;

REVOKE ALL ON FUNCTION public.mp_new_code() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.mp_create_world(text, text, jsonb, integer, text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mp_join_world(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mp_claim_host(uuid, uuid, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mp_host_heartbeat(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mp_release_host(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mp_save_world(uuid, uuid, bigint, jsonb, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mp_save_character(uuid, bigint, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mp_update_settings(uuid, integer, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mp_leave_world(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mp_is_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mp_create_world(text, text, jsonb, integer, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mp_join_world(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mp_claim_host(uuid, uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mp_host_heartbeat(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mp_release_host(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mp_save_world(uuid, uuid, bigint, jsonb, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mp_save_character(uuid, bigint, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mp_update_settings(uuid, integer, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mp_leave_world(uuid) TO authenticated;

-- ---------------------------------------------------------------- realtime: private channel per world
-- The game opens channel "mp:<world id>" with { private: true }. Only members of that world may
-- listen or send on it; nobody else can even subscribe, with or without the join code.

CREATE OR REPLACE FUNCTION public.mp_topic_ok(p_topic text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_topic IS NULL OR p_topic !~ '^mp:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN RETURN false; END IF;
  RETURN public.mp_is_member(substr(p_topic, 4)::uuid);
END $$;
GRANT EXECUTE ON FUNCTION public.mp_topic_ok(text) TO authenticated;

CREATE POLICY "World members listen on their channel" ON realtime.messages FOR SELECT TO authenticated
  USING (realtime.messages.extension IN ('broadcast', 'presence') AND public.mp_topic_ok(realtime.topic()));
CREATE POLICY "World members send on their channel" ON realtime.messages FOR INSERT TO authenticated
  WITH CHECK (realtime.messages.extension IN ('broadcast', 'presence') AND public.mp_topic_ok(realtime.topic()));
