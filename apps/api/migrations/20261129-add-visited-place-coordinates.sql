ALTER TABLE `visited_places`
  ADD COLUMN `latitude` decimal(10,7) DEFAULT NULL AFTER `location`,
  ADD COLUMN `longitude` decimal(10,7) DEFAULT NULL AFTER `latitude`;
