ALTER TABLE `security_settings`
  ADD COLUMN `passwordHistoryCount` int NOT NULL DEFAULT 5,
  ADD COLUMN `passwordRequiresUppercase` tinyint(1) NOT NULL DEFAULT 1,
  ADD COLUMN `passwordRequiresLowercase` tinyint(1) NOT NULL DEFAULT 1,
  ADD COLUMN `passwordRequiresNumber` tinyint(1) NOT NULL DEFAULT 1,
  ADD COLUMN `passwordRequiresSymbol` tinyint(1) NOT NULL DEFAULT 1,
  ADD COLUMN `signInRateLimitAttempts` int NOT NULL DEFAULT 20,
  ADD COLUMN `signInRateLimitWindowMinutes` int NOT NULL DEFAULT 15,
  ADD COLUMN `requireMfaForAdmins` tinyint(1) NOT NULL DEFAULT 0;

ALTER TABLE `users`
  ADD COLUMN `mfaEnabled` tinyint(1) NOT NULL DEFAULT 0,
  ADD COLUMN `mfaSecretCiphertext` varchar(512) DEFAULT NULL,
  ADD COLUMN `mfaPendingSecretCiphertext` varchar(512) DEFAULT NULL,
  ADD COLUMN `mfaRecoveryCodeHashes` text DEFAULT NULL,
  ADD COLUMN `mfaLastUsedStep` int DEFAULT NULL;

CREATE TABLE `password_history` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `passwordHash` varchar(255) NOT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_password_history_user_created` (`userId`, `createdAt`)
);

CREATE TABLE `security_audit_events` (
  `id` int NOT NULL AUTO_INCREMENT,
  `actorUserId` int DEFAULT NULL,
  `targetUserId` int DEFAULT NULL,
  `eventType` varchar(80) NOT NULL,
  `ipHash` char(64) DEFAULT NULL,
  `details` varchar(255) DEFAULT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_security_audit_events_created` (`createdAt`),
  KEY `IDX_security_audit_events_target` (`targetUserId`, `createdAt`)
);

CREATE TABLE `login_rate_limits` (
  `ipHash` char(64) NOT NULL,
  `windowStartedAt` datetime NOT NULL,
  `attempts` int NOT NULL DEFAULT 0,
  PRIMARY KEY (`ipHash`),
  KEY `IDX_login_rate_limits_window` (`windowStartedAt`)
);

CREATE TABLE `auth_challenges` (
  `id` varchar(36) NOT NULL,
  `userId` int NOT NULL,
  `purpose` varchar(16) NOT NULL,
  `expiresAt` datetime NOT NULL,
  `consumedAt` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `IDX_auth_challenges_expiry` (`expiresAt`)
);
