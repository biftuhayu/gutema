ALTER TABLE `security_settings`
  ADD COLUMN `permanentLockoutLimit` int NOT NULL DEFAULT 5;

ALTER TABLE `users`
  ADD COLUMN `permanentlyLocked` tinyint(1) NOT NULL DEFAULT 0;
