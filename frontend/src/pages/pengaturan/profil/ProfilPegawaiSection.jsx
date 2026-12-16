import React from 'react';
import PropTypes from 'prop-types';
import Card from '../../../components/ui/Card';
import Input from '../../../components/ui/Input';
import { Briefcase, CreditCard, Phone, Mail, BadgeCheck } from 'lucide-react';

/**
 * ProfilPegawaiSection Component
 * Kartu data pegawai (NIP, nama gelar, kontak HP, email BPS, email personal, pangkat/golongan)
 */
const ProfilPegawaiSection = ({ formData, onChange }) => {
  return (
    <Card className="p-6">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-gray-700">
        <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg text-emerald-600 dark:text-emerald-400">
          <Briefcase size={20} />
        </div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Data Pegawai</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            NIP Baru
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <CreditCard size={16} className="text-gray-400" />
            </div>
            <input
              type="text"
              name="nip_baru"
              value={formData.pegawai.nip_baru}
              onChange={onChange}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white bg-gray-100 cursor-not-allowed"
              placeholder="NIP Baru"
              disabled
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            NIP Lama
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <CreditCard size={16} className="text-gray-400" />
            </div>
            <input
              type="text"
              name="nip_lama"
              value={formData.pegawai.nip_lama}
              onChange={onChange}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white bg-gray-100 cursor-not-allowed"
              placeholder="NIP Lama"
              disabled
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Nama Lengkap
          </label>
          <Input
            type="text"
            name="nama"
            value={formData.pegawai.nama}
            onChange={onChange}
            className="dark:bg-gray-700 dark:text-white bg-gray-100 cursor-not-allowed"
            placeholder="Nama Lengkap"
            disabled
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Nama Gelar
          </label>
          <Input
            type="text"
            name="nama_gelar"
            value={formData.pegawai.nama_gelar}
            onChange={onChange}
            className="dark:bg-gray-700 dark:text-white bg-gray-100 cursor-not-allowed"
            placeholder="Nama dengan Gelar"
            disabled
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Jenis Kelamin
          </label>
          <select
            name="jenis_kelamin"
            value={formData.pegawai.jenis_kelamin}
            onChange={onChange}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white bg-gray-100 cursor-not-allowed"
            disabled
          >
            <option value="L">Laki-laki</option>
            <option value="P">Perempuan</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Nomor HP
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Phone size={16} className="text-gray-400" />
            </div>
            <input
              type="text"
              name="nomor_hp"
              value={formData.pegawai.nomor_hp}
              onChange={onChange}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white"
              placeholder="Nomor HP"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Email BPS
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Mail size={16} className="text-gray-400" />
            </div>
            <input
              type="email"
              name="email_bps"
              value={formData.pegawai.email_bps}
              onChange={onChange}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white bg-gray-100 cursor-not-allowed"
              placeholder="Email BPS"
              disabled
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Email Personal
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Mail size={16} className="text-gray-400" />
            </div>
            <input
              type="email"
              name="email_personal"
              value={formData.pegawai.email_personal}
              onChange={onChange}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white"
              placeholder="Email Personal"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Jabatan
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <BadgeCheck size={16} className="text-gray-400" />
            </div>
            <input
              type="text"
              name="jabatan"
              value={formData.pegawai.jabatan}
              onChange={onChange}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700 dark:text-white bg-gray-100 cursor-not-allowed"
              placeholder="Jabatan"
              disabled
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Golongan
            </label>
            <Input
              type="text"
              name="golongan"
              value={formData.pegawai.golongan}
              onChange={onChange}
              className="dark:bg-gray-700 dark:text-white bg-gray-100 cursor-not-allowed"
              placeholder="III/a"
              disabled
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Pangkat
            </label>
            <Input
              type="text"
              name="pangkat"
              value={formData.pegawai.pangkat}
              onChange={onChange}
              className="dark:bg-gray-700 dark:text-white bg-gray-100 cursor-not-allowed"
              placeholder="Penata Muda"
              disabled
            />
          </div>
        </div>
      </div>
    </Card>
  );
};

ProfilPegawaiSection.propTypes = {
  formData: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired
};

export default ProfilPegawaiSection;
