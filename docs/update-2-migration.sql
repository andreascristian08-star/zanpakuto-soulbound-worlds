-- Zanpakuto: Soulbound Worlds — Update 2: character rolls kept on the server
-- The dice for a new character (1 in 800 all three races, 1 in 200 hybrid, power, trait) are rolled by the
-- database, not the browser. Until the character is created, asking again returns the SAME dice, so
-- refreshing or reopening the creation screen can never reroll a rare outcome. Additive only.

CREATE TABLE public.char_rolls (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  dice jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.char_rolls ENABLE ROW LEVEL SECURITY;
-- no policies: only the functions below touch this table
GRANT ALL ON public.char_rolls TO service_role;

-- The pending roll for the signed-in player, made on first ask and then fixed until it is used.
CREATE OR REPLACE FUNCTION public.char_roll_peek()
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); d jsonb;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '42501'; END IF;
  SELECT dice INTO d FROM public.char_rolls WHERE user_id = uid;
  IF d IS NULL THEN
    d := jsonb_build_object('all', random(), 'hybrid', random(), 'partner', random(), 'reaper', random(), 'hollow', random(), 'quincy', random(), 'trait', random());
    INSERT INTO public.char_rolls (user_id, dice) VALUES (uid, d);
  END IF;
  RETURN d;
END $$;

-- The roll was used to make a character: the next character gets fresh dice.
CREATE OR REPLACE FUNCTION public.char_roll_use()
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); d jsonb;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not signed in' USING ERRCODE = '42501'; END IF;
  DELETE FROM public.char_rolls WHERE user_id = uid RETURNING dice INTO d;
  RETURN d;
END $$;

REVOKE ALL ON FUNCTION public.char_roll_peek() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.char_roll_use() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.char_roll_peek() TO authenticated;
GRANT EXECUTE ON FUNCTION public.char_roll_use() TO authenticated;
