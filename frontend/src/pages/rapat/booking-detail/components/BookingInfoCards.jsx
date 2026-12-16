import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Video, Users, Coffee, UtensilsCrossed } from 'lucide-react';
import Card from '../../../../components/ui/Card';
import { Table, TableBody, TableCell, TableHeaderCell, TableRow } from '../../../../components/ui/Table';
import { formatDateRange } from '../../../../lib/dateUtils';
import { getBookingRoomNames } from '../../../../utils/rapatRoomHelper';

export const Badge = ({ variant = 'gray', children }) => {
  const variants = {
    gray: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200',
    yellow: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    blue: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    green: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
    red: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    purple: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  };
  const cls = variants[variant] || variants.gray;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${cls}`}>
      {children}
    </span>
  );
};

export const formatTanggal = (val, endVal) => {
  if (!val) return '-';
  if (endVal && endVal !== val) {
    return formatDateRange(val, endVal);
  }
  const d = new Date(val);
  if (isNaN(d)) return String(val);
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
};

export const formatJam = (val) => {
  if (!val) return '-';
  return String(val).slice(0, 5).replace(':', '.') + ' WIB';
};

export const statusBadge = (status) => {
  const map = {
    draf: { variant: 'gray', text: 'Draf' },
    menunggu_approval: { variant: 'yellow', text: 'Menunggu Approval' },
    disetujui: { variant: 'blue', text: 'Disetujui' },
    dokumentasi: { variant: 'purple', text: 'Dalam Dokumentasi' },
    selesai: { variant: 'green', text: 'Selesai' },
    ditolak: { variant: 'red', text: 'Ditolak' },
  };
  const conf = map[status] || { variant: 'gray', text: status };
  return <Badge variant={conf.variant}>{conf.text}</Badge>;
};

export const jenisBadge = (jenis) => {
  if (!jenis) return <Badge variant="gray">-</Badge>;
  if (jenis === 'online') return <Badge variant="blue">Online</Badge>;
  if (jenis === 'offline') return <Badge variant="green">Offline</Badge>;
  if (jenis === 'hybrid') return <Badge variant="purple">Hybrid</Badge>;
  return <Badge variant="gray">{String(jenis)}</Badge>;
};

export const BookingInfoCards = ({ booking, pegawaiList }) => {
  const resolveNamaPegawai = (relasiObj, nipBaru) => {
    if (relasiObj?.nama) return relasiObj.nama;
    if (relasiObj?.nama_gelar) return relasiObj.nama_gelar;
    if (nipBaru && Array.isArray(pegawaiList)) {
      const p = pegawaiList.find((x) => String(x.nip_baru) === String(nipBaru));
      if (p?.nama) return p.nama;
    }
    return nipBaru || '-';
  };

  return (
    <>
      <Card title="Informasi Umum" titleClassName="text-base font-semibold">
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
          <Table>
            <TableBody>
              <TableRow>
                <TableHeaderCell className="w-1/3 bg-gray-50 dark:bg-gray-800/50">Nama Kegiatan</TableHeaderCell>
                <TableCell className="font-medium text-gray-900 dark:text-white">{booking.nama_kegiatan}</TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Tanggal</TableHeaderCell>
                <TableCell>
                  <span className="inline-flex items-center gap-2">
                    <Calendar size={14} className="text-gray-400" />
                    {formatTanggal(booking.tanggal, booking.tanggal_selesai)}
                  </span>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Waktu</TableHeaderCell>
                <TableCell>
                  <span className="inline-flex items-center gap-2">
                    <Clock size={14} className="text-gray-400" />
                    {formatJam(booking.waktu_mulai)} – {formatJam(booking.waktu_selesai)}
                  </span>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Tempat / Ruangan</TableHeaderCell>
                <TableCell>
                  <span className="inline-flex items-center gap-2">
                    <MapPin size={14} className="text-gray-400" />
                    {getBookingRoomNames(booking) || '-'}
                  </span>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Akun Zoom / Link</TableHeaderCell>
                <TableCell>
                  {booking.zoom_link ? (
                    <Link to={booking.zoom_link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:underline break-all">
                      <Video size={14} /> {booking.zoom_link}
                    </Link>
                  ) : booking.zoom_account?.meeting_id ? (
                    <span className="inline-flex items-center gap-2"><Video size={14} className="text-gray-400" />{booking.zoom_account.meeting_id}</span>
                  ) : (
                    <span className="text-gray-400">-</span>
                  )}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Jenis Rapat</TableHeaderCell>
                <TableCell>{jenisBadge(booking.jenis_rapat)}</TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Jumlah Peserta</TableHeaderCell>
                <TableCell>
                  <span className="inline-flex items-center gap-2"><Users size={14} className="text-gray-400" />{booking.jumlah_peserta || 0} orang</span>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Catatan / Keperluan</TableHeaderCell>
                <TableCell className="whitespace-pre-wrap break-words">
                  <div className="flex flex-col gap-2">
                    <div>{booking.catatan || '-'}</div>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {booking.snack_corner && <span className="inline-flex items-center gap-1 px-2 py-1 bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 rounded"><Coffee size={12} /> Snack Corner</span>}
                      {booking.snack_box && <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded"><UtensilsCrossed size={12} /> Snack Box</span>}
                      {booking.kopi_teh && <span className="inline-flex items-center gap-1 px-2 py-1 bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400 rounded"><Coffee size={12} /> Kopi & Teh</span>}
                      {booking.jumlah_konsumsi ? <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 rounded">Jumlah Konsumsi: {booking.jumlah_konsumsi}</span> : null}
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </Card>

      <Card title="Petugas Rapat" titleClassName="text-base font-semibold">
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
          <Table>
            <TableBody>
              <TableRow>
                <TableHeaderCell className="w-1/3 bg-gray-50 dark:bg-gray-800/50">Penanggung Jawab</TableHeaderCell>
                <TableCell>
                  <div className="font-medium text-gray-900 dark:text-white">{resolveNamaPegawai(booking.penanggungJawab, booking.penanggung_jawab_nip_baru)}</div>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Pemimpin Rapat</TableHeaderCell>
                <TableCell>
                  <div className="font-medium text-gray-900 dark:text-white">{resolveNamaPegawai(booking.pemimpinRapat, booking.pemimpin_rapat_nip_baru)}</div>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Notulis Rapat</TableHeaderCell>
                <TableCell>
                  <div className="font-medium text-gray-900 dark:text-white">{resolveNamaPegawai(booking.notulis, booking.notulis_nip_baru)}</div>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </Card>
    </>
  );
};
