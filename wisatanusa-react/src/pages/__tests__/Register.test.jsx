import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from '../Login';
import Register from '../Register';

describe('Halaman Register', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
    localStorage.clear();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  const renderRegister = () =>
    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </MemoryRouter>,
    );

  it('menampilkan pesan validasi jika password kurang dari 6 karakter', async () => {
    renderRegister();

    fireEvent.change(screen.getByLabelText(/Nama Lengkap/i), {
      target: { value: 'Budi Santoso' },
    });
    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'budi@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: '123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Daftar/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Password minimal 6 karakter.',
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('mengirim data registrasi dan mengarahkan ke halaman login saat berhasil', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'user-1',
        nama: 'Budi Santoso',
        email: 'budi@example.com',
        role: 'USER',
      }),
    });

    renderRegister();

    fireEvent.change(screen.getByLabelText(/Nama Lengkap/i), {
      target: { value: 'Budi Santoso' },
    });
    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'budi@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'rahasia123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Daftar/i }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/auth/register',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            nama: 'Budi Santoso',
            email: 'budi@example.com',
            password: 'rahasia123',
          }),
        }),
      );
    });

    expect(
      await screen.findByText(/Registrasi berhasil! Silakan masuk dengan akunmu\./i),
    ).toBeInTheDocument();
  });

  it('menampilkan pesan error dari backend jika email sudah terdaftar', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ message: 'Email sudah terdaftar' }),
    });

    renderRegister();

    fireEvent.change(screen.getByLabelText(/Nama Lengkap/i), {
      target: { value: 'Budi Santoso' },
    });
    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'budi@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'rahasia123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Daftar/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email sudah terdaftar',
    );
  });
});
