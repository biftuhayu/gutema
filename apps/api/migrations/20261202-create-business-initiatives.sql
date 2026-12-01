CREATE TABLE `business_initiatives` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(120) NOT NULL,
  `sector` enum('retail','agriculture','services','manufacturing','transport','hospitality','technology','other') NOT NULL,
  `location` varchar(160) DEFAULT NULL,
  `capitalInvested` decimal(12,2) NOT NULL,
  `revenueToDate` decimal(12,2) NOT NULL,
  `operatingCosts` decimal(12,2) NOT NULL,
  `startDate` date NOT NULL,
  `status` enum('planned','active','paused','closed') NOT NULL DEFAULT 'planned',
  `description` varchar(500) DEFAULT NULL,
  `createdById` int DEFAULT NULL,
  `createdBy` varchar(255) NOT NULL DEFAULT '',
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_business_initiatives_startDate` (`startDate`)
);
