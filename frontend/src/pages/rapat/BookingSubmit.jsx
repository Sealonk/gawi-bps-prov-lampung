import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Users,
  Video,
  MapPin,
  FileText,
  Plus,
  Trash2,
  CheckCircle2,
  Info as InfoIcon,
  Upload,
  Download,
  Save,
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import PageLoading from '../../components/ui/PageLoading';
import Modal from '../../components/ui/Modal';
import SearchableSelect from '../../components/ui/SearchableSelect';
import RichTextEditor, { RichTextContent } from '../../components/ui/RichTextEditor';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../components/ui/Table';
import { showAlert } from '../../lib/sweetalert';
import { getRapatBooking, submitRapatBooking, saveDraftRapatBooking } from '../../services/rapatService';
import { lookupPegawai } from '../../services/pegawaiService';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { RAPAT_ADMIN_ROLES } from '../../constants/roles';

const formatTanggal = (val) => {
  if (!val) return '-';
  const d = new Date(val);
  if (isNaN(d)) return String(val);
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
};

const formatJam = (val) => {
  if (!val) return '-';
  return String(val).slice(0, 5).replace(':', '.') + ' WIB';
};

const namaPegawai = (p) => {
  if (!p) return '-';
  if (p.nama) return p.nama;
  if (p.nama_gelar) return p.nama_gelar;
  return '-';
};

const resolveNamaPegawai = (bookingRelasiObj, nipBaru, pegawaiListArr) => {
  const direct = namaPegawai(bookingRelasiObj);
  if (direct && direct !== '-') return direct;
  if (!nipBaru) return '-';
  const p = (pegawaiListArr || []).find(x => String(x.nip_baru) === String(nipBaru));
  if (p) return namaPegawai(p);
  return nipBaru;
};

const MAX_FILE_BYTES = 3 * 1024 * 1024;

const validateFile = (file) => {
  if (!file) return null;
  if (file.type !== 'application/pdf') {
    return `File "${file.name}" harus berformat PDF.`;
  }
  if (file.size > MAX_FILE_BYTES) {
    return `File "${file.name}" melebihi batas maksimal 3 MB.`;
  }
  return null;
};

const StepIndicator = ({ steps, currentStep }) => (
  <div className="flex items-center justify-between w-full mb-6">
    {steps.map((step, idx) => {
      const isActive = currentStep === step.id;
      const isCompleted = currentStep > step.id;
      const isLast = idx === steps.length - 1;
      return (
        <React.Fragment key={step.id}>
          <div className="flex-1 flex flex-col items-center">
            <div
              className={`flex items-center justify-center w-10 h-10 rounded-full text-sm font-semibold ${
                isActive
                  ? 'bg-primary text-white shadow-md'
                  : isCompleted
                  ? 'bg-primary text-white'
                  : 'bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
              }`}
            >
              {isCompleted ? <CheckCircle2 size={18} /> : step.id}
            </div>
            <div className={`mt-2 text-xs font-medium text-center ${isActive || isCompleted ? 'text-primary' : 'text-gray-400'}`}>
              {step.label}
            </div>
          </div>
          {!isLast && (
            <div className={`flex-1 h-0.5 mx-2 ${isCompleted ? 'bg-primary' : 'bg-gray-200 dark:bg-gray-700'}`} />
          )}
        </React.Fragment>
      );
    })}
  </div>
);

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

