-- AlterTable
ALTER TABLE "Account" DROP COLUMN "expires_at",
DROP COLUMN "scopes",
DROP COLUMN "session_state",
DROP COLUMN "token_type",
DROP COLUMN "type";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "emailVerified";

-- DropTable
DROP TABLE "VerificationToken";

