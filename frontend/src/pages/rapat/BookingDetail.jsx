import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Users,
  Video,
  MapPin,
  FileText,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Download,
  FileArchive,
  Coffee,
  UtensilsCrossed,
  Pencil,
  Trash2,
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import PageLoading from '../../components/ui/PageLoading';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../components/ui/Table';
import { RichTextContent } from '../../components/ui/RichTextEditor';
import { showAlert } from '../../lib/sweetalert';
import api from '../../lib/axios';
import { getRapatBooking, downloadAllRapatDocuments, deleteRapatBooking } from '../../services/rapatService';
import { lookupPegawai } from '../../services/pegawaiService';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import {
  RAPAT_ADMIN_ROLES,
  RAPAT_ADMIN_OR_SUPERADMIN_ROLES,
  RAPAT_OPERATOR_TI_ROLES,
  RAPAT_OPERATOR_UMUM_ROLES,
} from '../../constants/roles';
import { formatDateRange } from '../../lib/dateUtils';

const Badge = ({ variant = 'gray', children }) => {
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

const formatTanggal = (val, endVal) => {
  if (!val) return '-';
  if (endVal && endVal !== val) {
    return formatDateRange(val, endVal);
  }
  const d = new Date(val);
  if (isNaN(d)) return String(val);
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
};

const formatJam = (val) => {
  if (!val) return '-';
  return String(val).slice(0, 5).replace(':', '.') + ' WIB';
};

const formatApprovalWaktu = (val) => {
  if (!val) return '-';
  const d = new Date(val);
  if (isNaN(d)) return String(val).replace('T', ' ');
  const tgl = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
  const jam = String(d.toTimeString?.() || d.toLocaleTimeString?.() || val).slice(0, 5).replace(':', '.') + ' WIB';
  return `${tgl}, ${jam}`;
};

const statusBadge = (status) => {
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

const jenisBadge = (jenis) => {
  if (!jenis) return <Badge variant="gray">-</Badge>;
  if (jenis === 'online') return <Badge variant="blue">Online</Badge>;
  if (jenis === 'offline') return <Badge variant="green">Offline</Badge>;
  if (jenis === 'hybrid') return <Badge variant="purple">Hybrid</Badge>;
  return <Badge variant="gray">{String(jenis)}</Badge>;
};

const namaPegawai = (p) => {
  if (!p) return '-';
  if (p.nama) return p.nama;
  if (p.nama_gelar) return p.nama_gelar;
  return '-';
};

const resolveNamaPegawai = (relasiObj, nipBaru, pegawaiList = []) => {
  const direct = namaPegawai(relasiObj);
  if (direct && direct !== '-') return direct;
  if (nipBaru && Array.isArray(pegawaiList)) {
    const p = pegawaiList.find(x => String(x.nip_baru) === String(nipBaru));
    if (p && p.nama) return p.nama;
  }
  return nipBaru || '-';
};

const downloadDocument = async (docId, fileName) => {
  try {
    const response = await api.get(`/rapat/documents/${docId}/download`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName || `document-${docId}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error(error);
    showAlert.error(error?.response?.data?.message || 'Gagal mengunduh dokumen');
  }
};

const downloadZip = async (slugOrId) => {
  try {
    const res = await downloadAllRapatDocuments(slugOrId);
    const cd = res.headers['content-disposition'] || '';
    let fileName = `dokumen-rapat.zip`;
    const match = cd.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
    if (match && match[1]) {
      fileName = match[1].replace(/['"]/g, '');
    }
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error(error);
    showAlert.error(error?.response?.data?.message || 'Gagal mengunduh ZIP');
  }
};

const RapatBookingDetail = () => {
  const navigate = useNavigate();
  const { slug } = useParams();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(null);
  const [pegawaiList, setPegawaiList] = useState([]);
  const [downloadingZip, setDownloadingZip] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [res, pegRes] = await Promise.all([
          getRapatBooking(slug),
          lookupPegawai({ per_page: 2000, active_only: 1 }).catch(() => ({ data: [] }))
        ]);
        setBooking(res.data);
        const pegData = pegRes?.data?.data || pegRes?.data || [];
        setPegawaiList(Array.isArray(pegData) ? pegData : []);
      } catch (error) {
        console.error(error);
        showAlert.error('Gagal memuat data detail booking');
        navigate('/rapat/booking');
      } finally {
        setLoading(false);
      }
    };
    if (slug) load();
  }, [slug, navigate]);

  const groupDocs = (list) => {
    const result = {
      undangan: [],
      daftar_hadir: [],
      notulensi: [],
      dokumentasi: [],
      lainnya: [],
    };
    (list || []).forEach(d => {
      const key = Object.prototype.hasOwnProperty.call(result, d.jenis_dokumen) ? d.jenis_dokumen : 'lainnya';
      result[key].push(d);
    });
    return result;
  };

  const canSubmit = () => {
    if (!booking || booking.status !== 'disetujui') return false;
    if (!user) return false;
    if (checkRole(user, RAPAT_ADMIN_ROLES)) return true;
    const userNipBaru = user?.nip_baru || user?.pegawai?.nip_baru || null;
    if (!userNipBaru) return false;
    const nipA = String(userNipBaru);
    const candidates = [
      booking.pembuat_booking_nip_baru,
      booking.notulis_nip_baru,
      booking.penanggung_jawab_nip_baru,
    ];
    return candidates.some(n => n && String(n) === nipA);
  };

  const isBookingCreator = (b = booking) => {
    if (!b || !user) return false;
    const userEmail = (user.email || '').toString().trim().toLowerCase();
    const createdBy = (b.created_by_email || '').toString().trim().toLowerCase();
    if (userEmail && createdBy && userEmail === createdBy) return true;
    const userNip = user.nip_baru || user.pegawai?.nip_baru || null;
    if (userNip && b.pembuat_booking_nip_baru) {
      if (String(userNip) === String(b.pembuat_booking_nip_baru)) return true;
    }
    if (user.id && b.user_id && String(user.id) === String(b.user_id)) return true;
    if (user.id && b.created_by && String(user.id) === String(b.created_by)) return true;
    return false;
  };

  const canEdit = () => {
    if (!booking || !user) return false;
    if (checkRole(user, RAPAT_ADMIN_OR_SUPERADMIN_ROLES)) return true;
    return isBookingCreator() && (booking.status === 'draf' || booking.status === 'draft');
  };

  const canDelete = () => {
    if (!booking || !user) return false;
    if (checkRole(user, RAPAT_ADMIN_OR_SUPERADMIN_ROLES)) return true;

    const statusLower = String(booking.status || '').trim().toLowerCase();
    const hasApprovedRecord =
      Array.isArray(booking.approvals) &&
      booking.approvals.some((a) => String(a.status || '').trim().toLowerCase() === 'approve');
    const isApprovedBooking =
      statusLower === 'disetujui' || (statusLower !== 'selesai' && hasApprovedRecord);
    const isOperatorRapat =
      checkRole(user, RAPAT_OPERATOR_TI_ROLES) || checkRole(user, RAPAT_OPERATOR_UMUM_ROLES);
    if (isOperatorRapat && isApprovedBooking) {
      return true;
    }

    return isBookingCreator() && (statusLower === 'draf' || statusLower === 'draft');
  };

  const handleEdit = () => {
    if (!canEdit()) {
      showAlert.error('Anda tidak memiliki izin untuk mengedit booking ini.');
      return;
    }
    navigate(`/rapat/booking/edit/${booking.slug || booking.id}`);
  };

  const handleDelete = async () => {
    if (!canDelete()) {
      showAlert.error('Anda tidak memiliki izin untuk menghapus booking ini.');
      return;
    }
    try {
      const confirm = await showAlert.confirm(
        'Hapus Booking Rapat',
        'Data booking rapat dan data peserta akan dihapus secara permanen. Apakah Anda yakin ingin melanjutkan?'
      );
      if (!confirm) return;
      await deleteRapatBooking(booking.slug || booking.id);
      showAlert.success('Booking rapat berhasil dihapus.');
      navigate('/rapat/booking');
    } catch (e) {
        console.error(e);
        showAlert.error(e?.response?.data?.message || 'Gagal menghapus booking rapat.');
      }
  };

  const docsReady = () => booking && booking.documents && booking.documents.length > 0;

  if (loading || !booking) {
    return <Layout><PageLoading visible={true} /></Layout>;
  }

  const groupedDocs = groupDocs(booking.documents);
  const approvalTI = booking.approvals?.find?.(a => a.jenis_approval === 'ti');
  const approvalUmum = booking.approvals?.find?.(a => a.jenis_approval === 'umum');

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          icon={<Calendar size={22} />}
          title="Detail Booking Rapat"
          subtitle="Informasi lengkap booking rapat beserta detail dokumen dan tindak lanjut."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Rapat', to: '/rapat/booking' },
            { label: 'Booking', to: '/rapat/booking' },
            { label: 'Detail', to: '#' }
          ]}
        />

        {/* Header informasi singkat */}
        <Card className="p-5">
          <div className="flex flex-col lg:flex-row lg:items-start gap-4 justify-between">
            <div className="space-y-1 flex-1">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{booking.nama_kegiatan}</h2>
              <div className="flex flex-wrap gap-2">
                {jenisBadge(booking.jenis_rapat)}
                {statusBadge(booking.status)}
                <Badge variant="gray">{formatTanggal(booking.tanggal, booking.tanggal_selesai)}</Badge>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Booking dibuat pada {booking.created_at ? String(booking.created_at).slice(0, 10) : '-'} oleh {resolveNamaPegawai(booking.pembuatBooking, booking.pembuat_booking_nip_baru, pegawaiList)}.
              </p>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Kolom utama */}
          <div className="lg:col-span-2 space-y-6">
            {/* Informasi Umum */}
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
                        <span className="inline-flex items-center gap-2"><Calendar size={14} className="text-gray-400" />{formatTanggal(booking.tanggal, booking.tanggal_selesai)}</span>
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Waktu</TableHeaderCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-2"><Clock size={14} className="text-gray-400" />{formatJam(booking.waktu_mulai)} – {formatJam(booking.waktu_selesai)}</span>
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Tempat / Ruangan</TableHeaderCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-2"><MapPin size={14} className="text-gray-400" />{booking.rapat_room?.nama_room || '-'}</span>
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

            {/* Petugas Rapat */}
            <Card title="Petugas Rapat" titleClassName="text-base font-semibold">
              <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
                <Table>
                  <TableBody>
                    <TableRow>
                      <TableHeaderCell className="w-1/3 bg-gray-50 dark:bg-gray-800/50">Penanggung Jawab</TableHeaderCell>
                      <TableCell>
                        <div className="font-medium text-gray-900 dark:text-white">{resolveNamaPegawai(booking.penanggungJawab, booking.penanggung_jawab_nip_baru, pegawaiList)}</div>
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Pemimpin Rapat</TableHeaderCell>
                      <TableCell>
                        <div className="font-medium text-gray-900 dark:text-white">{resolveNamaPegawai(booking.pemimpinRapat, booking.pemimpin_rapat_nip_baru, pegawaiList)}</div>
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Notulis Rapat</TableHeaderCell>
                      <TableCell>
                        <div className="font-medium text-gray-900 dark:text-white">{resolveNamaPegawai(booking.notulis, booking.notulis_nip_baru, pegawaiList)}</div>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </Card>

            {/* Daftar Peserta Rapat */}
            <Card
              title={`Daftar Peserta Rapat (${Array.isArray(booking.peserta) ? booking.peserta.length : 0} orang)`}
              titleClassName="text-base font-semibold"
            >
              <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
                {!booking.peserta || booking.peserta.length === 0 ? (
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
                      {booking.peserta.map((p, idx) => (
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

            {/* Dokumentasi File */}
            <Card title="Dokumentasi File" titleClassName="text-base font-semibold">
              <div className="space-y-5">
                {docsReady() ? (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Total {booking.documents.length} file dokumen tersedia untuk diunduh.
                      </p>
                      <button
                        type="button"
                        onClick={async () => {
                          setDownloadingZip(true);
                          try {
                            await downloadZip(booking.slug || booking.id);
                          } finally {
                            setDownloadingZip(false);
                          }
                        }}
                        disabled={downloadingZip}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-sm font-medium transition-colors shadow-sm"
                      >
                        <FileArchive size={16} />
                        {downloadingZip ? 'Sedang menyiapkan...' : 'Download ZIP Semua'}
                      </button>
                    </div>

                    {(['undangan', 'daftar_hadir', 'notulensi', 'dokumentasi']).map((jenis) => {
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
                                    onClick={() => downloadDocument(doc.id, doc.nama_file || `${jenis}-${doc.id}.pdf`)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-600 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 transition-colors flex-shrink-0"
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

                    {(booking.notulen_content || booking.notulen) && (
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <FileText size={14} className="text-gray-500" />
                          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Ringkasan Notulensi</h3>
                        </div>
                        <div className="pl-6 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                          <RichTextContent content={booking.notulen_content || booking.notulen} />
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 p-10 text-center">
                    <FileText size={36} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                    <p className="text-gray-500 dark:text-gray-400">
                      Belum ada dokumen yang diunggah.
                    </p>
                    {canSubmit() && (
                      <p className="mt-2 text-sm text-gray-400">
                        Gunakan tombol Submit Dokumen di halaman Booking untuk mengunggah dokumen.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </Card>

            {/* Tindak Lanjut */}
            {booking.tindakLanjut && booking.tindakLanjut.length > 0 && (
              <Card title="Tindak Lanjut" titleClassName="text-base font-semibold">
                <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeaderCell className="w-12 bg-gray-50 dark:bg-gray-800/50 text-center">#</TableHeaderCell>
                        <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Uraian</TableHeaderCell>
                        <TableHeaderCell className="w-56 bg-gray-50 dark:bg-gray-800/50">PIC / Penanggung Jawab</TableHeaderCell>
                        <TableHeaderCell className="w-24 bg-gray-50 dark:bg-gray-800/50 text-center">Progress</TableHeaderCell>
                        <TableHeaderCell className="w-32 bg-gray-50 dark:bg-gray-800/50">Status</TableHeaderCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {booking.tindakLanjut.map((tl, idx) => (
                        <TableRow key={tl.id}>
                          <TableCell className="text-center text-gray-500">{idx + 1}</TableCell>
                          <TableCell className="break-words max-w-md">
                            <RichTextContent content={tl.uraian} />
                          </TableCell>
                          <TableCell>
                            <div className="font-medium text-gray-900 dark:text-white">{namaPegawai(tl.penanggungJawab)}</div>
                            <div className="text-xs text-gray-500 font-mono mt-0.5">{tl.penanggung_jawab_nip_baru || '-'}</div>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="w-full max-w-[100px] mx-auto h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500" style={{ width: `${tl.progress || 0}%` }} />
                            </div>
                            <div className="text-xs text-gray-500 mt-1">{tl.progress || 0}%</div>
                          </TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              (tl.status || '').toLowerCase() === 'selesai' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' :
                              (tl.status || '').toLowerCase() === 'sedang' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                              'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                            }`}>
                              {(tl.status || '-').replace(/^\w/, c => c.toUpperCase())}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card title="Ringkasan" titleClassName="text-base font-semibold">
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Status</span>
                  {statusBadge(booking.status)}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Jenis</span>
                  {jenisBadge(booking.jenis_rapat)}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Dokumen</span>
                  <span className="font-medium">{booking.documents?.length || 0} file</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Tindak Lanjut</span>
                  <span className="font-medium">{booking.tindakLanjut?.length || 0} item</span>
                </div>
                {(canEdit() || canDelete()) && (
                  <div className="pt-3 mt-3 border-t border-gray-200 dark:border-gray-700 flex flex-col gap-2">
                    {canEdit() && (
                      <button
                        type="button"
                        onClick={handleEdit}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800/40 dark:text-blue-300 transition-colors"
                      >
                        <Pencil size={16} /> Edit Booking
                      </button>
                    )}
                    {canDelete() && (
                      <button
                        type="button"
                        onClick={handleDelete}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-900/20 dark:border-red-800/40 dark:text-red-300 transition-colors"
                      >
                        <Trash2 size={16} /> Hapus Booking
                      </button>
                    )}
                  </div>
                )}
              </div>
            </Card>

            {canSubmit() && (
              <Card className="!p-0 overflow-hidden">
                <div className="p-4 bg-gradient-to-br from-primary/10 to-primary/5 dark:from-primary/20 dark:to-primary/10 border-b border-primary/20 dark:border-primary/30">
                  <p className="text-sm font-semibold text-primary">Sudah siap dokumen?</p>
                  <p className="text-xs text-primary/80 dark:text-primary-light/80 mt-0.5">Lengkapi dokumentasi dan tindak lanjut hasil rapat.</p>
                </div>
                <div className="p-4">
                  <button
                    type="button"
                    onClick={() => navigate(`/rapat/booking/submit/${booking.slug || booking.id}`)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium transition-colors shadow-sm"
                  >
                    <FileText size={16} /> Submit Dokumen Rapat
                  </button>
                </div>
              </Card>
            )}

            {/* Status Approval */}
            <Card title="Status Approval" titleClassName="text-base font-semibold">
              <div className="space-y-4 text-sm">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 dark:text-white">Approval Umum</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Offline / Hybrid</p>
                    </div>
                    <div className="text-right shrink-0">
                      {booking.jenis_rapat === 'online' ? (
                        <span className="text-gray-400 text-xs">Tidak diperlukan</span>
                      ) : approvalUmum ? (
                        approvalUmum.status === 'approve'
                          ? <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium text-xs"><CheckCircle2 size={14} /> Disetujui</span>
                          : <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-medium text-xs"><XCircle size={14} /> Ditolak</span>
                      ) : <span className="inline-flex items-center gap-1 text-yellow-600 dark:text-yellow-400 font-medium text-xs"><AlertCircle size={14} /> Menunggu</span>}
                    </div>
                  </div>
                  {approvalUmum?.catatan && (
                    <div className="whitespace-pre-wrap break-words text-xs text-gray-600 dark:text-gray-400 px-2 py-1.5 rounded-md bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/40">
                      {approvalUmum.catatan}
                    </div>
                  )}
                  {approvalUmum?.approved_at && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">{formatApprovalWaktu(approvalUmum.approved_at)}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-gray-700 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 dark:text-white">Approval TI</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Online / Hybrid</p>
                    </div>
                    <div className="text-right shrink-0">
                      {booking.jenis_rapat === 'offline' ? (
                        <span className="text-gray-400 text-xs">Tidak diperlukan</span>
                      ) : approvalTI ? (
                        approvalTI.status === 'approve'
                          ? <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium text-xs"><CheckCircle2 size={14} /> Disetujui</span>
                          : <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-medium text-xs"><XCircle size={14} /> Ditolak</span>
                      ) : <span className="inline-flex items-center gap-1 text-yellow-600 dark:text-yellow-400 font-medium text-xs"><AlertCircle size={14} /> Menunggu</span>}
                    </div>
                  </div>
                  {approvalTI?.catatan && (
                    <div className="whitespace-pre-wrap break-words text-xs text-gray-600 dark:text-gray-400 px-2 py-1.5 rounded-md bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/40">
                      {approvalTI.catatan}
                    </div>
                  )}
                  {approvalTI?.approved_at && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">{formatApprovalWaktu(approvalTI.approved_at)}</p>
                  )}
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default RapatBookingDetail;
