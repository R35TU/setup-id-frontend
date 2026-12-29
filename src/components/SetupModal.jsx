import { useState, useEffect } from 'react';
import { API_ROOT } from '../config/api';

const API_AI_PARSE = `${API_ROOT}/ai/parse-setup`;

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_WIDTH = 1200;

const compressImageFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia di peramban ini.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => reject(new Error('Berkas gambar tidak dapat dibaca.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });

export default function SetupModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  token,
  user,
  onUnauthorized,
}) {
  const [formData, setFormData] = useState({
    title: '',
    owner: '',
    category: 'Programmer',
    estimatedBudget: 15000000,
    isCompleted: true,
    description: '',
    machine: '',
    monitor: '',
    keyboard: '',
    mouse: '',
    desk: '',
    other: '',
    imageUrl: '',
  });
  const [imageError, setImageError] = useState('');
  const [imageLoading, setImageLoading] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiInfo, setAiInfo] = useState('');

  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title || '',
        owner: initialData.owner || '',
        category: initialData.category || 'Programmer',
        estimatedBudget: initialData.estimatedBudget || 15000000,
        isCompleted: initialData.isCompleted ?? true,
        description: initialData.description || '',
        machine: initialData.machine || '',
        monitor: initialData.monitor || '',
        keyboard: initialData.keyboard || '',
        mouse: initialData.mouse || '',
        desk: initialData.desk || '',
        other: initialData.other || '',
        imageUrl: initialData.imageUrl || '',
      });
    } else {
      setFormData({
        title: '',
        owner: user?.name || '',
        category: 'Programmer',
        estimatedBudget: 12000000,
        isCompleted: true,
        description: '',
        machine: '',
        monitor: '',
        keyboard: '',
        mouse: '',
        desk: '',
        other: '',
        imageUrl: '',
      });
    }
    setImageError('');
    setImageLoading(false);
    setAiPrompt('');
    setAiError('');
    setAiInfo('');
    setAiLoading(false);
  }, [initialData, isOpen, user]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === 'imageUrl') {
      setImageError('');
    }
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleFileChange = async (e) => {
    setImageError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setImageError('Format foto harus JPG, PNG, atau WebP.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setImageError('Ukuran berkas foto maksimal 5 MB.');
      e.target.value = '';
      return;
    }

    setImageLoading(true);
    try {
      const compressed = await compressImageFile(file);
      if (compressed.length > 1500000) {
        setImageError('Hasil kompresi foto masih terlalu besar. Pilih foto lain.');
      } else {
        setFormData((prev) => ({
          ...prev,
          imageUrl: compressed,
        }));
      }
    } catch (err) {
      setImageError(err.message || 'Gagal memproses foto.');
    }
    setImageLoading(false);
    e.target.value = '';
  };

  const handleGenerateDraft = async () => {
    setAiError('');
    setAiInfo('');

    const trimmed = aiPrompt.trim();
    if (trimmed.length < 10) {
      setAiError('Tuliskan deskripsi minimal 10 karakter.');
      return;
    }

    setAiLoading(true);
    try {
      const res = await fetch(API_AI_PARSE, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ prompt: trimmed }),
      });

      if (res.status === 401) {
        setAiLoading(false);
        onClose();
        if (onUnauthorized) onUnauthorized();
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        const msg = Array.isArray(data?.message)
          ? data.message.join(', ')
          : data?.message || 'Gagal membuat draf dari layanan AI.';
        setAiError(msg);
        setAiLoading(false);
        return;
      }

      if (data?.draft) {
        setFormData((prev) => ({
          ...prev,
          title: data.draft.title,
          owner: prev.owner || user?.name || '',
          category: data.draft.category,
          estimatedBudget: data.draft.estimatedBudget,
          isCompleted: data.draft.isCompleted,
          description: data.draft.description,
          machine: data.draft.machine,
          monitor: data.draft.monitor,
          keyboard: data.draft.keyboard,
          mouse: data.draft.mouse,
          desk: data.draft.desk,
          other: data.draft.other,
        }));

        const baseInfo =
          'Draf dari AI sudah diisikan ke form. Periksa atau ubah isian terlebih dahulu, lalu tekan + Terbitkan Setup untuk menyimpan ke database.';
        setAiInfo(
          data.normalizedWithFallback
            ? `${baseInfo} Beberapa field diisi nilai bawaan karena data belum lengkap atau tidak sesuai format.`
            : baseInfo,
        );
      }
    } catch {
      setAiError('Tidak dapat terhubung ke server backend.');
    }
    setAiLoading(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title || !formData.owner) {
      alert('Nama setup dan nama pemilik wajib diisi!');
      return;
    }
    onSubmit({
      ...formData,
      estimatedBudget: Number(formData.estimatedBudget),
      imageUrl: formData.imageUrl.trim(),
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '26px' }}>
            {initialData ? 'Edit Setup Meja' : 'Pamerin Setup Meja Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#FF5FA2',
              color: '#0E0B16',
              border: '2px solid #F4F1FF',
              borderRadius: '8px',
              fontWeight: 800,
              padding: '6px 12px',
              cursor: 'pointer',
            }}
          >
            Tutup
          </button>
        </div>

        {!initialData && (
          <div
            style={{
              background: '#0E0B16',
              border: '2px solid #8B6CFF',
              borderRadius: '12px',
              padding: '14px',
              marginBottom: '18px',
            }}
          >
            <label
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 800,
                color: '#C6FF3D',
                marginBottom: '8px',
              }}
            >
              Bantu Isi Draf dengan AI (Teks Bebas)
            </label>
            <textarea
              className="form-input"
              rows="3"
              style={{ height: 'auto', paddingTop: '10px', marginBottom: '10px' }}
              placeholder="Contoh: Setup minimalis untuk ngoding pakai MacBook Air M2, monitor LG 27 inch, keyboard Keychron K2, mouse MX Master 3S, meja kayu solid 140cm, budget 18 juta sudah selesai."
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-sm"
              disabled={aiLoading}
              onClick={handleGenerateDraft}
              style={{ background: '#3DE0FF', width: '100%' }}
            >
              {aiLoading ? 'Memproses Draf AI...' : 'Buat Draf dengan AI'}
            </button>

            {aiInfo && (
              <div
                style={{
                  marginTop: '10px',
                  background: 'rgba(198, 255, 61, 0.12)',
                  border: '1px solid #C6FF3D',
                  color: '#C6FF3D',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  lineHeight: 1.4,
                }}
              >
                {aiInfo}
              </div>
            )}

            {aiError && (
              <div
                style={{
                  marginTop: '10px',
                  background: 'rgba(255, 95, 162, 0.12)',
                  border: '1px solid #FF5FA2',
                  color: '#FF5FA2',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  lineHeight: 1.4,
                }}
              >
                {aiError}
              </div>
            )}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
        >
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 700,
                marginBottom: '6px',
              }}
            >
              Nama / Judul Setup *
            </label>
            <input
              type="text"
              name="title"
              className="form-input"
              placeholder="Cth: Cozy Dual-Screen Battlestation"
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 700,
                marginBottom: '6px',
              }}
            >
              Foto Setup (Upload File atau Link URL)
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="form-input"
                style={{ paddingTop: '10px', fontSize: '13px' }}
              />
              <input
                type="text"
                name="imageUrl"
                className="form-input"
                placeholder="Atau tempel link foto https://..."
                value={formData.imageUrl.startsWith('data:image/') ? '' : formData.imageUrl}
                onChange={handleChange}
              />
              {imageLoading && (
                <span className="mu" style={{ fontSize: '12px' }}>
                  Mengompres foto...
                </span>
              )}
              {imageError && (
                <div
                  style={{
                    background: 'rgba(255, 95, 162, 0.12)',
                    border: '1px solid #FF5FA2',
                    color: '#FF5FA2',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                >
                  {imageError}
                </div>
              )}
              {formData.imageUrl && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <img
                    src={formData.imageUrl}
                    alt="Preview setup"
                    style={{
                      width: '100%',
                      maxHeight: '180px',
                      objectFit: 'cover',
                      borderRadius: '10px',
                      border: '1px solid #3A3354',
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setFormData((prev) => ({ ...prev, imageUrl: '' }))}
                    style={{
                      background: '#3A3354',
                      color: '#F4F1FF',
                      alignSelf: 'flex-start',
                    }}
                  >
                    Hapus Foto
                  </button>
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 700,
                  marginBottom: '6px',
                }}
              >
                Pemilik Setup *
              </label>
              <input
                type="text"
                name="owner"
                className="form-input"
                placeholder="Cth: Restu Aditya"
                value={formData.owner}
                onChange={handleChange}
                required
              />
            </div>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 700,
                  marginBottom: '6px',
                }}
              >
                Kategori
              </label>
              <select
                name="category"
                className="form-input"
                value={formData.category}
                onChange={handleChange}
              >
                <option value="Programmer">Programmer</option>
                <option value="Gaming">Gaming</option>
                <option value="Cozy">Cozy</option>
                <option value="Minimalist">Minimalist</option>
                <option value="Student">Student</option>
                <option value="Streaming">Streaming</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 700,
                  marginBottom: '6px',
                }}
              >
                Estimasi Budget (Rp)
              </label>
              <input
                type="number"
                name="estimatedBudget"
                className="form-input"
                placeholder="Cth: 15000000"
                value={formData.estimatedBudget}
                onChange={handleChange}
              />
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                paddingTop: '24px',
              }}
            >
              <input
                type="checkbox"
                id="isCompleted"
                name="isCompleted"
                checked={formData.isCompleted}
                onChange={handleChange}
                style={{
                  width: '20px',
                  height: '20px',
                  accentColor: '#C6FF3D',
                  cursor: 'pointer',
                }}
              />
              <label
                htmlFor="isCompleted"
                style={{ fontSize: '14px', fontWeight: 700, cursor: 'pointer' }}
              >
                Setup Sudah Selesai (Bukan WIP)
              </label>
            </div>
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 700,
                marginBottom: '6px',
              }}
            >
              Deskripsi Singkat / Filosofi Setup
            </label>
            <textarea
              name="description"
              className="form-input"
              rows="3"
              style={{ height: 'auto', paddingTop: '10px' }}
              placeholder="Ceritakan konsep setup, tema warna, atau alasan pemilihan barang..."
              value={formData.description}
              onChange={handleChange}
            />
          </div>

          <h3 style={{ margin: '10px 0 0', fontSize: '18px', color: '#C6FF3D' }}>
            Rincian Gear / Perlengkapan
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 600,
                  marginBottom: '4px',
                }}
              >
                PC / Laptop Utama
              </label>
              <input
                type="text"
                name="machine"
                className="form-input"
                placeholder="Cth: MacBook Air M2 / PC RTX 4070"
                value={formData.machine}
                onChange={handleChange}
              />
            </div>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 600,
                  marginBottom: '4px',
                }}
              >
                Monitor
              </label>
              <input
                type="text"
                name="monitor"
                className="form-input"
                placeholder="Cth: LG 27 Inch QHD 165Hz"
                value={formData.monitor}
                onChange={handleChange}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 600,
                  marginBottom: '4px',
                }}
              >
                Keyboard
              </label>
              <input
                type="text"
                name="keyboard"
                className="form-input"
                placeholder="Cth: Keychron K2 Mechanical"
                value={formData.keyboard}
                onChange={handleChange}
              />
            </div>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 600,
                  marginBottom: '4px',
                }}
              >
                Mouse
              </label>
              <input
                type="text"
                name="mouse"
                className="form-input"
                placeholder="Cth: Ignix F5 Pro / Logitech MX Master"
                value={formData.mouse}
                onChange={handleChange}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 600,
                  marginBottom: '4px',
                }}
              >
                Meja Kerja (Desk)
              </label>
              <input
                type="text"
                name="desk"
                className="form-input"
                placeholder="Cth: Meja Kayu Solid 140x60"
                value={formData.desk}
                onChange={handleChange}
              />
            </div>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 600,
                  marginBottom: '4px',
                }}
              >
                Aksesoris Tambahan
              </label>
              <input
                type="text"
                name="other"
                className="form-input"
                placeholder="Cth: Monitor Arm Gas Spring, Desk Mat"
                value={formData.other}
                onChange={handleChange}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '14px' }}>
            <button
              type="submit"
              className="btn"
              style={{ flex: 1, background: '#C6FF3D' }}
            >
              {initialData ? 'Simpan Perubahan' : '+ Terbitkan Setup'}
            </button>
            <button
              type="button"
              className="btn"
              style={{ background: '#3A3354', color: '#F4F1FF' }}
              onClick={onClose}
            >
              Batal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
