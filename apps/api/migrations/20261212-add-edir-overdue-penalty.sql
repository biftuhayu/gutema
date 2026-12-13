ALTER TABLE `edir_names`
  ADD COLUMN `defaultOverduePenaltyRate` decimal(5,2) DEFAULT NULL;

ALTER TABLE `debts`
  ADD COLUMN `overduePenaltyAppliedAt` datetime DEFAULT NULL;

ALTER TABLE `debts`
  MODIFY COLUMN `balance` decimal(14,2) NOT NULL;

ALTER TABLE `debt_payments`
  MODIFY COLUMN `amount` decimal(14,2) NOT NULL;
