import React from 'react';
import { FileArchive, FileText, Download } from 'lucide-react';
import Card from '../../../../components/ui/Card';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../../components/ui/Table';
import { Badge } from './BookingInfoCards';

export const BookingParticipantsCard = ({ peserta = [] }) => {
  return (
    <Card
      title={`Daftar Peserta Rapat (${peserta.length} orang)`}
      titleClassName="text-base font-semibold"
    >
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
        {peserta.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-400">
            Belum ada data peserta rapat.
          </div>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell className="w-12 bg-gray-50 dark:bg-gray-800/50 text-center">#</TableHeaderCell>
                <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Nama</TableHeaderCell>
                <TableHeaderCell className="w-32 bg-gray-50 dark:bg-gray-800/50">Kategori</TableHeaderCell>
                <TableHeaderCell className="w-40 bg-gray-50 dark:bg-gray-800/50">NIP / NIK</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {peserta.map((p, idx) => (
                <TableRow key={p.id || `p-${idx}`}>
                  <TableCell className="text-center text-gray-500">{idx + 1}</TableCell>
                  <TableCell>
                    <div className="font-medium text-gray-900 dark:text-white">{p.nama || '-'}</div>
                    {p.jabatan || p.satker ? (
                      <div className="text-xs text-gray-500 mt-0.5">
                        {[p.jabatan, p.satker].filter(Boolean).join(' · ')}
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    {p.kategori === 'bps' ? (
                      <Badge variant="blue">Organik</Badge>
                    ) : p.kategori === 'stakeholder' ? (
                      <Badge variant="green">Stakeholder</Badge>
                    ) : p.kategori === 'non_bps' ? (
                      <Badge variant="purple">Mitra</Badge>
                    ) : (
                      <Badge variant="gray">{p.kategori || '-'}</Badge>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-gray-600 dark:text-gray-300">
                    {p.nip_baru || p.nip_nik || '-'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </Card>
  );
};

export const BookingDocumentsCard = ({
  documents = [],
  groupedDocs = {},
  notulenContent = '',
  canSubmit = false,
  downloadingZip = false,
  onDownloadZip,
  onDownloadDoc
}) => {
  const docsReady = documents.length > 0;

  return (
    <Card title="Dokumentasi File" titleClassName="text-base font-semibold">
      <div className="space-y-5">
        {docsReady ? (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Total {documents.length} file dokumen tersedia untuk diunduh.
              </p>
              <button
                type="button"
                onClick={onDownloadZip}
                disabled={downloadingZip}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-sm font-medium transition-colors shadow-sm cursor-pointer"
              >
                <FileArchive size={16} />
                {downloadingZip ? 'Sedang menyiapkan...' : 'Download ZIP Semua'}
              </button>
            </div>

            {['undangan', 'daftar_hadir', 'notulensi', 'dokumentasi'].map((jenis) => {
              const label = { undangan: 'Undangan', daftar_hadir: 'Daftar Hadir', notulensi: 'Notulen', dokumentasi: 'Dokumentasi' }[jenis];
              const items = groupedDocs[jenis] || [];
              return (
                <div key={jenis}>
                  <div className="flex items-center gap-2 mb-2">
                    <FileText size={14} className="text-gray-500" />
                    <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">{label}</h3>
                    <span className="text-xs text-gray-400">({items.length})</span>
                  </div>
                  {items.length === 0 ? (
                    <p className="text-sm italic text-gray-400 pl-6">Belum ada file {label.toLowerCase()}.</p>
                  ) : (
                    <div className="pl-6 space-y-1.5">
                      {items.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            <FileText size={16} className="text-sky-500 flex-shrink-0" />
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-gray-900 dark:text-white truncate">{doc.nama_file || `${label}.pdf`}</div>
                              <div className="text-xs text-gray-500 truncate max-w-xl">{doc.file_path || ''}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDownloadDoc(doc.id, doc.nama_file || `${jenis}-${doc.id}.pdf`)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-600 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 transition-colors flex-shrink-0 cursor-pointer"
                            title={`Download ${doc.nama_file}`}
                          >
                            <Download size={14} /> Unduh
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {notulenContent && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <FileText size={14} className="text-gray-500" />
                  <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Ringkasan Notulensi</h3>
                </div>
                <div className="pl-6 text-sm whitespace-pre-wrap break-words bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200">
                  {notulenContent}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 p-10 text-center">
            <FileText size={36} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
            <p className="text-gray-500 dark:text-gray-400">Belum ada dokumen yang diunggah.</p>
            {canSubmit && (
              <p className="mt-2 text-sm text-gray-400">
                Gunakan tombol Submit Dokumen di halaman Booking untuk mengunggah dokumen.
              </p>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};
