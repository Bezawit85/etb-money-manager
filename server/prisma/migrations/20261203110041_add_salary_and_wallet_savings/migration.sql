-- AlterTable
ALTER TABLE "User" ADD COLUMN     "monthlySalary" DECIMAL(12,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Wallet" ADD COLUMN     "isSavings" BOOLEAN NOT NULL DEFAULT false;
