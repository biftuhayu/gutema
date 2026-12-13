ALTER TABLE `debts`
  ADD COLUMN `edirNameId` int DEFAULT NULL,
  ADD COLUMN `contributionMonth` varchar(7) DEFAULT NULL;

CREATE UNIQUE INDEX `UQ_debts_missed_contribution_month`
  ON `debts` (`source`, `edirNameId`, `contributionMonth`);
