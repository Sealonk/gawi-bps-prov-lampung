import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { ADMIN_ROLES } from '../../../../constants/roles';
import { useBudgetData } from '../../../../hooks/useBudgetData';
import useFilterTahunOptions from '../../../../hooks/useFilterTahunOptions';
import { showAlert } from '../../../../lib/sweetalert';
import {
    getSuratTugasDetail,
    getSuratTugasNextNumber
} from '../../../../services/perjalananDinasService';
import { lookupSatuanKerja } from '../../../../services/satuanKerjaService';
import { getPegawaiList } from '../../../../services/pegawaiService';
import { getMitraList } from '../../../../services/mitraService';
import { useSTFormPelaksana } from './useSTFormPelaksana';
import { useSTFormSubmit } from './useSTFormSubmit';

const createInitialFormData = () => ({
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

const parseMengingatItems = (raw) => {
    if (Array.isArray(raw) && raw.length > 0) return raw;
    if (typeof raw === 'string' && raw.trim()) {
        try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) && parsed.length > 0 ? parsed : [raw];
        } catch {
            return [raw];
        }
    }
    return [''];
};

/**
 * Custom Hook Orkestrator untuk Form Wizard Surat Tugas (Create & Edit).
 */
export const useSuratTugasForm = ({ mode = 'create', slug = null }) => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [fetching, setFetching] = useState(mode === 'edit');
    const [suratTugasId, setSuratTugasId] = useState(null);
    useFilterTahunOptions();

    const [formData, setFormData] = useState(createInitialFormData);
    const [currentStep, setCurrentStep] = useState(1);
    const [lokasiLainnya, setLokasiLainnya] = useState('');
    const [existingFile, setExistingFile] = useState(null);
    const [mengingatItems, setMengingatItems] = useState(['']);

    const [satuanKerjaOptions, setSatuanKerjaOptions] = useState([]);
    const [pegawaiOptions, setPegawaiOptions] = useState([]);
    const [mitraOptions, setMitraOptions] = useState([]);
    const [noSuratMeta, setNoSuratMeta] = useState({ lastNoSurat: '', lastNumber: null, nextNumber: null });

    const budgetOptions = useBudgetData(formData.tahun_anggaran, formData.satuan_kerja_kode, formData, setFormData);
    const userSatkerId = user?.satuan_kerja_kode || user?.pegawai?.satuan_kerja_kode || '';
    const canChooseSatker = checkRole(user, ADMIN_ROLES);

    const pelaksanaState = useSTFormPelaksana();
    const { pelaksanaList, setPelaksanaList } = pelaksanaState;

    // Susun opsi lokasi tujuan unik dari daftar satuan kerja
    const lokasiOptions = useMemo(() => {
        const options = satuanKerjaOptions
            .map(satker => {
                const name = satker.nama || satker.nama_satuan_kerja || '';
                const label = name.replace(/^BPS\s+Provinsi\s+Lampung\s*/i, '').replace(/^BPS\s+/i, '') || 'Provinsi Lampung';
                return { value: label, label };
            })
            .filter(opt => opt.label);

        const unique = Array.from(new Set(options.map(JSON.stringify))).map(JSON.parse);
        unique.push({ value: 'Lainnya', label: 'Lainnya' });
        return unique;
    }, [satuanKerjaOptions]);

    // Muat opsi master satker, pegawai, dan mitra
    useEffect(() => {
        const fetchOptions = async () => {
            try {
                const [satkerRes, pegawaiRes, mitraRes] = await Promise.all([
                    lookupSatuanKerja({ per_page: 1000, active_only: 1 }),
                    getPegawaiList({ limit: 100 }),
                    getMitraList({ limit: 100 })
                ]);
                const satkers = Array.isArray(satkerRes?.data)
                    ? satkerRes.data
                    : (Array.isArray(satkerRes) ? satkerRes : (satkerRes?.data?.data || []));
                setSatuanKerjaOptions(satkers);
                setPegawaiOptions(pegawaiRes.data?.data || pegawaiRes.data || []);
                setMitraOptions(mitraRes.data?.data || mitraRes.data || []);
            } catch (err) {
                console.error('Gagal memuat opsi master:', err);
                setSatuanKerjaOptions([]);
            }
        };
        fetchOptions();
    }, []);

    // Tetapkan satuan kerja bawaan untuk pengguna non-admin
    useEffect(() => {
        if (!userSatkerId || canChooseSatker) return;
        setFormData(prev => (prev.satuan_kerja_kode ? prev : { ...prev, satuan_kerja_kode: userSatkerId }));
    }, [userSatkerId, canChooseSatker]);

    // Ambil saran nomor surat tugas berikutnya pada mode tambah
    useEffect(() => {
        if (mode !== 'create') return;
        const fetchNext = async () => {
            const tahun = formData.tahun_anggaran;
            const satkerId = formData.satuan_kerja_kode || userSatkerId;
            if (!tahun || !satkerId) {
                setNoSuratMeta({ lastNoSurat: '', lastNumber: null, nextNumber: null });
                return;
            }
            try {
                const result = await getSuratTugasNextNumber({ satuan_kerja_kode: satkerId, tahun });
                const info = result.data || result;
                const next = info?.next_number ?? info?.nextNumber ?? null;
                setNoSuratMeta({
                    lastNoSurat: info?.last_no_surat || info?.lastNoSurat || '',
                    lastNumber: info?.last_number ?? info?.lastNumber ?? null,
                    nextNumber: next
                });
                if (next !== null && next !== undefined) {
                    const digits = String(next).replace(/\D/g, '');
                    const suggested = digits ? digits.padStart(2, '0') : '';
                    setFormData(prev => (prev.no_surat ? prev : { ...prev, no_surat: suggested }));
                }
            } catch {
                setNoSuratMeta({ lastNoSurat: '', lastNumber: null, nextNumber: null });
            }
        };
        fetchNext();
    }, [mode, formData.tahun_anggaran, formData.satuan_kerja_kode, userSatkerId]);

    // Muat detail surat tugas pada mode ubah
    useEffect(() => {
        if (mode !== 'edit' || !slug) return;
        const fetchDetail = async () => {
            setFetching(true);
            try {
                const response = await getSuratTugasDetail(slug);
                const data = response.data || response;

                const isAdmin = checkRole(user, ADMIN_ROLES);
                const userNipBaru = user?.pegawai?.nip_baru;
                const pembuatNip = data.pembuat?.nip_baru || data.pembuat_nip_baru;
                const isOwner = !!userNipBaru && !!pembuatNip && String(pembuatNip) === String(userNipBaru);
                if (!isAdmin && !isOwner) {
                    showAlert.error('Akses Ditolak', 'Hanya surat tugas yang dibuat sendiri dapat diedit.');
                    navigate('/penugasan/surat-tugas');
                    return;
                }

                setSuratTugasId(data.id);
                let noSuratCore = data.no_surat || '';
                if (noSuratCore.startsWith('B-')) noSuratCore = noSuratCore.substring(2).split('/')[0];

                setFormData({
                    ...createInitialFormData(),
                    satuan_kerja_kode: data.satuan_kerja_kode || '',
                    no_surat: noSuratCore,
                    judul: data.judul || '',
                    tgl_surat: data.tgl_surat || '',
                    tahun_anggaran: data.tgl_surat ? new Date(data.tgl_surat).getFullYear().toString() : new Date().getFullYear().toString(),
                    tujuan_kegiatan: data.tujuan_kegiatan || '',
                    output_kegiatan: data.output_kegiatan || '',
                    menimbang: data.addition?.menimbang || data.menimbang || '',
                    lokasi_tujuan: data.lokasi_tujuan ? data.lokasi_tujuan.split(',').map(s => s.trim()).filter(Boolean) : [],
                    tgl_berangkat: data.tgl_berangkat || '',
                    tgl_pulang: data.tgl_pulang || '',
                    sumber_anggaran: data.sumber_anggaran || '',
                    program: data.program || '',
                    kegiatan: data.kegiatan || '',
                    output: data.output || '',
                    sub_output: data.sub_output || '',
                    komponen: data.komponen || '',
                    sub_komponen: data.sub_komponen || '',
                    akun: data.akun || '',
                    kode_anggaran: data.kode_anggaran || '',
                    status: !!data.status,
                    ada_pembebanan: data.sumber_anggaran ? 'ya' : 'tidak'
                });

                if (data.file_path) {
                    setExistingFile({ name: data.file_path.split('/').pop(), path: data.file_path });
                }

                if (Array.isArray(data.pelaksanas)) {
                    setPelaksanaList(data.pelaksanas.map(p => ({
                        id: p.id,
                        pegawai_id: p.pegawai_id,
                        mitra_id: p.mitra_id,
                        nip_nik: p.nip_nik,
                        tipe_pelaksana: p.tipe_pelaksana,
                        type: p.tipe_pelaksana === 'Organik' ? 'pegawai' : 'mitra',
                        name: p.pegawai ? (p.pegawai.nama_gelar || p.pegawai.nama) : (p.mitra?.nama || p.nip_nik),
                        status_kehadiran: p.status_kehadiran,
                        is_ketua_tim: !!p.is_ketua_tim,
                        jabatan: p.pegawai?.jabatan || '',
                        golongan: p.pegawai?.golongan || '',
                        pangkat: p.pegawai?.pangkat || ''
                    })));
                }

                setMengingatItems(parseMengingatItems(data.addition?.mengingat || data.mengingat));
            } catch (err) {
                console.error('Gagal memuat detail surat tugas:', err);
                showAlert.error('Gagal memuat detail surat tugas');
                navigate('/penugasan/surat-tugas');
            } finally {
                setFetching(false);
            }
        };
        fetchDetail();
    }, [mode, slug, user, navigate, setPelaksanaList]);

    const getFullNoSuratPreview = () => {
        const raw = user?.satuan_kerja?.kode || user?.satuan_kerja_kode || user?.pegawai?.satuan_kerja_kode
            || satuanKerjaOptions.find(opt => String(opt.kode) === String(formData.satuan_kerja_kode))?.kode || '';
        const digits = String(raw).replace(/\D/g, '');
        const satkerCode = digits.length === 4 ? `${digits}0` : digits;
        const year = formData.tgl_surat ? new Date(formData.tgl_surat).getFullYear() : new Date().getFullYear();
        const core = formData.no_surat ? String(formData.no_surat).trim() : '...';
        return `B-${core}/${satkerCode || '...'}/KP.650/${year}`;
    };

    const canGoNext = () => {
        if (currentStep === 1) {
            return formData.satuan_kerja_kode && formData.no_surat && formData.judul && formData.tgl_surat && formData.tujuan_kegiatan;
        }
        if (currentStep === 2) {
            return pelaksanaList.length > 0 && formData.lokasi_tujuan.length > 0 && formData.tgl_berangkat && formData.tgl_pulang;
        }
        if (currentStep === 3) {
            return formData.ada_pembebanan === 'tidak' || (formData.sumber_anggaran && formData.kode_anggaran);
        }
        return true;
    };

    const { loading, handleSubmit } = useSTFormSubmit({
        mode,
        slug,
        suratTugasId,
        user,
        navigate,
        formData,
        lokasiLainnya,
        mengingatItems,
        pelaksanaList,
        getFullNoSuratPreview
    });

    return {
        mode, slug, navigate, loading, fetching,
        currentStep, setCurrentStep, formData, setFormData,
        lokasiOptions, lokasiLainnya, setLokasiLainnya,
        satuanKerjaOptions, pegawaiOptions, mitraOptions,
        canChooseSatker, noSuratMeta, getFullNoSuratPreview, canGoNext,
        mengingatItems, setMengingatItems, existingFile, handleSubmit,
        ...pelaksanaState,
        ...budgetOptions
    };
};

export default useSuratTugasForm;
