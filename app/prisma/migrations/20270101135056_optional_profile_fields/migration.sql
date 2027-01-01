-- The User row is now created when the phone is verified, before onboarding
-- collects the name and date of birth.
-- AlterTable
ALTER TABLE "User" ALTER COLUMN "name" DROP NOT NULL,
ALTER COLUMN "dateOfBirth" DROP NOT NULL;
