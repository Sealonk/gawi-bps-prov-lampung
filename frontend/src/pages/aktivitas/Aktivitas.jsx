import React from 'react';
import { Activity, Search, Plus, Download, RefreshCw, CalendarRange, FileSpreadsheet } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import SearchableSelect from '../../components/ui/SearchableSelect';
import ActionDropdown from '../../components/ui/ActionDropdown';
import { useAktivitas } from './hooks/useAktivitas';
import AktivitasStatsTabs from './components/AktivitasStatsTabs';
import AktivitasTable from './components/AktivitasTable';
import AktivitasDetailModal from './components/AktivitasDetailModal';
import AktivitasFormModal from './components/AktivitasFormModal';

/**
 * Halaman utama manajemen Aktivitas Pegawai (perjalanan dinas, rapat, kegiatan lain).
 */
const Aktivitas = () => {
    const state = useAktivitas();

    return (
        <Layout>
            <PageLoading visible={state.loading || state.exporting} />
            <div className="space-y-6">
                <PageHeader
                    icon={<Activity size={22} />}
                    title="Aktivitas Pegawai"
                    subtitle="Perjalanan dinas, rapat, dan kegiatan pegawai pada tanggal tertentu."
                    breadcrumbItems={[
                        { label: 'Home', to: '/', icon: 'home' },
                        { label: 'Aktivitas', to: '#' },
                    ]}
                />

                <Card className="p-4 sm:p-5">
                    <AktivitasStatsTabs
                        summary={state.summary}
                        activeFilter={state.filters.status_aktivitas}
                        onChange={(key) => state.changeFilters((f) => ({ ...f, status_aktivitas: key }))}
                    />
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                        <div className="w-full min-w-0 sm:w-64 lg:w-72">
                            <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">
                                Pencarian
                            </label>
                            <Input
                                className="text-gray-900 dark:text-white"
                                placeholder="Nama atau NIP pegawai"
                                value={state.searchInput}
                                onChange={(e) => state.setSearchInput(e.target.value)}
                                leftIcon={<Search size={16} />}
                            />
                        </div>

                        <div className="lg:w-72">
                            <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">
                                Satuan kerja
                            </label>
                            <SearchableSelect
                                options={state.satkerOptions}
                                value={state.filters.satuan_kerja_kode}
                                loading={state.satkerLoading}
                                disabled={!state.canChooseSatker}
                                placeholder="Semua satuan kerja"
                                onChange={(val) => state.changeFilters((f) => ({ ...f, satuan_kerja_kode: val }))}
                            />
                        </div>

                        <div className="min-w-0">
                            <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">
                                Periode
                            </label>
                            <div className="flex h-10 items-stretch overflow-hidden rounded-lg border border-gray-300 bg-white shadow-xs dark:border-gray-600 dark:bg-gray-800">
                                <span className="flex items-center pl-3 text-gray-400">
                                    <CalendarRange size={16} />
                                </span>
                                <input
                                    type="date"
                                    value={state.filters.from}
                                    onChange={(e) =>
                                        state.changeFilters((f) => ({
                                            ...f,
                                            from: e.target.value,
                                            to: f.to < e.target.value ? e.target.value : f.to,
                                        }))
                                    }
                                    className="h-full w-[124px] border-0 bg-transparent px-2 text-sm text-gray-700 focus:outline-none dark:text-gray-200"
                                    aria-label="Tanggal awal"
                                />
                                <span className="flex items-center px-1 text-xs text-gray-400">s/d</span>
                                <input
                                    type="date"
                                    min={state.filters.from}
                                    value={state.filters.to}
                                    onChange={(e) => state.changeFilters((f) => ({ ...f, to: e.target.value }))}
                                    className="h-full w-[124px] border-0 bg-transparent px-2 text-sm text-gray-700 focus:outline-none dark:text-gray-200"
                                    aria-label="Tanggal akhir"
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-2 lg:ml-auto">
                            <Button type="button" onClick={state.openTambah} leftIcon={<Plus size={16} />}>
                                Tambah Aktivitas
                            </Button>
                            <ActionDropdown
                                label="Aksi Lainnya"
                                buttonClassName="whitespace-nowrap"
                                items={[
                                    { label: 'Export Excel', icon: <FileSpreadsheet size={14} className="text-emerald-600" />, onClick: state.exportExcel },
                                    { label: 'Download QR', icon: <Download size={14} />, onClick: state.openDownloadQr },
                                    {
                                        label: 'Tambah kegiatan',
                                        icon: <Plus size={14} />,
                                        onClick: state.openTambah,
                                    },
                                    { label: 'Muat ulang', icon: <RefreshCw size={14} />, onClick: () => state.refetch() },
                                ]}
                            />
                        </div>
                    </div>
                </Card>

                <AktivitasTable
                    rows={state.rows}
                    loading={state.loading}
                    meta={state.meta}
                    selected={state.selected}
                    allSelected={state.allSelected}
                    canManagePegawai={state.canManagePegawai}
                    onToggleAll={state.toggleAll}
                    onToggleOne={state.toggleOne}
                    onPageChange={state.setPage}
                    onOpenDetail={state.openDetail}
                    onOpenForm={state.openForm}
                />
            </div>

            <AktivitasDetailModal
                detail={state.detail}
                onClose={() => state.setDetail(null)}
                canManage={state.detail ? state.canManagePegawai(state.detail.pegawai?.nip_baru) : false}
                detailRange={state.detailRange}
                setDetailRange={state.setDetailRange}
                detailLoading={state.detailLoading}
                onApplyRange={state.loadDetail}
                qrWrapRef={state.qrWrapRef}
                publicUrl={state.publicUrl}
                onDownloadQr={state.downloadQr}
                onCopyQr={state.copyQr}
                onRegenerate={state.regenerate}
                onOpenForm={state.openForm}
                onRemoveKegiatan={state.removeKegiatan}
            />

            <AktivitasFormModal
                isOpen={state.formOpen}
                onClose={() => state.setFormOpen(false)}
                isEdit={!!state.formSlug}
                form={state.form}
                saving={state.saving}
                onFieldChange={state.updateFormField}
                onSubmit={state.saveForm}
            />
        </Layout>
    );
};

export default Aktivitas;
