ALTER TABLE `visited_places`
  ADD COLUMN `transportMethod` varchar(16) DEFAULT NULL AFTER `endDate`;
