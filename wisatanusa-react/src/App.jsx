import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, NavLink, useNavigate } from 'react-router-dom';
import Beranda from './pages/Beranda';
import Destinasi from './pages/Destinasi';
import DetailDestinasi from './pages/DetailDestinasi';
import Rekomendasi from './pages/Rekomendasi';
import Tentang from './pages/Tentang';
import Kontak from './pages/Kontak';
import Itinerary from './pages/Itinerary';
import Login from './pages/Login';
import Register from './pages/Register';
import Profil from './pages/Profil';
import { getToken, removeToken } from './utils/auth';
import './index.css';

function Layout({ children }) {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(() => Boolean(getToken()));

  useEffect(() => {
    const syncAuth = () => setIsLoggedIn(Boolean(getToken()));
    window.addEventListener('auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const handleLogout = () => {
    removeToken();
    navigate('/login');
  };

  return (
    <>
      <header className="sticky-top bg-white border-bottom">
        <nav className="navbar navbar-expand-lg container">
          <Link className="navbar-brand fw-bold text-primary" to="/">
            XYZ WisataNusa AI
          </Link>

          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#menu"
          >
            <span className="navbar-toggler-icon"></span>
          </button>

          <div className="collapse navbar-collapse" id="menu">
            <ul className="navbar-nav ms-auto gap-lg-1">
              <li className="nav-item">
                <NavLink className="nav-link px-3" to="/">
                  Beranda
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink className="nav-link px-3" to="/destinasi">
                  Destinasi
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink className="nav-link px-3" to="/rekomendasi">
                  Rekomendasi AI
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink className="nav-link px-3" to="/itinerary">
                  Rencana Perjalanan
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink className="nav-link px-3" to="/tentang">
                  Tentang
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink className="nav-link px-3" to="/kontak">
                  Kontak
                </NavLink>
              </li>
            <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-1">
              <li className="nav-item"><NavLink className="nav-link px-3" to="/">Beranda</NavLink></li>
              <li className="nav-item"><NavLink className="nav-link px-3" to="/destinasi">Destinasi</NavLink></li>
              <li className="nav-item"><NavLink className="nav-link px-3" to="/rekomendasi">Rekomendasi AI</NavLink></li>
              <li className="nav-item"><NavLink className="nav-link px-3" to="/tentang">Tentang</NavLink></li>
              <li className="nav-item"><NavLink className="nav-link px-3" to="/kontak">Kontak</NavLink></li>
              {isLoggedIn ? (
                <>
                  <li className="nav-item"><NavLink className="nav-link px-3" to="/profil">Profil</NavLink></li>
                  <li className="nav-item ms-lg-2">
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm rounded-pill px-3"
                      onClick={handleLogout}
                    >
                      Keluar
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li className="nav-item"><NavLink className="nav-link px-3" to="/login">Masuk</NavLink></li>
                  <li className="nav-item ms-lg-2">
                    <NavLink className="btn btn-primary btn-sm rounded-pill px-3 text-white" to="/register">
                      Daftar
                    </NavLink>
                  </li>
                </>
              )}
            </ul>
          </div>
        </nav>
      </header>

      {children}

      <footer className="tw-bg-ink tw-text-indigo-100 py-3 mt-auto">
        <div className="container small">
          &copy; 2026 Kelompok 7 - XYZ WisataNusa AI. Sponsor: Diskominfo Kabupaten XYZ.
        </div>
      </footer>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Beranda />} />
          <Route path="/destinasi" element={<Destinasi />} />
          <Route path="/detail" element={<DetailDestinasi />} />
          <Route path="/rekomendasi" element={<Rekomendasi />} />
          <Route path="/itinerary" element={<Itinerary />} />
          <Route path="/tentang" element={<Tentang />} />
          <Route path="/kontak" element={<Kontak />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profil" element={<Profil />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
