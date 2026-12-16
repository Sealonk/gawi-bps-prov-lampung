import React from 'react';
import PropTypes from 'prop-types';
import Layout from '../../../components/layout/Layout';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import PageHeader from '../../../components/ui/PageHeader';
import PageLoading from '../../../components/ui/PageLoading';
import { FilePlus, FileText, ArrowLeft, ArrowRight, Save, Check } from 'lucide-react';
import useSuratTugasForm from './hooks/useSuratTugasForm';
import Step1InformasiUmum from './components/Step1InformasiUmum';
import Step2Pelaksana from './components/Step2Pelaksana';
import Step3Anggaran from './components/Step3Anggaran';
import Step4Review from './components/Step4Review';

/**
 * Orchestrator Form Wizard Surat Tugas (Create & Edit)
 * Menerapkan kaidah Form Template Method & Clean Stepper Architecture
 */
const SuratTugasFormBase = ({ mode = 'create', slug = null }) => {
    const form = useSuratTugasForm({ mode, slug });
    const {
        navigate,
        loading,
        fetching,
        currentStep,
        setCurrentStep,
        formData,
        setFormData,
        lokasiOptions,
        lokasiLainnya,
        setLokasiLainnya,
        satuanKerjaOptions,
        pegawaiOptions,
        mitraOptions,
        canChooseSatker,
        noSuratMeta,
        getFullNoSuratPreview,
        canGoNext,
        pelaksanaList,
        isPelaksanaModalOpen,
        setIsPelaksanaModalOpen,
        newPelaksana,
        setNewPelaksana,
        editingIndex,
        handleSavePelaksana,
        handleEditPelaksana,
        handleRemovePelaksana,
        handleSetKetua,
        mengingatItems,
        setMengingatItems,
        existingFile,
        handleSubmit,
        programOptions,
        kegiatanOptions,
        outputOptions,
        subOutputOptions,
        komponenOptions,
        subKomponenOptions,
        akunOptions
    } = form;

    const steps = [
        { id: 1, label: 'Informasi Umum' },
        { id: 2, label: 'Pelaksana, Lokasi, & Waktu' },
        { id: 3, label: 'Detail Anggaran' },
        { id: 4, label: 'Review' }
    ];

    if (fetching) {
        return (
            <Layout>
                <PageLoading message="Memuat data surat tugas..." />
            </Layout>
        );
    }

    const title = mode === 'edit' ? 'Edit Surat Tugas' : 'Tambah Surat Tugas';
    const subtitle = mode === 'edit' ? 'Perbarui formulir data surat tugas.' : 'Buat surat tugas perjalanan dinas baru.';

    return (
        <Layout>
            <div className="space-y-6">
                <PageHeader
                    icon={mode === 'edit' ? <FileText size={22} /> : <FilePlus size={22} />}
                    title={title}
                    subtitle={subtitle}
                    breadcrumbItems={[
                        { label: 'Penugasan', to: '/penugasan' },
                        { label: 'Surat Tugas', to: '/penugasan/surat-tugas' },
                        { label: title, to: '#' }
                    ]}
                />

                <Card className="p-6">
                    <form onSubmit={(e) => e.preventDefault()} className="space-y-6 text-sm">
                        {/* Stepper Header */}
                        <div className="mb-4">
                            <div className="flex items-center justify-between">
                                {steps.map((step, index) => {
                                    const isActive = currentStep === step.id;
                                    const isCompleted = currentStep > step.id;
                                    const isLast = index === steps.length - 1;
                                    return (
                                        <div key={step.id} className="flex-1 flex items-center">
                                            <div className="flex flex-col items-center">
                                                <div
                                                    className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-semibold ${
                                                        isActive
                                                            ? 'bg-primary text-white shadow'
                                                            : isCompleted
                                                            ? 'bg-primary text-white'
                                                            : 'bg-gray-100 dark:bg-gray-800 text-gray-400'
                                                    }`}
                                                >
                                                    {isCompleted ? <Check size={14} /> : step.id}
                                                </div>
                                                <div
                                                    className={`mt-2 text-xs font-medium ${
                                                        isActive || isCompleted ? 'text-primary' : 'text-gray-400'
                                                    }`}
                                                >
                                                    {step.label}
                                                </div>
                                            </div>
                                            {!isLast && (
                                                <div
                                                    className={`flex-1 h-0.5 mx-2 ${
                                                        currentStep > step.id ? 'bg-primary' : 'bg-gray-200 dark:bg-gray-700'
                                                    }`}
                                                />
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Step Views */}
                        {currentStep === 1 && (
                            <Step1InformasiUmum
                                formData={formData}
                                setFormData={setFormData}
                                satuanKerjaOptions={satuanKerjaOptions}
                                canChooseSatker={canChooseSatker}
                                noSuratMeta={noSuratMeta}
                                getFullNoSuratPreview={getFullNoSuratPreview}
                                mengingatItems={mengingatItems}
                                setMengingatItems={setMengingatItems}
                            />
                        )}

                        {currentStep === 2 && (
                            <Step2Pelaksana
                                formData={formData}
                                setFormData={setFormData}
                                lokasiOptions={lokasiOptions}
                                lokasiLainnya={lokasiLainnya}
                                setLokasiLainnya={setLokasiLainnya}
                                pelaksanaList={pelaksanaList}
                                onOpenModal={() => setIsPelaksanaModalOpen(true)}
                                onEditPelaksana={handleEditPelaksana}
                                onRemovePelaksana={handleRemovePelaksana}
                                onSetKetua={handleSetKetua}
                                isModalOpen={isPelaksanaModalOpen}
                                onCloseModal={() => setIsPelaksanaModalOpen(false)}
                                onSaveModal={handleSavePelaksana}
                                newPelaksana={newPelaksana}
                                setNewPelaksana={setNewPelaksana}
                                pegawaiOptions={pegawaiOptions}
                                mitraOptions={mitraOptions}
                                editingIndex={editingIndex}
                            />
                        )}

                        {currentStep === 3 && (
                            <Step3Anggaran
                                formData={formData}
                                setFormData={setFormData}
                                programOptions={programOptions}
                                kegiatanOptions={kegiatanOptions}
                                outputOptions={outputOptions}
                                subOutputOptions={subOutputOptions}
                                komponenOptions={komponenOptions}
                                subKomponenOptions={subKomponenOptions}
                                akunOptions={akunOptions}
                            />
                        )}

                        {currentStep === 4 && (
                            <Step4Review
                                formData={formData}
                                setFormData={setFormData}
                                satuanKerjaOptions={satuanKerjaOptions}
                                pelaksanaList={pelaksanaList}
                                getFullNoSuratPreview={getFullNoSuratPreview}
                                existingFile={existingFile}
                                mode={mode}
                            />
                        )}

                        {/* Stepper Navigation Footer */}
                        <div className="flex justify-between pt-4 border-t border-gray-100 dark:border-gray-700">
                            <Button
                                type="button"
                                variant="outline"
                                leftIcon={<ArrowLeft size={16} />}
                                onClick={() => navigate('/penugasan/surat-tugas')}
                            >
                                Batal
                            </Button>
                            <div className="flex gap-3">
                                {currentStep > 1 && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        leftIcon={<ArrowLeft size={16} />}
                                        disabled={loading}
                                        onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
                                    >
                                        Sebelumnya
                                    </Button>
                                )}
                                {currentStep < steps.length && (
                                    <Button
                                        type="button"
                                        disabled={loading || !canGoNext()}
                                        onClick={() => setCurrentStep(prev => Math.min(steps.length, prev + 1))}
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white"
                                        rightIcon={<ArrowRight size={16} />}
                                    >
                                        Berikutnya
                                    </Button>
                                )}
                                {currentStep === steps.length && (
                                    <>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            leftIcon={<Save size={16} />}
                                            disabled={loading}
                                            onClick={(e) => handleSubmit(e, true)}
                                        >
                                            Simpan Draft
                                        </Button>
                                        <Button
                                            type="button"
                                            className="bg-indigo-600 hover:bg-indigo-700 text-white"
                                            leftIcon={<Check size={16} />}
                                            disabled={loading || pelaksanaList.length === 0}
                                            onClick={(e) => handleSubmit(e, false)}
                                        >
                                            {mode === 'edit' ? 'Perbarui Surat Tugas' : 'Submit Surat Tugas'}
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    </form>
                </Card>
            </div>
        </Layout>
    );
};

SuratTugasFormBase.propTypes = {
    mode: PropTypes.string,
    slug: PropTypes.string
};

export default SuratTugasFormBase;
