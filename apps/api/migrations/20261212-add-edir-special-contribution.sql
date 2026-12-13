ALTER TABLE `edir_names`
  ADD COLUMN `defaultSpecialContributionAmount` decimal(12,2) DEFAULT NULL;

ALTER TABLE `other_savings`
  ADD COLUMN `specialContributionAmount` decimal(12,2) DEFAULT NULL;
