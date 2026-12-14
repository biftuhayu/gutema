ALTER TABLE `users`
  ADD COLUMN `mustChangePassword` tinyint(1) NOT NULL DEFAULT 0;
