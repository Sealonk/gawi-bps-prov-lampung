import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { showAlert } from '../../../../lib/sweetalert';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export const apiPublic = axios.create({
    baseURL: API_BASE?.endsWith('/') ? API_BASE.slice(0, -1) : API_BASE,
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
});

export const DEFAULT_AGENDA_TEMPLATE = JSON.stringify([
    { "type": "paragraph", "children": [{ "text": "Agenda", "bold": true, "fontSize": "14px" }] },
    { "type": "paragraph", "children": [{ "text": "Hari 1", "fontSize": "14px" }] },
    { "type": "bulleted-list", "children": [{ "type": "list-item", "children": [{ "text": "...", "fontSize": "14px" }] }] },
    { "type": "paragraph", "children": [{ "text": "", "fontSize": "14px" }] },
    { "type": "paragraph", "children": [{ "text": "Hari 2", "fontSize": "14px" }] },
    { "type": "bulleted-list", "children": [{ "type": "list-item", "children": [{ "text": "...", "fontSize": "14px" }] }] },
    { "type": "paragraph", "children": [{ "text": "", "fontSize": "14px" }] },
    { "type": "paragraph", "children": [{ "text": "Permasalahan yang Ditemui", "bold": true, "fontSize": "14px" }] },
    { "type": "numbered-list", "children": [{ "type": "list-item", "children": [{ "text": "...", "fontSize": "14px" }] }] },
    { "type": "paragraph", "children": [{ "text": "", "fontSize": "14px" }] },
    { "type": "paragraph", "children": [{ "text": "Solusi Pemecahan Masalah", "bold": true, "fontSize": "14px" }] },
    { "type": "numbered-list", "children": [{ "type": "list-item", "children": [{ "text": "...", "fontSize": "14px" }] }] }
]);

export const BIAYA_OPTIONS = [
    'Transport/Pesawat', 'Transport/Kereta Api', 'Transport/Darat Lainnya',
    'Transport/Taksi Bandara', 'Penginapan 30%', 'Uang Harian',
    'Representative', 'Perlengkapan', 'Tiket Masuk', 'Lainnya'
];

/**
 * Custom Hook useLaporanPublic
 * Mengisolasi state & logic publik token verification, form stepper, dan submission
 */
