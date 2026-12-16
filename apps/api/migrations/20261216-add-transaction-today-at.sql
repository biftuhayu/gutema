ALTER TABLE `transactions`
  ADD COLUMN `todayAt` varchar(160) DEFAULT NULL AFTER `date`;
