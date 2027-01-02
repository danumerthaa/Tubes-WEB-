import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from '../Login';
import Profil from '../Profil';

describe('Halaman Profil', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
    localStorage.clear();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  const renderProfil = () =>
    render(
      <MemoryRouter initialEntries={['/profil']}>
        <Routes>
          <Route path="/profil" element={<Profil />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </MemoryRouter>,
    );

  it('mengarahkan ke halaman login jika token tidak tersedia', async () => {
    renderProfil();

    expect(
      await screen.findByRole('heading', { name: /^Masuk$/i }),
    ).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('memuat dan memperbarui profil user menggunakan Bearer token', async () => {
    localStorage.setItem('wisatanusa_token', 'jwt-token-123');
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'user-1',
          nama: 'Budi Santoso',
          email: 'budi@example.com',
          role: 'USER',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'user-1',
          nama: 'Budi Wijaya',
          email: 'budi.baru@example.com',
          role: 'USER',
        }),
      });

    renderProfil();

    expect(await screen.findByDisplayValue('Budi Santoso')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/users/me',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-token-123',
        }),
      }),
    );

    fireEvent.change(screen.getByLabelText(/Nama Lengkap/i), {
      target: { value: 'Budi Wijaya' },
    });
    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'budi.baru@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Perubahan/i }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenLastCalledWith(
        '/api/users/me',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({
            nama: 'Budi Wijaya',
            email: 'budi.baru@example.com',
          }),
        }),
      );
    });

    expect(
      await screen.findByText('Profil berhasil diperbarui.'),
    ).toBeInTheDocument();
  });

  it('menghapus akun user, menghapus token, dan mengarahkan ke login', async () => {
    localStorage.setItem('wisatanusa_token', 'jwt-token-123');
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'user-1',
          nama: 'Budi Santoso',
          email: 'budi@example.com',
          role: 'USER',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ message: 'Akun berhasil dihapus' }),
      });

    renderProfil();

    expect(await screen.findByDisplayValue('Budi Santoso')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Hapus Akun$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ya, Hapus Akun Saya/i }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenLastCalledWith(
        '/api/users/me',
        expect.objectContaining({
          method: 'DELETE',
          headers: expect.objectContaining({
            Authorization: 'Bearer jwt-token-123',
          }),
        }),
      );
    });

    expect(localStorage.getItem('wisatanusa_token')).toBeNull();
    expect(
      await screen.findByText('Akun berhasil dihapus.'),
    ).toBeInTheDocument();
  });
});
