import React from "react";
import { Info, Link, Pencil, Trash2, Upload, FileText, FileCheck, Clock } from "lucide-react";
import Button from "../../../../components/ui/Button";
import PdfIcon from "../../../../components/ui/PdfIcon";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../../../../components/ui/Table";
import { checkRole } from "../../../../utils/roleHelper";
import { SUPERADMIN_ROLES, ADMIN_ROLES, SURAT_TUGAS_ADMIN_ROLES } from '../../../../constants/roles';
import { formatDateRange } from "../../../../lib/dateUtils";

/**
 * SuratTugasTable Component
 * 
 * Tabel daftar surat tugas penugasan dengan kolom nomor surat, maksud kegiatan,
 * pelaksana, pembebanan anggaran, status E-TTD, dan tombol aksi terstandarisasi.
 */
const SuratTugasTable = ({
  data = [],
  loading = false,
  pagination = {},
  user,
  onView,
  onEdit,
  onDelete,
  onOpenPelaksana,
  onCopyPublicLink,
  onGeneratePdf,
  onUploadEttd,
  onPreviewPdf,
  onGenerateWord,
}) => {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-sm">
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
            <TableHeaderCell className="w-60">Nomor &amp; Tanggal Surat</TableHeaderCell>
            <TableHeaderCell>Maksud &amp; Lokasi Kegiatan</TableHeaderCell>
            <TableHeaderCell className="text-center">Pelaksana Tugas</TableHeaderCell>
            <TableHeaderCell>Sumber Pembebanan</TableHeaderCell>
            <TableHeaderCell className="text-center">Status E-TTD</TableHeaderCell>
            <TableHeaderCell className="text-center w-28">Aksi</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <TableRow key={index} className="animate-pulse">
                <TableCell className="text-center">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8 mx-auto"></div>
                </TableCell>
                <TableCell><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-44"></div></TableCell>
                <TableCell><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-52"></div></TableCell>
                <TableCell className="text-center"><div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-24 mx-auto"></div></TableCell>
                <TableCell><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div></TableCell>
                <TableCell className="text-center"><div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-20 mx-auto"></div></TableCell>
                <TableCell className="text-center"><div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-24 mx-auto"></div></TableCell>
              </TableRow>
            ))
          ) : data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-10 text-gray-500 dark:text-gray-400">
                Tidak ada data surat tugas
              </TableCell>
            </TableRow>
          ) : (
            data.map((item, index) => {
              const tujuanText = item.tujuan_kegiatan || item.judul || item.maksud || "-";
              const lokasiText = Array.isArray(item.lokasi_tujuan)
                ? item.lokasi_tujuan.length ? item.lokasi_tujuan.join(", ") : "-"
                : item.lokasi_tujuan || item.tujuan || "-";
              const tglSurat = item.tgl_surat || item.tanggal_surat || null;
              const hasPembebanan = !!(String(item.sumber_anggaran || "").trim() || String(item.kode_anggaran || "").trim());
              const pelaksanas = item.pelaksanas || item.pelaksana || [];
              const countPegawai = pelaksanas.filter((p) => (p.tipe_pelaksana || "").toLowerCase() !== "mitra").length;
              const countMitra = pelaksanas.filter((p) => (p.tipe_pelaksana || "").toLowerCase() === "mitra").length;
              const totalPelaksana = item.jumlah_pelaksana ?? pelaksanas.length;

              const userNipBaru = user?.nip_baru || user?.pegawai?.nip_baru || null;
              const pembuatNipBaru = item.pembuat?.nip_baru || item.pembuat_nip_baru || null;
              const permohonanPembuatNipBaru = item.permohonan?.pembuat?.nip_baru || item.permohonan?.pembuat_nip_baru || null;
              const isOwner = !!userNipBaru && !!pembuatNipBaru && String(pembuatNipBaru) === String(userNipBaru) && !!permohonanPembuatNipBaru && String(pembuatNipBaru) === String(permohonanPembuatNipBaru);
              const canGenerate = checkRole(user, SUPERADMIN_ROLES) || isOwner;
              const hasFileSurat = !!(item.file_path || item.file_surat_tugas);

              return (
                <TableRow key={item.slug || item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <TableCell className="text-center text-gray-500 dark:text-gray-400">
                    {(pagination.page - 1) * pagination.limit + index + 1}
                  </TableCell>

                  <TableCell>
                    <div className="font-semibold text-gray-900 dark:text-white leading-snug">{item.no_surat || "-"}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {tglSurat ? formatDateRange(tglSurat, tglSurat) : "-"}
                    </div>
                    {item.satuan_kerja?.nama && (
                      <div className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">{item.satuan_kerja.nama}</div>
                    )}
                  </TableCell>

                  <TableCell>
                    <div className="font-semibold text-gray-900 dark:text-white leading-snug">{tujuanText}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1">
                      <span className="font-medium text-gray-700 dark:text-gray-300">Lokasi:</span> {lokasiText}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-1">
                      <span className="font-medium text-gray-700 dark:text-gray-300">Waktu:</span> {formatDateRange(item.tgl_berangkat, item.tgl_pulang)}
                    </div>
                  </TableCell>

                  <TableCell className="text-center">
                    {totalPelaksana === 0 ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400">
                        0 Pelaksana
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenPelaksana(item)}
                        className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer group"
                        title="Klik untuk melihat daftar pelaksana"
                      >
                        {countPegawai > 0 && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 group-hover:bg-blue-200 dark:group-hover:bg-blue-800/60 transition-colors">
                            {countPegawai} Pegawai
                          </span>
                        )}
                        {countMitra > 0 && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 group-hover:bg-purple-200 dark:group-hover:bg-purple-800/60 transition-colors">
                            {countMitra} Mitra
                          </span>
                        )}
                        {countPegawai === 0 && countMitra === 0 && totalPelaksana > 0 && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 group-hover:bg-blue-200 dark:group-hover:bg-blue-800/60 transition-colors">
                            {totalPelaksana} Pelaksana
                          </span>
                        )}
                      </button>
                    )}
                  </TableCell>

                  <TableCell>
                    {!hasPembebanan ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                        Tanpa Pembebanan
                      </span>
                    ) : (
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white text-xs">{item.sumber_anggaran || "-"}</div>
                        {item.kode_anggaran && (
                          <div className="text-[11px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">{item.kode_anggaran}</div>
                        )}
                      </div>
                    )}
                  </TableCell>

                  <TableCell className="text-center">
                    {hasFileSurat ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50">
                        <FileCheck size={12} /> Sudah E-TTD
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50">
                        <Clock size={12} /> Belum E-TTD
                      </span>
                    )}
                  </TableCell>

                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Button intent="view" onClick={() => onView(item)} title="Lihat Detail" aria-label="Lihat Detail">
                        <Info size={20} />
                      </Button>

                      {item.public_token && (
                        <Button intent="view" onClick={() => onCopyPublicLink(item)} title="Salin Link Akses Laporan" aria-label="Salin Link Akses Laporan">
                          <Link size={20} />
                        </Button>
                      )}

                      {canGenerate && !hasFileSurat && (
                        <>
                          <Button intent="view" onClick={() => onGeneratePdf(item)} title="Generate PDF" aria-label="Generate PDF">
                            <PdfIcon width={20} height={20} />
                          </Button>
                          <Button intent="submit" onClick={() => onUploadEttd(item)} title="Upload Surat Tugas E-TTD" aria-label="Upload Surat Tugas E-TTD">
                            <Upload size={20} />
                          </Button>
                        </>
                      )}

                      {hasFileSurat && (
                        <Button intent="view" onClick={() => onPreviewPdf(item)} title="Lihat File Surat Tugas" aria-label="Lihat File Surat Tugas">
                          <PdfIcon width={20} height={20} />
                        </Button>
                      )}

                      {checkRole(user, SUPERADMIN_ROLES) && (
                        <Button intent="submit" onClick={() => onGenerateWord(item)} title="Download File Word" aria-label="Download File Word">
                          <FileText size={20} />
                        </Button>
                      )}

                      {(isOwner || checkRole(user, ADMIN_ROLES)) && (
                        <Button intent="edit" onClick={() => onEdit(item)} title="Edit Surat Tugas" aria-label="Edit Surat Tugas">
                          <Pencil size={20} />
                        </Button>
                      )}

                      {checkRole(user, SURAT_TUGAS_ADMIN_ROLES) && (
                        <Button intent="delete" onClick={() => onDelete(item)} title="Hapus Surat Tugas" aria-label="Hapus Surat Tugas">
                          <Trash2 size={20} />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
};

export default SuratTugasTable;
