-- Create user_supplement_goals table
CREATE TABLE IF NOT EXISTS public.user_supplement_goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  supplement_id UUID NOT NULL REFERENCES public.supplements(id) ON DELETE CASCADE,
  goal_amount NUMERIC(10, 2),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, supplement_id)
);

-- Create index on user_id for faster queries
CREATE INDEX IF NOT EXISTS idx_user_supplement_goals_user_id ON public.user_supplement_goals(user_id);

-- Create index on supplement_id for faster queries
CREATE INDEX IF NOT EXISTS idx_user_supplement_goals_supplement_id ON public.user_supplement_goals(supplement_id);

-- Enable Row Level Security
ALTER TABLE public.user_supplement_goals ENABLE ROW LEVEL SECURITY;

-- Create RLS Policies

-- Policy: Users can SELECT their own goals
CREATE POLICY "Users can view their own supplement goals"
  ON public.user_supplement_goals
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Users can INSERT their own goals
CREATE POLICY "Users can insert their own supplement goals"
  ON public.user_supplement_goals
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can UPDATE their own goals
CREATE POLICY "Users can update their own supplement goals"
  ON public.user_supplement_goals
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can DELETE their own goals
CREATE POLICY "Users can delete their own supplement goals"
  ON public.user_supplement_goals
  FOR DELETE
  USING (auth.uid() = user_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update updated_at
CREATE TRIGGER update_user_supplement_goals_updated_at
  BEFORE UPDATE ON public.user_supplement_goals
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

