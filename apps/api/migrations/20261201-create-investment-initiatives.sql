CREATE TABLE `investment_initiatives` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(120) NOT NULL,
  `type` enum('business','agriculture','real_estate','stocks','bonds','plc','cooperative','other') NOT NULL,
  `provider` varchar(120) DEFAULT NULL,
  `investedAmount` decimal(12,2) NOT NULL,
  `currentValue` decimal(12,2) NOT NULL,
  `startDate` date NOT NULL,
  `targetDate` date DEFAULT NULL,
  `status` enum('planned','active','paused','exited') NOT NULL DEFAULT 'active',
  `description` varchar(500) DEFAULT NULL,
  `createdById` int DEFAULT NULL,
  `createdBy` varchar(255) NOT NULL DEFAULT '',
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_investment_initiatives_startDate` (`startDate`)
);
