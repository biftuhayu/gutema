ALTER TABLE `visited_places`
  ADD COLUMN `stayedOvernight` tinyint(1) NOT NULL DEFAULT 0 AFTER `coordinates`;
