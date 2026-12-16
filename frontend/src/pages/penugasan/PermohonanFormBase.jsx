import React, { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { permohonanListKey } from '../../services/perjalananDinasService';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import MultiSelect from '../../components/ui/MultiSelect';
import SearchableSelect from '../../components/ui/SearchableSelect';
import Modal from '../../components/ui/Modal';
import { showAlert } from '../../lib/sweetalert';
import Swal from 'sweetalert2';
import { satkerLookupQuery } from '../../services/satuanKerjaService';
import { getPegawaiList, lookupPegawai } from '../../services/pegawaiService';
import { getMitraList, lookupMitra } from '../../services/mitraService';
import { lookupStakeholder } from '../../services/stakeholderService';
import {
  approvePermohonan,
  rejectPermohonan
} from '../../services/perjalananDinasService';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { ADMIN_ROLES, PERJADIN_PPK_ROLES } from '../../constants/roles';
import { useBudgetData } from '../../hooks/useBudgetData';
import { 
    Check, 
    Trash2,
    Download,
    Upload,
    Plus,
    FileSpreadsheet,
    Edit,
    FileText
} from 'lucide-react';

import { formatDateRange } from '../../lib/dateUtils';
import { groupPelaksanasByBlock } from '../../lib/pelaksanaUtils';

const currentYear = new Date().getFullYear();

const PermohonanFormBase = ({ mode, initialData, onSubmit, onBack, permohonanId, slug }) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [satuanKerjaOptions, setSatuanKerjaOptions] = useState([]);
  const [pelaksanaOptions, setPelaksanaOptions] = useState([]);
  const [pelaksanaAllOptions, setPelaksanaAllOptions] = useState([]);
  const [pelaksanaList, setPelaksanaList] = useState([]);
  const [isPelaksanaModalOpen, setIsPelaksanaModalOpen] = useState(false);
  const [pelaksanaType, setPelaksanaType] = useState('pegawai');
  const [selectedPelaksanaIds, setSelectedPelaksanaIds] = useState([]);
  const [tujuanSatkerId, setTujuanSatkerId] = useState('');
  const [tujuanLainnya, setTujuanLainnya] = useState('');
  const [tglBerangkat, setTglBerangkat] = useState('');
  const [tglPulang, setTglPulang] = useState('');
  const [editingIndex, setEditingIndex] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [pelaksanaPage, setPelaksanaPage] = useState(1);
  const pelaksanaPageSize = 10;
  const [importPreview, setImportPreview] = useState(null);
  const [isImportPreviewOpen, setIsImportPreviewOpen] = useState(false);

  const knownGelarSuffixRegex = /\s+(Ir\.|Dra\.|Drs\.|Dr\.|Prof\.|S\.[A-Za-z]{1,4}|M\.[A-Za-z]{1,4}|A\.Md|A\.Md\.|B\.Sc|M\.Sc|Ph\.D|S\.Kom|M\.Kom|S\.Pd|M\.Pd|S\.Sos|M\.Sos|S\.H|M\.H|S\.IP|M\.IP|S\.Pt|M\.Pt|S\.ST|M\.MM|MBA|B\.Eng|M\.Eng|S\.T|M\.T|S\.Sn|M\.Sn|S\.Si|M\.Si|SST\.?|S\.Tr\.?[A-Z]?|M\.Tr\.?[A-Z]?|SE\.?|ME\.?|S\.E|M\.E|SPd\.?|SS\.?|SH\.?|MH\.?|SOS\.?|MAP\.?|ST\.?|MT\.?|SI\.?|MI\.?|S\.Psi|M\.Psi)$/i;

  const stripGelar = (name) => {
    let s = String(name || '').trim();
    if (!s) return '';
    const firstComma = s.indexOf(',');
    if (firstComma > 0) {
      s = s.slice(0, firstComma).trim();
    }
    if (!s) return '';
    const before = s;
    let cleaned = s;
    let guard = 0;
    do {
      s = cleaned;
      cleaned = s.replace(knownGelarSuffixRegex, '').trim();
      guard++;
    } while (cleaned !== s && guard < 10);
    return cleaned || before;
  };

  const [formData, setFormData] = useState(() => {
    if (initialData) {
      const sumberAnggaranNormalized =
        initialData.sumber_anggaran === 'Lainnya' ? '' : (initialData.sumber_anggaran || '');

      return {
        satuan_kerja_kode: initialData.satuan_kerja_kode || '',
        judul: initialData.judul || '',
        tujuan_kegiatan: initialData.tujuan_kegiatan || '',
        output_kegiatan: initialData.output_kegiatan || '',
        ada_pembebanan: initialData.ada_pembebanan || 'ya',
        sumber_anggaran: sumberAnggaranNormalized,
        tahun_anggaran: initialData.tahun_anggaran || currentYear,
        program: initialData.program || '',
        kegiatan: initialData.kegiatan || '',
        output: initialData.output || '',
        sub_output: initialData.sub_output || '',
        komponen: initialData.komponen || '',
        sub_komponen: initialData.sub_komponen || '',
        akun: initialData.akun || '',
        kode_anggaran: sumberAnggaranNormalized ? (initialData.kode_anggaran || '') : '',
        pelaksana: initialData.pelaksana || []
      };
    }
    return {
      satuan_kerja_kode: '',
      judul: '',
      tujuan_kegiatan: '',
      output_kegiatan: '',
      ada_pembebanan: 'ya',
      sumber_anggaran: '',
      tahun_anggaran: currentYear,
      program: '',
      kegiatan: '',
      output: '',
      sub_output: '',
      komponen: '',
      sub_komponen: '',
      akun: '',
      kode_anggaran: '',
      pelaksana: []
    };
  });

  const {
    programOptions,
    kegiatanOptions,
    outputOptions,
    subOutputOptions,
    komponenOptions,
    subKomponenOptions,
    akunOptions
  } = useBudgetData(formData.tahun_anggaran, formData.satuan_kerja_kode, formData, setFormData);

  const isReadOnly = mode === 'view' || mode === 'verify';

  const userSatkerId =
    user?.satuan_kerja_kode ||
    user?.pegawai?.satuan_kerja_kode ||
    '';

  const canChooseSatker = checkRole(user, ADMIN_ROLES);

  useEffect(() => {
    if (!initialData && userSatkerId && !canChooseSatker) {
      setFormData(prev => {
        if (prev.satuan_kerja_kode) return prev;
        return {
          ...prev,
          satuan_kerja_kode: userSatkerId
        };
      });
    }
  }, [initialData, userSatkerId, canChooseSatker]);

  useEffect(() => {
    if (!initialData) return;
    let source = formData.pelaksana;
    if (!source) {
      return;
    }
    if (typeof source === 'string') {
      try {
        const parsed = JSON.parse(source);
        if (Array.isArray(parsed)) {
          source = parsed;
        } else {
          return;
        }
      } catch {
        return;
      }
    }
    if (!Array.isArray(source)) {
      return;
    }
    if (pelaksanaList.length === 0 && source.length > 0) {
      const isBlock = source.some(item => Array.isArray(item.pegawai_ids) || Array.isArray(item.mitra_ids));
      if (isBlock) {
        setPelaksanaList(source);
      } else {
        const grouped = groupPelaksanasByBlock(source);
        setPelaksanaList(grouped);
      }
    }
  }, [initialData, formData.pelaksana, pelaksanaList.length]);

  useEffect(() => {
    const fetchSatker = async () => {
      try {
        const satkerRes = await queryClient.fetchQuery(satkerLookupQuery({ per_page: 1000, active_only: 1 }));
        if (satkerRes && Array.isArray(satkerRes.data)) {
          setSatuanKerjaOptions(satkerRes.data);
        } else if (Array.isArray(satkerRes)) {
          setSatuanKerjaOptions(satkerRes);
        } else if (satkerRes && satkerRes.data && Array.isArray(satkerRes.data.data)) {
          setSatuanKerjaOptions(satkerRes.data.data);
        } else {
          setSatuanKerjaOptions([]);
        }
      } catch (error) {
        console.error('Failed to fetch satuan kerja:', error);
        setSatuanKerjaOptions([]);
      }
    };
    fetchSatker();
  }, []);

  useEffect(() => {
    const satkerId =
      formData.satuan_kerja_kode ||
      userSatkerId ||
      user?.satuan_kerja_kode ||
      user?.pegawai?.satuan_kerja_kode;

    if (!satkerId) {
      setPelaksanaOptions([]);
      setPelaksanaAllOptions([]);
      setSelectedPelaksanaIds([]);
      return;
    }

    setPelaksanaOptions([]);
    setPelaksanaAllOptions([]);
    setSelectedPelaksanaIds([]);
  }, [formData.satuan_kerja_kode, userSatkerId, user]);

  const handleSearchPelaksana = React.useCallback(
    async (searchTerm, typeOverride) => {
      const effectiveType = typeOverride || pelaksanaType;

      try {
        if (effectiveType === 'mitra') {
          const result = await getMitraList({
            search: searchTerm,
            limit: 20
          });

          const data =
            (result && result.data && Array.isArray(result.data.data) && result.data.data) ||
            (result && Array.isArray(result.data) && result.data) ||
            (Array.isArray(result) && result) ||
            [];

          if (!Array.isArray(data)) {
            setPelaksanaOptions([]);
            return;
          }

          const options = data.map(item => {
            const nik = item.nik_nip || item.nik || '';
            const prefix = nik ? `[${nik}] ` : '';
            const namaClean = item.nama || '';
            return {
              value: String(item.id),
              label: `${prefix}${namaClean}`,
              displayName: namaClean
            };
          });

          setPelaksanaOptions(options);
          setPelaksanaAllOptions(prev => {
            const map = new Map();
            prev.forEach(o => map.set(String(o.value), o));
            options.forEach(o => map.set(String(o.value), o));
            return Array.from(map.values());
          });
        } else if (effectiveType === 'stakeholder') {
          const result = await lookupStakeholder({
            search: searchTerm,
            per_page: 30,
            active_only: 1
          });

          const data =
            (result && result.data && Array.isArray(result.data.data) && result.data.data) ||
            (result && Array.isArray(result.data) && result.data) ||
            (Array.isArray(result) && result) ||
            [];

          if (!Array.isArray(data)) {
            setPelaksanaOptions([]);
            return;
          }

          const options = data.map(item => {
            const instansi = item.nama_instansi ? ` (${item.nama_instansi})` : '';
            const namaClean = item.nama_gelar || item.nama || '';
            return {
              value: String(item.id),
              label: `${namaClean}${instansi}`,
              displayName: item.nama || namaClean
            };
          });

          setPelaksanaOptions(options);
          setPelaksanaAllOptions(prev => {
            const map = new Map();
            prev.forEach(o => map.set(String(o.value), o));
            options.forEach(o => map.set(String(o.value), o));
            return Array.from(map.values());
          });
        } else {
          const result = await getPegawaiList({
            search: searchTerm,
            limit: 20
          });

          const data =
            (result && result.data && Array.isArray(result.data.data) && result.data.data) ||
            (result && Array.isArray(result.data) && result.data) ||
            (Array.isArray(result) && result) ||
            [];

          if (!Array.isArray(data)) {
            setPelaksanaOptions([]);
            return;
          }

          const options = data.map(item => {
            const satker =
              item.satuan_kerja ||
              null;
            const kodeSatker =
              (satker && (satker.kode || satker.kode_satuan_kerja)) ||
              item.kode_satuan_kerja ||
              '';
            const kodeText = kodeSatker ? `[${kodeSatker}] ` : '';
            const namaClean =
              item.nama ||
              item.name ||
              item.nama_mitra ||
              '';
            return {
              value: String(item.id),
              label: `${kodeText}${namaClean}`,
              displayName: namaClean
            };
          });

          setPelaksanaOptions(options);
          setPelaksanaAllOptions(prev => {
            const map = new Map();
            prev.forEach(o => map.set(String(o.value), o));
            options.forEach(o => map.set(String(o.value), o));
            return Array.from(map.values());
          });
        }
      } catch (error) {
        console.error('Failed to fetch pelaksana options:', error);
        setPelaksanaOptions([]);
      }
    },
    [pelaksanaType]
  );

  const handleChange = e => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async status => {
    if (status !== 'draft') {
      const result = await showAlert.confirm(
        'Submit Permohonan?',
        'Apakah Anda yakin akan submit permohonan? Data yang dikirimkan tidak bisa diperbaiki lagi.',
        'Ya, Submit!'
      );
      if (!result.isConfirmed) return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        status
      };
      await onSubmit(payload);
      showAlert.success(status === 'draft' ? 'Permohonan disimpan sebagai draft' : 'Permohonan berhasil disubmit');
      navigate('/penugasan/permohonan');
    } catch (error) {
      console.error('Submit permohonan failed:', error);
      showAlert.error('Gagal menyimpan permohonan');
    } finally {
      setSubmitting(false);
    }
  };

  const effectiveIdOrSlug = slug || permohonanId;

  const handleApproval = async newStatus => {
    if (!effectiveIdOrSlug) return;

    const isPPK = checkRole(user, PERJADIN_PPK_ROLES);

    let catatan = null;
    if (newStatus === 'reject') {
      const result = await Swal.fire({
        title: 'Tolak Permohonan',
        input: 'textarea',
        inputLabel: 'Catatan Penolakan',
        inputPlaceholder: 'Masukkan alasan penolakan...',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Ya, Tolak!',
        cancelButtonText: 'Batal',
        inputValidator: (value) => {
          const trimmed = (value || '').trim();
          if (!trimmed) return 'Catatan penolakan wajib diisi';
          return null;
        }
      });
      if (!result.isConfirmed) return;
      catatan = (result.value || '').trim();
    } else {
      if (isPPK) {
        const result = await Swal.fire({
          title: 'Approve Permohonan',
          input: 'textarea',
          inputLabel: 'Catatan Persetujuan',
          inputPlaceholder: 'Masukkan catatan persetujuan...',
          showCancelButton: true,
          confirmButtonColor: '#3085d6',
          cancelButtonColor: '#d33',
          confirmButtonText: 'Ya, Approve!',
          cancelButtonText: 'Batal',
          inputValidator: (value) => {
            const trimmed = (value || '').trim();
            if (!trimmed) return 'Catatan persetujuan wajib diisi';
            return null;
          }
        });
        if (!result.isConfirmed) return;
        catatan = (result.value || '').trim();
      } else {
        const result = await showAlert.confirm(
          'Approve Permohonan',
          'Permohonan akan disetujui. Lanjutkan?',
          'Ya, Approve!'
        );
        if (!result.isConfirmed) return;
      }
    }

    setSubmitting(true);
    try {
      if (newStatus === 'approve') {
        await approvePermohonan(effectiveIdOrSlug, catatan ? { catatan } : null);
      } else {
        await rejectPermohonan(effectiveIdOrSlug, { catatan });
      }
      void queryClient.invalidateQueries({ queryKey: permohonanListKey });
      showAlert.success(
        newStatus === 'approve'
          ? 'Permohonan berhasil di-approve'
          : 'Permohonan berhasil di-reject'
      );
      navigate('/penugasan/permohonan');
    } catch (error) {
      console.error('Approval permohonan failed:', error);
      showAlert.error('Gagal memperbarui status permohonan');
    } finally {
      setSubmitting(false);
    }
  };

  const title =
    mode === 'edit'
      ? 'Edit Permohonan'
      : mode === 'view'
      ? 'Detail Permohonan'
      : mode === 'verify'
      ? 'Verifikasi Permohonan'
      : 'Tambah Permohonan';

  const steps = [
    { id: 1, label: 'Informasi Umum' },
    { id: 2, label: 'Pelaksana, Lokasi, & Waktu' },
    { id: 3, label: 'Detail Anggaran' },
    { id: 4, label: 'Review' }
  ];

  const canGoNext = () => {
    if (currentStep === 1) {
      return (
        formData.satuan_kerja_kode &&
        formData.judul &&
        formData.tujuan_kegiatan &&
        formData.output_kegiatan
      );
    }
    if (currentStep === 2) {
      return pelaksanaList.length > 0;
    }
    if (currentStep === 3) {
      if (formData.ada_pembebanan === 'tidak') {
        return true;
      }
      return (
        formData.sumber_anggaran &&
        formData.tahun_anggaran &&
        formData.kode_anggaran
      );
    }
    return true;
  };

  const getSatkerDisplayName = satker => {
    if (!satker) return '';
    const rawName =
      typeof satker === 'string'
        ? satker
        : satker.nama || satker.nama_satuan_kerja || '';
    return rawName
      .replace(/^BPS\s+Provinsi\s+Lampung\s*/i, '')
      .replace(/^BPS\s+/i, '')
      .trim();
  };

  const tujuanSatkerOptions = React.useMemo(() => {
    if (!Array.isArray(satuanKerjaOptions)) return [];
    const items = satuanKerjaOptions.filter(item => {
      if (!item) return false;
      const rawName = item.nama || item.nama_satuan_kerja || '';
      if (!rawName) return false;
      return !/^BPS\s+Provinsi\s+Lampung/i.test(rawName);
    });
    items.sort((a, b) => {
      const kodeA = a.kode || a.kode_satuan_kerja || a.kode_satker || '';
      const kodeB = b.kode || b.kode_satuan_kerja || b.kode_satker || '';
      return kodeA.localeCompare(kodeB, undefined, { numeric: true });
    });
    return items;
  }, [satuanKerjaOptions]);

  const resetPelaksanaModalState = () => {
    setSelectedPelaksanaIds([]);
    setTujuanSatkerId('');
    setTujuanLainnya('');
    setTglBerangkat('');
    setTglPulang('');
    setEditingIndex(null);
    setPelaksanaType('pegawai');
  };

  const handleOpenPelaksanaModal = () => {
        resetPelaksanaModalState();
        handleSearchPelaksana('', 'pegawai');
        setIsPelaksanaModalOpen(true);
    };

    const handleOpenEditPelaksanaModal = (index) => {
        const item = pelaksanaList[index];
        if (!item) return;

        const resolvedType =
          item.type ||
          (item.tipe_pelaksana === 'Mitra'
            ? 'mitra'
            : item.tipe_pelaksana === 'Stakeholder'
              ? 'stakeholder'
              : 'pegawai');

        const rawIds =
          resolvedType === 'pegawai'
            ? item.pegawai_ids || []
            : resolvedType === 'stakeholder'
              ? item.stakeholder_ids || []
              : item.mitra_ids || [];
        const normalizedIds = rawIds.map((id) => String(id)).filter(Boolean);

        // Siapkan opsi awal (seed) dari data blok yang sudah ada agar SEMUA pelaksana terpilih
        // tetap tampil sebagai chip di MultiSelect meskipun tidak masuk 20 hasil pertama pencarian API
        const namesList =
          Array.isArray(item.display_names) && item.display_names.length > 0
            ? item.display_names
            : item.pelaksana_label
              ? String(item.pelaksana_label).split(',').map((s) => s.trim()).filter(Boolean)
              : [];

        const seedOptions = normalizedIds.map((id, idx) => {
          const name = namesList[idx] || id;
          return {
            value: id,
            label: name,
            displayName: name
          };
        });

        setEditingIndex(index);
        setPelaksanaType(resolvedType);
        setSelectedPelaksanaIds(normalizedIds);

        if (seedOptions.length > 0) {
          setPelaksanaOptions((prev) => {
            const map = new Map();
            seedOptions.forEach((o) => map.set(String(o.value), o));
            (prev || []).forEach((o) => map.set(String(o.value), o));
            return Array.from(map.values());
          });
          setPelaksanaAllOptions((prev) => {
            const map = new Map();
            (prev || []).forEach((o) => map.set(String(o.value), o));
            seedOptions.forEach((o) => {
              if (!map.has(String(o.value))) {
                map.set(String(o.value), o);
              }
            });
            return Array.from(map.values());
          });
        }

        // Cocokkan tujuan dengan Satuan Kerja (via kode atau nama) atau isi field "Lainnya"
        const rawLokasi = String(item.tujuan_lainnya || item.lokasi_tujuan || item.tujuan || '').trim();
        const normalizeText = (val) => String(val || '').trim().toLowerCase();

        let matchedSatkerKode = '';
        if (item.tujuan_satuan_kerja_kode) {
          const foundByKode = tujuanSatkerOptions.find(
            (opt) => String(opt.kode) === String(item.tujuan_satuan_kerja_kode)
          );
          if (foundByKode) {
            matchedSatkerKode = String(foundByKode.kode);
          }
        } else if (rawLokasi) {
          const rawLower = normalizeText(rawLokasi);
          const foundByName = tujuanSatkerOptions.find((opt) => {
            const namaOpt = normalizeText(opt.nama || opt.nama_satuan_kerja);
            const displayOpt = normalizeText(getSatkerDisplayName(opt));
            return (
              String(opt.kode) === rawLokasi ||
              namaOpt === rawLower ||
              displayOpt === rawLower
            );
          });
          if (foundByName) {
            matchedSatkerKode = String(foundByName.kode);
          }
        }

        if (matchedSatkerKode) {
            setTujuanSatkerId(matchedSatkerKode);
            setTujuanLainnya('');
        } else {
            setTujuanSatkerId('LAINNYA');
            setTujuanLainnya(rawLokasi);
        }

        const formatDateVal = (val) => (val ? String(val).split('T')[0] : '');
        setTglBerangkat(formatDateVal(item.tgl_berangkat));
        setTglPulang(formatDateVal(item.tgl_pulang || item.tgl_berangkat));
        handleSearchPelaksana('', resolvedType);
        setIsPelaksanaModalOpen(true);
    };

  const handleSavePelaksana = () => {
    if (!selectedPelaksanaIds.length) {
      showAlert.error('Pilih minimal satu pelaksana');
      return;
    }
    if (!tujuanSatkerId) {
      showAlert.error('Pilih tujuan kegiatan');
      return;
    }
    if (tujuanSatkerId === 'LAINNYA' && !tujuanLainnya.trim()) {
      showAlert.error('Isi tujuan kegiatan lainnya');
      return;
    }
    if (!tglBerangkat || !tglPulang) {
      showAlert.error('Lengkapi tanggal berangkat dan pulang');
      return;
    }

    const startDate = new Date(tglBerangkat);
    const endDate = new Date(tglPulang);
    if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime()) && endDate < startDate) {
      showAlert.error('Tanggal pulang tidak boleh lebih kecil dari tanggal berangkat');
      return;
    }

    const displayNames = selectedPelaksanaIds
      .map(id => {
        const opt = pelaksanaAllOptions.find(o => String(o.value) === String(id));
        if (opt) return opt.displayName || '';
        return '';
      })
      .filter(Boolean);
    const selectedLabels = displayNames.join(', ');

    const isEditing = editingIndex !== null;
    const previousRow = isEditing ? pelaksanaList[editingIndex] : null;
    const count = selectedPelaksanaIds.length;

    let ketuaPelaksanaId = null;
    let isKetuaTim = false;

    if (count === 1) {
      ketuaPelaksanaId = selectedPelaksanaIds[0];
      isKetuaTim = true;
    } else if (count > 1 && previousRow && previousRow.ketua_pelaksana_id) {
      if (selectedPelaksanaIds.includes(previousRow.ketua_pelaksana_id)) {
        ketuaPelaksanaId = previousRow.ketua_pelaksana_id;
        isKetuaTim = true;
      }
    }

    const item = {
      type: pelaksanaType,
      tipe_pelaksana:
        pelaksanaType === 'pegawai'
          ? 'Organik'
          : pelaksanaType === 'stakeholder'
            ? 'Stakeholder'
            : 'Mitra',
      nip_niks: selectedPelaksanaIds,
      pegawai_ids: pelaksanaType === 'pegawai' ? selectedPelaksanaIds : [],
      mitra_ids: pelaksanaType === 'mitra' ? selectedPelaksanaIds : [],
      stakeholder_ids: pelaksanaType === 'stakeholder' ? selectedPelaksanaIds : [],
      tujuan_satuan_kerja_kode: tujuanSatkerId === 'LAINNYA' ? null : tujuanSatkerId,
      tujuan_lainnya: tujuanSatkerId === 'LAINNYA' ? tujuanLainnya : null,
      tgl_berangkat: tglBerangkat,
      tgl_pulang: tglPulang,
      pelaksana_label: selectedLabels,
      display_names: displayNames,
      is_ketua_tim: isKetuaTim,
      ketua_pelaksana_id: ketuaPelaksanaId
    };

    let nextList;
    if (isEditing) {
      nextList = pelaksanaList.map((row, idx) => (idx === editingIndex ? item : row));
    } else {
      nextList = [...pelaksanaList, item];
    }

    setPelaksanaList(nextList);
    setFormData(prev => ({
      ...prev,
      pelaksana: nextList
    }));
    setIsPelaksanaModalOpen(false);
    resetPelaksanaModalState();
  };

  const handleDownloadPelaksanaTemplate = async () => {
    const ExcelJS = (await import('exceljs')).default;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Template Pelaksana');

    worksheet.columns = [
      { header: 'Kategori (Organik / Mitra)', key: 'kategori', width: 25 },
      { header: 'NIP/NIK (koma untuk multi orang)', key: 'nip', width: 45, style: { numFmt: '@' } },
      { header: 'Lokasi Tujuan (Kode Satker 1801-1872 atau Nama Kota)', key: 'lokasi_tujuan', width: 40, style: { numFmt: '@' } },
      { header: 'Tanggal Berangkat (YYYY-MM-DD)', key: 'tgl_berangkat', width: 25, style: { numFmt: 'yyyy-mm-dd' } },
      { header: 'Tanggal Pulang (YYYY-MM-DD)', key: 'tgl_pulang', width: 25, style: { numFmt: 'yyyy-mm-dd' } }
    ];

    // Add example data
    worksheet.addRow({
      kategori: 'Organik',
      nip: '202601012026011001',
      lokasi_tujuan: '1800',
      tgl_berangkat: '2026-03-07',
      tgl_pulang: '2026-03-08'
    });
    worksheet.addRow({
      kategori: 'Organik',
      nip: '202601012026011002,202601012026011003',
      lokasi_tujuan: '1800',
      tgl_berangkat: '2026-03-07',
      tgl_pulang: '2026-03-08'
    });
    worksheet.addRow({
      kategori: 'Mitra',
      nip: '180401222014102001',
      lokasi_tujuan: 'Jakarta',
      tgl_berangkat: '2026-03-07',
      tgl_pulang: '2026-03-08'
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'template_pelaksana_permohonan.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();

    showAlert.success('Template pelaksana berhasil diunduh');
  };

  const handleImportPelaksana = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      showAlert.loading('Sedang membaca file Excel...');
      
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      const arrayBuffer = await file.arrayBuffer();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.getWorksheet(1);
      
      if (!worksheet || worksheet.rowCount <= 1) {
        throw new Error('File Excel kosong atau tidak valid');
      }

      const rawRows = [];
      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) {
          const kategori = row.getCell(1).text?.trim();
          const nipRaw = row.getCell(2).text?.trim().replace(/\s/g, '');
          const lokasi = row.getCell(3).text?.trim();
          let tglBerangkat = row.getCell(4).value;
          let tglPulang = row.getCell(5).value;

          if (tglBerangkat instanceof Date) tglBerangkat = tglBerangkat.toISOString().split('T')[0];
          if (tglPulang instanceof Date) tglPulang = tglPulang.toISOString().split('T')[0];

          rawRows.push({ rowNumber, kategori, nipRaw, lokasi, tglBerangkat, tglPulang });
        }
      });

      if (rawRows.length === 0) {
        throw new Error('Tidak ada data ditemukan di file Excel');
      }

      const satkerMap = new Map();
      satuanKerjaOptions.forEach(s => {
        const code = String(s.kode || s.kode_satuan_kerja || '').trim();
        if (code) satkerMap.set(code, s);
      });

      const getArrayData = (res) => {
        if (!res) return [];
        if (Array.isArray(res)) return res;
        if (Array.isArray(res.data)) return res.data;
        if (res.data && Array.isArray(res.data.data)) return res.data.data;
        return [];
      };

      const previewRows = [];

      for (const raw of rawRows) {
        const rowErrors = [];
        const rowWarnings = [];

        if (!raw.kategori) {
          rowErrors.push('Kategori wajib diisi');
        } else if (!['organik', 'mitra'].includes(raw.kategori.toLowerCase())) {
          rowErrors.push(`Kategori '${raw.kategori}' tidak valid (harus Organik atau Mitra)`);
        }

        if (!raw.nipRaw) {
          rowErrors.push('NIP/NIK wajib diisi');
        }

        if (!raw.lokasi) {
          rowErrors.push('Lokasi tujuan wajib diisi');
        }

        if (!raw.tglBerangkat) {
          rowErrors.push('Tanggal berangkat wajib diisi');
        }

        if (!raw.tglPulang) {
          rowErrors.push('Tanggal pulang wajib diisi');
        }

        if (raw.tglBerangkat && raw.tglPulang && raw.tglBerangkat > raw.tglPulang) {
          rowWarnings.push('Tanggal berangkat melebihi tanggal pulang');
        }

        const kategoriLower = raw.kategori?.toLowerCase() || '';
        const isOrganik = kategoriLower === 'organik';
        const isMitra = kategoriLower === 'mitra';
        const lookupType = isMitra ? 'mitra' : 'pegawai';

        const nips = raw.nipRaw ? raw.nipRaw.split(',').map(n => n.trim()).filter(Boolean) : [];

        if (nips.length > 1 && raw.kategori) {
          const hasOrganik = false;
          const hasMitra = false;
        }

        const resolvedNames = [];
        const resolvedIds = [];
        const resolvedTypes = [];

        for (const nip of nips) {
          try {
            let person = null;
            if (isMitra) {
              const res = await lookupMitra({ search: nip, active_only: 1, per_page: 5 });
              const items = getArrayData(res);
              person = items.find(m => String(m.nik_nip || m.nik || '').trim() === nip);
            } else {
              const res = await lookupPegawai({ search: nip, active_only: 1, per_page: 5 });
              const items = getArrayData(res);
              person = items.find(p => String(p.nip_baru || p.nip || '').trim() === nip);
            }

            if (person) {
              const personType = isMitra ? 'mitra' : 'pegawai';
              resolvedNames.push(person.nama || person.name || nip);
              resolvedIds.push(String(person.id));
              resolvedTypes.push(personType);
            } else {
              rowErrors.push(`NIP/NIK ${nip} tidak ditemukan atau tidak aktif`);
            }
          } catch (err) {
            rowErrors.push(`Gagal mem lookup NIP/NIK ${nip}`);
          }
        }

        const isSatkerCode = /^\d{4}$/.test(raw.lokasi) && satkerMap.has(raw.lokasi);
        const selectedSatker = isSatkerCode ? satkerMap.get(raw.lokasi) : null;

        previewRows.push({
          rowIndex: raw.rowNumber,
          kategori: raw.kategori || '-',
          nips,
          resolvedNames,
          resolvedIds,
          resolvedTypes,
          lokasi: raw.lokasi || '-',
          lokasiLabel: selectedSatker ? (selectedSatker.nama || raw.lokasi) : raw.lokasi,
          tglBerangkat: raw.tglBerangkat || '-',
          tglPulang: raw.tglPulang || '-',
          tujuan_satuan_kerja_kode: selectedSatker ? String(selectedSatker.kode) : null,
          tujuan_lainnya: selectedSatker ? null : raw.lokasi,
          errors: rowErrors,
          warnings: rowWarnings
        });
      }

      const validRows = previewRows.filter(r => r.errors.length === 0);
      const errorRows = previewRows.filter(r => r.errors.length > 0);

      const preview = {
        totalRows: previewRows.length,
        validCount: validRows.length,
        errorCount: errorRows.length,
        totalSuratTugas: validRows.length,
        rows: previewRows
      };

      showAlert.close();
      setImportPreview(preview);
      setIsImportPreviewOpen(true);
    } catch (error) {
      console.error('Import failed:', error);
      showAlert.error(error.message || 'Gagal membaca file Excel');
    } finally {
      e.target.value = null;
    }
  };

  const handleConfirmImport = () => {
    if (!importPreview) return;

    const validRows = importPreview.rows.filter(r => r.errors.length === 0);
    if (validRows.length === 0) return;

    const newItems = validRows.map(row => {
      const pegawaiIds = row.resolvedTypes.filter(t => t === 'pegawai').map((_, i) => row.resolvedIds[i]);
      const mitraIds = row.resolvedTypes.filter(t => t === 'mitra').map((_, i) => row.resolvedIds[i]);
      const totalPelaksana = pegawaiIds.length + mitraIds.length;

      return {
        type: pegawaiIds.length > 0 ? 'pegawai' : 'mitra',
        pegawai_ids: pegawaiIds,
        mitra_ids: mitraIds,
        tujuan_satuan_kerja_kode: row.tujuan_satuan_kerja_kode,
        tujuan_lainnya: row.tujuan_lainnya,
        tgl_berangkat: row.tglBerangkat,
        tgl_pulang: row.tglPulang,
        pelaksana_label: row.resolvedNames.join(', '),
        display_names: [...row.resolvedNames],
        is_ketua_tim: totalPelaksana === 1,
        ketua_pelaksana_id: totalPelaksana === 1 ? (pegawaiIds[0] || mitraIds[0]) : null
      };
    });

    const updatedList = [...pelaksanaList, ...newItems];
    setPelaksanaList(updatedList);
    setFormData(prev => ({
      ...prev,
      pelaksana: updatedList
    }));

    setIsImportPreviewOpen(false);
    setImportPreview(null);

    showAlert.success(`Berhasil mengimport ${validRows.length} baris pelaksana menjadi ${validRows.length} surat tugas.`);
  };

  const handleCloseImportPreview = () => {
    setIsImportPreviewOpen(false);
    setImportPreview(null);
  };

  const handleSetKetua = (rowIndex, pelaksanaId) => {
    setPelaksanaList(prev => {
      const next = prev.map((row, i) =>
        i === rowIndex
          ? {
              ...row,
              is_ketua_tim: true,
              ketua_pelaksana_id: pelaksanaId
            }
          : row
      );
      setFormData(prevForm => ({
        ...prevForm,
        pelaksana: next
      }));
      return next;
    });
  };

  const handleDeletePelaksana = index => {
    setPelaksanaList(prev => {
      if (index < 0 || index >= prev.length) {
        return prev;
      }

      const nextList = prev.filter((_, idx) => idx !== index);
      setFormData(prevForm => ({
        ...prevForm,
        pelaksana: nextList
      }));

      return nextList;
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          icon={<FileText size={22} />}
          title={title}
          subtitle={
            mode === 'edit'
              ? 'Perbarui formulir permohonan penugasan.'
              : mode === 'view'
              ? 'Informasi lengkap data permohonan penugasan.'
              : mode === 'verify'
              ? 'Verifikasi dan validasi permohonan penugasan.'
              : 'Isi data permohonan penugasan dengan lengkap.'
          }
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Penugasan', to: '#' },
            { label: 'Permohonan', to: '/penugasan/permohonan' },
            {
              label: mode === 'edit' ? 'Edit' : mode === 'view' ? 'Detail' : mode === 'verify' ? 'Verifikasi' : 'Tambah',
              to: '#'
            }
          ]}
        />

        <Card className="p-6">
          <form
            onSubmit={e => {
              e.preventDefault();
            }}
            className="space-y-6 text-sm"
          >
            <div className="space-y-6">
              {!isReadOnly && (
                <div className="mb-4">
                  <div className="flex items-center justify-between">
                    {steps.map((step, index) => {
                      const isActive = currentStep === step.id;
                      const isCompleted = currentStep > step.id;
                      const isLast = index === steps.length - 1;
                      return (
                        <div key={step.id} className="flex-1 flex items-center">
                          <div className="flex flex-col items-center">
                            <div
                              className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-semibold ${
                                isActive
                                  ? 'bg-primary text-white shadow'
                                  : isCompleted
                                  ? 'bg-primary text-white'
                                  : 'bg-gray-100 dark:bg-gray-800 text-gray-400'
                              }`}
                            >
                              {isCompleted ? <Check size={14} /> : step.id}
                            </div>
                            <div
                              className={`mt-2 text-xs font-medium ${
                                isActive || isCompleted
                                  ? 'text-primary'
                                  : 'text-gray-400'
                              }`}
                            >
                              {step.label}
                            </div>
                          </div>
                          {!isLast && (
                            <div
                              className={`flex-1 h-0.5 mx-2 ${
                                currentStep > step.id ? 'bg-primary' : 'bg-gray-200 dark:bg-gray-700'
                              }`}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {!isReadOnly && currentStep === 1 && (
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Satuan Kerja
                    </label>
                    <Select
                      name="satuan_kerja_kode"
                      required
                      value={formData.satuan_kerja_kode}
                      onChange={handleChange}
                      disabled={isReadOnly || !canChooseSatker}
                    >
                      <option value="">Pilih Satuan Kerja</option>
                      {(canChooseSatker
                        ? satuanKerjaOptions
                        : satuanKerjaOptions.filter(
                            opt => String(opt.kode) === String(userSatkerId)
                          )
                      ).map(opt => (
                        <option key={opt.kode} value={opt.kode}>
                          {opt.kode ? `[${opt.kode}] ${opt.nama}` : opt.nama}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Judul
                    </label>
                    <Input
                      type="text"
                      name="judul"
                      required
                      maxLength={255}
                      value={formData.judul}
                      onChange={handleChange}
                      disabled={isReadOnly}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Tujuan Kegiatan
                    </label>
                    <textarea
                            name="tujuan_kegiatan"
                            rows={3}
                            required
                            maxLength={1000}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                            value={formData.tujuan_kegiatan}
                            onChange={handleChange}
                            disabled={isReadOnly}
                          />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Output Kegiatan
                    </label>
                    <Select
                      name="output_kegiatan"
                      required
                      value={formData.output_kegiatan}
                      onChange={handleChange}
                      disabled={isReadOnly}
                    >
                      <option value="">Pilih Output Kegiatan</option>
                      <option value="Laporan">Laporan</option>
                      <option value="Sertifikat">Sertifikat</option>
                      <option value="Bahan Materi">Bahan Materi</option>
                      <option value="Lainnya">Lainnya</option>
                    </Select>
                  </div>
                </div>
              )}

              {!isReadOnly && currentStep === 2 && (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        Pelaksana, Lokasi, & Waktu
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Tambahkan daftar pelaksana, lokasi tujuan, dan rentang waktu penugasan.
                      </p>
                    </div>
                    {!isReadOnly && (
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          className="border-gray-400 text-gray-600 hover:bg-gray-50 flex items-center gap-2 px-3 h-10"
                          onClick={handleDownloadPelaksanaTemplate}
                          title="Unduh Template Pelaksana"
                        >
                          <FileSpreadsheet size={18} />
                          <span>Template</span>
                        </Button>
                        <div className="relative">
                          <input
                            type="file"
                            className="absolute inset-0 opacity-0 cursor-pointer"
                            accept=".xlsx, .xls"
                            onChange={handleImportPelaksana}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            className="border-amber-400 text-amber-600 hover:bg-amber-50 flex items-center gap-2 px-3 h-10"
                            title="Import Data Pelaksana"
                          >
                            <Upload size={18} />
                            <span>Import</span>
                          </Button>
                        </div>
                        <Button
                          type="button"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-2 px-4 h-10"
                          onClick={handleOpenPelaksanaModal}
                        >
                          <Plus size={18} />
                          <span>Tambah</span>
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300">
                          <tr>
                            <th className="px-4 py-2 w-10 text-center">No</th>
                            <th className="px-4 py-2">Pelaksana</th>
                            <th className="px-4 py-2">Lokasi Tujuan</th>
                            <th className="px-4 py-2">Waktu</th>
                            {!isReadOnly && <th className="px-4 py-2 text-center">Aksi</th>}
                          </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-100 dark:divide-gray-700">
                          {pelaksanaList.length === 0 && (
                            <tr>
                              <td
                                colSpan={5}
                                className="px-4 py-4 text-center text-gray-500 dark:text-gray-400 text-sm"
                              >
                                Belum ada pelaksana ditambahkan.
                              </td>
                            </tr>
                          )}
                          {pelaksanaList
                            .slice(
                              (pelaksanaPage - 1) * pelaksanaPageSize,
                              pelaksanaPage * pelaksanaPageSize
                            )
                            .map((item, index) => {
                              const globalIndex =
                                (pelaksanaPage - 1) * pelaksanaPageSize + index;

                              const satkerKode =
                                formData.satuan_kerja_kode ||
                                userSatkerId ||
                                user?.satuan_kerja_kode ||
                                user?.pegawai?.satuan_kerja_kode ||
                                '1800';

                              const listIds = [
                                ...(Array.isArray(item.pegawai_ids) ? item.pegawai_ids : []),
                                ...(Array.isArray(item.mitra_ids) ? item.mitra_ids : []),
                              ];

                              let namaList = [];
                              if (Array.isArray(item.display_names) && item.display_names.length > 0) {
                                namaList = item.display_names.filter(n => String(n || '').trim().length > 0);
                              }
                              if (namaList.length === 0 && listIds.length > 0) {
                                const fromIds = listIds
                                  .map(id => {
                                    const opt = pelaksanaAllOptions.find(o => String(o.value) === String(id));
                                    if (opt && opt.displayName && String(opt.displayName).trim()) return String(opt.displayName).trim();
                                    if (opt && opt.label) {
                                      const lb = String(opt.label).indexOf('] ');
                                      const rest = lb >= 0 ? String(opt.label).slice(lb + 2).trim() : String(opt.label).trim();
                                      if (rest.length > 0 && !/^\d+$/.test(rest)) return rest;
                                    }
                                    return null;
                                  })
                                  .filter(Boolean);
                                if (fromIds.length > 0) namaList = fromIds;
                              }
                              if (namaList.length === 0 && item.pelaksana_label) {
                                const fromLabel = String(item.pelaksana_label)
                                  .split(',')
                                  .map(n => {
                                    const s = String(n || '').trim();
                                    if (s.length === 0) return null;
                                    const firstComma = s.indexOf(',');
                                    return firstComma > 0 ? s.slice(0, firstComma).trim() : s;
                                  })
                                  .filter(n => n && !/^\d+$/.test(n));
                                if (fromLabel.length > 0) namaList = fromLabel;
                              }

                              const displayList = namaList.map(n => `[${satkerKode}] ${n}`);

                              let tujuanLabel = '-';
                              if (item.lokasi_tujuan) {
                                tujuanLabel =
                                  getSatkerDisplayName(item.lokasi_tujuan) || item.lokasi_tujuan;
                              } else if (item.tujuan_satuan_kerja_kode) {
                                const satker =
                                  tujuanSatkerOptions.find(
                                    x =>
                                      String(x.kode) ===
                                      String(item.tujuan_satuan_kerja_kode)
                                  ) ||
                                  satuanKerjaOptions.find(
                                    x =>
                                      String(x.kode) ===
                                      String(item.tujuan_satuan_kerja_kode)
                                  );
                                if (satker) {
                                  tujuanLabel = getSatkerDisplayName(satker) || '-';
                                }
                              } else if (item.tujuan_lainnya) {
                                tujuanLabel = getSatkerDisplayName(item.tujuan_lainnya);
                              }

                              const waktuLabel =
                                item.tgl_berangkat && item.tgl_pulang
                                  ? formatDateRange(
                                      item.tgl_berangkat,
                                      item.tgl_pulang
                                    )
                                  : '-';

                              return (
                                <tr key={globalIndex}>
                                  <td className="px-4 py-2 align-top text-center">
                                    {globalIndex + 1}
                                  </td>
                                  <td className="px-4 py-2 align-top">
                                    {displayList.length > 0 ? (
                                      <ul className="space-y-0.5 list-none m-0 p-0">
                                        {displayList.map((label, idx) => {
                                          const id = listIds[idx];
                                          const isKetuaRow = !!item.is_ketua_tim;
                                          const isKetuaPelaksana =
                                            isKetuaRow &&
                                            item.ketua_pelaksana_id &&
                                            id &&
                                            String(item.ketua_pelaksana_id) ===
                                              String(id);
                                          return (
                                            <li
                                              key={id || `${label}-${idx}`}
                                              className="flex items-start gap-2"
                                            >
                                              {!isReadOnly && id ? (
                                                <span
                                                  onClick={() => handleSetKetua(globalIndex, id)}
                                                  className={`cursor-pointer select-none transition-colors mt-0.5 inline-flex items-center justify-center w-4 h-4 leading-none text-sm ${isKetuaPelaksana ? 'text-amber-500 hover:text-amber-600' : 'text-gray-700 hover:text-indigo-600'}`}
                                                  title={isKetuaPelaksana ? 'Ketua Tim' : 'Set Ketua Tim'}
                                                >
                                                  {isKetuaPelaksana ? '★' : '•'}
                                                </span>
                                              ) : (
                                                <span className="text-gray-700 w-4 inline-flex justify-center items-center leading-none text-sm mt-0.5">•</span>
                                              )}
                                              <span>{label}</span>
                                            </li>
                                          );
                                        })}
                                      </ul>
                                    ) : (
                                      '-'
                                    )}
                                  </td>
                                  <td className="px-4 py-2 align-top">
                                    {tujuanLabel}
                                  </td>
                                  <td className="px-4 py-2 align-top">
                                    {waktuLabel}
                                  </td>
                                  {!isReadOnly && (
                                    <td className="px-4 py-2 align-top">
                                    <div className="flex items-center justify-center gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => handleOpenEditPelaksanaModal(globalIndex)}
                                            className="h-8 w-8 p-0"
                                        >
                                            <Edit size={14} />
                                        </Button>
                                        <Button
                                            type="button"
                                            intent="delete"
                                            onClick={() => handleDeletePelaksana(globalIndex)}
                                            className="h-8 w-8 p-0"
                                        >
                                            <Trash2 size={14} />
                                        </Button>
                                    </div>
                                </td>
                                  )}
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                      {pelaksanaList.length > pelaksanaPageSize && (
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-2 mt-3 text-xs text-gray-500 dark:text-gray-400">
                          <div>
                            Menampilkan{' '}
                            {pelaksanaList.length > 0
                              ? (pelaksanaPage - 1) * pelaksanaPageSize + 1
                              : 0}{' '}
                            sampai{' '}
                            {Math.min(
                              pelaksanaPage * pelaksanaPageSize,
                              pelaksanaList.length
                            )}{' '}
                            dari {pelaksanaList.length} baris
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              leftIcon={null}
                              disabled={pelaksanaPage === 1}
                              onClick={() => setPelaksanaPage(prev => Math.max(1, prev - 1))}
                            >
                              Sebelumnya
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              leftIcon={null}
                              disabled={pelaksanaPage * pelaksanaPageSize >= pelaksanaList.length}
                              onClick={() => setPelaksanaPage(prev => prev + 1)}
                            >
                              Berikutnya
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              {!isReadOnly && currentStep === 3 && (
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Pembebanan Anggaran
                    </label>
                    <div className="flex flex-wrap gap-4 text-sm">
                      <label className="inline-flex items-center gap-2">
                        <input
                          type="radio"
                          name="ada_pembebanan"
                          value="ya"
                          checked={formData.ada_pembebanan === 'ya'}
                          onChange={e =>
                            setFormData(prev => ({
                              ...prev,
                              ada_pembebanan: e.target.value
                            }))
                          }
                          className="text-primary border-gray-300 focus:ring-primary"
                          disabled={isReadOnly}
                        />
                        <span>Ada pembebanan anggaran</span>
                      </label>
                      <label className="inline-flex items-center gap-2">
                        <input
                          type="radio"
                          name="ada_pembebanan"
                          value="tidak"
                          checked={formData.ada_pembebanan === 'tidak'}
                          onChange={e =>
                            setFormData(prev => ({
                              ...prev,
                              ada_pembebanan: e.target.value,
                              sumber_anggaran: '',
                              program: '',
                              kegiatan: '',
                              output: '',
                              sub_output: '',
                              komponen: '',
                              sub_komponen: '',
                              akun: '',
                              kode_anggaran: ''
                            }))
                          }
                          className="text-primary border-gray-300 focus:ring-primary"
                          disabled={isReadOnly}
                        />
                        <span>Tidak ada pembebanan anggaran</span>
                      </label>
                    </div>
                  </div>

                  {formData.ada_pembebanan === 'ya' && (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Sumber Anggaran
                          </label>
                          <Select
                            name="sumber_anggaran"
                            required={formData.ada_pembebanan === 'ya'}
                            value={formData.sumber_anggaran}
                            onChange={handleChange}
                            disabled={isReadOnly}
                          >
                            <option value="">Pilih Sumber Anggaran</option>
                            <option value="DIPA-BPS Provinsi">DIPA-BPS Provinsi</option>
                            <option value="DIPA-BPS Kabupaten/Kota">DIPA-BPS Kabupaten/Kota</option>
                          </Select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Tahun Anggaran
                          </label>
                          <Select
                            name="tahun_anggaran"
                            required={formData.ada_pembebanan === 'ya'}
                            value={formData.tahun_anggaran}
                            onChange={e =>
                              setFormData(prev => ({
                                ...prev,
                                tahun_anggaran: e.target.value
                              }))
                            }
                            disabled={isReadOnly}
                          >
                            {[currentYear, currentYear - 1, currentYear - 2].map(tahun => (
                              <option key={tahun} value={tahun}>
                                {tahun}
                              </option>
                            ))}
                          </Select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Program
                      </label>
                      <SearchableSelect
                        options={programOptions}
                        value={formData.program || ''}
                        onChange={val =>
                          setFormData(prev => ({
                            ...prev,
                            program: val,
                            kegiatan: '',
                            output: '',
                            sub_output: '',
                            komponen: '',
                            sub_komponen: '',
                            akun: ''
                          }))
                        }
                        placeholder="Pilih Program"
                        disabled={isReadOnly || !formData.tahun_anggaran}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Kegiatan
                      </label>
                      <SearchableSelect
                        options={kegiatanOptions}
                        value={formData.kegiatan || ''}
                        onChange={val =>
                          setFormData(prev => ({
                            ...prev,
                            kegiatan: val,
                            output: '',
                            sub_output: '',
                            komponen: '',
                            sub_komponen: '',
                            akun: ''
                          }))
                        }
                        placeholder="Pilih Kegiatan"
                        disabled={isReadOnly || !formData.program}
                      />
                    </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Output
                      </label>
                      <SearchableSelect
                        options={outputOptions}
                        value={formData.output || ''}
                        onChange={val =>
                          setFormData(prev => ({
                            ...prev,
                            output: val,
                            sub_output: '',
                            komponen: '',
                            sub_komponen: '',
                            akun: ''
                          }))
                        }
                        placeholder="Pilih Output"
                        disabled={isReadOnly || !formData.kegiatan}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Sub Output
                      </label>
                      <SearchableSelect
                        options={subOutputOptions}
                        value={formData.sub_output || ''}
                        onChange={val =>
                          setFormData(prev => ({
                            ...prev,
                            sub_output: val,
                            komponen: '',
                            sub_komponen: '',
                            akun: ''
                          }))
                        }
                        placeholder="Pilih Sub Output"
                        disabled={isReadOnly || !formData.output}
                      />
                    </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Komponen
                      </label>
                      <SearchableSelect
                        options={komponenOptions}
                        value={formData.komponen || ''}
                        onChange={val =>
                          setFormData(prev => ({
                            ...prev,
                            komponen: val,
                            sub_komponen: '',
                            akun: ''
                          }))
                        }
                        placeholder="Pilih Komponen"
                        disabled={isReadOnly || !formData.sub_output}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Sub Komponen
                      </label>
                      <SearchableSelect
                        options={subKomponenOptions}
                        value={formData.sub_komponen || ''}
                        onChange={val =>
                          setFormData(prev => ({
                            ...prev,
                            sub_komponen: val,
                            akun: ''
                          }))
                        }
                        placeholder="Pilih Sub Komponen"
                        disabled={isReadOnly || !formData.komponen}
                      />
                    </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Akun
                      </label>
                      <SearchableSelect
                        options={akunOptions}
                        value={formData.akun || ''}
                        onChange={val =>
                          setFormData(prev => ({
                            ...prev,
                            akun: val
                          }))
                        }
                        placeholder="Pilih Akun"
                        disabled={isReadOnly || !formData.sub_komponen}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Kode Anggaran
                      </label>
                      <Input
                        type="text"
                        name="kode_anggaran"
                        disabled
                        value={formData.kode_anggaran}
                        className="bg-gray-100 dark:bg-gray-700 cursor-not-allowed"
                      />
                    </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {(isReadOnly || currentStep === 4) && (
                <>
                  <div className="space-y-6">
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                        Ringkasan Informasi
                      </h3>
                      <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                        <div>
                          <dt className="text-gray-500 dark:text-gray-400">Satuan Kerja</dt>
                          <dd className="text-gray-900 dark:text-white">
                            {satuanKerjaOptions.find(x => String(x.kode) === String(formData.satuan_kerja_kode))?.nama ||
                              '-'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-gray-500 dark:text-gray-400">Judul</dt>
                          <dd className="text-gray-900 dark:text-white">{formData.judul || '-'}</dd>
                        </div>
                        <div>
                          <dt className="text-gray-500 dark:text-gray-400">Tujuan Kegiatan</dt>
                          <dd className="text-gray-900 dark:text-white">
                            {formData.tujuan_kegiatan || '-'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-gray-500 dark:text-gray-400">Output Kegiatan</dt>
                          <dd className="text-gray-900 dark:text-white">
                            {formData.output_kegiatan || '-'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-gray-500 dark:text-gray-400">Sumber Anggaran</dt>
                          <dd className="text-gray-900 dark:text-white">
                            {formData.sumber_anggaran || '-'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-gray-500 dark:text-gray-400">Kode Anggaran</dt>
                          <dd className="text-gray-900 dark:text-white">
                            {formData.kode_anggaran || '-'}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                        Ringkasan Pelaksana
                      </h3>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left border border-gray-100 dark:border-gray-700 rounded-lg overflow-hidden">
                          <thead className="bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                            <tr>
                              <th className="px-4 py-2 w-10 text-center">No</th>
                              <th className="px-4 py-2">Pelaksana</th>
                              <th className="px-4 py-2">Lokasi Tujuan</th>
                              <th className="px-4 py-2">Waktu</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-100 dark:divide-gray-700">
                            {pelaksanaList.length === 0 && (
                              <tr>
                                <td
                                  colSpan={4}
                                  className="px-4 py-4 text-center text-gray-500 dark:text-gray-400 text-sm"
                                >
                                  Belum ada pelaksana ditambahkan.
                                </td>
                              </tr>
                            )}
                            {pelaksanaList
                              .slice(
                                (pelaksanaPage - 1) * pelaksanaPageSize,
                                pelaksanaPage * pelaksanaPageSize
                              )
                              .map((item, index) => {
                                const globalIndex =
                                  (pelaksanaPage - 1) * pelaksanaPageSize + index;

                                const satkerKode =
                                  formData.satuan_kerja_kode ||
                                  userSatkerId ||
                                  user?.satuan_kerja_kode ||
                                  user?.pegawai?.satuan_kerja_kode ||
                                  '1800';

                                const listIds = [
                                  ...(Array.isArray(item.pegawai_ids) ? item.pegawai_ids : []),
                                  ...(Array.isArray(item.mitra_ids) ? item.mitra_ids : []),
                                ];

                                let namaList = [];
                                if (Array.isArray(item.display_names) && item.display_names.length > 0) {
                                  namaList = item.display_names;
                                } else if (listIds.length > 0) {
                                  namaList = listIds.map(id => {
                                    const opt = pelaksanaAllOptions.find(o => String(o.value) === String(id));
                                    if (opt && opt.displayName) return opt.displayName;
                                    if (opt && opt.label) {
                                      const lb = String(opt.label).indexOf('] ');
                                      const rest = lb >= 0 ? String(opt.label).slice(lb + 2).trim() : String(opt.label);
                                      return rest;
                                    }
                                    return String(id || '-');
                                  });
                                } else if (item.pelaksana_label) {
                                  namaList = String(item.pelaksana_label)
                                    .split(',')
                                    .map(n => n.trim())
                                    .filter(Boolean);
                                }

                                const displayList = namaList.map(n => `[${satkerKode}] ${n}`);

                                let tujuanLabel = '-';
                                if (item.lokasi_tujuan) {
                                  tujuanLabel =
                                    getSatkerDisplayName(item.lokasi_tujuan) || item.lokasi_tujuan;
                                } else if (item.tujuan_satuan_kerja_kode) {
                                  const satker =
                                    tujuanSatkerOptions.find(
                                      x =>
                                        String(x.kode) ===
                                        String(item.tujuan_satuan_kerja_kode)
                                    ) ||
                                    satuanKerjaOptions.find(
                                      x =>
                                        String(x.kode) ===
                                        String(item.tujuan_satuan_kerja_kode)
                                    );
                                  if (satker) {
                                    tujuanLabel = getSatkerDisplayName(satker) || '-';
                                  }
                                } else if (item.tujuan_lainnya) {
                                  tujuanLabel = getSatkerDisplayName(item.tujuan_lainnya);
                                }

                                const waktuLabel =
                                  item.tgl_berangkat && item.tgl_pulang
                                    ? formatDateRange(
                                        item.tgl_berangkat,
                                        item.tgl_pulang
                                      )
                                    : '-';

                                return (
                                  <tr key={globalIndex}>
                                    <td className="px-4 py-2 align-top text-center">
                                      {globalIndex + 1}
                                    </td>
                                    <td className="px-4 py-2 align-top">
                                      {displayList.length > 0 ? (
                                        <ul className="list-none space-y-0.5 m-0 p-0">
                                          {displayList.map((label, idx) => (
                                            <li
                                              key={idx}
                                              className="flex items-start gap-2"
                                            >
                                              <span className="w-4 inline-flex justify-center items-center text-sm mt-0.5">•</span>
                                              <span>{label}</span>
                                            </li>
                                          ))}
                                        </ul>
                                      ) : (
                                        '-'
                                      )}
                                    </td>
                                    <td className="px-4 py-2 align-top">
                                      {tujuanLabel}
                                    </td>
                                    <td className="px-4 py-2 align-top">
                                      {waktuLabel}
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                        {pelaksanaList.length > pelaksanaPageSize && (
                          <div className="flex flex-col sm:flex-row justify-between items-center gap-2 mt-3 text-xs text-gray-500 dark:text-gray-400">
                            <div>
                              Menampilkan{' '}
                              {pelaksanaList.length > 0
                                ? (pelaksanaPage - 1) * pelaksanaPageSize + 1
                                : 0}{' '}
                              sampai{' '}
                              {Math.min(
                                pelaksanaPage * pelaksanaPageSize,
                                pelaksanaList.length
                              )}{' '}
                              dari {pelaksanaList.length} baris
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                leftIcon={null}
                                disabled={pelaksanaPage === 1}
                                onClick={() => setPelaksanaPage(prev => Math.max(1, prev - 1))}
                              >
                                Sebelumnya
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                leftIcon={null}
                                disabled={pelaksanaPage * pelaksanaPageSize >= pelaksanaList.length}
                                onClick={() => setPelaksanaPage(prev => prev + 1)}
                              >
                                Berikutnya
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  {mode === 'verify' && (
                    <div className="flex items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                      <Button
                        type="button"
                        intent="back"
                        leftIcon={<span className="material-symbols-outlined text-[18px] leading-none">arrow_back</span>}
                        disabled={submitting}
                        onClick={onBack || (() => navigate('/penugasan/permohonan'))}
                      >
                        Kembali
                      </Button>
                      <div className="flex items-center gap-3">
                        <Button
                          type="button"
                          intent="delete"
                          leftIcon={<span className="material-symbols-outlined text-[18px] leading-none">cancel</span>}
                          disabled={submitting}
                          onClick={() => handleApproval('reject')}
                        >
                          Reject
                        </Button>
                        <Button
                          type="button"
                          intent="verify"
                          leftIcon={<span className="material-symbols-outlined text-[18px] leading-none">check_circle</span>}
                          disabled={submitting}
                          onClick={() => handleApproval('approve')}
                        >
                          Approve
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {!isReadOnly ? (
              <div className="flex justify-between pt-4 border-t border-gray-100 dark:border-gray-700">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/penugasan/permohonan')}
                >
                  Batal
                </Button>
                <div className="flex gap-3">
                  {currentStep > 1 && currentStep <= steps.length && (
                    <Button
                      type="button"
                      variant="outline"
                      leftIcon={<span className="material-symbols-outlined text-[18px] leading-none">arrow_back</span>}
                      disabled={submitting}
                      onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
                    >
                      Sebelumnya
                    </Button>
                  )}
                  {currentStep < steps.length && (
                    <Button
                      type="button"
                      disabled={submitting || !canGoNext()}
                      onClick={() => setCurrentStep(prev => Math.min(steps.length, prev + 1))}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white"
                    >
                      Berikutnya
                    </Button>
                  )}
                  {currentStep === steps.length && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        leftIcon={null}
                        disabled={submitting}
                        onClick={() => handleSubmit('draft')}
                      >
                        Draft
                      </Button>
                      <Button
                        type="button"
                        leftIcon={<span className="material-symbols-outlined text-[18px] leading-none">arrow_upward</span>}
                        disabled={submitting}
                        onClick={async () => {
                          const result = await showAlert.confirm(
                            'Submit Permohonan',
                            'Permohonan akan dikirim untuk diproses. Lanjutkan?',
                            'Ya, Submit!'
                          );
                          if (!result.isConfirmed) return;
                          await handleSubmit('submit');
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white"
                      >
                        Submit
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              onBack && mode !== 'verify' && (
                <div className="pt-4 border-t border-gray-100 dark:border-gray-700">
                  <Button type="button" variant="outline" onClick={onBack}>
                    Kembali
                  </Button>
                </div>
              )
            )}
          </form>
        </Card>
      </div>
      <Modal
        isOpen={isPelaksanaModalOpen}
        onClose={() => {
          setIsPelaksanaModalOpen(false);
          resetPelaksanaModalState();
        }}
        title={editingIndex !== null ? 'Edit Pelaksana, Lokasi, & Waktu' : 'Tambah Pelaksana, Lokasi, & Waktu'}
      >
        <form
          onSubmit={e => {
            e.preventDefault();
            handleSavePelaksana();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Jenis Pelaksana
              </label>
              <Select
                value={pelaksanaType}
                onChange={e => {
                  const val = e.target.value;
                  setPelaksanaType(val);
                  setSelectedPelaksanaIds([]);
                  setPelaksanaOptions([]);
                  handleSearchPelaksana('', val);
                }}
              >
                <option value="pegawai">Organik</option>
                <option value="mitra">Mitra</option>
                <option value="stakeholder">Stakeholder</option>
              </Select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Pelaksana
              </label>
              <MultiSelect
                options={pelaksanaOptions}
                value={selectedPelaksanaIds}
                onChange={setSelectedPelaksanaIds}
                placeholder={
                  pelaksanaType === 'mitra'
                    ? 'Pilih Mitra'
                    : pelaksanaType === 'stakeholder'
                      ? 'Pilih Stakeholder'
                      : 'Pilih Organik'
                }
                onSearchChange={handleSearchPelaksana}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Tujuan Kegiatan
            </label>
            <Select
              value={tujuanSatkerId}
              onChange={e => {
                const val = e.target.value;
                setTujuanSatkerId(val);
                if (val !== 'LAINNYA') {
                  setTujuanLainnya('');
                }
              }}
            >
              <option value="">Pilih Tujuan Kegiatan</option>
              {tujuanSatkerOptions.map(opt => (
                <option key={opt.kode} value={opt.kode}>
                  {getSatkerDisplayName(opt)}
                </option>
              ))}
              <option value="LAINNYA">Lainnya</option>
            </Select>
            {tujuanSatkerId === 'LAINNYA' && (
              <Input
                type="text"
                className="mt-2"
                placeholder="Masukkan tujuan kegiatan lainnya"
                value={tujuanLainnya}
                onChange={e => setTujuanLainnya(e.target.value)}
              />
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Rentang Tanggal
            </label>
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-2 items-center">
              <Input
                type="date"
                value={tglBerangkat}
                onChange={e => setTglBerangkat(e.target.value)}
              />
              <span className="text-center text-sm text-gray-500">s.d</span>
              <Input
                type="date"
                value={tglPulang}
                onChange={e => setTglPulang(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsPelaksanaModalOpen(false);
                resetPelaksanaModalState();
              }}
            >
              Batal
            </Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white">
              Simpan
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isImportPreviewOpen}
        onClose={handleCloseImportPreview}
        title="Preview Import Pelaksana"
        className="max-w-4xl"
      >
        {importPreview && (
          <div className="space-y-4">
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
              <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Ringkasan</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div className="bg-white dark:bg-gray-700 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">{importPreview.totalRows}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">Total Baris</div>
                </div>
                <div className="bg-white dark:bg-gray-700 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">{importPreview.validCount}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">Valid</div>
                </div>
                <div className="bg-white dark:bg-gray-700 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-red-600 dark:text-red-400">{importPreview.errorCount}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">Error</div>
                </div>
                <div className="bg-white dark:bg-gray-700 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{importPreview.totalSuratTugas}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">Surat Tugas</div>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto max-h-96 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-lg">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0">
                  <tr>
                    <th className="px-3 py-2 text-center">No</th>
                    <th className="px-3 py-2">Kategori</th>
                    <th className="px-3 py-2">NIP/NIK</th>
                    <th className="px-3 py-2">Nama</th>
                    <th className="px-3 py-2">Lokasi</th>
                    <th className="px-3 py-2">Berangkat</th>
                    <th className="px-3 py-2">Pulang</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {importPreview.rows.map((row) => {
                    const isValid = row.errors.length === 0;
                    return (
                      <tr key={row.rowIndex} className={isValid ? 'bg-white dark:bg-gray-800' : 'bg-red-50 dark:bg-red-900/20'}>
                        <td className="px-3 py-2 text-center">{row.rowIndex}</td>
                        <td className="px-3 py-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            row.kategori.toLowerCase() === 'mitra'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
                              : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                          }`}>
                            {row.kategori}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-mono text-xs">{row.nips.join(', ')}</td>
                        <td className="px-3 py-2">{row.resolvedNames.join(', ') || '-'}</td>
                        <td className="px-3 py-2">{row.lokasiLabel}</td>
                        <td className="px-3 py-2">{row.tglBerangkat}</td>
                        <td className="px-3 py-2">{row.tglPulang}</td>
                        <td className="px-3 py-2">
                          {isValid ? (
                            <span className="text-green-600 dark:text-green-400 text-xs font-medium">Valid</span>
                          ) : (
                            <div className="text-xs text-red-600 dark:text-red-400">
                              {row.errors.map((err, i) => (
                                <div key={i}>{err}</div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseImportPreview}
              >
                Tutup
              </Button>
              <Button
                type="button"
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={handleConfirmImport}
                disabled={importPreview.validCount === 0}
              >
                Konfirmasi Import ({importPreview.validCount} surat tugas)
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default PermohonanFormBase;
