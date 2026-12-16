import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, Link2, Copy, FileText } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import { showAlert } from '../../lib/sweetalert';
import { getSuratTugasDetail, downloadSuratTugasPdf, generateSuratTugasPdf, updatePelaksanaStatus } from '../../services/perjalananDinasService';
import { getSatuanKerja } from '../../services/satuanKerjaService';
import { formatDateRange } from '../../lib/dateUtils';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { SURAT_TUGAS_KEHADIRAN_ROLES } from '../../constants/roles';

const SuratTugasDetail = () => {
    const navigate = useNavigate();
    const { slug } = useParams();
    const { user } = useAuth();
    const [fetching, setFetching] = useState(true);
    const [previewLoading, setPreviewLoading] = useState(false);
    const canEditKehadiran = checkRole(user, SURAT_TUGAS_KEHADIRAN_ROLES);
    
    // State
    const [formData, setFormData] = useState({ 
        id: '',
        slug: '',
        satuan_kerja_kode: '',
        no_surat: '',
        judul: '',
        tanggal_surat: '',
        maksud: '',
        tujuan_kegiatan: '',
        tujuan: '',
        lokasi_tujuan: '',
        tgl_berangkat: '',
        tgl_pulang: '',
        file_surat_tugas: null,
        file_path: null,
        sumber_anggaran: '',
        program: '',
        kegiatan: '',
        komponen: '',
        kode_anggaran: '',
        public_token: '',
        status: false
    });

    const [satuanKerjaOptions, setSatuanKerjaOptions] = useState([]);
    const [pelaksanaList, setPelaksanaList] = useState([]);

    useEffect(() => {
        const fetchOptions = async () => {
            try {
                const satkerRes = await getSatuanKerja({ limit: 100 });
                setSatuanKerjaOptions(satkerRes.data?.data || satkerRes.data || []);
            } catch (error) {
                console.error('Failed to fetch options:', error);
            }
        };
        fetchOptions();
    }, []);

    useEffect(() => {
        const fetchData = async () => {
            if (!slug) return;
            setFetching(true);
            try {
                const response = await getSuratTugasDetail(slug);
                const data = response.data || response;
                
                setFormData({
                    id: data.id || '',
                    slug: data.slug || '',
                    satuan_kerja_kode: data.satuan_kerja_kode || '',
                    no_surat: data.no_surat || '',
                    judul: data.judul || '',
                    tanggal_surat: data.tgl_surat || data.tanggal_surat || '',
                    maksud: data.maksud || '',
                    tujuan_kegiatan: data.tujuan_kegiatan || '',
                    tujuan: data.tujuan || '',
                    lokasi_tujuan: data.lokasi_tujuan || '',
                    tgl_berangkat: data.tgl_berangkat ? data.tgl_berangkat.split('T')[0] : '',
                    tgl_pulang: data.tgl_pulang ? data.tgl_pulang.split('T')[0] : '',
                    file_surat_tugas: data.file_path || data.file_surat_tugas || null,
                    file_path: data.file_path || data.file_surat_tugas || null,
                    sumber_anggaran: data.sumber_anggaran || '',
                    program: data.program || '',
                    kegiatan: data.kegiatan || '',
                    komponen: data.komponen || '',
                    kode_anggaran: data.kode_anggaran || '',
                    public_token: data.public_token || '',
                    status: data.status !== undefined ? data.status : false
                });

                const rawPelaksana = Array.isArray(data.pelaksanas) && data.pelaksanas.length > 0
                    ? data.pelaksanas
                    : Array.isArray(data.pelaksana)
                    ? data.pelaksana
                    : [];

                if (rawPelaksana.length > 0) {
                    const mappedPelaksana = rawPelaksana.map(p => {
                        const isPegawai = p.tipe_pelaksana === 'Organik' || !!p.pegawai;
                        const pegawai = p.pegawai || {};
                        const mitra = p.mitra || {};
                        const sumber = isPegawai ? pegawai : mitra;

                        const name = sumber.nama || sumber.nama_gelar || p.name || 'Unknown';
                        const nipNik = p.nip_nik || (isPegawai
                            ? sumber.nip_baru || sumber.nip || '-'
                            : sumber.nik_nip || sumber.nik || sumber.no_identitas || '-');

                        const golonganPangkat = p.pangkat_golongan || (
                            sumber.golongan && sumber.pangkat
                                ? `${sumber.golongan} / ${sumber.pangkat}`
                                : sumber.golongan || sumber.pangkat || '-'
                        );

                        const jabatan = p.jabatan || sumber.jabatan || '-';

                        return {
                            id: p.id,
                            name,
                            nipNik,
                            golonganPangkat,
                            jabatan,
                            type: p.tipe_pelaksana || (isPegawai ? 'Organik' : 'Mitra'),
                            is_ketua_tim: !!p.is_ketua_tim,
                            status_kehadiran: p.status_kehadiran ?? 0
                        };
                    });

                    setPelaksanaList(mappedPelaksana);
                } else {
                    setPelaksanaList([]);
                }
            } catch (error) {
                console.error('Failed to fetch data:', error);
                showAlert.error('Gagal mengambil data surat tugas');
            } finally {
                setFetching(false);
            }
        };

        fetchData();
    }, [slug]);

    const hasFileEttd = !!(formData.file_path || formData.file_surat_tugas);

    const handleDownloadPdf = async () => {
        try {
            const targetSlug = slug || formData.slug || formData.id;
            const response = await downloadSuratTugasPdf(targetSlug);
            const blob = new Blob([response.data], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            const safeNoSurat = (formData.no_surat || '').toString().replace(/[/\\:]/g, '-');
            const fileName = safeNoSurat
                ? `Surat Tugas_${safeNoSurat}.pdf`
                : `Surat Tugas_${targetSlug}.pdf`;
            link.setAttribute('download', fileName);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error('Download PDF failed:', error);
            showAlert.error('Gagal mengunduh file surat tugas');
        }
    };

    const handlePreviewSuratTugas = () => {
        const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
        const token = localStorage.getItem('token') || '';
        const targetSlug = slug || formData.slug || formData.id;
        const endpoint = hasFileEttd
            ? `${apiBase}/perjalanan-dinas/surat-tugas/${targetSlug}/download?token=${encodeURIComponent(token)}`
            : `${apiBase}/generations/surat-tugas/${targetSlug}/generate-pdf?token=${encodeURIComponent(token)}`;
        window.open(endpoint, '_blank');
    };

    const handleStatusChange = async (pelaksanaId, newStatus) => {
        try {
            await updatePelaksanaStatus(pelaksanaId, { status_kehadiran: newStatus });
            setPelaksanaList(prev =>
                prev.map(p =>
                    p.id === pelaksanaId ? { ...p, status_kehadiran: newStatus } : p
                )
            );
        } catch (error) {
            console.error('Failed to update status:', error);
            showAlert.error('Gagal memperbarui status kehadiran');
        }
    };

    if (fetching) {
        return (
            <Layout>
                <PageLoading visible={true} message="Sedang memuat data..." />
            </Layout>
        );
    }

    const selectedSatker = satuanKerjaOptions.find(
        opt => String(opt.kode) === String(formData.satuan_kerja_kode)
    );
    const satuanKerjaName = selectedSatker?.nama || '-';

    return (
        <Layout>
            <div className="space-y-6">
                <PageHeader
                    icon={<FileText size={22} />}
                    title="Detail Surat Tugas"
                    subtitle="Informasi lengkap data dan status pelaksanaan surat tugas."
                    breadcrumbItems={[
                        { label: 'Home', to: '/', icon: 'home' },
                        { label: 'Perjalanan Dinas', to: '#' },
                        { label: 'Surat Tugas', to: '/penugasan/surat-tugas' },
                        { label: 'Detail', to: '#' }
                    ]}
                />

                {/* Top Action Toolbar */}
                <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => navigate('/penugasan/surat-tugas')}
                        className="flex items-center gap-2"
                    >
                        <ArrowLeft size={16} />
                        Kembali ke Daftar
                    </Button>
                </div>

                <Card className="p-6">
                    <div className="space-y-6 text-sm">
                        {/* Vertical Layout */}
                        <div className="space-y-6">
                            <div>
                                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Satuan Kerja</label>
                                <div className="text-gray-900 dark:text-white">
                                    {satuanKerjaName}
                                </div>
                            </div>

                            <div>
                                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Nomor Surat Tugas</label>
                                <div className="text-gray-900 dark:text-white">
                                    {formData.no_surat || '-'}
                                </div>
                            </div>

                            <div>
                                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Tanggal Surat Tugas</label>
                                <div className="text-gray-900 dark:text-white">
                                    {formatDateRange(formData.tanggal_surat, formData.tanggal_surat)}
                                </div>
                            </div>

                            <div>
                                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Tujuan Kegiatan</label>
                                <div className="text-gray-900 dark:text-white whitespace-pre-line">
                                    {formData.tujuan_kegiatan || formData.maksud || '-'}
                                </div>
                            </div>

                            <div>
                                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Lokasi Kegiatan</label>
                                <div className="text-gray-900 dark:text-white">
                                    {formData.lokasi_tujuan || formData.tujuan || '-'}
                                </div>
                            </div>

                            <div>
                                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Waktu Kegiatan</label>
                                <div className="text-gray-900 dark:text-white">
                                    {formatDateRange(formData.tgl_berangkat, formData.tgl_pulang)}
                                </div>
                            </div>

                            <div>
                                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Sumber Anggaran</label>
                                <div className="text-gray-900 dark:text-white">
                                    {formData.sumber_anggaran
                                        ? `${formData.sumber_anggaran} - ${formData.kode_anggaran || '-'}`
                                        : 'Tidak Ada'}
                                </div>
                            </div>

                            <div>
                                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Pelaksana Tugas</label>
                                {pelaksanaList.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full border border-gray-200 dark:border-gray-700">
                                            <thead className="bg-gray-50 dark:bg-gray-800 text-sm">
                                                <tr>
                                                    <th className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-left font-semibold text-gray-700 dark:text-gray-200 w-12">
                                                        No
                                                    </th>
                                                    <th className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-left font-semibold text-gray-700 dark:text-gray-200">
                                                        Nama
                                                    </th>
                                                    <th className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-left font-semibold text-gray-700 dark:text-gray-200">
                                                        Status
                                                    </th>
                                                    <th className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-left font-semibold text-gray-700 dark:text-gray-200">
                                                        NIP/NIK
                                                    </th>
                                                    <th className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-left font-semibold text-gray-700 dark:text-gray-200">
                                                        Golongan/Pangkat
                                                    </th>
                                                    <th className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-left font-semibold text-gray-700 dark:text-gray-200">
                                                        Jabatan
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {pelaksanaList.map((item, index) => (
                                                    <tr key={item.id || index} className={`bg-white even:bg-gray-50 dark:bg-gray-900 dark:even:bg-gray-800 ${item.status_kehadiran === 0 ? 'opacity-50' : ''}`}>
                                                        <td className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100">
                                                            {index + 1}
                                                        </td>
                                                        <td className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100">
                                                            {item.name}
                                                        </td>
                                                        <td className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100">
                                                            {item.type}
                                                        </td>
                                                        <td className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100">
                                                            {item.nipNik}
                                                        </td>
                                                        <td className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100">
                                                            {item.golonganPangkat}
                                                        </td>
                                                        <td className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100">
                                                            {item.jabatan}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="text-gray-500">
                                        Belum ada pelaksana
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                    File Surat Tugas (E-TTD)
                                </label>
                                {hasFileEttd ? (
                                    <div className="flex flex-wrap items-center gap-3">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                            Sudah E-TTD
                                        </span>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50">
                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                            Belum E-TTD
                                        </span>
                                        <span className="text-xs text-gray-500 dark:text-gray-400">
                                            (File bertanda tangan elektronik belum diunggah, sistem akan menampilkan draf dokumen saat dipreview)
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 flex justify-between items-center">
                        <Button
                            variant="outline"
                            onClick={() => navigate('/penugasan/surat-tugas')}
                        >
                            Kembali
                        </Button>
                        <Button
                            variant="primary"
                            disabled={previewLoading}
                            onClick={handlePreviewSuratTugas}
                            className="flex items-center gap-2"
                        >
                            <Printer size={18} />
                            {previewLoading ? 'Loading...' : (hasFileEttd ? 'Lihat Surat Tugas (E-TTD)' : 'Preview Surat Tugas')}
                        </Button>
                    </div>
                </Card>
            </div>
        </Layout>
    );
};

export default SuratTugasDetail;
