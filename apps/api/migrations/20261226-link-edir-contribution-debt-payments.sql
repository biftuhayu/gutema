ALTER TABLE `debt_payments`
  ADD COLUMN `edirSavingId` int DEFAULT NULL;

CREATE INDEX `IDX_debt_payments_debt_id`
  ON `debt_payments` (`debtId`);

CREATE UNIQUE INDEX `UQ_debt_payments_edir_saving_debt`
  ON `debt_payments` (`edirSavingId`, `debtId`);
