-- CreateTable
CREATE TABLE "DriveFolder" (
    "id" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "parent_id" TEXT,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DriveFolder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserLimit" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "max_storage_bytes" INTEGER,
    "max_files" INTEGER,
    "max_folders" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserLimit_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "DriveFile" ADD COLUMN     "folder_id" TEXT;

-- CreateIndex
CREATE INDEX "DriveFolder_owner_id_parent_id_created_at_idx" ON "DriveFolder"("owner_id", "parent_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "UserLimit_user_id_key" ON "UserLimit"("user_id");

-- CreateIndex
CREATE INDEX "DriveFile_owner_id_folder_id_created_at_idx" ON "DriveFile"("owner_id", "folder_id", "created_at");

-- AddForeignKey
ALTER TABLE "DriveFolder" ADD CONSTRAINT "DriveFolder_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriveFolder" ADD CONSTRAINT "DriveFolder_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "DriveFolder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriveFile" ADD CONSTRAINT "DriveFile_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "DriveFolder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserLimit" ADD CONSTRAINT "UserLimit_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
