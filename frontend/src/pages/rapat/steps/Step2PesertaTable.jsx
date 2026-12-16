import React from 'react';
import { Plus, Pencil, Trash2, Upload as UploadIcon, FileSpreadsheet } from 'lucide-react';
import Button from '../../../components/ui/Button';

const resolveKategoriLabel = (k) => {
  const val = String(k || '').toLowerCase();
  if (val === 'bps') return 'Organik';
  if (val === 'stakeholder') return 'Stakeholder';
  return 'Mitra';
};

const resolveKategoriClass = (k) => {
  const val = String(k || '').toLowerCase();
  if (val === 'bps') return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
  if (val === 'stakeholder') return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
  return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
};

/**
 * Komponen Tabel Daftar Peserta Rapat & Toolbar Excel
 */
const Step2PesertaTable = ({
  pesertaList,
  fileInputRef,
  onImportClick,
  onImportFile,
  onDownloadTemplate,
  onOpenAddModal,
  onOpenEditModal,
  onDeleteRow,
}) => {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/30 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Daftar Peserta Rapat</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">Total peserta: {pesertaList.length}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={onImportFile}
          />
          <Button variant="outline" onClick={onDownloadTemplate} leftIcon={<FileSpreadsheet size={16} />}>
            Template Excel
          </Button>
          <Button variant="outline" onClick={onImportClick} leftIcon={<UploadIcon size={16} />}>
            Import
          </Button>
          <Button onClick={onOpenAddModal} leftIcon={<Plus size={16} />}>
            Tambah Peserta
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-100 dark:border-gray-800">
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800 text-xs uppercase text-gray-500 dark:text-gray-400 sticky top-0 z-[1]">
              <tr>
                <th className="px-3 py-2 text-left w-12">No</th>
                <th className="px-3 py-2 text-left">Nama</th>
                <th className="px-3 py-2 text-left w-32">Kategori</th>
                <th className="px-3 py-2 text-left w-32">NIP / NIK</th>
                <th className="px-3 py-2 text-left w-32">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {pesertaList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-xs text-gray-400">
                    Belum ada peserta. Klik "Tambah Peserta" atau "Import" untuk menambah daftar peserta.
                  </td>
                </tr>
              ) : (
                pesertaList.map((row, idx) => (
                  <tr key={row._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                    <td className="px-3 py-2 text-gray-500">{idx + 1}</td>
                    <td className="px-3 py-2 text-gray-900 dark:text-white">
                      <div className="font-medium">{row.nama || '-'}</div>
                      {(row.jabatan || row.satker) && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {[row.jabatan, row.satker].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium ${resolveKategoriClass(row.kategori)}`}
                      >
                        {resolveKategoriLabel(row.kategori)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-gray-600 dark:text-gray-300">{row.nip_baru || '-'}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        <Button
                          onClick={() => onOpenEditModal(row)}
                          variant="outline"
                          intent="neutral"
                          aria-label="Edit"
                          leftIcon={<Pencil size={14} />}
                        />
                        <Button
                          onClick={() => onDeleteRow(row)}
                          variant="outline"
                          intent="danger"
                          aria-label="Hapus"
                          leftIcon={<Trash2 size={14} />}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Step2PesertaTable;