const RapatBookingSubmit = () => {
  const navigate = useNavigate();
  const { slug } = useParams();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(null);
  const [pegawaiList, setPegawaiList] = useState([]);
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Dokumen & Tindak Lanjut
  const [files, setFiles] = useState({
    undangan: null,
    daftar_hadir: null,
    notulensi_file: null,
    dokumentasi: [],
  });
  const [notulensi, setNotulensi] = useState('');
  const [statusTindakLanjut, setStatusTindakLanjut] = useState('proses');
  const [tindakLanjut, setTindakLanjut] = useState([]);

  // Modal tambah tindak lanjut
  const [tlModalOpen, setTlModalOpen] = useState(false);
  const [tlForm, setTlForm] = useState({
    uraian: '',
    penanggung_jawab_nip_baru: '',
    status: 'draft',
  });
  const [tlEditIndex, setTlEditIndex] = useState(-1);

  const steps = [
    { id: 1, label: 'Informasi Umum' },
    { id: 2, label: 'Dokumentasi & Tindak Lanjut' },
    { id: 3, label: 'Review & Submit' },
  ];

  useEffect(() => {
    const load = async () => {
      try {
        const [resB, resP] = await Promise.all([
          getRapatBooking(slug),
          lookupPegawai({ per_page: 1000, active_only: 1 }),
        ]);
        const bookingData = resB.data;

        const userNipBaru = user
          ? (user.nip_baru || user.pegawai?.nip_baru || null)
          : null;
        const isRapatAdmin = user && checkRole(user, RAPAT_ADMIN_ROLES);
        let canSubmit = !!isRapatAdmin;
        if (!canSubmit && userNipBaru) {
          const nipA = String(userNipBaru);
          canSubmit = [
            bookingData?.pembuat_booking_nip_baru,
            bookingData?.notulis_nip_baru,
            bookingData?.penanggung_jawab_nip_baru,
          ].some(n => n && String(n) === nipA);
        }

        if (!canSubmit) {
          showAlert.error('Hanya pembuat booking, notulis, atau penanggung jawab rapat yang dapat submit dokumen.');
          navigate(`/rapat/booking/view/${slug}`);
          return;
        }

        setBooking(bookingData);
        const items = resP.data?.data || resP.data || [];
        setPegawaiList([...items].sort((a, b) => String(a.nama || '').localeCompare(String(b.nama || ''), 'id')));
      } catch (error) {
        console.error(error);
        showAlert.error('Gagal memuat data booking');
        navigate('/rapat/booking');
      } finally {
        setLoading(false);
      }
    };
    if (slug) load();
  }, [slug, navigate, user]);

  const pegawaiOptions = useMemo(() => {
    return pegawaiList.map(p => ({
      value: p.nip_baru,
      label: p.nama || p.nama_gelar || '-',
      jabatan: p.jabatan || '',
    }));
  }, [pegawaiList]);

  const nextStep = () => {
    if (currentStep === 1) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(3);
    }
  };

  const prevStep = () => setCurrentStep(prev => Math.max(1, prev - 1));

  // Modal Tindak Lanjut
  const openAddTl = () => {
    setTlForm({
      uraian: '',
      penanggung_jawab_nip_baru: '',
      status: 'draft',
    });
    setTlEditIndex(-1);
    setTlModalOpen(true);
  };

  const openEditTl = (index) => {
    const item = tindakLanjut[index];
    setTlForm({
      uraian: item.uraian || '',
      penanggung_jawab_nip_baru: item.penanggung_jawab_nip_baru || '',
      status: item.status || 'draft',
    });
    setTlEditIndex(index);
    setTlModalOpen(true);
  };

  const saveTl = () => {
    const plainText = (tlForm.uraian || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
    if (!plainText) {
      showAlert.warning('Uraian tindak lanjut harus diisi.');
      return;
    }
    const pj = pegawaiList.find(p => String(p.nip_baru) === String(tlForm.penanggung_jawab_nip_baru));
    const nama = pj ? (pj.nama || pj.nama_gelar || '') : '';
    const data = {
      id: Date.now(),
      uraian: tlForm.uraian.trim(),
      penanggung_jawab_nip_baru: tlForm.penanggung_jawab_nip_baru || '',
      penanggung_jawab_nama: nama,
      status: tlForm.status || 'draft',
    };
    if (tlEditIndex >= 0) {
      setTindakLanjut(prev => prev.map((t, i) => (i === tlEditIndex ? { ...t, ...data, id: t.id } : t)));
    } else {
      setTindakLanjut(prev => [...prev, data]);
    }
    setTlModalOpen(false);
  };

  const removeTl = (index) => {
    setTindakLanjut(prev => prev.filter((_, i) => i !== index));
  };

  const getNamaPegawaiByNip = (nip) => {
    if (!nip) return '-';
    const p = pegawaiList.find(x => String(x.nip_baru) === String(nip));
    return namaPegawai(p);
  };

  const handleFilesChange = (key, fileList) => {
    if (key === 'dokumentasi') {
      const arr = Array.from(fileList || []);
      for (const f of arr) {
        const err = validateFile(f);
        if (err) {
          showAlert.warning(err);
          return;
        }
      }
      setFiles(prev => ({ ...prev, dokumentasi: arr }));
      return;
    }
    const f = fileList?.[0] || null;
    if (f) {
      const err = validateFile(f);
      if (err) {
        showAlert.warning(err);
        return;
      }
    }
    setFiles(prev => ({ ...prev, [key]: f }));
  };

  const buildSubmissionFormData = () => {
    const formData = new FormData();
    formData.append('notulensi', notulensi || '');
    formData.append('status_tindak_lanjut', statusTindakLanjut || 'proses');

    if (files.undangan) formData.append('undangan', files.undangan);
    if (files.daftar_hadir) formData.append('daftar_hadir', files.daftar_hadir);
    if (files.notulensi_file) formData.append('notulensi_file', files.notulensi_file);
    (files.dokumentasi || []).forEach(f => formData.append('dokumentasi[]', f));

    tindakLanjut.forEach((tl, index) => {
      if (tl.uraian) {
        formData.append(`tindak_lanjut[${index}][uraian]`, tl.uraian);
        if (tl.penanggung_jawab_nip_baru) {
          formData.append(`tindak_lanjut[${index}][penanggung_jawab_nip_baru]`, tl.penanggung_jawab_nip_baru);
        }
        if (tl.penanggung_jawab_nama) {
          formData.append(`tindak_lanjut[${index}][penanggung_jawab_nama]`, tl.penanggung_jawab_nama);
        }
        formData.append(`tindak_lanjut[${index}][status]`, tl.status || 'draft');
      }
    });

    return formData;
  };

  const handleSaveDraft = async () => {
    const errors = [];
    if (files.undangan) errors.push(validateFile(files.undangan));
    if (files.daftar_hadir) errors.push(validateFile(files.daftar_hadir));
    if (files.notulensi_file) errors.push(validateFile(files.notulensi_file));
    (files.dokumentasi || []).forEach(f => errors.push(validateFile(f)));
    const firstErr = errors.find(Boolean);
    if (firstErr) {
      showAlert.warning(firstErr);
      return;
    }
    setSubmitting(true);
    showAlert.loading('Menyimpan draft dokumen rapat...');
    try {
      const formData = buildSubmissionFormData();
      await saveDraftRapatBooking(booking.slug || booking.id, formData);
      showAlert.close();
      showAlert.success('Draft dokumen rapat berhasil disimpan.');
    } catch (error) {
      showAlert.close();
      console.error(error);
      showAlert.error(error.response?.data?.message || 'Gagal menyimpan draft dokumen rapat.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    const errors = [];
    if (files.undangan) errors.push(validateFile(files.undangan));
    if (files.daftar_hadir) errors.push(validateFile(files.daftar_hadir));
    if (files.notulensi_file) errors.push(validateFile(files.notulensi_file));
    (files.dokumentasi || []).forEach(f => errors.push(validateFile(f)));
    const firstErr = errors.find(Boolean);
    if (firstErr) {
      showAlert.warning(firstErr);
      return;
    }

    const conf = await showAlert.confirm(
      'Submit Dokumen Rapat',
      'Pastikan semua data dan lampiran sudah benar. Apakah Anda yakin ingin submit dokumen rapat ini?',
      'Ya, Submit!'
    );
    if (!conf.isConfirmed) return;

    setSubmitting(true);
    showAlert.loading('Mengirim dokumen rapat...');
    try {
      const formData = buildSubmissionFormData();
      await submitRapatBooking(booking.slug || booking.id, formData);
      showAlert.close();
      showAlert.success('Dokumen rapat berhasil disubmit.');
      navigate('/rapat/booking');
    } catch (error) {
      showAlert.close();
      console.error(error);
      showAlert.error(error.response?.data?.message || 'Gagal mengirim dokumen rapat.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !booking) {
    return <Layout><PageLoading visible={true} /></Layout>;
  }

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          icon={<Upload size={22} />}
          title="Submit Dokumen Rapat"
          subtitle="Lengkapi dokumentasi dan tindak lanjut sebelum submit."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Rapat', to: '/rapat/booking' },
            { label: 'Booking', to: '/rapat/booking' },
            { label: 'Submit Dokumen', to: '#' }
          ]}
        />

        <Card className="p-6">
          <StepIndicator steps={steps} currentStep={currentStep} />

          {/* Step 1: Informasi Umum */}
          {currentStep === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
                  <InfoIcon size={18} className="text-primary" />
                  Informasi Umum Rapat
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                  Tinjau kembali informasi umum rapat sebelum melengkapi dokumen.
                </p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                <Table>
                  <TableBody>
                    <TableRow>
                      <TableHeaderCell className="w-1/4 bg-gray-50 dark:bg-gray-800/50 align-top">Nama Kegiatan</TableHeaderCell>
                      <TableCell colSpan={3} className="font-medium text-gray-900 dark:text-white">{booking.nama_kegiatan}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Tanggal</TableHeaderCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-2"><Calendar size={14} className="text-gray-400" />{formatTanggal(booking.tanggal)}</span>
                      </TableCell>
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
                      <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Link Zoom</TableHeaderCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-2"><Video size={14} className="text-gray-400" />
                          <span className="text-blue-600 dark:text-blue-400 break-all">{booking.zoom_link || booking.zoom_account?.meeting_id || '-'}</span>
                        </span>
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Jenis Rapat</TableHeaderCell>
                      <TableCell className="capitalize font-medium">{booking.jenis_rapat}</TableCell>
                      <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Jumlah Peserta</TableHeaderCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-2"><Users size={14} className="text-gray-400" />{booking.jumlah_peserta || 0} orang</span>
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Pemimpin Rapat</TableHeaderCell>
                      <TableCell className="font-medium">{resolveNamaPegawai(booking.pemimpinRapat, booking.pemimpin_rapat_nip_baru, pegawaiList)}</TableCell>
                      <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Notulis Rapat</TableHeaderCell>
                      <TableCell className="font-medium">{resolveNamaPegawai(booking.notulis, booking.notulis_nip_baru, pegawaiList)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>

              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => navigate('/rapat/booking')}>
                  Batal
                </Button>
                <Button onClick={nextStep}>Selanjutnya</Button>
              </div>
            </div>
          )}

          {/* Step 2: Dokumentasi & Tindak Lanjut */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Dokumentasi Rapat</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Unggah dokumen pendukung rapat (hanya PDF, maksimal 3 MB per file).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FileField
                  label="Undangan"
                  value={files.undangan}
                  onChange={(e) => handleFilesChange('undangan', e.target.files)}
                />
                <FileField
                  label="Daftar Hadir"
                  value={files.daftar_hadir}
                  onChange={(e) => handleFilesChange('daftar_hadir', e.target.files)}
                />
                <FileField
                  label="Notulen Rapat (File PDF)"
                  value={files.notulensi_file}
                  onChange={(e) => handleFilesChange('notulensi_file', e.target.files)}
                />
                <FileField
                  label="Dokumentasi Rapat (PDF, bisa banyak)"
                  multiple
                  value={files.dokumentasi}
                  onChange={(e) => handleFilesChange('dokumentasi', e.target.files)}
                />
              </div>

              <div>
                <RichTextEditor
                  label="Ringkasan Notulensi"
                  value={notulensi}
                  onChange={setNotulensi}
                  placeholder="Masukkan ringkasan hasil rapat..."
                  minHeight="140px"
                />
              </div>

              {/* Tindak Lanjut */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-base font-semibold text-gray-900 dark:text-white">Tindak Lanjut</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Tambahkan daftar tindak lanjut hasil rapat beserta PIC. Status default adalah <span className="font-medium">Draft</span>.
                    </p>
                  </div>
                  <Button intent="submit" onClick={openAddTl}>
                    <Plus size={16} /> Tambah Tindak Lanjut
                  </Button>
                </div>

                {tindakLanjut.length === 0 ? (
                  <div className="rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 p-8 text-center">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Belum ada tindak lanjut. Klik tombol &quot;Tambah Tindak Lanjut&quot; untuk menambahkan.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableHeaderCell className="w-12 bg-gray-50 dark:bg-gray-800/50 text-center">#</TableHeaderCell>
                          <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Uraian Tindak Lanjut</TableHeaderCell>
                          <TableHeaderCell className="w-56 bg-gray-50 dark:bg-gray-800/50">PIC / Penanggung Jawab</TableHeaderCell>
                          <TableHeaderCell className="w-36 bg-gray-50 dark:bg-gray-800/50">Status</TableHeaderCell>
                          <TableHeaderCell className="w-28 bg-gray-50 dark:bg-gray-800/50 text-center">Aksi</TableHeaderCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {tindakLanjut.map((tl, idx) => (
                          <TableRow key={tl.id}>
                            <TableCell className="text-center text-gray-500">{idx + 1}</TableCell>
                            <TableCell className="break-words max-w-md">
                              <RichTextContent content={tl.uraian} />
                            </TableCell>
                            <TableCell>
                              <div className="font-medium text-gray-900 dark:text-white">
                                {tl.penanggung_jawab_nama || getNamaPegawaiByNip(tl.penanggung_jawab_nip_baru)}
                              </div>
                              {tl.penanggung_jawab_nip_baru && (
                                <div className="text-xs text-gray-500 font-mono">{tl.penanggung_jawab_nip_baru}</div>
                              )}
                            </TableCell>
                            <TableCell>
                              <span className={`px-2 py-1 rounded text-xs font-medium ${
                                tl.status === 'selesai' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' :
                                tl.status === 'proses' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                                'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                              }`}>
                                {tl.status === 'selesai' ? 'Selesai' : tl.status === 'proses' ? 'Proses' : 'Draft'}
                              </span>
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="inline-flex gap-1 justify-center">
                                <Button intent="edit" size="sm" onClick={() => openEditTl(idx)} title="Edit" aria-label="Edit">
                                  <Plus size={14} className="-rotate-45" />
                                </Button>
                                <Button intent="delete" size="sm" onClick={() => removeTl(idx)} title="Hapus" aria-label="Hapus">
                                  <Trash2 size={14} />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status Keseluruhan Tindak Lanjut</label>
                <div className="w-full md:w-64">
                  <select
                    value={statusTindakLanjut}
                    onChange={(e) => setStatusTindakLanjut(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="proses">Proses</option>
                    <option value="selesai">Selesai</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={prevStep}>← Kembali</Button>
                <Button onClick={nextStep}>Selanjutnya</Button>
              </div>
            </div>
          )}

          {/* Step 3: Review & Submit */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Review Sebelum Submit</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Periksa kembali data berikut sebelum melakukan submit.
                </p>
              </div>

              {/* Ringkasan Informasi Umum */}
              <Card className="p-5 border-l-4 border-l-primary">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-3">Informasi Umum</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  <div><span className="text-gray-500 dark:text-gray-400">Kegiatan: </span><span className="font-medium">{booking.nama_kegiatan}</span></div>
                  <div><span className="text-gray-500 dark:text-gray-400">Jenis: </span><span className="capitalize font-medium">{booking.jenis_rapat}</span></div>
                  <div><span className="text-gray-500 dark:text-gray-400">Tanggal: </span>{formatTanggal(booking.tanggal)}</div>
                  <div><span className="text-gray-500 dark:text-gray-400">Waktu: </span>{formatJam(booking.waktu_mulai)} – {formatJam(booking.waktu_selesai)}</div>
                  <div><span className="text-gray-500 dark:text-gray-400">Ruangan: </span>{booking.rapat_room?.nama_room || '-'}</div>
                  <div><span className="text-gray-500 dark:text-gray-400">Jumlah Peserta: </span>{booking.jumlah_peserta || 0} orang</div>
                  <div><span className="text-gray-500 dark:text-gray-400">Pemimpin Rapat: </span><span className="font-medium">{resolveNamaPegawai(booking.pemimpinRapat, booking.pemimpin_rapat_nip_baru, pegawaiList)}</span></div>
                  <div><span className="text-gray-500 dark:text-gray-400">Notulis: </span><span className="font-medium">{resolveNamaPegawai(booking.notulis, booking.notulis_nip_baru, pegawaiList)}</span></div>
                </div>
              </Card>

              {/* Ringkasan Dokumen */}
              <Card className="p-5 border-l-4 border-l-sky-500">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-3">Dokumen & Notulensi</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-start gap-2">
                    <FileText size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <span className="font-medium">Undangan: </span>
                      <span className={files.undangan ? 'text-gray-900 dark:text-white' : 'text-gray-400 italic'}>
                        {files.undangan ? files.undangan.name : 'Tidak diunggah'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <FileText size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <span className="font-medium">Daftar Hadir: </span>
                      <span className={files.daftar_hadir ? 'text-gray-900 dark:text-white' : 'text-gray-400 italic'}>
                        {files.daftar_hadir ? files.daftar_hadir.name : 'Tidak diunggah'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <FileText size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <span className="font-medium">Notulensi File: </span>
                      <span className={files.notulensi_file ? 'text-gray-900 dark:text-white' : 'text-gray-400 italic'}>
                        {files.notulensi_file ? files.notulensi_file.name : 'Tidak diunggah'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <FileText size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <span className="font-medium">Dokumentasi: </span>
                      <span className={(files.dokumentasi && files.dokumentasi.length) ? 'text-gray-900 dark:text-white' : 'text-gray-400 italic'}>
                        {(files.dokumentasi && files.dokumentasi.length) ? `${files.dokumentasi.length} file` : 'Tidak diunggah'}
                      </span>
                    </div>
                  </div>
                  {notulensi && (
                    <div className="pt-2 border-t border-gray-100 dark:border-gray-700 mt-2">
                      <div className="font-medium mb-1">Ringkasan Notulensi:</div>
                      <div className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg">
                        <RichTextContent content={notulensi} />
                      </div>
                    </div>
                  )}
                </div>
              </Card>

              {/* Ringkasan Tindak Lanjut */}
              <Card className="p-5 border-l-4 border-l-emerald-500">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-semibold text-gray-900 dark:text-white">Tindak Lanjut</h3>
                  <div>
                    <span className="text-xs text-gray-500 mr-2">Status Keseluruhan:</span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      statusTindakLanjut === 'selesai'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                        : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
                    }`}>
                      {statusTindakLanjut === 'selesai' ? 'Selesai' : 'Proses'}
                    </span>
                  </div>
                </div>

                {tindakLanjut.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400 italic">Tidak ada tindak lanjut.</p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableHeaderCell className="w-12 bg-gray-50 dark:bg-gray-800/50 text-center">#</TableHeaderCell>
                          <TableHeaderCell className="bg-gray-50 dark:bg-gray-800/50">Uraian</TableHeaderCell>
                          <TableHeaderCell className="w-56 bg-gray-50 dark:bg-gray-800/50">PIC</TableHeaderCell>
                          <TableHeaderCell className="w-32 bg-gray-50 dark:bg-gray-800/50">Status</TableHeaderCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {tindakLanjut.map((tl, idx) => (
                          <TableRow key={tl.id}>
                            <TableCell className="text-center text-gray-500">{idx + 1}</TableCell>
                            <TableCell className="break-words max-w-md">
                              <RichTextContent content={tl.uraian} />
                            </TableCell>
                            <TableCell>
                              <div className="font-medium text-gray-900 dark:text-white">
                                {tl.penanggung_jawab_nama || getNamaPegawaiByNip(tl.penanggung_jawab_nip_baru) || '-'}
                              </div>
                              {tl.penanggung_jawab_nip_baru && (
                                <div className="text-xs text-gray-500 font-mono">{tl.penanggung_jawab_nip_baru}</div>
                              )}
                            </TableCell>
                            <TableCell>
                              <span className={`px-2 py-1 rounded text-xs font-medium ${
                                tl.status === 'selesai' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' :
                                tl.status === 'proses' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                                'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                              }`}>
                                {tl.status === 'selesai' ? 'Selesai' : tl.status === 'proses' ? 'Proses' : 'Draft'}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </Card>

              <div className="flex justify-between pt-4 gap-3">
                <Button variant="outline" onClick={prevStep}>← Kembali</Button>
                <div className="flex gap-3 flex-wrap justify-end">
                  <Button onClick={handleSaveDraft} variant="outline" disabled={submitting}>
                    <Save size={16} />
                    {submitting ? 'Menyimpan...' : 'Draft'}
                  </Button>
                  <Button onClick={handleSubmit} intent="submit" disabled={submitting}>
                    <Upload size={16} />
                    {submitting ? 'Mengirim...' : 'Submit'}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Modal Tindak Lanjut */}
      <Modal
        isOpen={tlModalOpen}
        onClose={() => setTlModalOpen(false)}
        title={tlEditIndex >= 0 ? 'Edit Tindak Lanjut' : 'Tambah Tindak Lanjut'}
        className="max-w-xl"
      >
        <div className="space-y-4">
          <div>
            <RichTextEditor
              label="Uraian Tindak Lanjut"
              value={tlForm.uraian}
              onChange={(val) => setTlForm(prev => ({ ...prev, uraian: val }))}
              placeholder="Deskripsikan tindak lanjut yang perlu dilakukan..."
              minHeight="110px"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">PIC / Penanggung Jawab</label>
            <SearchableSelect
              placeholder="Cari nama pegawai..."
              options={pegawaiOptions}
              valueKey="value"
              labelKey="label"
              value={tlForm.penanggung_jawab_nip_baru || ''}
              onChange={(val) => setTlForm(prev => ({ ...prev, penanggung_jawab_nip_baru: val || '' }))}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
            <select
              value={tlForm.status || 'draft'}
              onChange={(e) => setTlForm(prev => ({ ...prev, status: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="draft">Draft (Default)</option>
              <option value="proses">Proses</option>
              <option value="selesai">Selesai</option>
            </select>
          </div>
          <div className="flex gap-2 justify-end pt-2">
            <Button variant="outline" onClick={() => setTlModalOpen(false)}>Batal</Button>
            <Button onClick={saveTl} intent="submit">
              {tlEditIndex >= 0 ? 'Simpan Perubahan' : 'Tambahkan'}
            </Button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
};

export default RapatBookingSubmit;
