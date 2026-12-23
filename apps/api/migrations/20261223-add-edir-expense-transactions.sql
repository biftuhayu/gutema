ALTER TABLE `transactions`
  ADD COLUMN `edirSavingId` int(11) DEFAULT NULL,
  ADD COLUMN `edirContributionKind` varchar(20) DEFAULT NULL,
  ADD UNIQUE KEY `UQ_transactions_edir_source` (`edirSavingId`, `edirContributionKind`),
  ADD CONSTRAINT `FK_transactions_edir_saving`
    FOREIGN KEY (`edirSavingId`) REFERENCES `other_savings` (`id`)
    ON DELETE CASCADE;

INSERT INTO `transactions`
  (`type`, `category`, `amount`, `description`, `date`, `todayAt`, `tourId`, `edirSavingId`, `edirContributionKind`, `createdById`, `createdBy`, `createdAt`)
SELECT
  'expense',
  `name`,
  `amount`,
  `description`,
  COALESCE(`date`, DATE(`createdAt`)),
  NULL,
  NULL,
  `id`,
  'contribution',
  `createdById`,
  `createdBy`,
  `createdAt`
FROM `other_savings`
WHERE `amount` > 0;

INSERT INTO `transactions`
  (`type`, `category`, `amount`, `description`, `date`, `todayAt`, `tourId`, `edirSavingId`, `edirContributionKind`, `createdById`, `createdBy`, `createdAt`)
SELECT
  'expense',
  `name`,
  `specialContributionAmount`,
  `description`,
  COALESCE(`date`, DATE(`createdAt`)),
  NULL,
  NULL,
  `id`,
  'special',
  `createdById`,
  `createdBy`,
  `createdAt`
FROM `other_savings`
WHERE `specialContributionAmount` > 0;
