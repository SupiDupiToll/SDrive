CREATE TABLE "TransferPackage" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "password_salt" TEXT,
    "password_hash" TEXT,
    "sender_name" TEXT,
    "sender_email" TEXT,
    "message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TransferPackage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TransferFile" (
    "id" TEXT NOT NULL,
    "transfer_package_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "deletion_token" TEXT,
    "download_link" TEXT,
    "size" INTEGER NOT NULL,
    "mime_type" TEXT,
    "encryption_key" TEXT NOT NULL,
    "iv" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TransferFile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TransferPackage_token_key" ON "TransferPackage"("token");
CREATE INDEX "TransferPackage_token_expires_at_idx" ON "TransferPackage"("token", "expires_at");
CREATE INDEX "TransferPackage_expires_at_idx" ON "TransferPackage"("expires_at");

CREATE INDEX "TransferFile_transfer_package_id_created_at_idx" ON "TransferFile"("transfer_package_id", "created_at");

ALTER TABLE "TransferFile" ADD CONSTRAINT "TransferFile_transfer_package_id_fkey" FOREIGN KEY ("transfer_package_id") REFERENCES "TransferPackage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
