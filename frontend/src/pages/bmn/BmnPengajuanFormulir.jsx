import React from 'react';
import { useNavigate } from 'react-router-dom';
import BmnPage from './shared/BmnPage';
import FormulirPengajuan from './pengajuan/components/FormulirPengajuan';

const BmnPengajuanFormulir = () => {
  const navigate = useNavigate();

  return (
    <BmnPage
      title="Formulir Pengajuan BMN"
      subtitle="Pilih layanan, pilih barang, lalu tulis keperluannya."
      icon="edit_document"
      jejak={[{ label: 'Pengajuan BMN', to: '/bmn/pengajuan' }, { label: 'Formulir' }]}
    >
      <FormulirPengajuan onTerkirim={(p) => navigate(`/bmn/pengajuan?detail=${p.id}`)} onKembali={() => navigate('/bmn/pengajuan')} />
    </BmnPage>
  );
};

export default BmnPengajuanFormulir;
