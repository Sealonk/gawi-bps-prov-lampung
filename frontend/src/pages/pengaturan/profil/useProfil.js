import { useState, useEffect } from 'react';
import { getProfile, updateProfile } from '../../../services/profileService';
import { showAlert } from '../../../lib/sweetalert';

/**
 * Custom Hook useProfil
 * Mengelola pemanggilan profil pengguna/pegawai, form state, dan pembaruan profil
 */
export const useProfil = () => {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    user: {
      username: '',
      email: ''
    },
    pegawai: {
      nip_baru: '',
      nip_lama: '',
      nama: '',
      nama_gelar: '',
      jenis_kelamin: 'L',
      nomor_hp: '',
      email_bps: '',
      email_personal: '',
      jabatan: '',
      golongan: '',
      pangkat: ''
    }
  });

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const result = await getProfile();
      const userData = result.user || result.data?.user || result;
      const pegawaiData = result.pegawai || userData?.pegawai || result.data?.pegawai || null;

      setFormData({
        user: {
          username: userData?.username || '',
          email: userData?.email || ''
        },
        pegawai: pegawaiData ? {
          nip_baru: pegawaiData.nip_baru || '',
          nip_lama: pegawaiData.nip_lama || '',
          nama: pegawaiData.nama || '',
          nama_gelar: pegawaiData.nama_gelar || '',
          jenis_kelamin: pegawaiData.jenis_kelamin || 'L',
          nomor_hp: pegawaiData.nomor_hp || '',
          email_bps: pegawaiData.email_bps || '',
          email_personal: pegawaiData.email_personal || '',
          jabatan: pegawaiData.jabatan || '',
          golongan: pegawaiData.golongan || '',
          pangkat: pegawaiData.pangkat || ''
        } : {
          nip_baru: '',
          nip_lama: '',
          nama: '',
          nama_gelar: '',
          jenis_kelamin: 'L',
          nomor_hp: '',
          email_bps: '',
          email_personal: '',
          jabatan: '',
          golongan: '',
          pangkat: ''
        }
      });
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      showAlert.error('Gagal mengambil data profil');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleUserChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      user: {
        ...prev.user,
        [name]: value
      }
    }));
  };

  const handlePegawaiChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      pegawai: {
        ...prev.pegawai,
        [name]: value
      }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      const payload = {
        nomor_hp: formData.pegawai.nomor_hp,
        email_personal: formData.pegawai.email_personal
      };

      await updateProfile(payload);
      await fetchProfile();
      showAlert.success('Profil berhasil diperbarui');
    } catch (error) {
      console.error('Update failed:', error);
      showAlert.error('Gagal memperbarui profil: ' + (error.response?.data?.message || error.message));
    } finally {
      setSubmitting(false);
    }
  };

  return {
    loading,
    submitting,
    formData,
    handleUserChange,
    handlePegawaiChange,
    handleSubmit
  };
};
