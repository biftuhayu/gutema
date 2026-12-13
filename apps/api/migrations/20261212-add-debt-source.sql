ALTER TABLE `debts`
  ADD COLUMN `source` enum('wallet','bank','people','organization','missed_contribution') DEFAULT NULL;

UPDATE `debts`
SET `source` = 'people'
WHERE `direction` = 'borrowed' AND `source` IS NULL;
