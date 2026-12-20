ALTER TABLE `visited_places`
  MODIFY COLUMN `transportMethod` longtext DEFAULT NULL;

UPDATE `visited_places`
SET `transportMethod` = JSON_ARRAY(`transportMethod`)
WHERE `transportMethod` IS NOT NULL AND `transportMethod` <> '';
