ALTER TABLE `investment_initiatives`
  MODIFY COLUMN `type` enum(
    'business',
    'agriculture',
    'real_estate',
    'stocks',
    'bonds',
    'plc',
    'cooperative',
    'energy',
    'import_export',
    'financial',
    'other'
  ) NOT NULL;
