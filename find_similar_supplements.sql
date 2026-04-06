-- Find similar/partial duplicate supplements
-- This will find cases like "total defence" and "ATP Lab Total Defence"
-- where one name contains the other

SELECT 
  s1.id as id1,
  s1.name as name1,
  s1.default_unit as unit1,
  s1.created_at as created1,
  s2.id as id2,
  s2.name as name2,
  s2.default_unit as unit2,
  s2.created_at as created2
FROM public.supplements s1
CROSS JOIN public.supplements s2
WHERE s1.id < s2.id  -- Avoid duplicates and self-comparison
  AND (
    -- Check if one name contains the other (case-insensitive, trimmed)
    LOWER(TRIM(s1.name)) LIKE '%' || LOWER(TRIM(s2.name)) || '%'
    OR LOWER(TRIM(s2.name)) LIKE '%' || LOWER(TRIM(s1.name)) || '%'
  )
ORDER BY s1.name;

-- Alternative: View all supplements sorted by name to manually identify duplicates
SELECT 
  id,
  name,
  default_unit,
  created_at
FROM public.supplements
ORDER BY LOWER(name);

