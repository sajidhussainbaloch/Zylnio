-- Enable RLS
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_spaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;

-- User Settings: user_id is text, cast auth.uid() (uuid) to text
CREATE POLICY user_settings_select_own ON public.user_settings
  FOR SELECT USING (user_id = auth.uid()::text);

CREATE POLICY user_settings_insert_own ON public.user_settings
  FOR INSERT WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY user_settings_update_own ON public.user_settings
  FOR UPDATE USING (user_id = auth.uid()::text);

-- Learning Spaces: column is "userId" (no @map in schema)
CREATE POLICY learning_spaces_select_own ON public.learning_spaces
  FOR SELECT USING ("userId" = auth.uid()::text);

CREATE POLICY learning_spaces_insert_own ON public.learning_spaces
  FOR INSERT WITH CHECK ("userId" = auth.uid()::text);

CREATE POLICY learning_spaces_update_own ON public.learning_spaces
  FOR UPDATE USING ("userId" = auth.uid()::text);

CREATE POLICY learning_spaces_delete_own ON public.learning_spaces
  FOR DELETE USING ("userId" = auth.uid()::text);

-- Modules: column is "spaceId"
CREATE POLICY modules_select_own ON public.modules
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.learning_spaces WHERE id = "learningSpaceId" AND "userId" = auth.uid()::text)
  );

-- Function: delete user account
CREATE OR REPLACE FUNCTION public.delete_user_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.user_settings WHERE user_id = auth.uid()::text;
  DELETE FROM public.learning_spaces WHERE "userId" = auth.uid()::text;
  DELETE FROM auth.users WHERE id = auth.uid();
END;
$$;
