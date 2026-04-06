-- Find duplicate supplements (case-insensitive name matching)
-- This will help identify supplements that are likely duplicates

SELECT 
  LOWER(name) as normalized_name,
  COUNT(*) as duplicate_count,
  STRING_AGG(id::text, ', ') as supplement_ids,
  STRING_AGG(name, ' | ') as supplement_names
FROM public.supplements
GROUP BY LOWER(name)
HAVING COUNT(*) > 1
ORDER BY normalized_name;

-- View the duplicate supplements with their details
SELECT 
  id,
  name,
  default_unit,
  created_at
FROM public.supplements
WHERE LOWER(name) IN (
  SELECT LOWER(name)
  FROM public.supplements
  GROUP BY LOWER(name)
  HAVING COUNT(*) > 1
)
ORDER BY LOWER(name), created_at;

