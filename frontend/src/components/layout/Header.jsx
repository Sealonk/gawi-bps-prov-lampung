import React, { useState, useRef, useEffect } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { useTheme } from '../../contexts/ThemeContext';
import Button from '../ui/Button';
import QuickSearchModal from '../ui/QuickSearchModal';
import BmnQuickSearch from './BmnQuickSearch';
import { IS_BMN_DEMO } from '../../lib/demoMode';
import HeaderNotifications from './HeaderNotifications';
import { GENERAL_SUPERADMIN_ROLES } from '../../constants/roles';
import api from '../../lib/axios';

/**
 * Komponen Header / Topbar Utama aplikasi GAWI.
 */
const Header = ({ onToggleSidebar, sidebarOpen }) => {
  const { user, logout } = useAuth();
  const { currentColorConfig } = useTheme();
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [openNotif, setOpenNotif] = useState(false);
  const [openProfile, setOpenProfile] = useState(false);
  const [openSearch, setOpenSearch] = useState(false);

  const notifDropdownRef = useRef(null);
  const profileDropdownRef = useRef(null);

  // Pintasan keyboard global Ctrl + K untuk membuka pencarian cepat
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpenSearch((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Tutup dropdown saat klik di luar elemen
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target)) {
        setOpenNotif(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setOpenProfile(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isSuperAdmin = user?.roles?.some((role) => GENERAL_SUPERADMIN_ROLES.includes(role.name));
  const displayName = user?.pegawai?.nama || user?.name || 'Pengguna';
  const displayJabatan = user?.pegawai?.jabatan || (isSuperAdmin ? 'Superadmin' : 'Pengguna');
  const nipBaru = user?.pegawai?.nip_baru || '';

  const primaryHex = (currentColorConfig?.primaryColor || '#f27f0d').replace('#', '');
  const fallbackAvatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName || 'User')}&background=${primaryHex}&color=fff`;
  const rawFotoUrl = user?.pegawai?.foto_url ? String(user.pegawai.foto_url).replace(/^http:\/\//i, 'https://') : null;
  const apiBase = (api.defaults.baseURL || '/api').replace(/\/$/, '');
  const proxyFotoUrl = nipBaru ? `${apiBase}/pegawai/${encodeURIComponent(nipBaru)}/foto` : null;

  const avatarCandidates = [rawFotoUrl, proxyFotoUrl, fallbackAvatarUrl].filter(Boolean);
  const [avatarIdx, setAvatarIdx] = useState(0);

  useEffect(() => {
    setAvatarIdx(0);
  }, [rawFotoUrl, nipBaru]);

  const avatarUrl = avatarCandidates[avatarIdx] || fallbackAvatarUrl;
  const handleAvatarError = () => {
    setAvatarIdx((prev) => (prev + 1 < avatarCandidates.length ? prev + 1 : prev));
  };

  const handleLogout = async () => {
    setOpenProfile(false);
    await logout();
    navigate('/login');
  };

  return (
    <header className="h-16 bg-surface-light dark:bg-surface-dark border-b border-border-light dark:border-border-dark flex items-center justify-between px-4 sm:px-6 sticky top-0 z-10 shadow-sm">
      {/* Bagian Kiri: Toggle Sidebar Mobile + Tombol Pencarian Cepat */}
      <div className="flex items-center gap-3">
        <Button
          intent="neutral"
          aria-label="Toggle sidebar"
          className="flex md:hidden text-gray-500 hover:text-primary rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          onClick={onToggleSidebar}
        >
          <span className={`material-symbols-outlined text-xl ${sidebarOpen ? '' : 'inline-block -scale-x-100'} transition-transform`}>
            menu_open
          </span>
        </Button>

        <button
          type="button"
          onClick={() => setOpenSearch(true)}
          className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-gray-100/90 dark:bg-gray-800/90 border border-gray-200 dark:border-gray-700 hover:border-primary/50 text-gray-500 dark:text-gray-400 text-xs sm:text-sm transition-all shadow-xs cursor-pointer group w-44 sm:w-64 lg:w-80 text-left"
          aria-label="Cari menu atau jalan pintas (Ctrl+K)"
        >
          <span className="material-symbols-outlined text-lg text-gray-400 group-hover:text-primary transition-colors">search</span>
          <span className="flex-1 truncate text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200">
            Cari menu & pintasan...
          </span>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-medium text-gray-400 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded shadow-xs">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Bagian Kanan: Log Perubahan, Notifikasi, & Profil Pegawai */}
      <div className="flex items-center gap-3 ml-auto relative">
        <Button
          intent="neutral"
          aria-label="Log Perubahan"
          title="Log Perubahan"
          className="relative text-gray-500 hover:text-primary transition-colors cursor-pointer"
          onClick={() => navigate('/dokumentasi/log-perubahan')}
        >
          <span className="material-symbols-outlined">history</span>
        </Button>

        <HeaderNotifications
          notifDropdownRef={notifDropdownRef}
          openNotif={openNotif}
          onToggleNotif={() => {
            setOpenNotif((prev) => !prev);
            setOpenProfile(false);
          }}
          notifications={notifications}
          unreadCount={unreadCount}
          markAsRead={markAsRead}
          markAllAsRead={markAllAsRead}
          onNavigateTarget={(path) => {
            navigate(path);
            setOpenNotif(false);
          }}
        />

        <div className="h-8 w-[1px] bg-gray-200 dark:bg-gray-700 mx-1" />

        {/* Dropdown Profil Pegawai */}
        <div className="relative" ref={profileDropdownRef}>
          <button
            type="button"
            onClick={() => {
              setOpenProfile((prev) => !prev);
              setOpenNotif(false);
            }}
            className="flex items-center gap-3 pl-2 py-1 pr-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer group select-none"
            aria-label="Profil pegawai dan pengaturan akun"
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-text-main group-hover:text-primary transition-colors leading-none">
                {displayName}
              </p>
              <p className="text-xs text-text-muted mt-1 leading-none">{displayJabatan}</p>
            </div>
            <div className="relative">
              <img
                alt="Profil Pegawai"
                className="size-10 rounded-full object-cover border-2 border-gray-100 dark:border-gray-700 shadow-sm group-hover:border-primary transition-colors"
                src={avatarUrl}
                onError={handleAvatarError}
              />
              <div className="absolute bottom-0 right-0 size-3 bg-green-500 border-2 border-white dark:border-surface-dark rounded-full" />
            </div>
            <span className={`material-symbols-outlined text-gray-400 group-hover:text-primary transition-transform duration-200 text-lg hidden sm:inline-block ${openProfile ? 'rotate-180' : ''}`}>
              expand_more
            </span>
          </button>

          {openProfile && (
            <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-2xl overflow-hidden z-30 animate-fadeIn divide-y divide-gray-100 dark:divide-gray-700">
              <div className="p-4 bg-gray-50/70 dark:bg-gray-800/80">
                <div className="flex items-center gap-3">
                  <img alt={displayName} className="size-11 rounded-full object-cover border-2 border-primary/30 shadow-sm" src={avatarUrl} onError={handleAvatarError} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{displayName}</p>
                    {nipBaru && <p className="text-xs font-mono text-gray-500 dark:text-gray-400 truncate">NIP: {nipBaru}</p>}
                    <span className="inline-block mt-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary truncate max-w-full">
                      {displayJabatan}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-2 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    navigate('/pengaturan/profil');
                    setOpenProfile(false);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-primary/10 hover:text-primary transition-colors text-left cursor-pointer group"
                >
                  <span className="material-symbols-outlined text-xl text-gray-400 group-hover:text-primary transition-colors">account_circle</span>
                  <div className="flex-1">
                    <p className="leading-none font-semibold">Profil Saya</p>
                    <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">Lihat dan edit informasi profil pegawai</p>
                  </div>
                </button>
              </div>

              <div className="p-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors text-left cursor-pointer group"
                >
                  <span className="material-symbols-outlined text-xl text-red-500">logout</span>
                  <div className="flex-1">
                    <p className="leading-none font-semibold">Keluar</p>
                    <p className="text-[11px] text-red-400/80 mt-0.5">Akhiri sesi login aplikasi</p>
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {IS_BMN_DEMO ? (
        openSearch && <BmnQuickSearch onClose={() => setOpenSearch(false)} />
      ) : (
        <QuickSearchModal isOpen={openSearch} onClose={() => setOpenSearch(false)} />
      )}
    </header>
  );
};

Header.propTypes = {
  onToggleSidebar: PropTypes.func,
  sidebarOpen: PropTypes.bool
};

export default Header;
