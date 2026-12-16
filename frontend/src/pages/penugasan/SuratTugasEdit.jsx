import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useBudgetData } from '../../hooks/useBudgetData';
import { Save, Plus, Trash2, ArrowLeft, FileText, UserCheck, CreditCard, Check, Edit, X } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import { showAlert } from '../../lib/sweetalert';
import { getSuratTugasDetail, updateSuratTugas, savePelaksana } from '../../services/perjalananDinasService';
import { lookupSatuanKerja } from '../../services/satuanKerjaService';
import { getMitraList } from '../../services/mitraService';
import { lookupStakeholder } from '../../services/stakeholderService';
import { getPegawaiList } from '../../services/pegawaiService';
import SearchableSelect from '../../components/ui/SearchableSelect';
import MultiSelect from '../../components/ui/MultiSelect';
import FileUpload from '../../components/ui/FileUpload';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { ADMIN_ROLES } from '../../constants/roles';
import AsyncSearchableSelect from '../../components/ui/AsyncSearchableSelect';
import { formatDateRange } from '../../lib/dateUtils';
import useFilterTahunOptions from '../../hooks/useFilterTahunOptions';

const SuratTugasEdit = () => {
    const navigate = useNavigate();
    const { slug } = useParams();
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [suratTugasId, setSuratTugasId] = useState(null);
    const { yearOptions } = useFilterTahunOptions();
    
    const [formData, setFormData] = useState({ 
        satuan_kerja_kode: '',
        no_surat: '',
        judul: '',
        tgl_surat: '',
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

    const [currentStep, setCurrentStep] = useState(1);
    const steps = [
        { id: 1, label: 'Informasi Umum', icon: FileText },
        { id: 2, label: 'Pelaksana, Lokasi, & Waktu', icon: UserCheck },
        { id: 3, label: 'Detail Anggaran', icon: CreditCard },
        { id: 4, label: 'Review', icon: Check }
    ];

    const [lokasiLainnya, setLokasiLainnya] = useState('');
    const [existingFile, setExistingFile] = useState(null);
    const [mengingatItems, setMengingatItems] = useState(['']);

    // Options State
    const [satuanKerjaOptions, setSatuanKerjaOptions] = useState([]);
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

    const lokasiOptions = React.useMemo(() => {
        const options = satuanKerjaOptions.map(satker => {
            const name = satker.nama || satker.nama_satuan_kerja || '';
            let label = name.replace(/^BPS\s+Provinsi\s+Lampung\s*/i, '').replace(/^BPS\s+/i, '');
            if (!label) label = "Provinsi Lampung"; 
            return { value: label, label: label };
        }).filter(opt => opt.label);

        const uniqueOptions = Array.from(new Set(options.map(JSON.stringify))).map(JSON.parse);
        uniqueOptions.push({ value: 'Lainnya', label: 'Lainnya' });
        return uniqueOptions;
    }, [satuanKerjaOptions]);

    useEffect(() => {
        const init = async () => {
            if (!slug) return;
            setFetching(true);
            try {
                // 1. Fetch options
                const [satkerRes, mitraRes] = await Promise.all([
                    lookupSatuanKerja({ per_page: 1000, active_only: 1 }),
                    getMitraList({ limit: 100 })
                ]);
                
                const satkers = Array.isArray(satkerRes?.data) ? satkerRes.data : (Array.isArray(satkerRes) ? satkerRes : (satkerRes?.data?.data || []));
                setSatuanKerjaOptions(satkers);
                setMitraOptions(mitraRes.data?.data || mitraRes.data || []);

                // 2. Fetch Detail
                const response = await getSuratTugasDetail(slug);
                const data = response.data || response;

                // Restriction Check
                const isAdmin = checkRole(user, ADMIN_ROLES);
                const userNipBaru = user?.pegawai?.nip_baru;
                const pembuatNip = data.pembuat?.nip_baru || data.pembuat_nip_baru;
                const isOwner = !!userNipBaru && !!pembuatNip && String(pembuatNip) === String(userNipBaru);
                const isEditableStatus = data.status === 0 || data.status === '0' || data.status === false || data.status === 1 || data.status === '1' || data.status === true;
                if (!isAdmin && (!isOwner || !isEditableStatus)) {
                    showAlert.error('Akses Ditolak', 'Hanya surat tugas draft/aktif yang dibuat sendiri dapat diedit.');
                    navigate('/penugasan/surat-tugas');
                    return;
                }

                setSuratTugasId(data.id);
                
                let noSuratCore = data.no_surat || '';
                if (noSuratCore.startsWith('B-')) noSuratCore = noSuratCore.substring(2).split('/')[0];

                const currentLokasiOptions = satkers.map(s => {
                    const name = s.nama || s.nama_satuan_kerja || '';
                    let label = name.replace(/^BPS\s+Provinsi\s+Lampung\s*/i, '').replace(/^BPS\s+/i, '');
                    return { value: label || "Provinsi Lampung", label: label || "Provinsi Lampung" };
                });

                const locParts = (data.lokasi_tujuan || '').split(', ').map(p => p.trim()).filter(p => p);
                const known = [];
                const unknown = [];
                locParts.forEach(part => {
                    if (currentLokasiOptions.find(opt => opt.value === part)) known.push(part);
                    else unknown.push(part);
                });

                // Load menimbang and mengingat from addition first, then permohonan
                const addition = data.addition || null;
                const permohonan = data.permohonan || null;
                const menimbang = addition?.menimbang || permohonan?.menimbang || '';
                const mengingatRaw = addition?.mengingat || permohonan?.mengingat || null;
                let mengingat = [''];
                if (mengingatRaw) {
                    try {
                        mengingat = Array.isArray(mengingatRaw) ? mengingatRaw : JSON.parse(mengingatRaw);
                    } catch (e) {
                        mengingat = [mengingatRaw];
                    }
                }
                
                setFormData(prev => ({
                    ...prev,
                    satuan_kerja_kode: data.satuan_kerja_kode || '',
                    no_surat: noSuratCore,
                    judul: data.judul || '',
                    tgl_surat: (data.tgl_surat || '').split('T')[0],
                    tahun_anggaran: (data.tahun_anggaran || prev.tahun_anggaran).toString(),
                    tujuan_kegiatan: data.tujuan_kegiatan || data.tujuan || '',
                    output_kegiatan: data.output_kegiatan || '',
                    menimbang: menimbang,
                    lokasi_tujuan: unknown.length > 0 ? [...known, 'Lainnya'] : known,
                    tgl_berangkat: (data.tgl_berangkat || '').split('T')[0],
                    tgl_pulang: (data.tgl_pulang || '').split('T')[0],
                    sumber_anggaran: data.sumber_anggaran || '',
                    kode_anggaran: data.kode_anggaran || '',
                    status: data.status === 1 || data.status === true,
                    ada_pembebanan: data.ada_pembebanan || (data.sumber_anggaran || data.kode_anggaran ? 'ya' : 'tidak')
                }));

                if (unknown.length > 0) setLokasiLainnya(unknown.join(', '));
                setMengingatItems(mengingat);
                setExistingFile(data.file_path || data.file_surat_tugas || null);

                const rawPelaksana = data.pelaksanas || data.pelaksana || [];
                setPelaksanaList(rawPelaksana.map(p => {
                    const tipeLower = String(p.tipe_pelaksana || '').toLowerCase();
                    const isStakeholder = tipeLower === 'stakeholder' || !!p.stakeholder;
                    const isMitra = !isStakeholder && (tipeLower === 'mitra' || !!p.mitra);
                    const isPegawai = !isStakeholder && !isMitra;
                    const sumber = isPegawai
                        ? (p.pegawai || {})
                        : isMitra
                            ? (p.mitra || {})
                            : (p.stakeholder || {});
                    const parsedStkId = isStakeholder
                        ? (sumber.id || (String(p.nip_nik || '').startsWith('STK-') ? parseInt(String(p.nip_nik).slice(4), 10) : null))
                        : null;
                    return {
                        pegawai_id: isPegawai ? (sumber.id || p.nip_nik) : null,
                        mitra_id: isMitra ? (sumber.id || p.nip_nik) : null,
                        stakeholder_id: parsedStkId,
                        nip_nik: p.nip_nik,
                        tipe_pelaksana: p.tipe_pelaksana || (isPegawai ? 'Organik' : isMitra ? 'Mitra' : 'Stakeholder'),
                        name: sumber.nama_gelar || sumber.nama || p.name || 'Unknown',
                        type: isPegawai ? 'pegawai' : (isMitra ? 'mitra' : 'stakeholder'),
                        status_kehadiran: p.status_kehadiran ?? 0,
                        is_ketua_tim: !!p.is_ketua_tim,
                        jabatan: p.jabatan || sumber.jabatan || sumber.nama_instansi || '',
                        golongan: p.pangkat_golongan || sumber.golongan_pangkat || (sumber.golongan ? `${sumber.pangkat} (${sumber.golongan})` : ''),
                        pangkat: ''
                    };
                }));
            } catch (error) {
                console.error('Failed to initialize:', error);
                showAlert.error('Gagal mengambil data');
            } finally {
                setFetching(false);
            }
        };
        init();
    }, [slug, navigate, user]);

    const [pelaksanaList, setPelaksanaList] = useState([]);
    const [editingIndex, setEditingIndex] = useState(null);
    const [newPelaksana, setNewPelaksana] = useState({ type: 'pegawai', id: '', name: '', jabatan: '', golongan: '', pangkat: '' });

    const canChooseSatker = checkRole(user, ADMIN_ROLES);
    const hasSatkerForPok = !!(formData.satuan_kerja_kode);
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
        const normalizeCentralCode = (code) => {
            if (!code) return '';
            const digits = String(code).replace(/\D/g, '');
            if (!digits) return '';
            return digits.length === 4 ? `${digits}0` : digits;
        };

        const rawDirectCode =
            user?.satuan_kerja?.kode ||
            user?.satuan_kerja_kode ||
            user?.satuan_kerja?.kode_satuan_kerja ||
            user?.pegawai?.satuan_kerja?.kode ||
            user?.pegawai?.satuan_kerja?.kode_satuan_kerja ||
            user?.pegawai?.satuan_kerja_kode;
        const direct = normalizeCentralCode(rawDirectCode);
        if (direct) return direct;

        const userSatkerKode = user?.satuan_kerja_kode || user?.pegawai?.satuan_kerja_kode || '';
        const effectiveSatkerKode = formData.satuan_kerja_kode || userSatkerKode;
        const satker = findSatkerOption(effectiveSatkerKode);
        if (!satker) return '';
        return normalizeCentralCode(satker.kode || satker.kode_satuan_kerja || satker.kode_satker || '');
    };

    const getFullNoSuratPreview = () => {
        const noCore = String(formData.no_surat || '').trim();
        if (!noCore) return '';
        const satkerCode = getSatkerCodeForNoSurat();
        const tahun = formData.tahun_anggaran || new Date().getFullYear();
        return `B-${noCore}${satkerCode ? `/${satkerCode}/KP.650/${tahun}` : `/KP.650/${tahun}`}`;
    };

    const loadPegawaiOptions = async (searchTerm) => {
        try {
            const response = await getPegawaiList({ search: searchTerm, limit: 20 });
            const data = response.data?.data || response.data || response || [];
            if (!Array.isArray(data)) return [];
            return data.map(item => ({
                value: item.id,
                nip: item.nip_baru || '',
                label: item.nama,
                jabatan: item.jabatan,
                golongan: item.golongan,
                pangkat: item.pangkat
            }));
        } catch {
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
        } catch {
            return [];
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

    const handleSetKetua = (index) => {
        setPelaksanaList(pelaksanaList.map((p, i) => ({ ...p, is_ketua_tim: i === index })));
    };

    const handleRemovePelaksana = (index) => {
        const newList = [...pelaksanaList];
        const wasKetua = newList[index].is_ketua_tim;
        newList.splice(index, 1);
        if (wasKetua && newList.length > 0) newList[0].is_ketua_tim = true;
        setPelaksanaList(newList);
    };

    const handleSubmit = async (e, isDraft = false) => {
        if (e) e.preventDefault();
        setLoading(true);
        try {
            let locations = (formData.lokasi_tujuan || []).filter(l => l !== 'Lainnya');
            if (formData.lokasi_tujuan.includes('Lainnya') && lokasiLainnya.trim()) {
                locations.push(lokasiLainnya.trim());
            }
            const lokasiString = locations.join(', ');

            const fullNoSurat = getFullNoSuratPreview();
            const mengingatArray = mengingatItems.map(item => item.trim()).filter(Boolean);
            
            const baseData = {
                ...formData,
                no_surat: fullNoSurat,
                status: isDraft ? 0 : 1,
                mengingat: mengingatArray,
                lokasi_tujuan: lokasiString
            };

            let payload;
            if (formData.file_surat_tugas instanceof File) {
                payload = new FormData();
                Object.keys(baseData).forEach(key => {
                    if (key !== 'pelaksana') {
                        payload.append(key, baseData[key] === null ? '' : baseData[key]);
                    }
                });
                payload.append('_method', 'PUT');
            } else {
                payload = { ...baseData, pelaksana: [] };
            }

            await updateSuratTugas(slug, payload);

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
        
            showAlert.success('Data berhasil diperbarui');
            navigate('/penugasan/surat-tugas');
        } catch (error) {
            console.error('Update failed:', error);
            showAlert.error('Gagal memperbarui data');
        } finally {
            setLoading(false);
        }
    };

    if (fetching) return <Layout><PageLoading visible={true} /></Layout>;

    return (
        <Layout>
            <PageLoading visible={loading} />
            <div className="space-y-6">
                <PageHeader
                    icon={<Edit size={22} />}
                    title="Edit Surat Tugas"
                    subtitle="Perbarui data surat tugas penugasan."
                    breadcrumbItems={[
                        { label: 'Home', to: '/', icon: 'home' },
                        { label: 'Penugasan', to: '#' },
                        { label: 'Surat Tugas', to: '/penugasan/surat-tugas' },
                        { label: 'Edit', to: '#' }
                    ]}
                />

                <Card className="p-6">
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

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (currentStep === 4) {
                                handleSubmit(e, false);
                            }
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                const targetTag = e.target.tagName.toLowerCase();
                                if (targetTag !== 'textarea') {
                                    e.preventDefault();
                                }
                            }
                        }}
                        className="space-y-6"
                    >
                        {currentStep === 1 && (
                            <div className="space-y-4 animate-fadeIn">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Satuan Kerja</label>
                                    <Select
                                        value={formData.satuan_kerja_kode}
                                        onChange={(e) => setFormData({...formData, satuan_kerja_kode: e.target.value})}
                                        disabled={!canChooseSatker}
                                    >
                                        <option value="">Pilih Satuan Kerja</option>
                                        {satuanKerjaOptions.map(opt => <option key={opt.kode} value={opt.kode}>{opt.nama}</option>)}
                                    </Select>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                    <div className="md:col-span-3">
                                        <label className="block text-sm font-medium mb-1">Nomor Surat</label>
                                        <div className="grid grid-cols-4 gap-2">
                                            <div className="col-span-1">
                                                <div className="grid grid-cols-3 gap-1">
                                                    <div>
                                                        <Input type="text" value="B-" disabled readOnly className="bg-gray-100 dark:bg-gray-800" />
                                                    </div>
                                                    <div className="col-span-2">
                                                        <Input 
                                                            type="text"
                                                            value={formData.no_surat} 
                                                            onChange={(e) => setFormData({...formData, no_surat: e.target.value})} 
                                                            placeholder="00"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="col-span-3">
                                                <Input 
                                                    type="text"
                                                    className="bg-gray-100 dark:bg-gray-800"
                                                    value={(() => { const c = getSatkerCodeForNoSurat(); return c ? `/${c}/KP.650/${formData.tahun_anggaran}` : `/KP.650/${formData.tahun_anggaran}`; })()} 
                                                    disabled 
                                                    readOnly
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Tanggal Surat</label>
                                        <Input type="date" value={formData.tgl_surat} onChange={(e) => setFormData({...formData, tgl_surat: e.target.value})} />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Judul Kegiatan</label>
                                    <Input value={formData.judul} onChange={(e) => setFormData({...formData, judul: e.target.value})} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Tujuan Kegiatan</label>
                                    <textarea
                                        rows={3}
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-primary text-sm"
                                        value={formData.tujuan_kegiatan}
                                        onChange={(e) => setFormData({...formData, tujuan_kegiatan: e.target.value})}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Output Kegiatan</label>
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
                            </div>
                        )}

                        {currentStep === 2 && (
                            <div className="space-y-6 animate-fadeIn">
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Lokasi Kegiatan</label>
                                    <MultiSelect
                                        options={lokasiOptions}
                                        value={formData.lokasi_tujuan}
                                        onChange={(val) => setFormData({...formData, lokasi_tujuan: val})}
                                        placeholder="Pilih Lokasi Kegiatan"
                                    />
                                    {formData.lokasi_tujuan.includes('Lainnya') && (
                                        <Input className="mt-2" placeholder="Masukkan lokasi lainnya" value={lokasiLainnya} onChange={(e) => setLokasiLainnya(e.target.value)} />
                                    )}
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Tanggal Berangkat</label>
                                        <Input type="date" value={formData.tgl_berangkat} onChange={(e) => setFormData({...formData, tgl_berangkat: e.target.value})} />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Tanggal Kembali</label>
                                        <Input type="date" value={formData.tgl_pulang} onChange={(e) => setFormData({...formData, tgl_pulang: e.target.value})} />
                                    </div>
                                </div>
                                <div className="pt-4">
                                    <h3 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">Daftar Pelaksana</h3>
                                    
                                    <div className="flex gap-2 mb-3">
                                        <Select
                                            className="w-36"
                                            value={newPelaksana.type}
                                            onChange={(e) => setNewPelaksana({ ...newPelaksana, type: e.target.value, id: '', name: '', jabatan: '', golongan: '', pangkat: '' })}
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
                                                    onChange={(val, option) => setNewPelaksana(prev => ({ ...prev, id: val, nip: option?.nip || '', name: option?.label || '', jabatan: option?.jabatan || '', golongan: option?.golongan || '', pangkat: option?.pangkat || '' }))}
                                                    placeholder="Cari Pegawai"
                                                />
                                            </div>
                                        ) : newPelaksana.type === 'stakeholder' ? (
                                            <div className="flex-1">
                                                <AsyncSearchableSelect
                                                    loadOptions={loadStakeholderOptions}
                                                    value={newPelaksana.id}
                                                    initialLabel={newPelaksana.name}
                                                    onChange={(val, option) => setNewPelaksana(prev => ({ ...prev, id: val, nip: option?.nip || '', name: option?.label || '', jabatan: option?.jabatan || '', golongan: option?.golongan || '', pangkat: '' }))}
                                                    placeholder="Cari Stakeholder"
                                                />
                                            </div>
                                        ) : (
                                            <Select
                                                className="flex-1"
                                                value={newPelaksana.id}
                                                onChange={(e) => {
                                                    const selected = mitraOptions.find(p => p.id === parseInt(e.target.value));
                                                    setNewPelaksana(prev => ({ ...prev, id: parseInt(e.target.value), name: selected?.nama || '', jabatan: selected?.jabatan || '', golongan: '', pangkat: '' }));
                                                }}
                                            >
                                                <option value="">Pilih Mitra</option>
                                                {mitraOptions.map(p => <option key={p.id} value={p.id}>{p.nama}</option>)}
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
                                                    {!item.is_ketua_tim && (
                                                        <span type="button" onClick={() => handleSetKetua(index)} title="Set Ketua Tim" className="cursor-pointer text-gray-400 hover:text-amber-500 transition-colors">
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
                            <div className="space-y-6 animate-fadeIn">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Detail Anggaran</h3>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Pembebanan Anggaran</label>
                                    <div className="flex flex-wrap gap-4 text-sm">
                                        <label className="inline-flex items-center gap-2">
                                            <input type="radio" value="ya" checked={formData.ada_pembebanan === 'ya'} onChange={(e) => setFormData({...formData, ada_pembebanan: e.target.value})} className="text-primary" />
                                            <span>Ada pembebanan anggaran</span>
                                        </label>
                                        <label className="inline-flex items-center gap-2">
                                            <input type="radio" value="tidak" checked={formData.ada_pembebanan === 'tidak'} onChange={(e) => setFormData({...formData, ada_pembebanan: e.target.value, sumber_anggaran: '', program: '', kegiatan: '', output: '', sub_output: '', komponen: '', sub_komponen: '', akun: '', kode_anggaran: ''})} className="text-primary" />
                                            <span>Tidak ada pembebanan anggaran</span>
                                        </label>
                                    </div>
                                </div>

                                {formData.ada_pembebanan === 'ya' && (
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium mb-1">Sumber Anggaran</label>
                                                <Select value={formData.sumber_anggaran} onChange={(e) => setFormData({...formData, sumber_anggaran: e.target.value})}>
                                                    <option value="">Pilih Sumber</option>
                                                    {sumberAnggaranOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                                </Select>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium mb-1">Tahun Anggaran</label>
                                                <Select value={formData.tahun_anggaran} onChange={(e) => setFormData({...formData, tahun_anggaran: e.target.value, program: '', kegiatan: '', output: '', sub_output: '', komponen: '', sub_komponen: '', akun: '', kode_anggaran: ''})}>
                                                    {yearOptions.map((year) => (
                                                        <option key={year} value={year}>{year}</option>
                                                    ))}
                                                </Select>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium mb-1">Program</label>
                                                <SearchableSelect options={programOptions} value={formData.program} onChange={(val) => setFormData({...formData, program: val, kegiatan: '', output: '', sub_output: '', komponen: '', sub_komponen: '', akun: '', kode_anggaran: ''})} placeholder="Pilih Program" disabled={!hasSatkerForPok} />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium mb-1">Kegiatan</label>
                                                <SearchableSelect 
                                                    options={kegiatanOptions} 
                                                    value={formData.kegiatan} 
                                                    onChange={(val) => setFormData(prev => ({ ...prev, kegiatan: val, output: '', sub_output: '', komponen: '', sub_komponen: '', akun: '', kode_anggaran: '' }))} 
                                                    placeholder="Pilih Kegiatan" 
                                                    disabled={!formData.program} 
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium mb-1">Output</label>
                                                <SearchableSelect options={outputOptions} value={formData.output} onChange={(val) => setFormData({...formData, output: val, sub_output: '', komponen: '', sub_komponen: '', akun: '', kode_anggaran: ''})} placeholder="Pilih Output" disabled={!formData.kegiatan} />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium mb-1">Sub Output</label>
                                                <SearchableSelect options={subOutputOptions} value={formData.sub_output} onChange={(val) => setFormData({...formData, sub_output: val, komponen: '', sub_komponen: '', akun: '', kode_anggaran: ''})} placeholder="Pilih Sub Output" disabled={!formData.output} />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium mb-1">Komponen</label>
                                                <SearchableSelect options={komponenOptions} value={formData.komponen} onChange={(val) => setFormData({...formData, komponen: val, sub_komponen: '', akun: '', kode_anggaran: ''})} placeholder="Pilih Komponen" disabled={!formData.sub_output} />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium mb-1">Sub Komponen</label>
                                                <SearchableSelect options={subKomponenOptions} value={formData.sub_komponen} onChange={(val) => setFormData({...formData, sub_komponen: val, akun: '', kode_anggaran: ''})} placeholder="Pilih Sub Komponen" disabled={!formData.komponen} />
                                            </div>
                                            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium mb-1">Akun</label>
                                                    <SearchableSelect options={akunOptions} value={formData.akun} onChange={(val) => setFormData({...formData, akun: val})} placeholder="Pilih Akun" disabled={!formData.sub_komponen} />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium mb-1">Kode Anggaran</label>
                                                    <Input value={formData.kode_anggaran} disabled readOnly className="bg-gray-100 dark:bg-gray-800" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {currentStep === 4 && (
                            <div className="space-y-6 animate-fadeIn text-sm">
                                <div>
                                    <h3 className="text-lg font-semibold mb-3">Informasi Umum</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <div className="font-semibold text-gray-700 dark:text-gray-300">Satuan Kerja</div>
                                            <div className="text-gray-900 dark:text-gray-100">{findSatkerOption(formData.satuan_kerja_kode)?.nama || '-'}</div>
                                        </div>
                                        <div>
                                            <div className="font-semibold text-gray-700 dark:text-gray-300">Nomor Surat</div>
                                            <div className="text-gray-900 dark:text-gray-100">{getFullNoSuratPreview() || '-'}</div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Tanggal Surat</label>
                                            <Input type="date" value={formData.tgl_surat} onChange={(e) => setFormData({...formData, tgl_surat: e.target.value})} />
                                        </div>
                                        <div>
                                            <div className="font-semibold text-gray-700 dark:text-gray-300">Judul Kegiatan</div>
                                            <div className="text-gray-900 dark:text-gray-100">{formData.judul || '-'}</div>
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold mb-3">Pelaksana</h3>
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full">
                                            <thead>
                                                <tr>
                                                    <th className="px-3 py-2 text-left font-semibold">No</th>
                                                    <th className="px-3 py-2 text-left font-semibold">Nama</th>
                                                    <th className="px-3 py-2 text-left font-semibold">Jabatan</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {pelaksanaList.map((item, index) => (
                                                    <tr key={index}>
                                                        <td className="px-3 py-2">{index + 1}</td>
                                                        <td className="px-3 py-2">{item.name}</td>
                                                        <td className="px-3 py-2">{item.jabatan || '-'}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold mb-3">Anggaran</h3>
                                    <div className="text-gray-900 dark:text-white">
                                        {formData.ada_pembebanan === 'ya' ? `${formData.sumber_anggaran} - ${formData.kode_anggaran || '-'}` : 'Tidak Ada'}
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Menimbang</label>
                                        <textarea rows={3} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm" value={formData.menimbang} onChange={(e) => setFormData({...formData, menimbang: e.target.value})} />
                                    </div>
                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <label className="block text-sm font-medium">Mengingat</label>
                                            <Button type="button" className="p-1 bg-emerald-600 text-white rounded" onClick={() => setMengingatItems([...mengingatItems, ''])}><Plus size={14} /></Button>
                                        </div>
                                        <div className="space-y-2">
                                            {mengingatItems.map((item, index) => (
                                                <div key={index} className="flex gap-2">
                                                    <Input value={item} onChange={e => {
                                                        const next = [...mengingatItems];
                                                        next[index] = e.target.value;
                                                        setMengingatItems(next);
                                                    }} />
                                                    {mengingatItems.length > 1 && <Button type="button" variant="outline" className="p-1" onClick={() => setMengingatItems(mengingatItems.filter((_, i) => i !== index))}><Trash2 size={14} /></Button>}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    {existingFile && !formData.file_surat_tugas && (
                                        <div className="mb-2 text-sm text-gray-600 dark:text-gray-400">
                                            File saat ini: <a href={existingFile} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Download PDF</a>
                                        </div>
                                    )}
                                    <FileUpload
                                        label="Upload Surat Tugas Baru (PDF)"
                                        accept=".pdf"
                                        value={formData.file_surat_tugas}
                                        onChange={(file) => setFormData({...formData, file_surat_tugas: file})}
                                        helperText="Kosongkan jika tidak ingin mengubah file. Format PDF, maksimal 2MB."
                                    />
                                </div>
                            </div>
                        )}

                        <div className="flex justify-between pt-6 border-t border-gray-200 dark:border-gray-700">
                            <Button type="button" variant="outline" onClick={() => currentStep > 1 ? setCurrentStep(prev => prev - 1) : navigate('/penugasan/surat-tugas')} className="flex items-center gap-2">
                                <ArrowLeft size={18} />
                                {currentStep === 1 ? 'Batal' : 'Sebelumnya'}
                            </Button>
                            <div className="flex gap-2">
                                {currentStep < 4 ? (
                                    <Button
                                        key="btn-next-step"
                                        type="button"
                                        className="bg-primary text-white px-6"
                                        onClick={() => setCurrentStep(prev => prev + 1)}
                                    >
                                        Berikutnya
                                    </Button>
                                ) : (
                                    <Button
                                        key="btn-save-step"
                                        type="button"
                                        disabled={loading}
                                        onClick={(e) => handleSubmit(e, false)}
                                        className="bg-primary text-white flex items-center gap-2 px-6"
                                    >
                                        <Save size={18} /> {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
                                    </Button>
                                )}
                            </div>
                        </div>
                    </form>
                </Card>
            </div>
        </Layout>
    );
};

export default SuratTugasEdit;
