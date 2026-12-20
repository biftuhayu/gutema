ALTER TABLE `visited_places`
  ADD COLUMN `connectedResidenceNames` longtext DEFAULT NULL AFTER `endDate`;
