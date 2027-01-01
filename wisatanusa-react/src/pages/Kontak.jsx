import { useState } from 'react';

export default function Kontak() {
  const [terkirim, setTerkirim] = useState(false);
  const [validated, setValidated] = useState(false);

<<<<<<< HEAD
  const muatPesan = async () => {
    try {
      const res = await fetch(`${API}/api/kontak`);
      const json = await res.json();
      if (res.ok) setDaftar(json.data ?? []);
    } catch {
      
    }
  };

  useEffect(() => { muatPesan(); }, []);

  const handleSubmit = async (e) => {
=======
  const handleSubmit = (e) => {
>>>>>>> origin/main
    e.preventDefault();
    const form = e.currentTarget;

    if (form.checkValidity() === false) {
      e.stopPropagation();
      setTerkirim(false);
    } else {
      setTerkirim(true);
      form.reset();
      setValidated(false);
      return;
    }
    
    setValidated(true);
  };

  return (
    <main className="container flex-grow-1 py-4 py-lg-5">
      <h1 className="text-primary mb-4">Hubungi kami</h1>
      <div className="row g-4">
        <div className="col-lg-4">
          <address className="tw-bg-soft tw-rounded-lg tw-p-4">
            Diskominfo Kabupaten XYZ<br />
            Email: <a href="mailto:info@example.com">info@example.com</a>
          </address>
        </div>
        <div className="col-lg-8">
          {terkirim && <p className="alert alert-success" role="status">Terima kasih! Pesanmu sudah terkirim.</p>}
          
          <form 
            onSubmit={handleSubmit} 
            className={`bg-white border rounded p-3 p-lg-4 needs-validation ${validated ? 'was-validated' : ''}`} 
            noValidate
          >
            <div className="mb-3">
              <label htmlFor="nama" className="form-label fw-semibold">Nama</label>
              <input type="text" className="form-control" id="nama" required minLength="3" />
              <div className="invalid-feedback">Nama wajib diisi, minimal 3 huruf.</div>
            </div>
            <div className="mb-3">
              <label htmlFor="email" className="form-label fw-semibold">Email</label>
              <input type="email" className="form-control" id="email" required />
              <div className="invalid-feedback">Isi alamat email yang valid.</div>
            </div>
            <div className="mb-3">
              <label htmlFor="pesan" className="form-label fw-semibold">Pesan</label>
              <textarea className="form-control" id="pesan" rows="4" required minLength="10"></textarea>
              <div className="invalid-feedback">Pesan wajib diisi, minimal 10 karakter.</div>
            </div>
            <button type="submit" className="btn btn-primary rounded-pill px-4">Kirim pesan</button>
          </form>
        </div>
      </div>
    </main>
  );
}