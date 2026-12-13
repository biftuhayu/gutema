CREATE TABLE `investment_types` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(40) NOT NULL,
  `name` varchar(80) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `active` tinyint NOT NULL DEFAULT 1,
  `sortOrder` int NOT NULL DEFAULT 0,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_investment_types_code` (`code`)
);

INSERT INTO `investment_types` (`code`, `name`, `sortOrder`) VALUES
  ('business', 'Business', 0),
  ('agriculture', 'Agriculture', 1),
  ('real_estate', 'Real estate', 2),
  ('stocks', 'Stocks', 3),
  ('bonds', 'Bonds', 4),
  ('plc', 'PLC', 5),
  ('cooperative', 'Cooperative', 6),
  ('energy', 'Energy', 7),
  ('import_export', 'Import and export', 8),
  ('financial', 'Financial', 9),
  ('other', 'Other', 10);

CREATE TABLE `investors` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int DEFAULT NULL,
  `notes` varchar(500) DEFAULT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_investors_userId` (`userId`),
  CONSTRAINT `FK_investors_userId` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE SET NULL
);

CREATE TABLE `investment_projects` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `investmentTypeId` int NOT NULL,
  `location` varchar(160) DEFAULT NULL,
  `startDate` date NOT NULL,
  `targetDate` date DEFAULT NULL,
  `status` enum('planned','active','paused','completed','cancelled') NOT NULL DEFAULT 'planned',
  `description` varchar(1000) DEFAULT NULL,
  `createdById` int DEFAULT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_investment_projects_type` (`investmentTypeId`),
  KEY `IDX_investment_projects_startDate` (`startDate`),
  CONSTRAINT `FK_investment_projects_type` FOREIGN KEY (`investmentTypeId`) REFERENCES `investment_types` (`id`) ON DELETE RESTRICT
);

CREATE TABLE `investments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `projectId` int NOT NULL,
  `investorId` int DEFAULT NULL,
  `principalBalance` decimal(14,2) NOT NULL DEFAULT 0,
  `currentValue` decimal(14,2) NOT NULL DEFAULT 0,
  `currency` varchar(3) NOT NULL DEFAULT 'ETB',
  `startDate` date NOT NULL,
  `status` enum('active','paused','exited') NOT NULL DEFAULT 'active',
  `notes` varchar(1000) DEFAULT NULL,
  `createdById` int DEFAULT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_investments_project` (`projectId`),
  KEY `IDX_investments_investor` (`investorId`),
  KEY `IDX_investments_startDate` (`startDate`),
  CONSTRAINT `FK_investments_project` FOREIGN KEY (`projectId`) REFERENCES `investment_projects` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `FK_investments_investor` FOREIGN KEY (`investorId`) REFERENCES `investors` (`id`) ON DELETE SET NULL
);

CREATE TABLE `investment_transactions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `investmentId` int NOT NULL,
  `type` enum('contribution','withdrawal') NOT NULL,
  `amount` decimal(14,2) NOT NULL,
  `date` date NOT NULL,
  `note` varchar(500) DEFAULT NULL,
  `createdById` int DEFAULT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_investment_transactions_investment_date` (`investmentId`, `date`),
  CONSTRAINT `FK_investment_transactions_investment` FOREIGN KEY (`investmentId`) REFERENCES `investments` (`id`) ON DELETE CASCADE
);

CREATE TABLE `project_expenses` (
  `id` int NOT NULL AUTO_INCREMENT,
  `projectId` int NOT NULL,
  `title` varchar(120) NOT NULL,
  `category` varchar(80) DEFAULT NULL,
  `amount` decimal(14,2) NOT NULL,
  `date` date NOT NULL,
  `payee` varchar(120) DEFAULT NULL,
  `notes` varchar(500) DEFAULT NULL,
  `createdById` int DEFAULT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_project_expenses_project_date` (`projectId`, `date`),
  CONSTRAINT `FK_project_expenses_project` FOREIGN KEY (`projectId`) REFERENCES `investment_projects` (`id`) ON DELETE CASCADE
);

CREATE TABLE `project_revenues` (
  `id` int NOT NULL AUTO_INCREMENT,
  `projectId` int NOT NULL,
  `title` varchar(120) NOT NULL,
  `category` varchar(80) DEFAULT NULL,
  `amount` decimal(14,2) NOT NULL,
  `date` date NOT NULL,
  `source` varchar(120) DEFAULT NULL,
  `notes` varchar(500) DEFAULT NULL,
  `createdById` int DEFAULT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_project_revenues_project_date` (`projectId`, `date`),
  CONSTRAINT `FK_project_revenues_project` FOREIGN KEY (`projectId`) REFERENCES `investment_projects` (`id`) ON DELETE CASCADE
);

CREATE TABLE `investment_assets` (
  `id` int NOT NULL AUTO_INCREMENT,
  `projectId` int NOT NULL,
  `name` varchar(120) NOT NULL,
  `category` varchar(80) DEFAULT NULL,
  `purchaseDate` date NOT NULL,
  `purchaseValue` decimal(14,2) NOT NULL,
  `currentValue` decimal(14,2) NOT NULL,
  `status` enum('active','disposed','written_off') NOT NULL DEFAULT 'active',
  `notes` varchar(500) DEFAULT NULL,
  `createdById` int DEFAULT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_investment_assets_project` (`projectId`),
  CONSTRAINT `FK_investment_assets_project` FOREIGN KEY (`projectId`) REFERENCES `investment_projects` (`id`) ON DELETE CASCADE
);

CREATE TABLE `investment_returns` (
  `id` int NOT NULL AUTO_INCREMENT,
  `investmentId` int NOT NULL,
  `type` enum('dividend','interest','capital_gain','other') NOT NULL,
  `amount` decimal(14,2) NOT NULL,
  `date` date NOT NULL,
  `notes` varchar(500) DEFAULT NULL,
  `createdById` int DEFAULT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_investment_returns_investment_date` (`investmentId`, `date`),
  CONSTRAINT `FK_investment_returns_investment` FOREIGN KEY (`investmentId`) REFERENCES `investments` (`id`) ON DELETE CASCADE
);

CREATE TABLE `risk_assessments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `projectId` int NOT NULL,
  `title` varchar(120) NOT NULL,
  `category` varchar(80) DEFAULT NULL,
  `likelihood` tinyint unsigned NOT NULL,
  `impact` tinyint unsigned NOT NULL,
  `mitigation` varchar(1000) DEFAULT NULL,
  `status` enum('open','mitigating','accepted','closed') NOT NULL DEFAULT 'open',
  `reviewDate` date DEFAULT NULL,
  `createdById` int DEFAULT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_risk_assessments_project_status` (`projectId`, `status`),
  CONSTRAINT `FK_risk_assessments_project` FOREIGN KEY (`projectId`) REFERENCES `investment_projects` (`id`) ON DELETE CASCADE
);

CREATE TABLE `reports` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(120) NOT NULL,
  `reportType` varchar(40) NOT NULL,
  `periodStart` date DEFAULT NULL,
  `periodEnd` date DEFAULT NULL,
  `data` json NOT NULL,
  `createdById` int DEFAULT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_reports_createdAt` (`createdAt`)
);
