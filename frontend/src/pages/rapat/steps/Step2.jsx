import React from 'react';
import Button from '../../../components/ui/Button';
import SearchableSelect from '../../../components/ui/SearchableSelect';
import { useStep2Peserta } from './useStep2Peserta';
import Step2PesertaModal from './Step2PesertaModal';
import Step2PesertaTable from './Step2PesertaTable';

/**
 * Bagian Pengisian Petugas dan Daftar Peserta Rapat (Organik, Stakeholder, Mitra)
 */
const Step2 = ({ formData, setFormData, prevStep, nextStep, bookingPeserta = [], hideNavigation = false }) => {
  const {
    pegawaiOptions,
    mitraOptions,
    stakeholderOptions,
    loadingPegawai,
    loadingMitra,
    loadingStakeholder,
    savingRow,
    pesertaList,
    modalOpen,
    mode,
    formRow,
    fileInputRef,
    openAddModal,
    openEditModal,
    closeModal,
    handleRowChange,
    handlePickNipBaru,
    handlePickMitra,
    handlePickStakeholder,
    handleSaveRow,
    handleDeleteRow,
    downloadTemplate,
    onImportFile,
  } = useStep2Peserta(formData, setFormData, bookingPeserta);

  const handleSelectChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Penanggung Jawab Rapat <span className="text-red-500">*</span>
            </label>
            <SearchableSelect
              options={pegawaiOptions}
              value={formData.penanggung_jawab_nip_baru}
              onChange={(val) => handleSelectChange('penanggung_jawab_nip_baru', val)}
              placeholder="Pilih Penanggung Jawab"
              labelKey="nama"
              valueKey="nip_baru"
              loading={loadingPegawai}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Pemimpin Rapat
            </label>
            <SearchableSelect
              options={pegawaiOptions}
              value={formData.pemimpin_rapat_nip_baru}
              onChange={(val) => handleSelectChange('pemimpin_rapat_nip_baru', val)}
              placeholder="Pilih Pemimpin Rapat"
              labelKey="nama"
              valueKey="nip_baru"
              loading={loadingPegawai}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Notulis Rapat
            </label>
            <SearchableSelect
              options={pegawaiOptions}
              value={formData.notulis_nip_baru}
              onChange={(val) => handleSelectChange('notulis_nip_baru', val)}
              placeholder="Pilih Notulis Rapat"
              labelKey="nama"
              valueKey="nip_baru"
              loading={loadingPegawai}
            />
          </div>
        </div>

        {/* Tabel Peserta Rapat */}
        <Step2PesertaTable
          pesertaList={pesertaList}
          fileInputRef={fileInputRef}
          onImportClick={() => fileInputRef.current?.click()}
          onImportFile={onImportFile}
          onDownloadTemplate={downloadTemplate}
          onOpenAddModal={openAddModal}
          onOpenEditModal={openEditModal}
          onDeleteRow={handleDeleteRow}
        />
      </div>

      {!hideNavigation && (
        <div className="flex justify-between pt-6">
          <Button onClick={prevStep} intent="back">Sebelumnya</Button>
          <Button onClick={nextStep} intent="submit">Berikutnya</Button>
        </div>
      )}

      {/* Modal Peserta */}
      <Step2PesertaModal
        isOpen={modalOpen}
        mode={mode}
        formRow={formRow}
        pegawaiOptions={pegawaiOptions}
        mitraOptions={mitraOptions}
        stakeholderOptions={stakeholderOptions}
        loadingPegawai={loadingPegawai}
        loadingMitra={loadingMitra}
        loadingStakeholder={loadingStakeholder}
        savingRow={savingRow}
        onClose={closeModal}
        onChange={handleRowChange}
        onPickNipBaru={handlePickNipBaru}
        onPickMitra={handlePickMitra}
        onPickStakeholder={handlePickStakeholder}
        onSave={handleSaveRow}
      />
    </div>
  );
};

export default Step2;
