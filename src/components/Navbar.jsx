export default function Navbar({
  onGoHome,
  onOpenAddModal,
  onSelectCategory,
  user,
  onOpenAuthModal,
  onLogout,
  onCheckProfile,
}) {
  return (
    <nav className="nav">
      <span className="lg" onClick={onGoHome}>
        setup<span>.id</span>
      </span>
      <a href="#explore" onClick={onGoHome} style={{ cursor: 'pointer' }}>
        Explore
      </a>
      <a
        href="#kategori"
        onClick={() => onSelectCategory('Semua')}
        style={{ cursor: 'pointer' }}
      >
        Kategori
      </a>
      <a
        href="#setup-gue"
        onClick={(e) => {
          e.preventDefault();
          onCheckProfile();
        }}
        style={{ cursor: 'pointer' }}
      >
        Setupku
      </a>
      {user ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span className="mu" style={{ fontSize: '14px' }}>
            Halo, <strong style={{ color: '#F4F1FF' }}>{user.name}</strong>
          </span>
          <button
            className="btn btn-sm"
            type="button"
            onClick={onLogout}
            style={{ background: '#3A3354', color: '#F4F1FF' }}
          >
            Keluar
          </button>
        </div>
      ) : (
        <button
          className="btn btn-sm"
          type="button"
          onClick={onOpenAuthModal}
          style={{ background: '#C6FF3D' }}
        >
          Masuk
        </button>
      )}
      <button className="btn" type="button" onClick={onOpenAddModal}>
        + Pamerin setup
      </button>
    </nav>
  );
}
