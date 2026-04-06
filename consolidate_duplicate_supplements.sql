-- WARNING: This script helps consolidate duplicate supplements
-- Review carefully before running, especially the supplement IDs
-- 
-- STEP 1: Identify which supplement to keep (usually the older one or most complete one)
-- STEP 2: Update all references in intake_logs to point to the kept supplement
-- STEP 3: Update all references in supplement_ingredients to point to the kept supplement
-- STEP 4: Delete the duplicate supplement
--
-- IMPORTANT: Replace the UUIDs below with the actual IDs from your duplicate query results
-- Replace KEEP_SUPPLEMENT_ID with the ID you want to keep
-- Replace DELETE_SUPPLEMENT_ID with the ID you want to delete

-- Example for "total defence" and "ATP Lab Total Defence":
-- Assuming we want to keep "ATP Lab Total Defence" (the more specific name)
-- and delete "total defence"

-- ============================================================
-- STEP 1: Review duplicates first (run find_duplicate_supplements.sql)
-- ============================================================

-- ============================================================
-- STEP 2: Update intake_logs to use the kept supplement
-- ============================================================
-- Replace these UUIDs with your actual supplement IDs
-- DO_KEEP_ID = The supplement ID you want to keep
-- DO_DELETE_ID = The supplement ID you want to delete

/*
BEGIN;

-- Update intake_logs
UPDATE public.intake_logs
SET supplement_id = 'DO_KEEP_ID'  -- Replace with actual UUID
WHERE supplement_id = 'DO_DELETE_ID';  -- Replace with actual UUID

-- Update supplement_ingredients (if this table exists and has supplement_id)
UPDATE public.supplement_ingredients
SET supplement_id = 'DO_KEEP_ID'  -- Replace with actual UUID
WHERE supplement_id = 'DO_DELETE_ID';  -- Replace with actual UUID

-- Update user_supplement_goals (if this table exists)
UPDATE public.user_supplement_goals
SET supplement_id = 'DO_KEEP_ID'  -- Replace with actual UUID
WHERE supplement_id = 'DO_DELETE_ID';  -- Replace with actual UUID

-- Delete the duplicate supplement
DELETE FROM public.supplements
WHERE id = 'DO_DELETE_ID';  -- Replace with actual UUID

COMMIT;
*/

-- ============================================================
-- Alternative: Safe query to see what would be affected
-- ============================================================
-- Run this first to see what would be updated (replace the UUIDs)

/*
-- Check intake_logs that would be affected
SELECT 
  'intake_logs' as table_name,
  COUNT(*) as records_to_update
FROM public.intake_logs
WHERE supplement_id = 'DO_DELETE_ID';  -- Replace with actual UUID

-- Check supplement_ingredients that would be affected
SELECT 
  'supplement_ingredients' as table_name,
  COUNT(*) as records_to_update
FROM public.supplement_ingredients
WHERE supplement_id = 'DO_DELETE_ID';  -- Replace with actual UUID

-- Check user_supplement_goals that would be affected
SELECT 
  'user_supplement_goals' as table_name,
  COUNT(*) as records_to_update
FROM public.user_supplement_goals
WHERE supplement_id = 'DO_DELETE_ID';  -- Replace with actual UUID
*/

