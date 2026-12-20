ALTER TABLE `visited_places`
  ADD COLUMN `transportMethodCounts` longtext DEFAULT NULL AFTER `transportMethod`;
