DO $$
BEGIN
  IF to_regtype('payload.enum_schools_campus') IS NOT NULL THEN
    ALTER TYPE payload.enum_schools_campus ADD VALUE IF NOT EXISTS 'Fqih Ben Saleh';
  END IF;

  IF to_regtype('payload_v2.enum_schools_campus') IS NOT NULL THEN
    ALTER TYPE payload_v2.enum_schools_campus ADD VALUE IF NOT EXISTS 'Fqih Ben Saleh';
  END IF;
END $$;
