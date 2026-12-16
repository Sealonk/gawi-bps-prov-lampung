import React from 'react';
import PropTypes from 'prop-types';
import Card from '../../../../components/ui/Card';
import Button from '../../../../components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../../components/ui/Table';
import { FileText, Plus, Edit, Trash2 } from 'lucide-react';

const FileField = ({ label, value, onChange, multiple = false, helper = 'Format PDF, maksimal 3 MB' }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
        <div className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2">
            <input
                type="file"
                multiple={multiple}
                accept="application/pdf"
                onChange={onChange}
                className="w-full text-sm text-gray-600 dark:text-gray-300 file:mr-4 file:py-1.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary/10 file:text-primary dark:file:bg-primary/20 hover:file:bg-primary/20"
            />
            {multiple && Array.isArray(value) && value.length > 0 && (
                <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                    {value.length} file terpilih: {value.map(f => f.name).join(', ')}
                </div>
            )}
            {!multiple && value && (
                <div className="mt-2 text-xs text-gray-600 dark:text-gray-400 flex items-center gap-2">
                    <FileText size={12} />
                    {value.name}
                </div>
            )}
        </div>
        {helper && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{helper}</p>}
    </div>
);

FileField.propTypes = {
    label: PropTypes.string.isRequired,
    value: PropTypes.any,
    onChange: PropTypes.func.isRequired,
    multiple: PropTypes.bool,
    helper: PropTypes.string
};

/**
 * Step 2: Upload Dokumen Rapat, Notulensi & Tindak Lanjut
 */
const Step2DokumentasiTL = ({
    files,
    handleSingleFileChange,
    handleMultipleFileChange,
    notulensi,
    setNotulensi,
    statusTindakLanjut,
    setStatusTindakLanjut,
    tindakLanjut,
    handleOpenAddTl,
    handleOpenEditTl,
    handleDeleteTl,
}) => {
    return (
        <div className="space-y-6">
            {/* Upload Berkas Pendukung */}
            <Card className="space-y-4">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                    Upload Berkas Pendukung Rapat
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FileField
                        label="Surat Undangan Rapat (PDF)"
                        value={files.undangan}
                        onChange={(e) => handleSingleFileChange('undangan', e)}
                    />
                    <FileField
                        label="Daftar Hadir / Presensi (PDF)"
                        value={files.daftar_hadir}
                        onChange={(e) => handleSingleFileChange('daftar_hadir', e)}
                    />
                    <FileField
                        label="Berkas Notulensi Resmi (PDF, opsional)"
                        value={files.notulensi_file}
                        onChange={(e) => handleSingleFileChange('notulensi_file', e)}
                    />
                    <FileField
                        label="Foto Dokumentasi Rapat (PDF)"
                        value={files.dokumentasi}
                        onChange={(e) => handleMultipleFileChange('dokumentasi', e)}
                        multiple
                    />
                </div>
            </Card>

            {/* Catatan / Isi Notulensi */}
            <Card className="space-y-3">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                    Ringkasan Hasil Pembahasan / Notulensi
                </h3>
                <textarea
                    rows={6}
                    value={notulensi}
                    onChange={(e) => setNotulensi(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Tuliskan poin-poin hasil rapat, kesepakatan, dan arahan pimpinan rapat di sini..."
                />
            </Card>

            {/* Butir Tindak Lanjut */}
            <Card className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                            Butir Tindak Lanjut Rapat
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            Catat penugasan atau rencana aksi lanjutan yang dihasilkan dari rapat ini.
                        </p>
                    </div>
                    <Button
                        type="button"
                        onClick={handleOpenAddTl}
                        intent="submit"
                        leftIcon={<Plus size={16} />}
                    >
                        Tambah Tindak Lanjut
                    </Button>
                </div>

                <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableHeaderCell className="w-12">No</TableHeaderCell>
                                <TableHeaderCell>Uraian Rencana Aksi</TableHeaderCell>
                                <TableHeaderCell>PIC / Penanggung Jawab</TableHeaderCell>
                                <TableHeaderCell className="w-28 text-center">Status</TableHeaderCell>
                                <TableHeaderCell className="w-24 text-center">Aksi</TableHeaderCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {tindakLanjut.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-6 text-gray-400">
                                        Belum ada butir tindak lanjut yang dicatat.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                tindakLanjut.map((tl, index) => (
                                    <TableRow key={index}>
                                        <TableCell>{index + 1}.</TableCell>
                                        <TableCell className="font-medium text-gray-900 dark:text-white">
                                            {tl.uraian}
                                        </TableCell>
                                        <TableCell>
                                            {tl.penanggung_jawab_nama || tl.penanggung_jawab || tl.pic_nip_baru || '-'}
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                                                {tl.status || 'draft'}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <Button
                                                    type="button"
                                                    intent="submit"
                                                    aria-label="Edit TL"
                                                    onClick={() => handleOpenEditTl(index)}
                                                    leftIcon={<Edit size={14} />}
                                                    className="px-2 py-1 text-xs"
                                                />
                                                <Button
                                                    type="button"
                                                    intent="delete"
                                                    aria-label="Hapus TL"
                                                    onClick={() => handleDeleteTl(index)}
                                                    leftIcon={<Trash2 size={14} />}
                                                    className="px-2 py-1 text-xs"
                                                />
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center gap-4">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Status Keseluruhan Rapat:
                    </label>
                    <select
                        value={statusTindakLanjut}
                        onChange={(e) => setStatusTindakLanjut(e.target.value)}
                        className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                    >
                        <option value="proses">Dalam Proses Tindak Lanjut</option>
                        <option value="selesai">Selesai Sepenuhnya</option>
                    </select>
                </div>
            </Card>
        </div>
    );
};

Step2DokumentasiTL.propTypes = {
    files: PropTypes.object.isRequired,
    handleSingleFileChange: PropTypes.func.isRequired,
    handleMultipleFileChange: PropTypes.func.isRequired,
    notulensi: PropTypes.string.isRequired,
    setNotulensi: PropTypes.func.isRequired,
    statusTindakLanjut: PropTypes.string.isRequired,
    setStatusTindakLanjut: PropTypes.func.isRequired,
    tindakLanjut: PropTypes.array.isRequired,
    handleOpenAddTl: PropTypes.func.isRequired,
    handleOpenEditTl: PropTypes.func.isRequired,
    handleDeleteTl: PropTypes.func.isRequired,
};

export default Step2DokumentasiTL;
