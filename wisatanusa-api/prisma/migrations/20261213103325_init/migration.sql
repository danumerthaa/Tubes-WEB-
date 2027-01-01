-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "StatusPesan" AS ENUM ('BARU', 'DIBACA', 'DIBALAS');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "minatWisata" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Destinasi" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "kategori" TEXT NOT NULL,
    "suasana" TEXT NOT NULL,
    "lokasi" TEXT NOT NULL DEFAULT 'Kabupaten XYZ',
    "deskripsi" TEXT NOT NULL,
    "jamBuka" TEXT NOT NULL,
    "tiket" INTEGER NOT NULL,
    "fasilitas" TEXT[],
    "durasi" INTEGER NOT NULL DEFAULT 1,
    "gambar" TEXT NOT NULL,
    "alt" TEXT NOT NULL,
    "unggulan" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Destinasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RekomendasiLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "jenis" TEXT[],
    "suasana" TEXT NOT NULL,
    "anggaran" INTEGER NOT NULL,
    "durasi" INTEGER NOT NULL,
    "catatan" TEXT,
    "hasilJson" JSONB NOT NULL,
    "aiRingkasan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RekomendasiLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PesanKontak" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "pesan" TEXT NOT NULL,
    "status" "StatusPesan" NOT NULL DEFAULT 'BARU',
    "aiKategori" TEXT,
    "aiDraftBalasan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PesanKontak_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ulasan" (
    "id" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "komentar" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "destinasiId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ulasan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Itinerary" (
    "id" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "durasiHari" INTEGER NOT NULL,
    "totalAnggaran" INTEGER NOT NULL,
    "destinasiIds" TEXT[],
    "jadwalJson" JSONB,
    "aiRencana" TEXT,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Itinerary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Destinasi_kategori_idx" ON "Destinasi"("kategori");

-- CreateIndex
CREATE INDEX "Destinasi_suasana_idx" ON "Destinasi"("suasana");

-- CreateIndex
CREATE INDEX "RekomendasiLog_userId_idx" ON "RekomendasiLog"("userId");

-- CreateIndex
CREATE INDEX "Ulasan_destinasiId_idx" ON "Ulasan"("destinasiId");

-- CreateIndex
CREATE INDEX "Ulasan_userId_idx" ON "Ulasan"("userId");

-- CreateIndex
CREATE INDEX "Itinerary_userId_idx" ON "Itinerary"("userId");

-- AddForeignKey
ALTER TABLE "RekomendasiLog" ADD CONSTRAINT "RekomendasiLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ulasan" ADD CONSTRAINT "Ulasan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ulasan" ADD CONSTRAINT "Ulasan_destinasiId_fkey" FOREIGN KEY ("destinasiId") REFERENCES "Destinasi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Itinerary" ADD CONSTRAINT "Itinerary_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
