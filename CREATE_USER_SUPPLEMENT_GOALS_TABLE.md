# Prompt for ChatGPT to Create user_supplement_goals Table

Copy and paste the following prompt into ChatGPT:

---

I'm working with Supabase (PostgreSQL) and need to create a new table for my Next.js supplement tracking application.

**Context:**
- Using Supabase for authentication and database
- Already have tables: `supplements`, `intake_logs`, `users` (via auth.users)
- Using Row Level Security (RLS) for all user data
- Next.js App Router with TypeScript

**Requirement:**
Create a `user_supplement_goals` table that stores daily supplement goals/targets for each user.

**Table Specifications:**
- Table name: `user_supplement_goals`
- Purpose: Store user-specific daily target amounts for each supplement
- Each user can set one goal per supplement (one row per user-supplement combination)

**Columns needed:**
1. `id` - Primary key (UUID, auto-generated)
2. `user_id` - Foreign key to `auth.users(id)` (UUID, NOT NULL)
3. `supplement_id` - Foreign key to `supplements(id)` (UUID, NOT NULL)
4. `goal_amount` - The target amount per day (NUMERIC, nullable - null means no goal set)
5. `created_at` - Timestamp (auto-generated)
6. `updated_at` - Timestamp (auto-updated on changes)

**Constraints:**
- Unique constraint on `(user_id, supplement_id)` - each user can only have one goal per supplement
- Foreign key constraint on `user_id` referencing `auth.users(id)` with ON DELETE CASCADE
- Foreign key constraint on `supplement_id` referencing `supplements(id)` with ON DELETE CASCADE

**Row Level Security (RLS):**
- Enable RLS on this table
- Users can only SELECT, INSERT, UPDATE, DELETE their own rows
- Users cannot see or modify other users' goals

**Indexes:**
- Index on `user_id` for faster queries
- The unique constraint will automatically create an index on `(user_id, supplement_id)`

**Please provide:**
1. Complete SQL CREATE TABLE statement
2. RLS policies (SELECT, INSERT, UPDATE, DELETE)
3. Trigger to auto-update `updated_at` timestamp (if needed)
4. Any additional indexes that would be helpful

Format the output as ready-to-execute SQL that I can run in the Supabase SQL Editor.

---

