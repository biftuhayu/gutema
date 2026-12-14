ALTER TABLE `dns_address_records`
  ADD COLUMN `status` varchar(24) NOT NULL DEFAULT 'active' AFTER `provider`;
