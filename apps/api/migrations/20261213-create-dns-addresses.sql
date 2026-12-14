CREATE TABLE `dns_address_records` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `provider` varchar(120) DEFAULT NULL,
  `links` text DEFAULT NULL,
  `purpose` text DEFAULT NULL,
  `dnsDetails` text DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `secretCiphertext` text DEFAULT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_dns_address_records_name` (`name`)
);
