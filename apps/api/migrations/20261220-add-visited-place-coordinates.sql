ALTER TABLE `visited_places`
  ADD COLUMN `coordinates` longtext DEFAULT NULL AFTER `longitude`;
