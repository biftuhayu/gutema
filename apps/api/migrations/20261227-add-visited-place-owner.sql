ALTER TABLE `visited_places`
  ADD COLUMN `userId` int DEFAULT NULL AFTER `id`;

SET @legacy_visited_place_owner_id := (
  SELECT `id`
  FROM `users`
  WHERE LOWER(`email`) = 'gutema@gutema.et' AND `active` = 1
  LIMIT 1
);

UPDATE `visited_places`
SET `userId` = @legacy_visited_place_owner_id
WHERE `userId` IS NULL;

ALTER TABLE `visited_places`
  MODIFY COLUMN `userId` int NOT NULL,
  ADD INDEX `IDX_visited_places_userId` (`userId`),
  ADD CONSTRAINT `FK_visited_places_user`
    FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE;
