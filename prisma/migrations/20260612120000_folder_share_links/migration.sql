CREATE TABLE "FolderShareLink" (
    "id" TEXT NOT NULL,
    "folder_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "created_by_id" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FolderShareLink_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "FolderShareLink_token_key" ON "FolderShareLink"("token");
CREATE INDEX "FolderShareLink_folder_id_revoked_at_idx" ON "FolderShareLink"("folder_id", "revoked_at");
CREATE INDEX "FolderShareLink_token_revoked_at_idx" ON "FolderShareLink"("token", "revoked_at");

ALTER TABLE "FolderShareLink" ADD CONSTRAINT "FolderShareLink_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "DriveFolder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FolderShareLink" ADD CONSTRAINT "FolderShareLink_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
