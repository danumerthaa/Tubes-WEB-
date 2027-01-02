import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from '../Login';

describe('Halaman Login', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
    localStorage.clear();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  const renderLogin = () =>
    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/profil" element={<p>Halaman Profil Tujuan</p>} />
        </Routes>
      </MemoryRouter>,
    );

  it('menampilkan pesan validasi jika form login kosong', async () => {
    renderLogin();

    fireEvent.click(screen.getByRole('button', { name: /Masuk/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Masukkan alamat email yang valid.',
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('menyimpan JWT token dan mengarahkan ke profil saat login berhasil', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: 'jwt-token-xyz' }),
    });

    renderLogin();

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'budi@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'rahasia123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Masuk/i }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/auth/login',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            email: 'budi@example.com',
            password: 'rahasia123',
          }),
        }),
      );
    });

    expect(localStorage.getItem('wisatanusa_token')).toBe('jwt-token-xyz');
    expect(await screen.findByText('Halaman Profil Tujuan')).toBeInTheDocument();
  });

  it('menampilkan error jika kredensial salah', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Email atau password salah' }),
    });

    renderLogin();

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'budi@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'salah123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Masuk/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email atau password salah',
    );
    expect(localStorage.getItem('wisatanusa_token')).toBeNull();
  });
});
