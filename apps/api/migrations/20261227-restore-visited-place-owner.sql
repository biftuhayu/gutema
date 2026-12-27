SET @legacy_visited_place_owner_id := (
  SELECT `id`
  FROM `users`
  WHERE `role` = 'admin' AND `active` = 1
  ORDER BY `id`
  LIMIT 1
);

SET @visited_place_owner_id := (
  SELECT `id`
  FROM `users`
  WHERE LOWER(`email`) = 'gutema@gutema.et' AND `active` = 1
  LIMIT 1
);

UPDATE `visited_places`
SET `userId` = @visited_place_owner_id
WHERE `userId` = @legacy_visited_place_owner_id
  AND @visited_place_owner_id IS NOT NULL
  AND @legacy_visited_place_owner_id IS NOT NULL
  AND @legacy_visited_place_owner_id <> @visited_place_owner_id;
