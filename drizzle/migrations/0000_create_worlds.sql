CREATE TABLE public.worlds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  wielder text NOT NULL,
  day integer NOT NULL DEFAULT 1,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX worlds_user_id_idx ON public.worlds (user_id, updated_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.worlds TO authenticated;
GRANT ALL ON public.worlds TO service_role;
ALTER TABLE public.worlds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read own worlds" ON public.worlds FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Players create own worlds" ON public.worlds FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Players update own worlds" ON public.worlds FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Players delete own worlds" ON public.worlds FOR DELETE TO authenticated USING (auth.uid() = user_id);