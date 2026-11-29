ALTER TABLE `visited_places`
  ADD COLUMN `startDate` date DEFAULT NULL,
  ADD COLUMN `endDate` date DEFAULT NULL;

UPDATE `visited_places`
SET
  `startDate` = CASE `visitedDatePrecision`
    WHEN 'day' THEN STR_TO_DATE(`visitedDate`, '%Y-%m-%d')
    WHEN 'month' THEN STR_TO_DATE(CONCAT(`visitedDate`, '-01'), '%Y-%m-%d')
    WHEN 'year' THEN STR_TO_DATE(CONCAT(`visitedDate`, '-01-01'), '%Y-%m-%d')
    ELSE NULL
  END,
  `endDate` = CASE `visitedDatePrecision`
    WHEN 'day' THEN STR_TO_DATE(`visitedDate`, '%Y-%m-%d')
    WHEN 'month' THEN LAST_DAY(STR_TO_DATE(CONCAT(`visitedDate`, '-01'), '%Y-%m-%d'))
    WHEN 'year' THEN STR_TO_DATE(CONCAT(`visitedDate`, '-12-31'), '%Y-%m-%d')
    ELSE NULL
  END
WHERE `visitedDate` IS NOT NULL;

ALTER TABLE `visited_places`
  DROP COLUMN `visitedDate`,
  DROP COLUMN `visitedDatePrecision`;
