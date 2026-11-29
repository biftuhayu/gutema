ALTER TABLE `tours`
  ADD COLUMN `profitOverride` decimal(12,2) DEFAULT NULL AFTER `price`;
