import React from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { QrCode, Download, Copy, RefreshCw, Plus, Check } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import AktivitasList from '../../../components/aktivitas/AktivitasList';

/**
 * Modal detail aktivitas pegawai beserta pratinjau & aksi QR Code publik.
 */
const AktivitasDetailModal = ({
    detail,
    onClose,
    canManage = false,
    detailRange,
    setDetailRange,
    detailLoading,
    onApplyRange,
    qrWrapRef,
    publicUrl,
    onDownloadQr,
    onCopyQr,
    onRegenerate,
    onOpenForm,
    onRemoveKegiatan,
}) => (
    <Modal isOpen={!!detail} onClose={onClose} title="Aktivitas & QR Code" size="lg">
        {detail && (
            <div className="space-y-5">
                <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 dark:border-gray-700 dark:bg-gray-800/50">
                    <p className="text-lg font-bold text-gray-900 dark:text-white">{detail.pegawai.nama || '...'}</p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                        {detail.pegawai.nip_baru} · {detail.pegawai.jabatan}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{detail.pegawai.satuan_kerja}</p>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-[200px_minmax(0,1fr)]">
                    <div className="flex flex-col items-center gap-2">
                        <div
                            ref={qrWrapRef}
                            className="inline-block rounded-xl border border-gray-200 bg-white p-2 dark:border-gray-700"
                        >
                            {publicUrl ? (
                                <QRCodeCanvas value={publicUrl} size={176} marginSize={1} />
                            ) : (
                                <div className="h-44 w-44" />
                            )}
                        </div>

                        {publicUrl && (
                            <a
                                href={publicUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-blue-600 hover:underline dark:text-blue-400"
                            >
                                <QrCode size={12} className="mr-1 inline" />
                                Buka halaman publik
                            </a>
                        )}

                        <div className="mt-1 inline-flex items-center overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xs dark:border-gray-700 dark:bg-gray-800">
                            <button
                                type="button"
                                onClick={onDownloadQr}
                                title="Unduh QR"
                                aria-label="Unduh QR"
                                className="inline-flex size-9 items-center justify-center text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                            >
                                <Download size={16} />
                            </button>
                            <span className="h-5 w-px bg-gray-200 dark:bg-gray-700" />
                            <button
                                type="button"
                                onClick={onCopyQr}
                                title="Salin tautan"
                                aria-label="Salin tautan"
                                className="inline-flex size-9 items-center justify-center text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                            >
                                <Copy size={16} />
                            </button>
                            {canManage && (
                                <>
                                    <span className="h-5 w-px bg-gray-200 dark:bg-gray-700" />
                                    <button
                                        type="button"
                                        onClick={onRegenerate}
                                        title="Reset QR"
                                        aria-label="Reset QR"
                                        className="inline-flex size-9 items-center justify-center text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                                    >
                                        <RefreshCw size={16} />
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="min-w-0">
                        <div className="mb-4 rounded-xl border border-gray-200 p-3 dark:border-gray-700">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">
                                        Dari
                                    </label>
                                    <Input
                                        type="date"
                                        value={detailRange.from}
                                        onChange={(e) => setDetailRange((r) => ({ ...r, from: e.target.value }))}
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-gray-500 dark:text-gray-400">
                                        Sampai
                                    </label>
                                    <Input
                                        type="date"
                                        min={detailRange.from}
                                        value={detailRange.to}
                                        onChange={(e) => setDetailRange((r) => ({ ...r, to: e.target.value }))}
                                    />
                                </div>
                                <Button
                                    type="button"
                                    leftIcon={<Check size={16} />}
                                    onClick={() => onApplyRange(detail.pegawai.nip_baru, detailRange)}
                                >
                                    Terapkan
                                </Button>
                            </div>
                            {canManage && (
                                <div className="mt-3 flex justify-end border-t border-gray-100 pt-3 dark:border-gray-700">
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        onClick={() => onOpenForm(detail.pegawai.nip_baru)}
                                        leftIcon={<Plus size={16} />}
                                    >
                                        Tambah Kegiatan
                                    </Button>
                                </div>
                            )}
                        </div>

                        <div className="max-h-[45vh] overflow-y-auto pr-1">
                            {detailLoading ? (
                                <p className="py-4 text-center text-sm text-gray-500">Memuat aktivitas...</p>
                            ) : (
                                <AktivitasList
                                    items={detail.aktivitas}
                                    emptyText="Tidak ada aktivitas pada rentang ini."
                                    onEdit={canManage ? (item) => onOpenForm(detail.pegawai.nip_baru, item) : undefined}
                                    onDelete={canManage ? onRemoveKegiatan : undefined}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        )}
    </Modal>
);

export default AktivitasDetailModal;
