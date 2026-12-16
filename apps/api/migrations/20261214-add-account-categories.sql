ALTER TABLE `dns_address_records`
  ADD COLUMN `category` varchar(16) NOT NULL DEFAULT 'dns' AFTER `id`,
  ADD COLUMN `platform` varchar(80) DEFAULT NULL AFTER `provider`,
  ADD COLUMN `username` varchar(120) DEFAULT NULL AFTER `platform`,
  ADD COLUMN `profileUrl` varchar(500) DEFAULT NULL AFTER `username`,
  ADD COLUMN `domain` varchar(253) DEFAULT NULL AFTER `profileUrl`,
  ADD COLUMN `registrar` varchar(120) DEFAULT NULL AFTER `domain`,
  ADD COLUMN `hostingProvider` varchar(120) DEFAULT NULL AFTER `registrar`,
  ADD COLUMN `adminUrl` varchar(500) DEFAULT NULL AFTER `hostingProvider`,
  ADD COLUMN `expiryDate` date DEFAULT NULL AFTER `adminUrl`,
  ADD KEY `IDX_dns_address_records_category` (`category`);
