import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash('Admin123!', 10);
  const userPassword = await bcrypt.hash('User123!', 10);

  await prisma.user.upsert({
    where: { email: 'admin@wisatanusa.local' },
    update: {},
    create: {
      nama: 'Admin Diskominfo',
      email: 'admin@wisatanusa.local',
      passwordHash: adminPassword,
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@wisatanusa.local' },
    update: {},
    create: {
      nama: 'Pengunjung Demo',
      email: 'user@wisatanusa.local',
      passwordHash: userPassword,
      role: Role.USER,
    },
  });

  const destinasiList = [
    {
      id: 'pantai-biru',
      nama: 'Pantai Biru',
      kategori: 'pantai',
      suasana: 'tenang',
      lokasi: 'Kecamatan Pesisir, Kabupaten XYZ',
      deskripsi:
        'Pantai berpasir putih dengan ombak tenang, cocok untuk keluarga dan penikmat matahari terbenam.',
      jamBuka: '06.00 - 18.00',
      tiket: 10000,
      fasilitas: ['Parkir', 'Toilet umum', 'Warung makan'],
      durasi: 1,
      gambar: 'img/pantai-biru.jpg',
      alt: 'Hamparan pasir putih Pantai Biru',
      unggulan: true,
    },
    {
      id: 'air-terjun-sejuk',
      nama: 'Air Terjun Sejuk',
      kategori: 'alam',
      suasana: 'tenang',
      lokasi: 'Kecamatan Pegunungan, Kabupaten XYZ',
      deskripsi:
        'Air terjun bertingkat di tengah hutan dengan jalur trekking ringan.',
      jamBuka: '07.00 - 17.00',
      tiket: 15000,
      fasilitas: ['Parkir', 'Mushola', 'Pemandu lokal'],
      durasi: 1,
      gambar: 'img/air-terjun-sejuk.jpg',
      alt: 'Air terjun bertingkat di tengah hutan',
      unggulan: true,
    },
    {
      id: 'desa-lestari',
      nama: 'Desa Wisata Lestari',
      kategori: 'budaya',
      suasana: 'ramai',
      lokasi: 'Kecamatan Tengah, Kabupaten XYZ',
      deskripsi: 'Desa dengan rumah adat, kuliner lokal, dan kelas kerajinan.',
      jamBuka: '08.00 - 16.00',
      tiket: 20000,
      fasilitas: ['Homestay', 'Kelas kerajinan', 'Kuliner lokal'],
      durasi: 2,
      gambar: 'img/desa-lestari.jpg',
      alt: 'Rumah adat di Desa Wisata Lestari',
      unggulan: true,
    },
    {
      id: 'kampung-kuliner-nusa',
      nama: 'Kampung Kuliner Nusa',
      kategori: 'kuliner',
      suasana: 'ramai',
      lokasi: 'Pusat Kota, Kabupaten XYZ',
      deskripsi:
        'Sentra kuliner khas daerah dengan olahan laut segar dan jajanan tradisional malam hari.',
      jamBuka: '15.00 - 22.00',
      tiket: 5000,
      fasilitas: ['Area makan terbuka', 'Parkir luas', 'Mushola'],
      durasi: 1,
      gambar: 'img/desa-lestari.jpg',
      alt: 'Suasana sentra kuliner daerah Kampung Kuliner Nusa',
      unggulan: false,
    },
  ];

  for (const d of destinasiList) {
    await prisma.destinasi.upsert({
      where: { id: d.id },
      update: d,
      create: d,
    });
  }

  console.log('Seed berhasil dijalankan!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });