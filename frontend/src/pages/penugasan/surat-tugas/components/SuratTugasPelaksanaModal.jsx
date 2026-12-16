import React from "react";
import { Star, Clock } from "lucide-react";
import Modal from "../../../../components/ui/Modal";
import Button from "../../../../components/ui/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../../../../components/ui/Table";
import { formatDateRange } from "../../../../lib/dateUtils";

/**
 * SuratTugasPelaksanaModal Component
 * 
 * Modal menampilkan rincian pelaksana perjalanan dinas (Pegawai / Mitra)
 * beserta lokasi, waktu, dan status kehadiran.
 */
const SuratTugasPelaksanaModal = ({
  isOpen,
  onClose,
  selectedSuratTugas,
  pelaksanaList = [],
  loading = false,
}) => {
  if (!selectedSuratTugas) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Daftar Pelaksana Surat Tugas"
      className="max-w-3xl"
    >
      <div className="space-y-4">
        {/* Header Info Singkat */}
        <div className="bg-gray-50 dark:bg-gray-800/70 rounded-xl p-3.5 text-sm space-y-1.5 border border-gray-100 dark:border-gray-700/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-semibold text-gray-900 dark:text-white text-base">
              {selectedSuratTugas.no_surat || "-"}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {selectedSuratTugas.tgl_surat
                ? formatDateRange(selectedSuratTugas.tgl_surat, selectedSuratTugas.tgl_surat)
                : "-"}
            </div>
          </div>
          <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
            {selectedSuratTugas.tujuan_kegiatan || selectedSuratTugas.judul || selectedSuratTugas.maksud || "-"}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 flex flex-wrap gap-x-4 gap-y-1 pt-1 border-t border-gray-200/60 dark:border-gray-700/60">
            <span>
              Satuan Kerja: <span className="font-medium text-gray-700 dark:text-gray-300">{selectedSuratTugas.satuan_kerja?.nama || "-"}</span>
            </span>
            <span>
              Lokasi: <span className="font-medium text-gray-700 dark:text-gray-300">
                {Array.isArray(selectedSuratTugas.lokasi_tujuan)
                  ? selectedSuratTugas.lokasi_tujuan.join(", ")
                  : selectedSuratTugas.lokasi_tujuan || selectedSuratTugas.tujuan || "-"}
              </span>
            </span>
            <span>
              Waktu: <span className="font-medium text-gray-700 dark:text-gray-300">
                {formatDateRange(selectedSuratTugas.tgl_berangkat, selectedSuratTugas.tgl_pulang)}
              </span>
            </span>
          </div>
        </div>

        {/* Tabel Pelaksana */}
        {loading && pelaksanaList.length === 0 ? (
          <div className="flex items-center justify-center py-8 text-gray-500 dark:text-gray-400 text-sm">
            <Clock size={16} className="animate-spin mr-2" />
            Memuat data pelaksana...
          </div>
        ) : pelaksanaList.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400 text-sm">
            Tidak ada data pelaksana
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 text-sm">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
                  <TableHeaderCell>Nama</TableHeaderCell>
                  <TableHeaderCell>Lokasi / Tujuan</TableHeaderCell>
                  <TableHeaderCell>Waktu</TableHeaderCell>
                  <TableHeaderCell className="text-center">Kehadiran</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pelaksanaList.map((p, idx) => {
                  const isMitra = (p.tipe_pelaksana || "").toLowerCase() === "mitra";
                  const nama = p.pegawai?.nama_gelar || p.pegawai?.nama || p.mitra?.nama || p.nama || p.nip_nik || "-";
                  const nipNik = p.pegawai?.nip_baru || p.mitra?.nik_nip || p.nip_nik || "-";
                  const lokasiTujuan = p.lokasi_tujuan || selectedSuratTugas.lokasi_tujuan || selectedSuratTugas.tujuan || "-";
                  const waktuText = formatDateRange(
                    p.tgl_berangkat || selectedSuratTugas.tgl_berangkat,
                    p.tgl_pulang || selectedSuratTugas.tgl_pulang
                  );
                  const isHadir = p.status_kehadiran === true || p.status_kehadiran === 1 || p.status_kehadiran === "1";

                  return (
                    <TableRow key={p.id || idx}>
                      <TableCell className="text-center text-gray-500 dark:text-gray-400 text-xs">
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900 dark:text-white text-sm">{nama}</span>
                          {p.is_ketua_tim && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                              <Star size={11} className="fill-amber-500 text-amber-500" />
                              Ketua Tim
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">{nipNik}</span>
                          <span
                            className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-medium ${
                              isMitra
                                ? "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300"
                                : "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                            }`}
                          >
                            {p.tipe_pelaksana || "Organik"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-gray-700 dark:text-gray-300">
                          {Array.isArray(lokasiTujuan) ? lokasiTujuan.join(", ") : lokasiTujuan}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-gray-700 dark:text-gray-300 whitespace-nowrap">{waktuText}</span>
                      </TableCell>
                      <TableCell className="text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                            isHadir
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                              : "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300"
                          }`}
                        >
                          {isHadir ? "Berangkat" : "Tidak Berangkat"}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <Button variant="outline" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default SuratTugasPelaksanaModal;