export const useLaporanPublic = () => {
    const { token } = useParams();
    const [loading, setLoading] = useState(false);
    const [pageLoading, setPageLoading] = useState(true);

    const [suratTugasData, setSuratTugasData] = useState(null);
    const [laporanData, setLaporanData] = useState(null);

    const [view, setView] = useState('loading'); // loading | verify | form | success
    const [step, setStep] = useState(1);

    const [formData, setFormData] = useState({
        agenda: DEFAULT_AGENDA_TEMPLATE,
        ketua_tim_nip_baru: '',
        status_laporan: 'draft'
    });

    const [pejabatList, setPejabatList] = useState(['']);
    const [photos, setPhotos] = useState([{ id: null, file: null, caption: '', preview: '' }]);
    const [deletedPhotoIds, setDeletedPhotoIds] = useState([]);
    const [pelaksanaChecklist, setPelaksanaChecklist] = useState([]);
    const [biayaItems, setBiayaItems] = useState([]);
    const [pelaksanaOptions, setPelaksanaOptions] = useState([]);
    const [selectedPelaksanaId, setSelectedPelaksanaId] = useState('');
    const [selectedBiayaType, setSelectedBiayaType] = useState('');
    const [isBiayaModalOpen, setIsBiayaModalOpen] = useState(false);
    const [editingBiayaIndex, setEditingBiayaIndex] = useState(null);
    const [biayaForm, setBiayaForm] = useState({ jenis: '', jumlah: '', satuan: '', total: '', keterangan: '', files: [] });
    const [noSuratInput, setNoSuratInput] = useState('');

    useEffect(() => {
        setPageLoading(false);
        setView('verify');
    }, [token]);

    const loadSuratTugasData = (data) => {
        setSuratTugasData(data);
        if (data.laporan) {
            setLaporanData(data.laporan);
        }

        const mappedPelaksana = (data.pelaksanas || []).map(p => ({
            id: String(p.id),
            label: p.nama,
            refId: p.id
        }));
        setPelaksanaOptions(mappedPelaksana);

        const checklist = (data.pelaksanas || []).map(p => ({
            id: p.id,
            nama: p.nama,
            tipe: p.tipe_pelaksana || 'Organik',
            is_ketua_tim: !!p.is_ketua_tim,
            status_kehadiran: 0
        }));
        setPelaksanaChecklist(checklist);
    };

    const handleVerify = async () => {
        if (!noSuratInput.trim()) {
            showAlert.error('Masukkan Nomor Surat Tugas');
            return;
        }
        try {
            setLoading(true);
            const res = await apiPublic.post(`/laporan/publik/${token}/verify-no-surat`, { no_surat: noSuratInput.trim() });
            const data = res.data?.data || res.data;

            loadSuratTugasData(data);

            setFormData(prev => ({
                ...prev,
                ketua_tim_nip_baru: data.ketua_tim?.find(k => k.ketua_id)?.ketua_id || ''
            }));

            if (data.laporan) {
                setFormData(prev => ({
                    ...prev,
                    agenda: data.laporan.agenda || DEFAULT_AGENDA_TEMPLATE,
                    status_laporan: data.laporan.status_laporan || 'draft',
                    ketua_tim_nip_baru: data.laporan.ketua_tim_nip_baru || prev.ketua_tim_nip_baru
                }));
                if (data.laporan.daftar_pejabat) {
                    try {
                        const parsed = JSON.parse(data.laporan.daftar_pejabat);
                        if (Array.isArray(parsed) && parsed.length > 0) setPejabatList(parsed);
                    } catch {}
                }
                const photosRaw = data.laporan.fotos || data.laporan.photos || [];
                if (Array.isArray(photosRaw) && photosRaw.length > 0) {
                    const baseUrl = import.meta.env.VITE_API_BASE_URL || '';
                    setPhotos(
                        photosRaw.map(p => {
                            const id = p.id;
                            const apiPath = id ? `/perjalanan-dinas/laporan-foto/${id}/view` : '';
                            const preview = apiPath
                                ? baseUrl
                                    ? `${baseUrl.replace(/\/+$/, '')}${apiPath}`
                                    : `/api${apiPath}`
                                : '';
                            return {
                                id: p.id,
                                file: null,
                                preview,
                                caption: p.caption || p.keterangan || ''
                            };
                        })
                    );
                    setDeletedPhotoIds([]);
                }
            }

            setView('form');
        } catch (err) {
            showAlert.error(err.response?.data?.message || 'Nomor surat tugas tidak valid');
        } finally {
            setLoading(false);
        }
    };

    const handlePhotoFileChange = (index, e) => {
        const file = e.target?.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            showAlert.error('File harus berupa gambar');
            if (e.target) e.target.value = '';
            return;
        }
        if (file.size > 1024 * 1024) {
            showAlert.error('Ukuran foto maksimal 1MB');
            if (e.target) e.target.value = '';
            return;
        }
        const preview = URL.createObjectURL(file);
        setPhotos(prev => {
            const list = [...prev];
            const existingId = list[index]?.id;
            if (existingId) {
                setDeletedPhotoIds(d => d.includes(existingId) ? d : [...d, existingId]);
            }
            list[index] = { id: null, file, preview, caption: list[index]?.caption || '' };
            return list;
        });
    };

    const handleSubmit = async () => {
        const confirm = await showAlert.confirm(
            'Kirim Laporan?',
            'Pastikan semua data laporan dan rincian biaya sudah lengkap dan benar.',
            'Ya, Kirim Laporan!'
        );
        if (!confirm.isConfirmed) return;

        setLoading(true);
        try {
            const payload = new FormData();
            payload.append('agenda', formData.agenda);
            payload.append('ketua_tim_nip_baru', formData.ketua_tim_nip_baru);
            payload.append('status_laporan', 'submit');
            payload.append('daftar_pejabat', JSON.stringify(pejabatList.filter(Boolean)));
            payload.append('pelaksana_checklist', JSON.stringify(pelaksanaChecklist));

            const validPhotos = photos.filter(p => p.file || p.preview);
            let fileSlotIndex = 1;
            validPhotos.forEach((item) => {
                if (item.file) {
                    payload.append(`foto_${fileSlotIndex}`, item.file);
                    payload.append(`foto_${fileSlotIndex}_caption`, item.caption || '');
                    fileSlotIndex++;
                }
            });

            await apiPublic.post(`/laporan/publik/${token}/submit`, payload, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            showAlert.success('Laporan berhasil dikirim');
            setView('success');
        } catch (err) {
            showAlert.error(err.response?.data?.message || 'Gagal mengirim laporan');
        } finally {
            setLoading(false);
        }
    };

    return {
        token,
        loading,
        pageLoading,
        view,
        setView,
        step,
        setStep,
        suratTugasData,
        laporanData,
        formData,
        setFormData,
        pejabatList,
        setPejabatList,
        photos,
        setPhotos,
        pelaksanaChecklist,
        setPelaksanaChecklist,
        biayaItems,
        setBiayaItems,
        pelaksanaOptions,
        selectedPelaksanaId,
        setSelectedPelaksanaId,
        selectedBiayaType,
        setSelectedBiayaType,
        isBiayaModalOpen,
        setIsBiayaModalOpen,
        editingBiayaIndex,
        setEditingBiayaIndex,
        biayaForm,
        setBiayaForm,
        noSuratInput,
        setNoSuratInput,
        handleVerify,
        handlePhotoFileChange,
        handleSubmit,
    };
};

export default useLaporanPublic;
