ALTER TABLE `tours`
  ADD COLUMN `departure` varchar(255) NOT NULL DEFAULT '' AFTER `name`;
