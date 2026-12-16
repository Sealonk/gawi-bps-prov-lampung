import React from 'react';
import PropTypes from 'prop-types';
import { Receipt, CheckCircle, XCircle, Send, ArrowLeft } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import PageLoading from '../../components/ui/PageLoading';

import useRincianBiayaDetail from './rincian-biaya-detail/hooks/useRincianBiayaDetail';
import useRincianBiayaActions from './rincian-biaya-detail/hooks/useRincianBiayaActions';
import RincianBiayaDataUmum from './rincian-biaya-detail/components/RincianBiayaDataUmum';
import RincianBiayaItemsTable from './rincian-biaya-detail/components/RincianBiayaItemsTable';
import RincianBiayaCreateModal from './rincian-biaya-detail/components/RincianBiayaCreateModal';
import RincianBiayaEditModal from './rincian-biaya-detail/components/RincianBiayaEditModal';
import { checkRole, hasExactRole } from '../../utils/roleHelper';
import {
  RINCIAN_BIAYA_EDIT_AFTER_FINISH_ROLES,
  RINCIAN_BIAYA_UANG_REPRESENTATIF_ROLES
} from '../../constants/roles';

/**
 * Halaman Orchestrator Rincian Biaya Detail.
 */
const RincianBiayaDetail = ({ mode = 'view' }) => {
  const {
    slug,
    navigate,
    user,
    isViewMode,
    loading,
    saving,
    setSaving,
    laporan,
    rincianList,
    isNewBiayaModalOpen,
    setIsNewBiayaModalOpen,
    newBiayaList,
    setNewBiayaList,
    newBiayaForm,
    setNewBiayaForm,
    isEditModalOpen,
    setIsEditModalOpen,
    editBiaya,
    setEditBiaya,
    generatingSuratPernyataan,
    canApprove,
    canEditRincian,
    openBuktiPdf,
    fetchDetail,
    toggleStatus,
    toggleDpr,
    handleApproveLaporan,
    handleUnapproveLaporan,
    handleRejectLaporan,
    handleDeleteBackendRincian
  } = useRincianBiayaDetail(mode);

  const surat = laporan?.surat_tugas || laporan?.suratTugas || null;
  const pelaksanas = Array.isArray(laporan?.pelaksana)
    ? laporan.pelaksana
    : Array.isArray(laporan?.pelaksanas)
    ? laporan.pelaksanas
    : [];

  const statusLower = (laporan?.status_laporan || laporan?.status || '').toString().toLowerCase();
  const isApproved = statusLower === 'approve';
  const isFinished = statusLower === 'finish';
  const isSubmitStatus = statusLower === 'submit';
  const canEditAfterFinish = isFinished && checkRole(user, RINCIAN_BIAYA_EDIT_AFTER_FINISH_ROLES);
  const canEditFlow = isApproved || canEditAfterFinish;
  const canManageUangRepresentatif = hasExactRole(user, RINCIAN_BIAYA_UANG_REPRESENTATIF_ROLES);

  const regulerRincianList = rincianList.filter((item) => (item.created_category || '').toString().toLowerCase() === 'reguler');
  const totalRincianReguler = regulerRincianList.reduce((sum, item) => sum + (Number(item.total) || 0), 0);

  const tambahanRincianList = rincianList.filter((item) => (item.created_category || '').toString().toLowerCase() !== 'reguler');
  const totalRincianTambahan =
    tambahanRincianList.reduce((sum, item) => sum + (Number(item.total) || 0), 0) +
    newBiayaList.reduce((sum, item) => sum + (Number(item.total) || 0), 0);

  const combinedTambahanList = [
    ...tambahanRincianList.map((item) => ({
      source: 'backend',
      id: item.id,
      pelaksanaNama: item.pelaksana,
      jenis: item.jenis,
      quantity: item.jumlah,
      unitAmount: item.satuan,
      total: item.total,
      status: !!item.status,
      is_dpr: !!item.is_dpr
    })),
    ...newBiayaList.map((item) => ({
      source: 'new',
      id: item.id,
      pelaksanaNama: item.pelaksanaNama,
      jenis: item.jenis,
      quantity: item.quantity,
      unitAmount: item.unitAmount,
      total: item.total,
      status: true,
      is_dpr: !!item.is_dpr
    }))
  ];

  const getAkunFromSurat = () => {
    const kode = surat?.kode_anggaran || surat?.kode_anggaran_pok || '';
    const parts = String(kode || '').split('.');
    return parts.length ? String(parts[parts.length - 1] || '').trim() : '';
  };

  const {
    handleAddNewBiaya,
    handleSaveAll,
    handleOpenEditBackend,
    handleOpenEditNew,
    handleSaveEditBiaya
  } = useRincianBiayaActions({
    slug,
    navigate,
    laporan,
    pelaksanas,
    rincianList,
    isFinished,
    newBiayaList,
    setNewBiayaList,
    newBiayaForm,
    setNewBiayaForm,
    setIsNewBiayaModalOpen,
    editBiaya,
    setEditBiaya,
    setIsEditModalOpen,
    setSaving,
    fetchDetail
  });

  return (
    <Layout>
      <PageLoading visible={loading || saving} />
      <div className="space-y-6">
        <PageHeader
          icon={<Receipt size={22} />}
          title={isViewMode ? 'Detail Rincian Biaya' : 'Edit Rincian Biaya'}
          subtitle={isViewMode ? 'Lihat rincian biaya perjalanan dinas.' : 'Review dan approve rincian biaya per pelaksana.'}
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Perjalanan Dinas', to: '#' },
            { label: 'Rincian Biaya', to: '/perjalanan-dinas/rincian-biaya' },
            { label: isViewMode ? 'Detail' : 'Edit', to: '#' }
          ]}
        />

        <Card className="p-6 space-y-6">
          <RincianBiayaDataUmum laporan={laporan} />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 dark:border-gray-800">
            <Button
              variant="outline"
              leftIcon={<ArrowLeft size={16} />}
              onClick={() => navigate('/perjalanan-dinas/rincian-biaya')}
            >
              Kembali
            </Button>
            {!isViewMode && canApprove && (
              <div className="flex items-center gap-2">
                {isApproved ? (
                  <>
                    <Button onClick={handleRejectLaporan} className="bg-red-500 hover:bg-red-600 text-white" leftIcon={<XCircle size={16} />}>
                      Reject
                    </Button>
                    <Button onClick={handleUnapproveLaporan} className="bg-amber-500 hover:bg-amber-600 text-white" leftIcon={<XCircle size={16} />}>
                      Batal Approve
                    </Button>
                  </>
                ) : isSubmitStatus ? (
                  <>
                    <Button onClick={handleRejectLaporan} className="bg-red-500 hover:bg-red-600 text-white" leftIcon={<XCircle size={16} />}>
                      Reject
                    </Button>
                    <Button onClick={handleApproveLaporan} className="bg-emerald-600 hover:bg-emerald-700 text-white" leftIcon={<CheckCircle size={16} />}>
                      Approve
                    </Button>
                  </>
                ) : null}
              </div>
            )}
          </div>

          <RincianBiayaItemsTable
            isViewMode={isViewMode}
            canApprove={canApprove}
            isApproved={isApproved}
            canEditRincian={canEditRincian}
            canManageUangRepresentatif={canManageUangRepresentatif}
            regulerRincianList={regulerRincianList}
            totalRincianReguler={totalRincianReguler}
            combinedTambahanList={combinedTambahanList}
            totalRincianTambahan={totalRincianTambahan}
            toggleStatus={toggleStatus}
            toggleDpr={toggleDpr}
            handleDeleteBackendRincian={handleDeleteBackendRincian}
            handleEditBackendRincian={handleOpenEditBackend}
            handleEditNewRincian={handleOpenEditNew}
            openBuktiPdf={openBuktiPdf}
            onOpenCreateModal={() => setIsNewBiayaModalOpen(true)}
          />

          {!isViewMode && canEditFlow && (
            <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-gray-800">
              <Button leftIcon={<Send size={16} />} onClick={handleSaveAll} disabled={saving}>
                {saving ? 'Menyimpan...' : 'Selesaikan Laporan'}
              </Button>
            </div>
          )}
        </Card>

        <RincianBiayaCreateModal
          open={isNewBiayaModalOpen}
          onClose={() => setIsNewBiayaModalOpen(false)}
          pelaksanas={pelaksanas}
          newBiayaForm={newBiayaForm}
          onChangeField={(f, v) => setNewBiayaForm((prev) => ({ ...prev, [f]: v }))}
          onFileChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setNewBiayaForm((prev) => ({ ...prev, files: [f] }));
          }}
          onRemoveFile={() => setNewBiayaForm((prev) => ({ ...prev, files: [] }))}
          onSubmit={handleAddNewBiaya}
          onGenerateHotel={() => {}}
          onGenerateKendaraan={() => {}}
          generatingSurat={generatingSuratPernyataan}
          akunKode={getAkunFromSurat()}
          canManageUangRepresentatif={canManageUangRepresentatif}
        />

        <RincianBiayaEditModal
          open={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          editBiaya={editBiaya}
          onChangeField={(f, v) => setEditBiaya((prev) => ({ ...prev, [f]: v }))}
          onSave={handleSaveEditBiaya}
          saving={saving}
          pelaksanas={pelaksanas}
          canManageUangRepresentatif={canManageUangRepresentatif}
        />
      </div>
    </Layout>
  );
};

RincianBiayaDetail.propTypes = {
  mode: PropTypes.string
};

export default RincianBiayaDetail;
