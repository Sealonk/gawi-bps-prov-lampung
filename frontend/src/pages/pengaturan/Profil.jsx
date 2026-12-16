import React from 'react';
import Layout from '../../components/layout/Layout';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import { User, Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useProfil } from './profil/useProfil';
import ProfilAkunSection from './profil/ProfilAkunSection';
import ProfilPegawaiSection from './profil/ProfilPegawaiSection';

/**
 * Profil Page Component
 * Pengelolaan profil pengguna dan informasi kepegawaian BPS.
 * Direfaktor terstandar (< 100 baris) dengan sub-komponen akun & pegawai terpisah.
 */
const Profil = () => {
  const { user } = useAuth();
  const {
    loading,
    submitting,
    formData,
    handleUserChange,
    handlePegawaiChange,
    handleSubmit
  } = useProfil();

  if (loading) {
    return (
      <Layout>
        <PageLoading visible={true} message="Sedang memuat profil..." />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          icon={<User size={22} />}
          title="Profil Saya"
          subtitle="Kelola informasi akun dan data pegawai Anda."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Pengaturan', to: '#' },
            { label: 'Profil', to: '#' }
          ]}
        />

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Akun Section */}
          <ProfilAkunSection
            formData={formData}
            roles={user?.roles}
            onChange={handleUserChange}
          />

          {/* Pegawai Section */}
          <ProfilPegawaiSection
            formData={formData}
            onChange={handlePegawaiChange}
          />

          <div className="flex justify-end">
            <Button 
              type="submit" 
              intent="submit"
              leftIcon={<Save size={18} />}
              disabled={submitting}
            >
              {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
};

export default Profil;
