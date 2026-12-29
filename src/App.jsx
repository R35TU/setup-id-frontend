import { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import SetupModal from './components/SetupModal';
import AuthModal from './components/AuthModal';
import HomePage from './pages/HomePage';
import DetailPage from './pages/DetailPage';
import { initialSetups } from './data/initialSetups';

const API_ROOT = 'http://localhost:3000';
const API_BASE = `${API_ROOT}/setups`;

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('setup_id_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export default function App() {
  const [setups, setSetups] = useState(initialSetups);
  const [view, setView] = useState('home');
  const [selectedSetupId, setSelectedSetupId] = useState(7);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [isBackendConnected, setIsBackendConnected] = useState(false);

  const [token, setToken] = useState(() => localStorage.getItem('setup_id_token') || '');
  const [user, setUser] = useState(getStoredUser);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSetup, setEditingSetup] = useState(null);

  const getAuthHeaders = () => ({
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  const handleUnauthorized = () => {
    localStorage.removeItem('setup_id_token');
    localStorage.removeItem('setup_id_user');
    setToken('');
    setUser(null);
    alert('Akses ditolak (401). Silakan masuk terlebih dahulu.');
    setIsAuthModalOpen(true);
  };

  const fetchSetupsFromBackend = async () => {
    try {
      const res = await fetch(API_BASE);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          const formatted = data.map((item, idx) => ({
            ...item,
            tagColor:
              item.category === 'Gaming'
                ? '#FF5FA2'
                : item.category === 'Cozy'
                  ? '#C6FF3D'
                  : item.category === 'Minimalist'
                    ? '#3DE0FF'
                    : item.category === 'Student'
                      ? '#FF9A3D'
                      : '#8B6CFF',
            bgColor: item.bgColor || (idx % 2 === 0 ? '#2A2140' : '#1F1B2E'),
            gridColumn: item.gridColumn || (idx === 0 || idx === 4 ? 'span 2' : 'auto'),
            gridRow: item.gridRow || (idx === 0 || idx === 2 ? 'span 2' : 'auto'),
            date: item.createdAt
              ? new Date(item.createdAt).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : '23 Nov 2026',
          }));
          setSetups(formatted);
          setIsBackendConnected(true);
        }
      }
    } catch {
      setIsBackendConnected(false);
    }
  };

  useEffect(() => {
    fetchSetupsFromBackend();
  }, []);

  const filteredSetups = setups.filter((item) => {
    const matchesCategory =
      selectedCategory === 'Semua' ||
      (selectedCategory === 'Dual Monitor'
        ? item.title.toLowerCase().includes('dual')
        : item.category.toLowerCase() === selectedCategory.toLowerCase());

    const matchesSearch =
      !searchQuery ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.owner.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.machine && item.machine.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.mouse && item.mouse.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesSearch;
  });

  const currentDetailSetup = setups.find((s) => s.id === selectedSetupId) || setups[0];
  const featuredSetup = setups.find((s) => s.id === 7) || setups[0];
  const similarSetups = setups.filter((s) => s.id !== (currentDetailSetup?.id || 0)).slice(0, 3);

  const handleGoHome = () => {
    setView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSetup = (id) => {
    setSelectedSetupId(id);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthSuccess = (accessToken, userData) => {
    localStorage.setItem('setup_id_token', accessToken);
    localStorage.setItem('setup_id_user', JSON.stringify(userData));
    setToken(accessToken);
    setUser(userData);
    setIsAuthModalOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('setup_id_token');
    localStorage.removeItem('setup_id_user');
    setToken('');
    setUser(null);
  };

  const handleCheckProfile = async () => {
    try {
      const res = await fetch(`${API_ROOT}/auth/profile`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      if (res.ok) {
        const profile = await res.json();
        alert(`Profil aktif: ${profile.name} (${profile.email})`);
      }
    } catch {
      alert('Tidak dapat terhubung ke server backend.');
    }
  };

  const handleOpenAdd = () => {
    setEditingSetup(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (setup) => {
    setEditingSetup(setup);
    setIsModalOpen(true);
  };

  const handleSaveSetup = async (formData) => {
    try {
      if (editingSetup) {
        const res = await fetch(`${API_BASE}/${editingSetup.id}`, {
          method: 'PATCH',
          headers: getAuthHeaders(),
          body: JSON.stringify(formData),
        });

        if (res.status === 401) {
          handleUnauthorized();
          return;
        }

        if (res.ok) {
          const updated = await res.json();
          setSetups((prev) =>
            prev.map((item) => (item.id === editingSetup.id ? { ...item, ...updated } : item)),
          );
          alert('Setup berhasil diperbarui!');
        } else {
          const errData = await res.json();
          alert(
            `Gagal mengubah data: ${Array.isArray(errData.message) ? errData.message.join(', ') : errData.message}`,
          );
          return;
        }
      } else {
        const res = await fetch(API_BASE, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(formData),
        });

        if (res.status === 401) {
          handleUnauthorized();
          return;
        }

        if (res.ok) {
          const created = await res.json();
          const formattedNew = {
            ...created,
            tagColor:
              formData.category === 'Gaming'
                ? '#FF5FA2'
                : formData.category === 'Cozy'
                  ? '#C6FF3D'
                  : '#3DE0FF',
            bgColor: '#2B2147',
            gridColumn: 'auto',
            gridRow: 'auto',
            date: new Date().toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            }),
          };
          setSetups((prev) => [formattedNew, ...prev]);
          setSelectedSetupId(formattedNew.id);
          setView('detail');
          alert('Setup berhasil ditambahkan!');
        } else {
          const errData = await res.json();
          alert(
            `Gagal menambah data: ${Array.isArray(errData.message) ? errData.message.join(', ') : errData.message}`,
          );
          return;
        }
      }
    } catch {
      alert('Gagal menghubungi server backend.');
      return;
    }
    setIsModalOpen(false);
  };

  const handleDeleteSetup = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/${id}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      if (res.ok) {
        setSetups((prev) => prev.filter((item) => item.id !== id));
        setView('home');
        alert('Setup berhasil dihapus!');
      } else {
        const errData = await res.json();
        alert(
          `Gagal menghapus data: ${Array.isArray(errData.message) ? errData.message.join(', ') : errData.message}`,
        );
      }
    } catch {
      alert('Gagal menghubungi server backend.');
    }
  };

  return (
    <div className="p">
      <div className="w">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: isBackendConnected
              ? 'rgba(198, 255, 61, 0.1)'
              : 'rgba(255, 95, 162, 0.1)',
            border: `1px solid ${isBackendConnected ? '#C6FF3D' : '#FF5FA2'}`,
            borderRadius: '8px',
            padding: '6px 14px',
            margin: '12px 0',
            fontSize: '12px',
            fontWeight: 700,
          }}
        >
          <span>
            {isBackendConnected
              ? 'Terhubung ke Backend NestJS API (http://localhost:3000/setups)'
              : 'Mode Demo Standalone (Jalankan "npm run start:dev" di backend untuk mengaktifkan API)'}
          </span>
          <button
            type="button"
            onClick={fetchSetupsFromBackend}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#F4F1FF',
              cursor: 'pointer',
              textDecoration: 'underline',
              fontSize: '12px',
            }}
          >
            Cek Koneksi
          </button>
        </div>

        <Navbar
          onGoHome={handleGoHome}
          onOpenAddModal={handleOpenAdd}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
            setView('home');
          }}
          user={user}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onLogout={handleLogout}
          onCheckProfile={handleCheckProfile}
        />

        {view === 'home' ? (
          <HomePage
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            featuredSetup={featuredSetup}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            filteredSetups={filteredSetups}
            onSelectSetup={handleSelectSetup}
          />
        ) : (
          <DetailPage
            setup={currentDetailSetup}
            onBack={handleGoHome}
            onEdit={handleOpenEdit}
            onDelete={handleDeleteSetup}
            similarSetups={similarSetups}
            onSelectSetup={handleSelectSetup}
          />
        )}
      </div>

      <SetupModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveSetup}
        initialData={editingSetup}
        token={token}
        user={user}
        onUnauthorized={handleUnauthorized}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
