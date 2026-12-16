import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import Card from '../../../components/ui/Card';
import { User, Mail, Lock } from 'lucide-react';
import api from '../../../lib/axios';

/**
 * ProfilAkunSection Component
 * Kartu data akun pengguna (foto profil pegawai dari Wawai, username, email, roles/hak akses)
 */
const ProfilAkunSection = ({ formData, roles, onChange }) => {
  const nipBaru = formData?.pegawai?.nip_baru || '';
  const displayName = formData?.pegawai?.nama || formData?.user?.username || 'Pengguna';
  const rawFotoUrl = formData?.pegawai?.foto_url
    ? String(formData.pegawai.foto_url).replace(/^http:\/\//i, 'https://')
    : null;
  const apiBase = (api.defaults.baseURL || '/api').replace(/\/$/, '');
  const proxyFotoUrl = nipBaru ? `${apiBase}/pegawai/${encodeURIComponent(nipBaru)}/foto` : null;
  const fallbackUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=0f766e&color=fff&size=128`;
  const avatarCandidates = [rawFotoUrl, proxyFotoUrl, fallbackUrl].filter(Boolean);
  const [avatarIdx, setAvatarIdx] = useState(0);

  useEffect(() => {
    setAvatarIdx(0);
  }, [rawFotoUrl, nipBaru]);

  const avatarSrc = avatarCandidates[avatarIdx] || fallbackUrl;

  return (
    <Card className="p-6">
      <div className="flex items-center gap-4 mb-6 pb-4 border-b border-gray-100 dark:border-gray-700">
        <img
          src={avatarSrc}
          onError={() => setAvatarIdx((prev) => (prev + 1 < avatarCandidates.length ? prev + 1 : prev))}
          alt={displayName}
          className="h-14 w-14 rounded-full object-cover border-2 border-primary/30 shadow-xs shrink-0"
        />
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white truncate">{displayName}</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {nipBaru ? `NIP: ${nipBaru}` : 'Informasi Akun Pengguna'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Username
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <User size={16} className="text-gray-400" />
            </div>
            <input
              type="text"
              name="username"
              value={formData.user.username}
              onChange={onChange}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white bg-gray-100 cursor-not-allowed"
              placeholder="Username"
              disabled
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Email
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Mail size={16} className="text-gray-400" />
            </div>
            <input
              type="email"
              name="email"
              value={formData.user.email}
              onChange={onChange}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white bg-gray-100 cursor-not-allowed"
              placeholder="Email Address"
              disabled
            />
          </div>
        </div>
      </div>
      
      <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-2 mb-3">
          <div className="p-1.5 rounded-md bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300">
            <Lock size={16} />
          </div>
          <span className="text-sm font-semibold text-gray-900 dark:text-white">
            Roles & Hak Akses
          </span>
        </div>

        {Array.isArray(roles) && roles.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {roles.map((role, index) => {
              const name = typeof role === 'string' ? role : role.name;
              return (
                <span
                  key={index}
                  className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-100 border border-indigo-100 dark:border-indigo-700"
                >
                  {name}
                </span>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Tidak ada role yang terdaftar pada akun ini.
          </p>
        )}
      </div>
    </Card>
  );
};

ProfilAkunSection.propTypes = {
  formData: PropTypes.object.isRequired,
  roles: PropTypes.array,
  onChange: PropTypes.func.isRequired
};

export default ProfilAkunSection;
