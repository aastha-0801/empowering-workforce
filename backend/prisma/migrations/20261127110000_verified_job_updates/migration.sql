
ALTER TABLE `Job`
  ADD COLUMN `description` TEXT NULL,
  ADD COLUMN `experienceRequirements` VARCHAR(500) NULL,
  ADD COLUMN `sourceUrl` VARCHAR(2048) NULL,
  ADD COLUMN `dateCollected` DATETIME(3) NULL,
  ADD COLUMN `sourceRestrictions` TEXT NULL;

ALTER TABLE `JobSkill`
  ADD COLUMN `requirementType` VARCHAR(30) NOT NULL DEFAULT 'required';

ALTER TABLE `JobSkill`
  ADD COLUMN `alternativeGroup` VARCHAR(50) NULL;
