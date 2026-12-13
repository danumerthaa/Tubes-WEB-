import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import Rekomendasi from './Rekomendasi';

describe('Halaman Rekomendasi AI & Riwayat', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    window.scrollTo = jest.fn();
  });

  it('memuat riwayat saat pertama kali dibuka dan mengirim preferensi ke API', async () => {
    const mockFetch = jest
      .fn()
      // 1. GET /api/rekomendasi/riwayat awal
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: [
            {
              id: 'log-awal',
              jenis: ['alam'],
              suasana: 'tenang',
              anggaran: 50000,
              durasi: 1,
              catatan: 'Dekat pusat kota',
              hasilJson: [],
              aiRingkasan: 'Ringkasan riwayat awal.',
            },
          ],
        }),
      })
      // 2. POST /api/rekomendasi saat form disubmit
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'log-baru',
            aiRingkasan: 'Pantai Biru paling cocok untuk liburan tenangmu.',
            fallback: false,
            provider: 'groq',
            rekomendasi: [
              {
                id: 'pantai-biru',
                nama: 'Pantai Biru',
                skor: 100,
                alasanPersonal: 'Cocok dengan minat pantai dan suasana tenang.',
              },
            ],
          },
        }),
      })
      // 3. GET /api/rekomendasi/riwayat setelah submit berhasil
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: [
            {
              id: 'log-baru',
              jenis: ['pantai'],
              suasana: 'tenang',
              anggaran: 100000,
              durasi: 1,
              catatan: 'Ingin sunset',
              hasilJson: [],
              aiRingkasan: 'Pantai Biru paling cocok untuk liburan tenangmu.',
            },
          ],
        }),
      });

    globalThis.fetch = mockFetch;

    render(
      <MemoryRouter>
        <Rekomendasi />
      </MemoryRouter>,
    );

    // Pastikan riwayat awal tampil
    expect(
      await screen.findByText('Ringkasan riwayat awal.'),
    ).toBeInTheDocument();

    // Centang jenis wisata Pantai dan isi catatan
    fireEvent.click(screen.getByLabelText('Pantai'));
    fireEvent.change(screen.getByLabelText('Catatan tambahan'), {
      target: { value: 'Ingin sunset' },
    });

    // Submit form
    fireEvent.click(
      screen.getByRole('button', { name: /lihat rekomendasi/i }),
    );

    // Pastikan hasil rekomendasi dan link /detail?id=... muncul
    const linkDetail = await screen.findByRole('link', {
      name: /lihat detail pantai biru/i,
    });
    expect(linkDetail).toHaveAttribute('href', '/detail?id=pantai-biru');
    expect(
      screen.getByText('Cocok dengan minat pantai dan suasana tenang.'),
    ).toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });

  it('menghapus entri riwayat ketika tombol Hapus diklik', async () => {
    globalThis.fetch = jest
      .fn()
      // 1. GET riwayat awal
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: [
            {
              id: 'log-hapus-1',
              jenis: ['budaya'],
              suasana: 'ramai',
              anggaran: 75000,
              durasi: 2,
              catatan: null,
              hasilJson: [],
              aiRingkasan: 'Riwayat yang akan dihapus.',
            },
          ],
        }),
      })
      // 2. DELETE /api/rekomendasi/log-hapus-1
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          message: 'Riwayat rekomendasi berhasil dihapus.',
        }),
      });

    render(
      <MemoryRouter>
        <Rekomendasi />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText('Riwayat yang akan dihapus.'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Hapus' }));

    await waitFor(() => {
      expect(
        screen.queryByText('Riwayat yang akan dihapus.'),
      ).not.toBeInTheDocument();
    });
  });
});