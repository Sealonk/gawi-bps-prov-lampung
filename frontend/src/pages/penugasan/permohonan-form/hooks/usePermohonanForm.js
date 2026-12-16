import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { lookupSatuanKerja } from '../../../../services/satuanKerjaService';
import { getPegawaiList } from '../../../../services/pegawaiService';
import { getMitraList } from '../../../../services/mitraService';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { ADMIN_ROLES } from '../../../../constants/roles';
import { useBudgetData } from '../../../../hooks/useBudgetData';
import { groupPelaksanasByBlock } from '../../../../lib/pelaksanaUtils';

const currentYear = new Date().getFullYear();

/**
 * Custom Hook untuk mengelola form wizard Permohonan Penugasan
 */
export const usePermohonanForm = ({ mode, initialData, onSubmit, permohonanId, slug }) => {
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

  const [formData, setFormData] = useState(() => {
    if (initialData) {
      const sumberAnggaranNormalized =
        initialData.sumber_anggaran === 'Lainnya' ? '' : initialData.sumber_anggaran || '';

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
        kode_anggaran: sumberAnggaranNormalized ? initialData.kode_anggaran || '' : '',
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
  const userSatkerId = user?.satuan_kerja_kode || user?.pegawai?.satuan_kerja_kode || '';
  const canChooseSatker = checkRole(user, ADMIN_ROLES);

  useEffect(() => {
    if (!initialData && userSatkerId && !canChooseSatker) {
      setFormData((prev) => (prev.satuan_kerja_kode ? prev : { ...prev, satuan_kerja_kode: userSatkerId }));
    }
  }, [initialData, userSatkerId, canChooseSatker]);

  useEffect(() => {
    if (!initialData) return;
    let source = formData.pelaksana;
    if (!source) return;
    if (typeof source === 'string') {
      try {
        const parsed = JSON.parse(source);
        if (Array.isArray(parsed)) source = parsed;
        else return;
      } catch {
        return;
      }
    }
    if (!Array.isArray(source)) return;
    if (pelaksanaList.length === 0 && source.length > 0) {
      const isBlock = source.some((item) => Array.isArray(item.pegawai_ids) || Array.isArray(item.mitra_ids));
      if (isBlock) {
        setPelaksanaList(source);
      } else {
        setPelaksanaList(groupPelaksanasByBlock(source));
      }
    }
  }, [initialData, formData.pelaksana, pelaksanaList.length]);

  useEffect(() => {
    const fetchSatker = async () => {
      try {
        const satkerRes = await lookupSatuanKerja({ per_page: 1000, active_only: 1 });
        const items = satkerRes.data?.data || satkerRes.data || satkerRes || [];
        setSatuanKerjaOptions(Array.isArray(items) ? items : []);
      } catch (error) {
        console.error('Failed to fetch satuan kerja:', error);
        setSatuanKerjaOptions([]);
      }
    };
    fetchSatker();
  }, []);

  const handleSearchPelaksana = useCallback(
    async (searchTerm, typeOverride) => {
      const effectiveType = typeOverride || pelaksanaType;
      try {
        if (effectiveType === 'mitra') {
          const result = await getMitraList({ search: searchTerm, limit: 20 });
          const data = result?.data?.data || result?.data || result || [];
          if (!Array.isArray(data)) {
            setPelaksanaOptions([]);
            return;
          }
          const options = data.map((item) => ({
            value: String(item.id),
            label: item.nik_nip ? `[${item.nik_nip}] ${item.nama || ''}` : item.nama || '',
            displayName: item.nama || ''
          }));
          setPelaksanaOptions(options);
          setPelaksanaAllOptions((prev) => {
            const map = new Map();
            prev.forEach((o) => map.set(String(o.value), o));
            options.forEach((o) => map.set(String(o.value), o));
            return Array.from(map.values());
          });
        } else {
          const result = await getPegawaiList({ search: searchTerm, limit: 20 });
          const data = result?.data?.data || result?.data || result || [];
          if (!Array.isArray(data)) {
            setPelaksanaOptions([]);
            return;
          }
          const options = data.map((item) => {
            const kodeSatker = item.satuan_kerja?.kode || item.kode_satuan_kerja || '';
            const prefix = kodeSatker ? `[${kodeSatker}] ` : '';
            return {
              value: String(item.id),
              label: `${prefix}${item.nama || item.name || ''}`,
              displayName: item.nama || item.name || ''
            };
          });
          setPelaksanaOptions(options);
          setPelaksanaAllOptions((prev) => {
            const map = new Map();
            prev.forEach((o) => map.set(String(o.value), o));
            options.forEach((o) => map.set(String(o.value), o));
            return Array.from(map.values());
          });
        }
      } catch (error) {
        console.error('Failed to search pelaksana:', error);
        setPelaksanaOptions([]);
      }
    },
    [pelaksanaType]
  );

  return {
    navigate,
    user,
    mode,
    isReadOnly,
    submitting,
    setSubmitting,
    currentStep,
    setCurrentStep,
    formData,
    setFormData,
    satuanKerjaOptions,
    pelaksanaOptions,
    pelaksanaAllOptions,
    pelaksanaList,
    setPelaksanaList,
    isPelaksanaModalOpen,
    setIsPelaksanaModalOpen,
    pelaksanaType,
    setPelaksanaType,
    selectedPelaksanaIds,
    setSelectedPelaksanaIds,
    tujuanSatkerId,
    setTujuanSatkerId,
    tujuanLainnya,
    setTujuanLainnya,
    tglBerangkat,
    setTglBerangkat,
    tglPulang,
    setTglPulang,
    editingIndex,
    setEditingIndex,
    pelaksanaPage,
    setPelaksanaPage,
    pelaksanaPageSize,
    importPreview,
    setImportPreview,
    isImportPreviewOpen,
    setIsImportPreviewOpen,
    handleSearchPelaksana,
    programOptions,
    kegiatanOptions,
    outputOptions,
    subOutputOptions,
    komponenOptions,
    subKomponenOptions,
    akunOptions,
    canChooseSatker
  };
};

export default usePermohonanForm;
