import React from 'react';
import { useNavigate } from 'react-router-dom';
import BmnPage from './shared/BmnPage';
import { useBmnPeran } from './shared/hooks/useBmn';
import FormulirPengajuan from './pengajuan/components/FormulirPengajuan';

const BmnPengajuanFormulir = () => {
  const navigate = useNavigate();
  const { peran } = useBmnPeran();

  return (
    <BmnPage
      title="Formulir Pengajuan BMN"
      subtitle="Pilih layanan, pilih barang, lalu tulis keperluannya."
      icon="edit_document"
      jejak={[{ label: 'Pengajuan BMN', to: '/bmn/pengajuan' }, { label: 'Formulir' }]}
    >
      {/* Berganti peran memulai formulir baru karena pemohonnya berbeda */}
      <FormulirPengajuan key={peran} onTerkirim={(p) => navigate(`/bmn/pengajuan?detail=${p.id}`)} onKembali={() => navigate('/bmn/pengajuan')} />
    </BmnPage>
  );
};

export default BmnPengajuanFormulir;
