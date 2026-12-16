import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBudgetData } from '../../hooks/useBudgetData';
import { Save, Plus, Trash2, Edit, X, FilePlus } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import { showAlert } from '../../lib/sweetalert';
import { createSuratTugas, savePelaksana, getSuratTugasNextNumber, createLaporan } from '../../services/perjalananDinasService';
import { lookupSatuanKerja } from '../../services/satuanKerjaService';
import { getPegawaiList } from '../../services/pegawaiService';
import { getMitraList } from '../../services/mitraService';
import { lookupStakeholder } from '../../services/stakeholderService';
import SearchableSelect from '../../components/ui/SearchableSelect';
import MultiSelect from '../../components/ui/MultiSelect';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { ADMIN_ROLES } from '../../constants/roles';
import AsyncSearchableSelect from '../../components/ui/AsyncSearchableSelect';
import { formatDateRange } from '../../lib/dateUtils';
import useFilterTahunOptions from '../../hooks/useFilterTahunOptions';

const SuratTugasCreate = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const { yearOptions } = useFilterTahunOptions();
    
    const [formData, setFormData] = useState({ 
        satuan_kerja_kode: '',
        no_surat: '',
        judul: '',
        tgl_surat: new Date().toISOString().split('T')[0],
        tahun_anggaran: new Date().getFullYear().toString(),
        tujuan_kegiatan: '',
        output_kegiatan: '',
        menimbang: '',
        mengingat: '',
        lokasi_tujuan: [],
        tgl_berangkat: '',
        tgl_pulang: '',
        file_surat_tugas: null,
        sumber_anggaran: '',
        program: '',
        kegiatan: '',
        output: '',
        sub_output: '',
        komponen: '',
        sub_komponen: '',
        akun: '',
        kode_anggaran: '',
        status: true,
        ada_pembebanan: 'ya'
    });

    useEffect(() => {
        if (!Array.isArray(yearOptions) || yearOptions.length === 0) return;
        setFormData((prev) => {
            const p = String(prev?.tahun_anggaran || '').trim();
            if (!p || yearOptions.includes(p)) return prev;
            return { ...prev, tahun_anggaran: yearOptions[yearOptions.length - 1] };
        });
    }, [yearOptions]);

    const steps = [
        { id: 1, label: 'Informasi Umum' },
        { id: 2, label: 'Pelaksana, Lokasi, & Waktu' },
        { id: 3, label: 'Detail Anggaran' },
        { id: 4, label: 'Review' }
    ];

    const [currentStep, setCurrentStep] = useState(1);

    const [lokasiLainnya, setLokasiLainnya] = useState('');

    // Options State
    const [satuanKerjaOptions, setSatuanKerjaOptions] = useState([]);
    const [pegawaiOptions, setPegawaiOptions] = useState([]);
    const [mitraOptions, setMitraOptions] = useState([]);

    const {
        programOptions,
        kegiatanOptions,
        outputOptions,
        subOutputOptions,
        komponenOptions,
        subKomponenOptions,
        akunOptions
    } = useBudgetData(formData.tahun_anggaran, formData.satuan_kerja_kode, formData, setFormData);

    // Derived Options for Cascading Dropdowns
    const lokasiOptions = React.useMemo(() => {
        const options = satuanKerjaOptions.map(satker => {
            const name = satker.nama || satker.nama_satuan_kerja || '';
            let label = name.replace(/^BPS\s+Provinsi\s+Lampung\s*/i, '').replace(/^BPS\s+/i, '');
            if (!label) label = "Provinsi Lampung"; 
            
            return {
                value: label,
                label: label
            };
        }).filter(opt => opt.label);

        const uniqueOptions = Array.from(new Set(options.map(JSON.stringify))).map(JSON.parse);
        uniqueOptions.push({ value: 'Lainnya', label: 'Lainnya' });
        return uniqueOptions;
    }, [satuanKerjaOptions]);

    useEffect(() => {
        const fetchOptions = async () => {
            try {
                const [satkerRes, pegawaiRes, mitraRes] = await Promise.all([
                    lookupSatuanKerja({ per_page: 1000, active_only: 1 }),
                    getPegawaiList({ limit: 100 }),
                    getMitraList({ limit: 100 })
                ]);
                
                if (Array.isArray(satkerRes?.data)) {
                    setSatuanKerjaOptions(satkerRes.data);
                } else if (Array.isArray(satkerRes)) {
                    setSatuanKerjaOptions(satkerRes);
                } else if (Array.isArray(satkerRes?.data?.data)) {
                    setSatuanKerjaOptions(satkerRes.data.data);
                } else {
                    setSatuanKerjaOptions([]);
                }

                setPegawaiOptions(pegawaiRes.data?.data || pegawaiRes.data || []);
                setMitraOptions(mitraRes.data?.data || mitraRes.data || []);
            } catch (error) {
                console.error('Failed to fetch options:', error);
                setSatuanKerjaOptions([]);
            }
        };
        
        fetchOptions();
    }, []);

    const userSatkerId =
        user?.satuan_kerja_kode ||
        user?.pegawai?.satuan_kerja_kode ||
        '';

    const canChooseSatker = checkRole(user, ADMIN_ROLES);
    const hasSatkerForPok = !!(formData.satuan_kerja_kode || userSatkerId);

    useEffect(() => {
        if (!userSatkerId || canChooseSatker) return;
        setFormData(prev => {
            if (prev.satuan_kerja_kode) return prev;
            return {
                ...prev,
                satuan_kerja_kode: userSatkerId
            };
        });
    }, [userSatkerId, canChooseSatker]);

    const [noSuratMeta, setNoSuratMeta] = useState({
        lastNoSurat: '',
        lastNumber: null,
        nextNumber: null
    });

    const formatNoSuratSuggestion = (value) => {
        const digits = String(value ?? '').replace(/\D/g, '');
        if (!digits) return '';
        return digits.padStart(2, '0');
    };

    const formatNoSurat = (value) => {
        return String(value ?? '').trim();
    };

    useEffect(() => {
        const fetchNextNumber = async () => {
            const tahun = formData.tahun_anggaran;
            const satkerId = formData.satuan_kerja_kode || userSatkerId;
            if (!tahun || !satkerId) {
                setNoSuratMeta({ lastNoSurat: '', lastNumber: null, nextNumber: null });
                return;
            }

            try {
                const result = await getSuratTugasNextNumber({
                    satuan_kerja_kode: satkerId,
                    tahun: tahun
                });
                const info = result.data || result;
                const lastNoSurat = info?.last_no_surat || info?.lastNoSurat || '';
                const lastNumber = info?.last_number ?? info?.lastNumber ?? null;
                const next = info?.next_number ?? info?.nextNumber ?? null;

                setNoSuratMeta({
                    lastNoSurat,
                    lastNumber,
                    nextNumber: next
                });

                if (next !== null && next !== undefined) {
                    setFormData(prev => {
                        if (prev.no_surat) return prev;
                        return { ...prev, no_surat: formatNoSuratSuggestion(next) };
                    });
                }
            } catch (error) {
                if (error?.response?.status === 404) {
                    setNoSuratMeta({ lastNoSurat: '', lastNumber: null, nextNumber: null });
                    return;
                }
                console.error('Failed to fetch next nomor surat:', error);
                setNoSuratMeta({ lastNoSurat: '', lastNumber: null, nextNumber: null });
            }
        };

        fetchNextNumber();
    }, [formData.tahun_anggaran, formData.satuan_kerja_kode, userSatkerId]);

    // Pelaksana State
    const [pelaksanaList, setPelaksanaList] = useState([]);
    const [editingIndex, setEditingIndex] = useState(null);
    const [newPelaksana, setNewPelaksana] = useState({
        type: 'pegawai', // pegawai | mitra
        id: '',
        name: '',
        jabatan: '',
        golongan: '',
        pangkat: ''
    });

    const [mengingatItems, setMengingatItems] = useState(['']);

    const sumberAnggaranOptions = ['DIPA-BPS Provinsi', 'DIPA-BPS Kabupaten/Kota', 'Lainnya'];

    const findSatkerOption = (value) => {
        if (!value) return null;
        return satuanKerjaOptions.find(opt =>
            [opt?.kode, opt?.kode_satuan_kerja, opt?.kode_satker, opt?.id]
                .filter(item => item !== undefined && item !== null && item !== '')
                .some(item => String(item) === String(value))
        ) || null;
    };

    const getSatkerCodeForNoSurat = () => {
        const rawDirectCode =
            user?.satuan_kerja?.kode ||
            user?.satuan_kerja_kode ||
            user?.satuan_kerja?.kode_satuan_kerja ||
            user?.pegawai?.satuan_kerja?.kode ||
            user?.pegawai?.satuan_kerja?.kode_satuan_kerja ||
            user?.pegawai?.satuan_kerja_kode;

        const normalizeCentralCode = (code) => {
            if (!code) return '';
            const digits = String(code).replace(/\D/g, '');
            if (!digits) return '';
            if (digits.length === 4) {
                return `${digits}0`;
            }
            return digits;
        };

        if (rawDirectCode) {
            return normalizeCentralCode(rawDirectCode);
        }

        const effectiveSatkerId = formData.satuan_kerja_kode || userSatkerId;
        const satker = findSatkerOption(effectiveSatkerId);
        if (!satker) return '';

        const rawSatkerCode =
            satker.kode ||
            satker.kode_satuan_kerja ||
            satker.kode_satker ||
            satker.kode_satuan_kerja;

        return normalizeCentralCode(rawSatkerCode);
    };

    const loadPegawaiOptions = async (searchTerm) => {
        try {
            const response = await getPegawaiList({ search: searchTerm, limit: 20 });
            const data = response.data?.data || response.data || response || [];
            if (!Array.isArray(data)) return [];
            const options = data.map(item => ({
                value: item.id,
                nip: item.nip_baru || '',
                label: item.nama,
                jabatan: item.jabatan,
                golongan: item.golongan,
                pangkat: item.pangkat
            }));
            return options;
        } catch (error) {
            console.error('Error fetching pegawai options:', error);
            return [];
        }
    };

    const loadStakeholderOptions = async (searchTerm) => {
        try {
            const response = await lookupStakeholder({ search: searchTerm, per_page: 25 });
            const data = response.data?.data || response.data || response || [];
            if (!Array.isArray(data)) return [];
            return data.map(item => ({
                value: item.id,
                label: item.nama_gelar || item.nama,
                nip: item.nip || '',
                jabatan: item.jabatan || item.nama_instansi || '',
                golongan: item.golongan_pangkat || '',
                pangkat: ''
            }));
        } catch (error) {
            console.error('Error fetching stakeholder options:', error);
            return [];
        }
    };

    // Handlers
    const getFullNoSuratPreview = () => {
        const noCore = String(formData.no_surat || '').trim();
        if (!noCore) return '';
        const satkerCode = getSatkerCodeForNoSurat();
        const tahun = formData.tahun_anggaran || new Date().getFullYear();
        const noSuratSuffix = satkerCode ? `/${satkerCode}/KP.650/${tahun}` : `/KP.650/${tahun}`;
        return `B-${noCore}${noSuratSuffix}`;
    };

    const handleSubmit = async (e, mode = 'submit') => {
        e.preventDefault();
        setLoading(true);
        
        try {
            const isDraft = mode === 'draft';

            // Validate pelaksana only for final submit
            if (!isDraft && pelaksanaList.length === 0) {
                showAlert.error('Pilih minimal satu pelaksana');
                setLoading(false);
                return;
            }

            // Process locations
            let locations = [];
            if (Array.isArray(formData.lokasi_tujuan)) {
                locations = formData.lokasi_tujuan.filter(l => l !== 'Lainnya');
                if (formData.lokasi_tujuan.includes('Lainnya') && lokasiLainnya.trim()) {
                    locations.push(lokasiLainnya.trim());
                }
            } else if (formData.lokasi_tujuan) {
                locations.push(formData.lokasi_tujuan);
            }
            const lokasiString = locations.join(', ');

            const fullNoSurat = getFullNoSuratPreview();
            const mengingatArray = mengingatItems
                .map(item => item.trim())
                .filter(Boolean);
            const baseData = {
                ...formData,
                no_surat: fullNoSurat,
                status: isDraft ? 0 : 1,
                mengingat: mengingatArray
            };

            // Prepare payload for createSuratTugas
            let payload;
            
            // Check if we need to send as FormData (if file exists)
            if (formData.file_surat_tugas) {
                payload = new FormData();
                
                // Append standard fields
                Object.keys(baseData).forEach(key => {
                    if (key === 'file_surat_tugas') {
                        payload.append('file_surat_tugas', baseData.file_surat_tugas);
                    } else if (key === 'lokasi_tujuan') {
                        // Skip, we append processed location below
                    } else if (key === 'pelaksana') {
                        // Skip, handled separately
                    } else if (key === 'status') {
                        payload.append('status', baseData.status ? '1' : '0');
                    } else {
                        payload.append(key, baseData[key] === null || baseData[key] === undefined ? '' : baseData[key]);
                    }
                });
                
                // Append processed locations
                payload.append('lokasi_tujuan', lokasiString);
                
            } else {
                // Send as JSON
                payload = {
                    ...baseData,
                    lokasi_tujuan: lokasiString,
                    // Don't include pelaksana in the main payload as it will be handled separately
                    pelaksana: [] 
                };
            }

            const result = await createSuratTugas(payload);
            const suratTugasId = result.data?.id || result.id;
            
            if (suratTugasId && pelaksanaList.length > 0) {
                const pelaksanaData = {
                    pegawai: pelaksanaList.filter(p => p.type === 'pegawai').map(p => ({
                        pegawai_id: p.pegawai_id,
                        nip_nik: p.nip_nik || p.pegawai_id,
                        tipe_pelaksana: 'Organik',
                        status_kehadiran: p.status_kehadiran,
                        is_ketua_tim: p.is_ketua_tim
                    })),
                    mitra: pelaksanaList.filter(p => p.type === 'mitra').map(p => ({
                        mitra_id: p.mitra_id,
                        nip_nik: p.nip_nik || p.mitra_id,
                        tipe_pelaksana: 'Mitra',
                        status_kehadiran: p.status_kehadiran,
                        is_ketua_tim: p.is_ketua_tim
                    })),
                    stakeholder: pelaksanaList.filter(p => p.type === 'stakeholder').map(p => ({
                        stakeholder_id: p.stakeholder_id,
                        nip_nik: p.nip_nik || p.stakeholder_id,
                        tipe_pelaksana: 'Stakeholder',
                        status_kehadiran: p.status_kehadiran,
                        is_ketua_tim: p.is_ketua_tim
                    }))
                };
                await savePelaksana(suratTugasId, pelaksanaData);

                if (!isDraft && formData.ada_pembebanan === 'ya') {
                    try {
                        const pembuatId = user?.nip_baru || user?.pegawai?.nip_baru || null;
                        const ketuaPegawai = pelaksanaList.find(
                            p => p.is_ketua_tim && p.type === 'pegawai'
                        );
                        const ketuaId = ketuaPegawai?.nip_nik || null;

                        if (pembuatId && ketuaId) {
                            const laporanPayload = new FormData();
                            laporanPayload.append('surat_tugas_id', suratTugasId);
                            laporanPayload.append('pembuat_laporan_nip_baru', pembuatId);
                            laporanPayload.append('ketua_tim_nip_baru', ketuaId);
                            laporanPayload.append('permasalahan', '');
                            laporanPayload.append('solusi', '');
                            laporanPayload.append('dukungan', '');
                            laporanPayload.append('daftar_pejabat', JSON.stringify([]));
                            laporanPayload.append('status_laporan', 'draft');
                            laporanPayload.append('rincian_biaya', JSON.stringify([]));
                            await createLaporan(laporanPayload);
                        }
                    } catch (autoError) {
                        console.error('Auto create laporan failed:', autoError);
                    }
                }
            }
        
            showAlert.success(isDraft ? 'Data disimpan sebagai draft' : 'Data berhasil ditambahkan');
            navigate('/penugasan/surat-tugas');
        } catch (error) {
            console.error('Submit failed:', error);
            showAlert.error('Gagal menyimpan data');
        } finally {
            setLoading(false);
        }
    };

    const handleSavePelaksana = () => {
        if (!newPelaksana.id) return;
        
        // Check duplicate, exclude current editing index
        const duplicate = pelaksanaList.some((p, idx) => 
            idx !== editingIndex && p.type === newPelaksana.type && (
                (p.type === 'pegawai' && (String(p.pegawai_id) === String(newPelaksana.id) || String(p.nip_nik) === String(newPelaksana.id))) || 
                (p.type === 'mitra' && (String(p.mitra_id) === String(newPelaksana.id) || String(p.nip_nik) === String(newPelaksana.id))) ||
                (p.type === 'stakeholder' && String(p.stakeholder_id) === String(newPelaksana.id))
            )
        );
        if (duplicate) {
            showAlert.error('Pegawai/Mitra/Stakeholder sudah ada dalam daftar');
            return;
        }

        const tipePelaksanaLabel =
            newPelaksana.type === 'pegawai'
                ? 'Organik'
                : newPelaksana.type === 'mitra'
                    ? 'Mitra'
                    : 'Stakeholder';

        const item = {
            pegawai_id: newPelaksana.type === 'pegawai' ? newPelaksana.id : null,
            mitra_id: newPelaksana.type === 'mitra' ? newPelaksana.id : null,
            stakeholder_id: newPelaksana.type === 'stakeholder' ? newPelaksana.id : null,
            nip_nik: newPelaksana.nip || newPelaksana.id,
            tipe_pelaksana: tipePelaksanaLabel,
            name: newPelaksana.name,
            type: newPelaksana.type,
            status_kehadiran: 0,
            is_ketua_tim: pelaksanaList.length === 0 && editingIndex === null,
            jabatan: newPelaksana.jabatan || '',
            golongan: newPelaksana.golongan || '',
            pangkat: newPelaksana.pangkat || ''
        };

        let newList;
        if (editingIndex !== null) {
            // Update existing item, preserve is_ketua_tim status
            newList = pelaksanaList.map((p, idx) => {
                if (idx === editingIndex) {
                    return { ...item, is_ketua_tim: p.is_ketua_tim };
                }
                return p;
            });
        } else {
            // Add new item
            newList = [...pelaksanaList, item];
        }

        setPelaksanaList(newList);
        handleCancelEdit();
    };

    const handleEditPelaksana = (index) => {
        const item = pelaksanaList[index];
        setEditingIndex(index);
        setNewPelaksana({
            type: item.type,
            id: item.type === 'pegawai' ? item.pegawai_id : (item.type === 'mitra' ? item.mitra_id : item.stakeholder_id),
            name: item.name,
            jabatan: item.jabatan || '',
            golongan: item.golongan || '',
            pangkat: item.pangkat || ''
        });
    };

    const handleCancelEdit = () => {
        setEditingIndex(null);
        setNewPelaksana({
            type: 'pegawai',
            id: '',
            name: '',
            jabatan: '',
            golongan: '',
            pangkat: ''
        });
    };

    const handleRemovePelaksana = (index) => {
        const newList = [...pelaksanaList];
        const wasKetua = newList[index].is_ketua_tim;
        newList.splice(index, 1);
        
        // If we removed ketua, make the first one ketua (if exists)
        if (wasKetua && newList.length > 0) {
            newList[0].is_ketua_tim = true;
        }
        
        setPelaksanaList(newList);
    };

    const handleSetKetua = (index) => {
        const newList = pelaksanaList.map((p, i) => ({
            ...p,
            is_ketua_tim: i === index
        }));
        setPelaksanaList(newList);
    };

    const canProceedFromStep1 = () => {
        if (
            !formData.satuan_kerja_kode ||
            !formData.no_surat ||
            !formData.tgl_surat ||
            !formData.judul ||
            !formData.tujuan_kegiatan ||
            !formData.output_kegiatan
        ) {
            showAlert.error('Lengkapi informasi umum terlebih dahulu');
            return false;
        }
        return true;
    };

    const canProceedFromStep2 = () => {
        if (
            !formData.tgl_berangkat ||
            !formData.tgl_pulang ||
            !Array.isArray(formData.lokasi_tujuan) ||
            formData.lokasi_tujuan.length === 0
        ) {
            showAlert.error('Lengkapi lokasi dan waktu penugasan');
            return false;
        }

        if (pelaksanaList.length === 0) {
            showAlert.error('Tambahkan minimal satu pelaksana');
            return false;
        }

        return true;
    };

    const canProceedFromStep3 = () => {
        if (formData.ada_pembebanan === 'ya') {
            if (!formData.sumber_anggaran || !formData.tahun_anggaran) {
                showAlert.error('Lengkapi informasi pembebanan anggaran');
                return false;
            }
        }
        return true;
    };

    const handleNextStep = () => {
        if (currentStep === 1) {
            if (!canProceedFromStep1()) return;
        }

        if (currentStep === 2) {
            if (!canProceedFromStep2()) return;
        }

        if (currentStep === 3) {
            if (!canProceedFromStep3()) return;
        }

        if (currentStep >= steps.length) return;
        setCurrentStep(prev => Math.min(steps.length, prev + 1));
    };

    const handlePreviousStep = () => {
        if (currentStep <= 1) return;
        setCurrentStep(prev => Math.max(1, prev - 1));
    };

    return (
        <Layout>
            <PageLoading visible={loading} />
            <div className="space-y-6">
                <PageHeader
                    icon={<FilePlus size={22} />}
                    title="Tambah Surat Tugas"
                    subtitle="Buat surat tugas penugasan baru."
                    breadcrumbItems={[
                        { label: 'Home', to: '/', icon: 'home' },
                        { label: 'Penugasan', to: '#' },
                        { label: 'Surat Tugas', to: '/penugasan/surat-tugas' },
                        { label: 'Tambah', to: '#' }
                    ]}
                />

                <Card className="p-6">
                    <form onSubmit={(e) => handleSubmit(e, 'submit')} className="space-y-6">
                        <div className="space-y-6">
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
                                                        {isCompleted ? '✓' : step.id}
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
                            {currentStep === 1 && (
                            <>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Satuan Kerja</label>
                                <Select
                                    required
                                    value={formData.satuan_kerja_kode}
                                    onChange={(e) => setFormData({...formData, satuan_kerja_kode: e.target.value})}
                                    disabled={!canChooseSatker}
                                    className={!canChooseSatker && formData.satuan_kerja_kode ? 'bg-gray-100 dark:bg-gray-700 cursor-not-allowed' : ''}
                                >
                                    <option value="">Pilih Satuan Kerja</option>
                                    {satuanKerjaOptions.map(opt => (
                                        <option key={opt.kode} value={opt.kode}>{opt.nama}</option>
                                    ))}
                                </Select>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div className="md:col-span-3">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nomor Surat</label>
                                    <div className="grid grid-cols-4 gap-2">
                                        <div className="col-span-1">
                                            <div className="grid grid-cols-3 gap-1">
                                                <div>
                                                    <Input
                                                        type="text"
                                                        value="B-"
                                                        disabled
                                                        readOnly
                                                        className="bg-gray-100 dark:bg-gray-800"
                                                    />
                                                </div>
                                                <div className="col-span-2">
                                                    <Input
                                                        type="text"
                                                        value={formData.no_surat}
                                                        onChange={(e) => setFormData({...formData, no_surat: e.target.value})}
                                                        onBlur={(e) => setFormData(prev => ({
                                                            ...prev,
                                                            no_surat: formatNoSurat(e.target.value)
                                                        }))}
                                                        placeholder={noSuratMeta.nextNumber ? formatNoSuratSuggestion(noSuratMeta.nextNumber) : ''}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="col-span-3">
                                            <Input
                                                type="text"
                                                className="bg-gray-100 dark:bg-gray-800"
                                                value={
                                                    (() => {
                                                        const satkerCode = getSatkerCodeForNoSurat();
                                                        const tahun = new Date().getFullYear();
                                                        return satkerCode ? `/${satkerCode}/KP.650/${tahun}` : `/KP.650/${tahun}`;
                                                    })()
                                                }
                                                disabled
                                                readOnly
                                            />
                                        </div>
                                    </div>
                                    {noSuratMeta.lastNoSurat && (
                                        <p className="mt-1 text-xs text-gray-500">
                                            Nomor surat tugas terakhir: {noSuratMeta.lastNoSurat} (berikutnya: {noSuratMeta.nextNumber})
                                        </p>
                                    )}
                                </div>
                                <div className="md:col-span-1">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tanggal Surat</label>
                                    <Input
                                        type="date"
                                        required
                                        value={formData.tgl_surat}
                                        onChange={(e) => setFormData({...formData, tgl_surat: e.target.value})}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Judul Kegiatan</label>
                                <Input
                                    type="text"
                                    required
                                    value={formData.judul}
                                    onChange={(e) => setFormData({...formData, judul: e.target.value})}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tujuan Kegiatan</label>
                                <textarea
                                    rows={3}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                                    value={formData.tujuan_kegiatan}
                                    onChange={(e) => setFormData({...formData, tujuan_kegiatan: e.target.value})}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Output Kegiatan</label>
                                <Select
                                    value={formData.output_kegiatan}
                                    onChange={(e) => setFormData({...formData, output_kegiatan: e.target.value})}
                                >
                                    <option value="">Pilih Output Kegiatan</option>
                                    <option value="Laporan">Laporan</option>
                                    <option value="Sertifikat">Sertifikat</option>
                                    <option value="Bahan Materi">Bahan Materi</option>
                                    <option value="Lainnya">Lainnya</option>
                                </Select>
                            </div>
                            </>
                            )}

                            {currentStep === 2 && (
                            <div className="mt-6 border-t pt-4 border-gray-200 dark:border-gray-700 space-y-6">
                                <div className="space-y-4">
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                            Pelaksana, Lokasi, &amp; Waktu
                                        </h3>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                            Tentukan lokasi kegiatan, rentang tanggal penugasan, dan daftar pelaksana tugas.
                                        </p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Lokasi Kegiatan</label>
                                        <MultiSelect
                                            options={lokasiOptions}
                                            value={formData.lokasi_tujuan}
                                            onChange={(val) => setFormData({...formData, lokasi_tujuan: val})}
                                            placeholder="Pilih Lokasi Kegiatan"
                                        />
                                        {formData.lokasi_tujuan.includes('Lainnya') && (
                                            <Input
                                                type="text"
                                                className="mt-2"
                                                placeholder="Masukkan lokasi lainnya"
                                                value={lokasiLainnya}
                                                onChange={(e) => setLokasiLainnya(e.target.value)}
                                                required
                                            />
                                        )}
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tanggal Berangkat</label>
                                            <Input
                                                type="date"
                                                required
                                                value={formData.tgl_berangkat}
                                                onChange={(e) => setFormData({...formData, tgl_berangkat: e.target.value})}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tanggal Kembali</label>
                                            <Input
                                                type="date"
                                                required
                                                value={formData.tgl_pulang}
                                                onChange={(e) => setFormData({...formData, tgl_pulang: e.target.value})}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Daftar Pelaksana Tugas</h3>

                                    <div className="flex gap-2 mb-3">
                                    <Select
                                        className="w-36"
                                        value={newPelaksana.type}
                                        onChange={(e) => setNewPelaksana({
                                            ...newPelaksana,
                                            type: e.target.value,
                                            id: '',
                                            name: '',
                                            jabatan: '',
                                            golongan: '',
                                            pangkat: ''
                                        })}
                                    >
                                        <option value="pegawai">Pegawai</option>
                                        <option value="mitra">Mitra</option>
                                        <option value="stakeholder">Stakeholder</option>
                                    </Select>
                                    {newPelaksana.type === 'pegawai' ? (
                                        <div className="flex-1">
                                            <AsyncSearchableSelect
                                                loadOptions={loadPegawaiOptions}
                                                value={newPelaksana.id}
                                                initialLabel={newPelaksana.name}
                                                onChange={(val, option) => {
                                                    setNewPelaksana({
                                                        ...newPelaksana,
                                                        id: val,
                                                        nip: option?.nip || '',
                                                        name: option?.label || '',
                                                        jabatan: option?.jabatan || '',
                                                        golongan: option?.golongan || '',
                                                        pangkat: option?.pangkat || ''
                                                    });
                                                }}
                                                placeholder="Cari Pegawai"
                                                disabled={false}
                                                defaultOptions={pegawaiOptions.map(p => ({
                                                    value: p.id,
                                                    nip: p.nip_baru || '',
                                                    label: p.nama,
                                                    jabatan: p.jabatan,
                                                    golongan: p.golongan,
                                                    pangkat: p.pangkat
                                                }))}
                                            />
                                        </div>
                                    ) : newPelaksana.type === 'stakeholder' ? (
                                        <div className="flex-1">
                                            <AsyncSearchableSelect
                                                loadOptions={loadStakeholderOptions}
                                                value={newPelaksana.id}
                                                initialLabel={newPelaksana.name}
                                                onChange={(val, option) => {
                                                    setNewPelaksana({
                                                        ...newPelaksana,
                                                        id: val,
                                                        nip: option?.nip || '',
                                                        name: option?.label || '',
                                                        jabatan: option?.jabatan || '',
                                                        golongan: option?.golongan || '',
                                                        pangkat: ''
                                                    });
                                                }}
                                                placeholder="Cari Stakeholder"
                                                disabled={false}
                                            />
                                        </div>
                                    ) : (
                                        <Select
                                            className="flex-1"
                                            value={newPelaksana.id}
                                            onChange={(e) => {
                                                const selected = mitraOptions.find(p => p.id === parseInt(e.target.value));
                                                setNewPelaksana({
                                                    ...newPelaksana,
                                                    id: parseInt(e.target.value),
                                                    name: selected?.nama || '',
                                                    jabatan: selected?.jabatan || '',
                                                    golongan: '',
                                                    pangkat: ''
                                                });
                                            }}
                                        >
                                            <option value="">Pilih Mitra</option>
                                            {mitraOptions.map(p => (
                                                <option key={p.id} value={p.id}>{p.nama}</option>
                                            ))}
                                        </Select>
                                    )}
                                    {editingIndex !== null && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={handleCancelEdit}
                                            className="h-10 w-10 border-gray-400 text-gray-600"
                                        >
                                            <X size={20} />
                                        </Button>
                                    )}
                                    <Button
                                        type="button"
                                        onClick={handleSavePelaksana}
                                        disabled={!newPelaksana.id}
                                        className={`h-10 w-10 ${editingIndex !== null ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'} text-white`}
                                    >
                                        {editingIndex !== null ? <Edit size={20} /> : <Plus size={20} />}
                                    </Button>
                                </div>

                                <div className="space-y-2 max-h-60 overflow-y-auto">
                                    {pelaksanaList.map((item, index) => (
                                        <div key={index} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-100 dark:border-gray-700">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${item.is_ketua_tim ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-200 text-gray-600'}`}>
                                                    {item.is_ketua_tim ? 'K' : (index + 1)}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900 dark:text-white">{item.name}</p>
                                                    <p className="text-xs text-gray-500 capitalize">{item.type}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                 {item.is_ketua_tim ? (
                                                    <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                                                        Ketua Tim
                                                    </span>
                                                 ) : (
                                                    <span onClick={() => handleSetKetua(index)} title="Set Ketua Tim" className="cursor-pointer text-gray-400 hover:text-amber-500 transition-colors">
                                                        <span className="material-symbols-outlined text-[18px] leading-none">star_outline</span>
                                                    </span>
                                                )}
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() => handleEditPelaksana(index)}
                                                    aria-label="Edit Pelaksana"
                                                    className="h-8 w-8 p-0"
                                                >
                                                    <Edit size={14} />
                                                </Button>
                                                <Button type="button" intent="delete" onClick={() => handleRemovePelaksana(index)} aria-label="Hapus Pelaksana" className="h-8 w-8 p-0">
                                                    <Trash2 size={14} />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                            {pelaksanaList.length === 0 && (
                                        <p className="text-sm text-gray-500 text-center py-4 italic">Belum ada pelaksana dipilih</p>
                                    )}
                                </div>
                                </div>
                            </div>
                            )}

                            {currentStep === 3 && (
                                <div className="mt-4 space-y-4">
                                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Detail Anggaran</h3>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Pembebanan Anggaran</label>
                                        <div className="flex flex-wrap gap-4 text-sm">
                                            <label className="inline-flex items-center gap-2">
                                                <input
                                                    type="radio"
                                                    name="ada_pembebanan"
                                                    value="ya"
                                                    checked={formData.ada_pembebanan === 'ya'}
                                                    onChange={(e) => setFormData(prev => ({
                                                        ...prev,
                                                        ada_pembebanan: e.target.value
                                                    }))}
                                                    className="text-primary border-gray-300 focus:ring-primary"
                                                />
                                                <span>Ada pembebanan anggaran</span>
                                            </label>
                                            <label className="inline-flex items-center gap-2">
                                                <input
                                                    type="radio"
                                                    name="ada_pembebanan"
                                                    value="tidak"
                                                    checked={formData.ada_pembebanan === 'tidak'}
                                                    onChange={(e) => setFormData(prev => ({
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
                                                    }))}
                                                    className="text-primary border-gray-300 focus:ring-primary"
                                                />
                                                <span>Tidak ada pembebanan anggaran</span>
                                            </label>
                                        </div>
                                    </div>

                                    {formData.ada_pembebanan === 'ya' && (
                                        <div className="space-y-4">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Sumber Anggaran</label>
                                                    <Select
                                                        required={formData.ada_pembebanan === 'ya'}
                                                        value={formData.sumber_anggaran}
                                                        onChange={(e) => setFormData({...formData, sumber_anggaran: e.target.value})}
                                                    >
                                                        <option value="">Pilih Sumber</option>
                                                        {sumberAnggaranOptions.map(opt => (
                                                            <option key={opt} value={opt}>{opt}</option>
                                                        ))}
                                                    </Select>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tahun Anggaran</label>
                                                    <Select
                                                        required={formData.ada_pembebanan === 'ya'}
                                                        value={formData.tahun_anggaran}
                                                        onChange={(e) => setFormData({
                                                            ...formData,
                                                            tahun_anggaran: e.target.value,
                                                            program: '',
                                                            kegiatan: '',
                                                            output: '',
                                                            sub_output: '',
                                                            komponen: '',
                                                            sub_komponen: '',
                                                            akun: '',
                                                            kode_anggaran: ''
                                                        })}
                                                    >
                                                        {yearOptions.map((year) => (
                                                            <option key={year} value={year}>{year}</option>
                                                        ))}
                                                    </Select>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Program</label>
                                                    <SearchableSelect
                                                        options={programOptions}
                                                        value={formData.program}
                                                        onChange={(val) => setFormData({
                                                            ...formData,
                                                            program: val,
                                                            kegiatan: '',
                                                            output: '',
                                                            sub_output: '',
                                                            komponen: '',
                                                            sub_komponen: '',
                                                            akun: '',
                                                            kode_anggaran: ''
                                                        })}
                                                        placeholder="Pilih Program"
                                                        disabled={!formData.tahun_anggaran || !hasSatkerForPok}
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Kegiatan</label>
                                                    <SearchableSelect
                                                        options={kegiatanOptions}
                                                        value={formData.kegiatan}
                                                        onChange={(val) => setFormData({
                                                            ...formData,
                                                            kegiatan: val,
                                                            output: '',
                                                            sub_output: '',
                                                            komponen: '',
                                                            sub_komponen: '',
                                                            akun: '',
                                                            kode_anggaran: ''
                                                        })}
                                                        placeholder="Pilih Kegiatan"
                                                        disabled={!formData.program}
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Output</label>
                                                    <SearchableSelect
                                                        options={outputOptions}
                                                        value={formData.output}
                                                        onChange={(val) => setFormData({
                                                            ...formData,
                                                            output: val,
                                                            sub_output: '',
                                                            komponen: '',
                                                            sub_komponen: '',
                                                            akun: '',
                                                            kode_anggaran: ''
                                                        })}
                                                        placeholder="Pilih Output"
                                                        disabled={!formData.kegiatan}
                                                    />
                                                </div>
                                                
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Sub Output</label>
                                                    <SearchableSelect
                                                        options={subOutputOptions}
                                                        value={formData.sub_output}
                                                        onChange={(val) => setFormData({
                                                            ...formData,
                                                            sub_output: val,
                                                            komponen: '',
                                                            sub_komponen: '',
                                                            akun: '',
                                                            kode_anggaran: ''
                                                        })}
                                                        placeholder="Pilih Sub Output"
                                                        disabled={!formData.output}
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Komponen</label>
                                                    <SearchableSelect
                                                        options={komponenOptions}
                                                        value={formData.komponen}
                                                        onChange={(val) => setFormData({
                                                            ...formData,
                                                            komponen: val,
                                                            sub_komponen: '',
                                                            akun: '',
                                                            kode_anggaran: ''
                                                        })}
                                                        placeholder="Pilih Komponen"
                                                        disabled={!formData.sub_output}
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Sub Komponen</label>
                                                    <SearchableSelect
                                                        options={subKomponenOptions}
                                                        value={formData.sub_komponen}
                                                        onChange={(val) => setFormData({
                                                            ...formData,
                                                            sub_komponen: val,
                                                            akun: '',
                                                            kode_anggaran: ''
                                                        })}
                                                        placeholder="Pilih Sub Komponen"
                                                        disabled={!formData.komponen}
                                                    />
                                                </div>

                                                <div className="md:col-span-2">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                        <div>
                                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Akun</label>
                                                            <SearchableSelect
                                                                options={akunOptions}
                                                                value={formData.akun}
                                                                onChange={(val) => setFormData({
                                                                    ...formData,
                                                                    akun: val
                                                                })}
                                                                placeholder="Pilih Akun"
                                                                disabled={!formData.sub_komponen}
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Kode Anggaran</label>
                                                            <Input
                                                                type="text"
                                                                value={formData.kode_anggaran}
                                                                disabled
                                                                readOnly
                                                                className="bg-gray-100 dark:bg-gray-800"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {currentStep === 4 && (
                                <div className="mt-4 space-y-6 text-sm">
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Informasi Umum</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <div className="font-semibold text-gray-700 dark:text-gray-300">Satuan Kerja</div>
                                                <div className="text-gray-900 dark:text-gray-100">
                                                    {(() => {
                                                        const satker = findSatkerOption(formData.satuan_kerja_kode);
                                                        return satker?.nama || '-';
                                                    })()}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="font-semibold text-gray-700 dark:text-gray-300">Nomor Surat</div>
                                                <div className="text-gray-900 dark:text-gray-100">
                                                    {getFullNoSuratPreview() || '-'}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="font-semibold text-gray-700 dark:text-gray-300">Tanggal Surat</div>
                                                <div className="text-gray-900 dark:text-gray-100">
                                                    {formData.tgl_surat ? formatDateRange(formData.tgl_surat, formData.tgl_surat) : '-'}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="font-semibold text-gray-700 dark:text-gray-300">Judul Kegiatan</div>
                                                <div className="text-gray-900 dark:text-gray-100">
                                                    {formData.judul || '-'}
                                                </div>
                                            </div>
                                            <div className="md:col-span-2">
                                                <div className="font-semibold text-gray-700 dark:text-gray-300">Tujuan Kegiatan</div>
                                                <div className="text-gray-900 dark:text-gray-100 whitespace-pre-line">
                                                    {formData.tujuan_kegiatan || '-'}
                                                </div>
                                            </div>
                                            <div className="md:col-span-2">
                                                <div className="font-semibold text-gray-700 dark:text-gray-300">Output Kegiatan</div>
                                                <div className="text-gray-900 dark:text-gray-100">
                                                    {formData.output_kegiatan || '-'}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Pelaksana</h3>
                                        {pelaksanaList.length === 0 ? (
                                            <p className="text-sm text-gray-500 italic">Belum ada pelaksana dipilih</p>
                                        ) : (
                                            <div className="overflow-x-auto">
                                                <table className="min-w-full">
                                                    <thead className="text-sm">
                                                        <tr>
                                                            <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200 w-12">
                                                                No
                                                            </th>
                                                            <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200">
                                                                Nama
                                                            </th>
                                                            <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200">
                                                                Jabatan
                                                            </th>
                                                            <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200">
                                                                Golongan
                                                            </th>
                                                            <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200">
                                                                Pangkat
                                                            </th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {pelaksanaList.map((item, index) => (
                                                            <tr key={index}>
                                                                <td className="px-3 py-2 text-gray-900 dark:text-gray-100">
                                                                    {index + 1}
                                                                </td>
                                                                <td className="px-3 py-2 text-gray-900 dark:text-gray-100">
                                                                    {item.name}
                                                                </td>
                                                                <td className="px-3 py-2 text-gray-900 dark:text-gray-100">
                                                                    {item.jabatan || '-'}
                                                                </td>
                                                                <td className="px-3 py-2 text-gray-900 dark:text-gray-100">
                                                                    {item.golongan || '-'}
                                                                </td>
                                                                <td className="px-3 py-2 text-gray-900 dark:text-gray-100">
                                                                    {item.pangkat || '-'}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Anggaran</h3>
                                        <div className="text-gray-900 dark:text-white">
                                            {formData.ada_pembebanan === 'ya' && formData.sumber_anggaran
                                                ? `${formData.sumber_anggaran} - ${formData.kode_anggaran || '-'}`
                                                : 'Tidak Ada'}
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Menimbang</label>
                                            <textarea
                                                rows={3}
                                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                                                value={formData.menimbang}
                                                onChange={(e) => setFormData({...formData, menimbang: e.target.value})}
                                            />
                                        </div>
                                        <div>
                                            <div className="flex items-center justify-between mb-1">
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                                                    Mengingat
                                                </label>
                                                <Button
                                                    type="button"
                                                    className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md"
                                                    aria-label="Tambah Mengingat"
                                                    onClick={() => setMengingatItems(prev => [...prev, ''])}
                                                >
                                                    <Plus size={14} />
                                                </Button>
                                            </div>
                                            <div className="space-y-2">
                                                {mengingatItems.map((item, index) => (
                                                    <div key={index} className="flex gap-2">
                                                        <Input
                                                            type="text"
                                                            className="flex-1"
                                                            value={item}
                                                            onChange={e => {
                                                                const value = e.target.value;
                                                                setMengingatItems(prev => {
                                                                    const next = [...prev];
                                                                    next[index] = value;
                                                                    return next;
                                                                });
                                                            }}
                                                        />
                                                        {mengingatItems.length > 1 && (
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                className="p-2"
                                                                aria-label="Hapus Mengingat"
                                                                onClick={() =>
                                                                    setMengingatItems(prev =>
                                                                        prev.filter((_, i) => i !== index)
                                                                    )
                                                                }
                                                            >
                                                                <Trash2 size={14} />
                                                            </Button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-between mt-8 pt-6 border-t border-gray-100 dark:border-gray-700">
                            <Button type="button" variant="outline" onClick={() => navigate('/penugasan/surat-tugas')}>
                                Batal
                            </Button>
                            <div className="flex gap-3">
                                {currentStep > 1 && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={loading}
                                        onClick={handlePreviousStep}
                                    >
                                        Sebelumnya
                                    </Button>
                                )}
                                {currentStep < steps.length && (
                                    <Button
                                        type="button"
                                        disabled={loading}
                                        onClick={handleNextStep}
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white"
                                    >
                                        Berikutnya
                                    </Button>
                                )}
                                {currentStep === steps.length && (
                                    <>
                                        <Button
                                            type="button"
                                            disabled={loading}
                                            leftIcon={null}
                                            onClick={(e) => handleSubmit(e, 'draft')}
                                            className="flex items-center gap-2 bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600"
                                        >
                                            {loading ? 'Menyimpan...' : 'Draft'}
                                        </Button>
                                        <Button type="submit" disabled={loading} className="flex items-center gap-2 bg-primary text-white">
                                            <Save size={16} />
                                            {loading ? 'Menyimpan...' : 'Simpan'}
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    </form>
                </Card>
            </div>
        </Layout>
    );
};

export default SuratTugasCreate;
