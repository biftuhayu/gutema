CREATE TABLE `edir_names` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_edir_names_name` (`name`)
);

INSERT IGNORE INTO `edir_names` (`name`)
SELECT DISTINCT TRIM(`name`)
FROM `other_savings`
WHERE TRIM(`name`) <> '';
