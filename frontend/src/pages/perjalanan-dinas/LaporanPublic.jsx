import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import {
    Save,
    X,
    Plus,
    Trash2,
    Info,
    Check,
    KeyRound,
    Lock,
    ShieldCheck,
    AlertTriangle,
    Eye,
    EyeOff,
    Clock,
    Pencil,
    FileText,
    AlertCircle,
    Upload,
    Printer,
    ArrowLeft,
    ArrowRight,
    Send,
    ExternalLink,
    LogOut,
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import PageLoading from '../../components/ui/PageLoading';
import RichTextEditor, { RichTextContent } from '../../components/ui/RichTextEditor';
import Modal from '../../components/ui/Modal';
import { showAlert } from '../../lib/sweetalert';
import { formatDateRange, formatCurrencyID } from '../../lib/dateUtils';
import { formatErrorMessage } from '../../utils/errorHandler';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

const apiPublic = axios.create({
    baseURL: API_BASE?.endsWith('/') ? API_BASE.slice(0, -1) : API_BASE,
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
});

const DEFAULT_AGENDA_TEMPLATE = JSON.stringify([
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

const BIAYA_OPTIONS = [
    'Tiket Pesawat',
    'Kapal/Kereta',
    'E-Toll',
    'Transport/Taksi Bandara',
    'Penginapan',
    'Penginapan 30%',
];

const formatDateTimeId = (isoString) => {
    if (!isoString) return '-';
    try {
        const d = new Date(isoString);
        if (isNaN(d.getTime())) return isoString;
        return (
            d.toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
            }) +
            ', ' +
            d.toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
            }) +
            ' WIB'
        );
    } catch {
        return isoString;
    }
};

/**
 * 6-box OTP/PIN Input Component
 */
const PinBoxesInput = ({ value = '', onChange, disabled = false, autoFocus = false, error = false }) => {
    const [isMasked, setIsMasked] = useState(true);
    const inputsRef = useRef([]);

    const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

    const handleBoxChange = (index, e) => {
        const val = e.target.value.replace(/\D/g, '');
        if (val.length > 1) {
            const pasted = val.slice(0, 6);
            onChange(pasted);
            const nextIdx = Math.min(pasted.length, 5);
            inputsRef.current[nextIdx]?.focus();
            return;
        }
        const lastChar = val.slice(-1);

        const newDigits = [...digits];
        newDigits[index] = lastChar;
        const combined = newDigits.join('').slice(0, 6);
        onChange(combined);

        if (lastChar && index < 5) {
            inputsRef.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (index, e) => {
        if (e.key === 'Backspace') {
            if (!digits[index] && index > 0) {
                const newDigits = [...digits];
                newDigits[index - 1] = '';
                onChange(newDigits.join('').slice(0, 6));
                inputsRef.current[index - 1]?.focus();
            } else {
                const newDigits = [...digits];
                newDigits[index] = '';
                onChange(newDigits.join('').slice(0, 6));
            }
            e.preventDefault();
        } else if (e.key === 'ArrowLeft' && index > 0) {
            inputsRef.current[index - 1]?.focus();
        } else if (e.key === 'ArrowRight' && index < 5) {
            inputsRef.current[index + 1]?.focus();
        }
    };

    const handlePaste = (e) => {
        e.preventDefault();
        const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
        if (pasted) {
            onChange(pasted);
            const nextIdx = Math.min(pasted.length, 5);
            inputsRef.current[nextIdx]?.focus();
        }
    };

    return (
        <div className="space-y-2.5">
            <div className="flex items-center justify-center gap-2 sm:gap-3" onPaste={handlePaste}>
                {Array.from({ length: 6 }).map((_, i) => (
                    <input
                        key={i}
                        ref={(el) => (inputsRef.current[i] = el)}
                        type={isMasked ? 'password' : 'text'}
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        value={digits[i]}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => handleBoxChange(i, e)}
                        onKeyDown={(e) => handleKeyDown(i, e)}
                        disabled={disabled}
                        autoFocus={autoFocus && i === 0}
                        autoComplete="one-time-code"
                        className={`w-10 h-12 sm:w-12 sm:h-14 text-center text-xl sm:text-2xl font-bold font-mono rounded-xl border ${
                            error
                                ? 'border-red-400 focus:ring-red-300'
                                : 'border-gray-300 dark:border-gray-600 focus:border-primary focus:ring-primary/20'
                        } bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-xs focus:outline-none focus:ring-2 transition-all`}
                    />
                ))}
            </div>
            <div className="flex justify-center">
                <button
                    type="button"
                    onClick={() => setIsMasked((m) => !m)}
                    className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors py-1 px-2.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                    {isMasked ? <Eye size={14} /> : <EyeOff size={14} />}
                    <span>{isMasked ? 'Tampilkan PIN' : 'Sembunyikan PIN'}</span>
                </button>
            </div>
        </div>
    );
};

const LaporanPublic = () => {
    const { token } = useParams();
    const [loading, setLoading] = useState(false);
    const [savingDraft, setSavingDraft] = useState(false);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [lastDraftSavedAt, setLastDraftSavedAt] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);

    const [linkMeta, setLinkMeta] = useState(null);
    const [errorInfo, setErrorInfo] = useState({ title: '', message: '' });

    // PIN states
    const [pinInput, setPinInput] = useState('');
    const [pinConfirmInput, setPinConfirmInput] = useState('');
    const [verifiedPin, setVerifiedPin] = useState('');

    const [suratTugasData, setSuratTugasData] = useState(null);
    const [rejectInfo, setRejectInfo] = useState(null);
    const [lastSavedStatus, setLastSavedStatus] = useState('draft');

    // Views: loading | error | locked | setup_pin | enter_pin | form | success
    const [view, setView] = useState('loading');
    const [step, setStep] = useState(1);

    const [formData, setFormData] = useState({
        agenda: DEFAULT_AGENDA_TEMPLATE,
        ketua_tim_nip_baru: '',
        status_laporan: 'draft',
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
    const [biayaForm, setBiayaForm] = useState({
        jenis: '',
        jumlah: '',
        satuan: '',
        total: '',
        keterangan: '',
        files: [],
        existingFiles: [],
    });

    const [signedPdfFile, setSignedPdfFile] = useState(null);
    const [existingSignedPdf, setExistingSignedPdf] = useState(null);

    const isAllNotDeparted =
        pelaksanaChecklist.length > 0 &&
        pelaksanaChecklist.every((p) => Number(p.status_kehadiran) === 0);

    const fetchLinkStatus = useCallback(async () => {
        if (!token) {
            setErrorInfo({
                title: 'Link Tidak Valid',
                message: 'Token tautan laporan publik tidak ditemukan.',
            });
            setView('error');
            setPageLoading(false);
            return;
        }

        setPageLoading(true);
        try {
            const res = await apiPublic.get(`/laporan/publik/${token}`);
            const data = res.data?.data || res.data;
            setLinkMeta(data);
            setRejectInfo(data.reject_info || null);

            if (data.is_locked) {
                setView('locked');
            } else if (!data.has_pin) {
                setPinInput('');
                setPinConfirmInput('');
                setView('setup_pin');
            } else {
                setPinInput('');
                setView('enter_pin');
            }
        } catch (err) {
            const status = err.response?.status;
            const code = err.response?.data?.code;
            const msg =
                err.response?.data?.message ||
                'Link laporan publik tidak valid atau sudah dinonaktifkan.';

            if (status === 410 || code === 'expired') {
                setErrorInfo({
                    title: 'Masa Berlaku Link Berakhir',
                    message: msg,
                });
            } else {
                setErrorInfo({
                    title: 'Link Tidak Valid',
                    message: msg,
                });
            }
            setView('error');
        } finally {
            setPageLoading(false);
        }
    }, [token]);

    useEffect(() => {
        fetchLinkStatus();
    }, [fetchLinkStatus]);

    const handleSetupPin = async (e) => {
        e.preventDefault();
        if (pinInput.length !== 6) {
            showAlert.error('PIN harus terdiri dari tepat 6 digit angka.');
            return;
        }
        if (pinConfirmInput.length !== 6) {
            showAlert.error('Konfirmasi PIN harus terdiri dari tepat 6 digit angka.');
            return;
        }
        if (pinInput !== pinConfirmInput) {
            showAlert.error('PIN dan Konfirmasi PIN tidak sama.');
            return;
        }

        setLoading(true);
        try {
            const res = await apiPublic.post(`/laporan/publik/${token}/setup-pin`, {
                pin: pinInput,
                pin_confirmation: pinConfirmInput,
            });
            showAlert.success(
                res.data?.message ||
                    'PIN 6 digit berhasil dibuat! Silakan masukkan PIN tersebut untuk membuka formulir laporan.'
            );
            setLinkMeta((prev) => (prev ? { ...prev, has_pin: true } : prev));
            setPinInput('');
            setPinConfirmInput('');
            setView('enter_pin');
        } catch (err) {
            const code = err.response?.data?.code;
            if (code === 'pin_already_set') {
                showAlert.info(err.response?.data?.message || 'PIN sudah dibuat sebelumnya.');
                setPinInput('');
                setPinConfirmInput('');
                setView('enter_pin');
            } else {
                showAlert.error(formatErrorMessage(err, 'Gagal menyimpan PIN 6 digit'));
            }
        } finally {
            setLoading(false);
        }
    };

    const hydrateFormFromPayload = (data) => {
        setSuratTugasData(data);
        setRejectInfo(data.reject_info || null);

        const mappedPelaksana = (data.pelaksanas || []).map((p) => ({
            id: String(p.id),
            label: p.nama,
            refId: p.id,
        }));
        setPelaksanaOptions(mappedPelaksana);

        const checklist = (data.pelaksanas || []).map((p) => ({
            id: p.id,
            nama: p.nama,
            tipe: p.tipe_pelaksana || 'Organik',
            is_ketua_tim: !!p.is_ketua_tim,
            status_kehadiran: Number(p.status_kehadiran || 0) === 1 ? 1 : 0,
            alasan: p.alasan || '',
        }));
        setPelaksanaChecklist(checklist);

        const defaultKetua = data.ketua_tim?.find((k) => k.ketua_id)?.ketua_id || '';
        setFormData({
            agenda: data.laporan?.agenda || DEFAULT_AGENDA_TEMPLATE,
            status_laporan: data.laporan?.status_laporan || 'draft',
            ketua_tim_nip_baru: data.laporan?.ketua_tim_nip_baru || defaultKetua,
        });

        // Daftar Pejabat
        if (data.laporan?.daftar_pejabat) {
            try {
                const parsed = JSON.parse(data.laporan.daftar_pejabat);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    const mapped = parsed
                        .map((item) => {
                            if (typeof item === 'string') return item.trim();
                            if (item && typeof item === 'object') {
                                return (
                                    item.nama_gelar ||
                                    item.nama ||
                                    item.nama_pejabat ||
                                    item.label ||
                                    ''
                                ).trim();
                            }
                            return String(item || '').trim();
                        })
                        .filter(Boolean);
                    setPejabatList(mapped.length > 0 ? mapped : ['']);
                } else {
                    setPejabatList(['']);
                }
            } catch {
                const parts = String(data.laporan.daftar_pejabat || '')
                    .split(/\r?\n/)
                    .map((p) => p.trim())
                    .filter(Boolean);
                setPejabatList(parts.length > 0 ? parts : ['']);
            }
        } else {
            setPejabatList(['']);
        }

        // Foto Dokumentasi
        const photosRaw = data.laporan?.fotos || data.laporan?.photos || [];
        if (Array.isArray(photosRaw) && photosRaw.length > 0) {
            const baseUrl = import.meta.env.VITE_API_BASE_URL || '';
            setPhotos(
                photosRaw.map((p) => {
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
                        caption: p.caption || p.keterangan || '',
                    };
                })
            );
            setDeletedPhotoIds([]);
        } else {
            setPhotos([{ id: null, file: null, caption: '', preview: '' }]);
            setDeletedPhotoIds([]);
        }

        // Rincian Biaya existing
        const rincianRaw = data.laporan?.rincian_biayas || [];
        if (Array.isArray(rincianRaw) && rincianRaw.length > 0) {
            setBiayaItems(
                rincianRaw.map((rb) => {
                    const pel = mappedPelaksana.find(
                        (p) => String(p.id) === String(rb.pelaksana_id)
                    );
                    return {
                        id: rb.id,
                        pelaksanaId: String(rb.pelaksana_id),
                        pelaksanaLabel: pel ? pel.label : `Pelaksana #${rb.pelaksana_id}`,
                        jenis: rb.jenis_biaya || '',
                        jumlah: rb.jumlah != null ? String(rb.jumlah) : '',
                        satuan: rb.satuan != null ? String(rb.satuan) : '',
                        total: Number(rb.biaya || 0),
                        keterangan: rb.keterangan || '',
                        files: [],
                        existingFiles: Array.isArray(rb.existing_files)
                            ? rb.existing_files
                            : [],
                    };
                })
            );
        } else {
            setBiayaItems([]);
        }

        // Berkas Laporan PDF bertanda tangan
        if (data.laporan?.file_path) {
            setExistingSignedPdf({
                file_path: data.laporan.file_path,
                file_url: data.laporan.file_url,
                file_name: data.laporan.file_name || 'Laporan_Bertanda_Tangan.pdf',
            });
        } else {
            setExistingSignedPdf(null);
        }
        setSignedPdfFile(null);
    };

    const handleVerifyPin = async (e) => {
        e.preventDefault();
        if (pinInput.length !== 6) {
            showAlert.error('Masukkan PIN 6 digit angka.');
            return;
        }

        setLoading(true);
        try {
            const res = await apiPublic.post(`/laporan/publik/${token}/verify-pin`, {
                pin: pinInput,
            });
            const data = res.data?.data || res.data;

            if (data.is_locked) {
                setLinkMeta(data);
                setView('locked');
                return;
            }

            setVerifiedPin(pinInput);
            hydrateFormFromPayload(data);
            setStep(1);
            setView('form');
        } catch (err) {
            const code = err.response?.data?.code;
            if (code === 'pin_not_set') {
                setPinInput('');
                setPinConfirmInput('');
                setView('setup_pin');
            } else {
                showAlert.error(err.response?.data?.message || 'PIN 6 digit tidak sesuai.');
            }
        } finally {
            setLoading(false);
        }
    };

    const handlePejabatChange = (index, value) => {
        const list = [...pejabatList];
        list[index] = value;
        setPejabatList(list);
    };
    const addPejabat = () => setPejabatList((prev) => [...prev, '']);
    const removePejabat = (index) => {
        if (pejabatList.length === 1) {
            setPejabatList(['']);
            return;
        }
        setPejabatList((prev) => prev.filter((_, i) => i !== index));
    };

    const handlePhotoFileChange = (index, e) => {
        const file = e.target?.files?.[0] || e.dataTransfer?.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            showAlert.error('File harus berupa gambar');
            if (e.target) e.target.value = '';
            return;
        }
        if (file.size > 500 * 1024) {
            showAlert.error('Ukuran foto maksimal 500 KB');
            if (e.target) e.target.value = '';
            return;
        }
        const preview = URL.createObjectURL(file);
        setPhotos((prev) => {
            const list = [...prev];
            const existingId = list[index]?.id;
            if (existingId) {
                setDeletedPhotoIds((d) => (d.includes(existingId) ? d : [...d, existingId]));
            }
            list[index] = { id: null, file, preview, caption: list[index]?.caption || '' };
            return list;
        });
    };

    const addPhoto = () => {
        if (photos.length >= 4) {
            showAlert.error('Maksimal 4 foto');
            return;
        }
        setPhotos((prev) => [...prev, { id: null, file: null, caption: '', preview: '' }]);
    };

    const removePhoto = (index) => {
        setPhotos((prev) => {
            const target = prev[index];
            if (target?.id) {
                setDeletedPhotoIds((d) => (d.includes(target.id) ? d : [...d, target.id]));
            }
            if (prev.length === 1) {
                return [{ id: null, file: null, caption: '', preview: '' }];
            }
            return prev.filter((_, i) => i !== index);
        });
    };

    const handleOpenBiayaModal = (index = null) => {
        const attendingPelaksanas = pelaksanaOptions.filter((opt) => {
            const match = pelaksanaChecklist.find((p) => String(p.id) === String(opt.id));
            return match ? Number(match.status_kehadiran) === 1 : true;
        });

        if (index !== null && biayaItems[index]) {
            const item = biayaItems[index];
            setEditingBiayaIndex(index);
            setSelectedPelaksanaId(item.pelaksanaId);
            setSelectedBiayaType(item.jenis);
            setBiayaForm({
                jenis: item.jenis,
                jumlah: item.jumlah,
                satuan: item.satuan,
                total: String(item.total),
                keterangan: item.keterangan || '',
                files: item.files || [],
                existingFiles: item.existingFiles || [],
            });
        } else {
            setSelectedPelaksanaId(attendingPelaksanas.length === 1 ? attendingPelaksanas[0].id : '');
            setBiayaForm({
                jenis: selectedBiayaType || '',
                jumlah: '',
                satuan: '',
                total: '',
                keterangan: '',
                files: [],
                existingFiles: [],
            });
            setEditingBiayaIndex(null);
        }
        setIsBiayaModalOpen(true);
    };

    const handleBiayaJumlahSatuanChange = (field, value) => {
        setBiayaForm((prev) => {
            const updated = { ...prev, [field]: value };
            const j = Number(updated.jumlah || 0);
            const s = Number(updated.satuan || 0);
            if (j > 0 && s > 0) {
                updated.total = String(j * s);
            }
            return updated;
        });
    };

    const handleBiayaFileChange = (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        const file = files[0];
        if (file.type !== 'application/pdf') {
            showAlert.error('File bukti harus berformat PDF');
            e.target.value = '';
            return;
        }
        if (file.size > 1024 * 1024) {
            showAlert.error('Ukuran file bukti maksimal 1MB');
            e.target.value = '';
            return;
        }
        setBiayaForm((prev) => ({ ...prev, files: [file] }));
        e.target.value = '';
    };

    const handleSubmitBiaya = () => {
        if (!selectedPelaksanaId) {
            showAlert.error('Pilih pelaksana');
            return;
        }
        const pelaksana = pelaksanaOptions.find((p) => p.id === selectedPelaksanaId);
        if (!pelaksana) {
            showAlert.error('Pelaksana tidak ditemukan');
            return;
        }
        if (!biayaForm.jenis) {
            showAlert.error('Pilih jenis biaya');
            return;
        }
        if (biayaForm.jenis === 'Penginapan 30%' && (!biayaForm.keterangan || !biayaForm.keterangan.trim())) {
            showAlert.error('Isi keterangan/alasan untuk Penginapan 30%');
            return;
        }
        if (!biayaForm.jumlah) {
            showAlert.error('Isi jumlah');
            return;
        }
        if (!biayaForm.satuan) {
            showAlert.error('Isi satuan');
            return;
        }
        if (!biayaForm.total) {
            showAlert.error('Isi total biaya');
            return;
        }

        const existingItem = editingBiayaIndex !== null ? biayaItems[editingBiayaIndex] : null;
        const newItem = {
            id: existingItem ? existingItem.id : null,
            tempKey:
                existingItem?.tempKey ||
                `${selectedPelaksanaId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            pelaksanaId: selectedPelaksanaId,
            pelaksanaLabel: pelaksana.label,
            jenis: biayaForm.jenis,
            jumlah: biayaForm.jumlah,
            satuan: biayaForm.satuan,
            total: Number(biayaForm.total || 0),
            keterangan: biayaForm.keterangan || '',
            files: biayaForm.files || [],
            existingFiles: biayaForm.existingFiles || [],
        };

        setBiayaItems((prev) => {
            if (editingBiayaIndex !== null) {
                const n = [...prev];
                n[editingBiayaIndex] = newItem;
                return n;
            }
            return [...prev, newItem];
        });
        setBiayaForm({
            jenis: '',
            jumlah: '',
            satuan: '',
            total: '',
            keterangan: '',
            files: [],
            existingFiles: [],
        });
        setEditingBiayaIndex(null);
        setIsBiayaModalOpen(false);
    };

    /**
     * Auto-save draft quietly to prevent data loss.
     */
    const saveDraft = async (silent = true) => {
        if (!verifiedPin) return null;
        setSavingDraft(true);
        try {
            let finalAgenda = formData.agenda || '';
            if (isAllNotDeparted && (!finalAgenda || finalAgenda === DEFAULT_AGENDA_TEMPLATE)) {
                finalAgenda = 'Perjalanan dinas ini tidak dilaksanakan karena seluruh pelaksana tidak berangkat.';
            }

            const payload = new FormData();
            payload.append('pin', verifiedPin);
            payload.append('agenda', finalAgenda);
            payload.append('daftar_pejabat', JSON.stringify(pejabatList.filter((v) => v && v.trim())));
            payload.append('status_laporan', 'draft');
            if (formData.ketua_tim_nip_baru) {
                payload.append('ketua_tim_nip_baru', formData.ketua_tim_nip_baru);
            }

            const pelaksanaStatus = pelaksanaChecklist.map((p) => ({
                id: p.id,
                status_kehadiran: p.status_kehadiran,
                alasan: p.alasan || '',
            }));
            payload.append('pelaksana_checklist', JSON.stringify(pelaksanaStatus));

            const rincianBiaya = biayaItems.map((item, index) => ({
                id:
                    typeof item.id === 'number' ||
                    (typeof item.id === 'string' && /^\d+$/.test(item.id))
                        ? Number(item.id)
                        : null,
                index,
                pelaksana_id: item.pelaksanaId,
                jenis_biaya: item.jenis,
                jumlah: Number(item.jumlah || 0) || null,
                satuan: Number(item.satuan || 0) || null,
                biaya: Number(item.total || 0),
                keterangan: item.keterangan || '',
                status: false,
            }));
            payload.append('rincian_biaya', JSON.stringify(rincianBiaya));

            const validPhotos = photos.filter((p) => p.file || p.preview);
            const keptFotoIds = validPhotos.filter((p) => p.id).map((p) => p.id);
            payload.append('kept_foto_ids', JSON.stringify(keptFotoIds));
            payload.append('deleted_foto_ids', JSON.stringify(deletedPhotoIds));
            payload.append(
                'fotos_meta',
                JSON.stringify(
                    validPhotos.map((p) => ({
                        id: p.id || null,
                        caption: p.caption || '',
                    }))
                )
            );

            let fileSlotIndex = 1;
            validPhotos.forEach((item) => {
                if (item.file) {
                    payload.append(`foto_${fileSlotIndex}`, item.file);
                    payload.append(`foto_${fileSlotIndex}_caption`, item.caption || '');
                    fileSlotIndex++;
                }
            });

            biayaItems.forEach((item, biayaIndex) => {
                (item.files || []).forEach((file) => {
                    payload.append(`bukti_files[${biayaIndex}][]`, file);
                });
            });

            if (signedPdfFile) {
                payload.append('file_laporan', signedPdfFile);
            }

            const res = await apiPublic.post(`/laporan/publik/${token}/submit`, payload, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            setDeletedPhotoIds([]);
            setLastDraftSavedAt(new Date());

            const returnedData = res.data?.data;
            if (returnedData?.file_path) {
                setExistingSignedPdf({
                    file_path: returnedData.file_path,
                    file_url: returnedData.file_url,
                    file_name: returnedData.file_name || 'Laporan_Bertanda_Tangan.pdf',
                });
                setSignedPdfFile(null);
            }

            if (returnedData?.fotos && Array.isArray(returnedData.fotos)) {
                const baseUrl = import.meta.env.VITE_API_BASE_URL || '';
                setPhotos(
                    returnedData.fotos.map((p) => ({
                        id: p.id,
                        file: null,
                        preview: p.id
                            ? baseUrl
                                ? `${baseUrl.replace(/\/+$/, '')}/perjalanan-dinas/laporan-foto/${p.id}/view`
                                : `/api/perjalanan-dinas/laporan-foto/${p.id}/view`
                            : '',
                        caption: p.caption || '',
                    }))
                );
            }

            if (!silent) {
                showAlert.success('Draft laporan berhasil disimpan');
            }
            return res.data;
        } catch (err) {
            console.error('Auto-save draft failed:', err);
            if (!silent) {
                showAlert.error(formatErrorMessage(err, 'Gagal menyimpan draft laporan'));
            }
            return null;
        } finally {
            setSavingDraft(false);
        }
    };

    const handleSignedPdfChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
            showAlert.error('File laporan harus berupa dokumen PDF (.pdf).');
            e.target.value = '';
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            showAlert.error('Ukuran file PDF melebihi batas maksimal 5 MB.');
            e.target.value = '';
            return;
        }

        setSignedPdfFile(file);
    };

    /**
     * Preview Laporan PDF dari link publik.
     */
    const handlePreviewLaporanPdf = async () => {
        try {
            setPreviewLoading(true);
            showAlert.loading('Sedang menyiapkan pratinjau dokumen PDF...');
            // Simpan perubahan terakhir ke draft terlebih dahulu
            await saveDraft(true);

            const res = await apiPublic.get(`/laporan/publik/${token}/preview-pdf`, {
                responseType: 'blob',
            });
            showAlert.close();

            const blob = new Blob([res.data], { type: res.data.type || 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            window.open(url, '_blank', 'noopener,noreferrer');
            window.setTimeout(() => {
                window.URL.revokeObjectURL(url);
            }, 60_000);
        } catch (err) {
            showAlert.close();
            console.error('Gagal generate PDF preview:', err);
            showAlert.error(formatErrorMessage(err, 'Gagal membuka pratinjau PDF laporan'));
        } finally {
            setPreviewLoading(false);
        }
    };

    /**
     * Tampilkan/unduh berkas PDF laporan bertanda tangan yang sudah diunggah.
     */
    const handleViewSignedPdf = async () => {
        try {
            showAlert.loading('Sedang memuat berkas laporan...');
            const res = await apiPublic.get(`/laporan/publik/${token}/file-laporan`, {
                responseType: 'blob',
            });
            showAlert.close();

            const blob = new Blob([res.data], { type: res.data.type || 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            window.open(url, '_blank', 'noopener,noreferrer');
            window.setTimeout(() => {
                window.URL.revokeObjectURL(url);
            }, 60_000);
        } catch (err) {
            showAlert.close();
            console.error('Gagal membuka berkas laporan:', err);
            showAlert.error(formatErrorMessage(err, 'Gagal membuka berkas laporan'));
        }
    };

    /**
     * Keluar dari sesi formulir laporan publik dan kembali ke halaman verifikasi PIN.
     */
    const handleLogout = async () => {
        const result = await showAlert.confirm(
            'Keluar dari Formulir?',
            'Perubahan terakhir akan disimpan sebagai draft. Anda dapat masuk kembali kapan saja dengan PIN 6 digit Anda.',
            'Ya, Keluar'
        );
        if (!result.isConfirmed) return;

        await saveDraft(true);
        setVerifiedPin('');
        setPinInput('');
        setStep(1);
        setView('enter_pin');
    };

    const handleStep1Next = async () => {
        if (pelaksanaChecklist.length === 0) {
            showAlert.error('Surat tugas belum memiliki pelaksana');
            return;
        }

        // Validasi alasan untuk pelaksana yang tidak berangkat
        const missingReason = pelaksanaChecklist.find(
            (p) => Number(p.status_kehadiran) === 0 && (!p.alasan || !p.alasan.trim())
        );
        if (missingReason) {
            showAlert.error(`Mohon tuliskan alasan tidak berangkat untuk ${missingReason.nama}`);
            return;
        }

        // Simpan data saat melangkah ke step berikutnya
        await saveDraft(true);

        if (isAllNotDeparted) {
            setStep(4);
        } else {
            setStep(2);
        }
    };

    const handleStep2Next = async () => {
        if (!formData.ketua_tim_nip_baru) {
            showAlert.error('Pilih Ketua Tim terlebih dahulu.');
            return;
        }

        // Simpan data saat melangkah ke step berikutnya
        await saveDraft(true);
        setStep(3);
    };

    const handleStep3Next = async () => {
        // Simpan data saat melangkah ke step berikutnya
        await saveDraft(true);
        setStep(4);
    };

    const handleStepBack = async (targetStep) => {
        // Simpan data saat kembali ke step sebelumnya
        await saveDraft(true);
        setStep(targetStep);
    };

    const handleSubmit = async (status) => {
        if (!isAllNotDeparted && !formData.ketua_tim_nip_baru) {
            showAlert.error('Pilih Ketua Tim terlebih dahulu pada Langkah 2.');
            return;
        }

        if (!isAllNotDeparted) {
            const validPhotos = photos.filter((p) => p.file || p.preview);
            if (status !== 'draft' && validPhotos.length === 0) {
                showAlert.error('Wajib mengunggah minimal 1 foto dokumentasi.');
                return;
            }

            if (status !== 'draft' && !signedPdfFile && !existingSignedPdf) {
                showAlert.error('Wajib mengunggah berkas Laporan Perjalanan Dinas yang sudah ditandatangani (TTD basah atau e-TTD). Silakan unduh dokumen pada Langkah 4, tanda tangani, lalu unggah pada Langkah 5.');
                return;
            }

            if (status !== 'draft') {
                const result = await showAlert.confirm(
                    rejectInfo ? 'Submit Perbaikan Laporan?' : 'Submit Laporan?',
                    'Laporan akan diteruskan ke tahap verifikasi rincian biaya oleh Operator Keuangan. Lanjutkan?',
                    'Ya, Submit!'
                );
                if (!result.isConfirmed) return;
            }
        } else {
            if (status !== 'draft') {
                const result = await showAlert.confirm(
                    'Konfirmasi Pembatalan?',
                    'Apakah Anda yakin akan menyimpan pelaporan pembatalan penugasan ini? Seluruh pelaksana ditandai tidak berangkat.',
                    'Ya, Simpan Pembatalan!'
                );
                if (!result.isConfirmed) return;
            }
        }

        setLoading(true);
        try {
            let finalAgenda = formData.agenda || '';
            if (isAllNotDeparted && (!finalAgenda || finalAgenda === DEFAULT_AGENDA_TEMPLATE)) {
                finalAgenda = 'Perjalanan dinas ini tidak dilaksanakan karena seluruh pelaksana tidak berangkat.';
            }

            const payload = new FormData();
            payload.append('pin', verifiedPin);
            payload.append('agenda', finalAgenda);
            payload.append('daftar_pejabat', JSON.stringify(pejabatList.filter((v) => v && v.trim())));
            payload.append('status_laporan', status);
            payload.append('ketua_tim_nip_baru', formData.ketua_tim_nip_baru);

            const pelaksanaStatus = pelaksanaChecklist.map((p) => ({
                id: p.id,
                status_kehadiran: p.status_kehadiran,
                alasan: p.alasan || '',
            }));
            payload.append('pelaksana_checklist', JSON.stringify(pelaksanaStatus));

            const rincianBiaya = biayaItems.map((item, index) => ({
                id:
                    typeof item.id === 'number' ||
                    (typeof item.id === 'string' && /^\d+$/.test(item.id))
                        ? Number(item.id)
                        : null,
                index,
                pelaksana_id: item.pelaksanaId,
                jenis_biaya: item.jenis,
                jumlah: Number(item.jumlah || 0) || null,
                satuan: Number(item.satuan || 0) || null,
                biaya: Number(item.total || 0),
                keterangan: item.keterangan || '',
                status: false,
            }));
            payload.append('rincian_biaya', JSON.stringify(rincianBiaya));

            const validPhotos = photos.filter((p) => p.file || p.preview);
            const keptFotoIds = validPhotos.filter((p) => p.id).map((p) => p.id);
            payload.append('kept_foto_ids', JSON.stringify(keptFotoIds));
            payload.append('deleted_foto_ids', JSON.stringify(deletedPhotoIds));
            payload.append(
                'fotos_meta',
                JSON.stringify(
                    validPhotos.map((p) => ({
                        id: p.id || null,
                        caption: p.caption || '',
                    }))
                )
            );

            let fileSlotIndex = 1;
            validPhotos.forEach((item) => {
                if (item.file) {
                    payload.append(`foto_${fileSlotIndex}`, item.file);
                    payload.append(`foto_${fileSlotIndex}_caption`, item.caption || '');
                    fileSlotIndex++;
                }
            });

            biayaItems.forEach((item, biayaIndex) => {
                (item.files || []).forEach((file) => {
                    payload.append(`bukti_files[${biayaIndex}][]`, file);
                });
            });

            if (signedPdfFile) {
                payload.append('file_laporan', signedPdfFile);
            }

            await apiPublic.post(`/laporan/publik/${token}/submit`, payload, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            setDeletedPhotoIds([]);
            setLastSavedStatus(status);
            showAlert.success(
                status === 'draft'
                    ? 'Draft laporan berhasil disimpan! Anda dapat membukanya lagi dengan PIN 6 digit Anda.'
                    : 'Laporan perjalanan dinas berhasil disubmit untuk verifikasi rincian biaya!'
            );
            setView('success');
        } catch (err) {
            showAlert.error(formatErrorMessage(err, 'Gagal menyimpan laporan'));
        } finally {
            setLoading(false);
        }
    };

    const renderRejectBanner = (compact = false) => {
        if (!rejectInfo) return null;
        return (
            <div
                className={`${
                    compact ? 'p-3.5 text-xs' : 'p-4 text-sm'
                } rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 space-y-1.5`}
            >
                <div className="flex items-center gap-2 font-bold text-rose-800 dark:text-rose-300">
                    <AlertCircle size={compact ? 15 : 18} className="shrink-0" />
                    <span>Laporan Perlu Perbaikan (Dikembalikan Operator Keuangan)</span>
                </div>
                <p className="text-rose-700 dark:text-rose-200 whitespace-pre-line leading-relaxed">
                    {rejectInfo.catatan}
                </p>
                {(rejectInfo.rejected_by || rejectInfo.rejected_at) && (
                    <div className="text-[11px] text-rose-600/80 dark:text-rose-400 pt-0.5">
                        {rejectInfo.rejected_by ? `Oleh: ${rejectInfo.rejected_by}` : ''}
                        {rejectInfo.rejected_by && rejectInfo.rejected_at ? ' • ' : ''}
                        {rejectInfo.rejected_at ? formatDateTimeId(rejectInfo.rejected_at) : ''}
                    </div>
                )}
            </div>
        );
    };

    if (pageLoading || view === 'loading') {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
                <PageLoading visible={true} message="Memeriksa tautan laporan publik..." />
            </div>
        );
    }

    if (view === 'error') {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
                <Card className="w-full max-w-md p-8 text-center shadow-lg">
                    <div className="w-16 h-16 bg-rose-100 dark:bg-rose-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                        <AlertTriangle size={32} className="text-rose-600 dark:text-rose-400" />
                    </div>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                        {errorInfo.title || 'Link Tidak Dapat Diakses'}
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {errorInfo.message}
                    </p>
                </Card>
            </div>
        );
    }

    if (view === 'locked') {
        const statusLower = String(linkMeta?.status_laporan || '').toLowerCase();
        const isSubmitted = statusLower === 'submit' || statusLower === 'submitted';

        return (
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
                <Card className="w-full max-w-md p-8 text-center shadow-lg">
                    <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                        <ShieldCheck size={32} className="text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                        {isSubmitted
                            ? 'Laporan Sedang Diverifikasi'
                            : 'Laporan Sudah Disetujui / Selesai'}
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                        {isSubmitted ? (
                            <>
                                Laporan perjalanan dinas untuk Surat Tugas{' '}
                                <strong className="text-gray-800 dark:text-gray-200">
                                    {linkMeta?.no_surat || '-'}
                                </strong>{' '}
                                telah disubmit dan sedang dalam tahap pemeriksaan rincian biaya oleh Operator Keuangan.
                            </>
                        ) : (
                            <>
                                Laporan perjalanan dinas untuk Surat Tugas{' '}
                                <strong className="text-gray-800 dark:text-gray-200">
                                    {linkMeta?.no_surat || '-'}
                                </strong>{' '}
                                sudah disetujui/selesai sehingga tidak dapat diubah lagi.
                            </>
                        )}
                    </p>
                    {isSubmitted && (
                        <p className="text-xs text-gray-400">
                            Apabila terdapat perbaikan (reject) dari Operator Keuangan, Anda dapat membuka kembali tautan ini dengan PIN 6 digit Anda untuk memperbaiki laporan.
                        </p>
                    )}
                </Card>
            </div>
        );
    }

    if (view === 'setup_pin') {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
                <PageLoading visible={loading} />
                <Card className="w-full max-w-md p-6 sm:p-8 shadow-lg">
                    <div className="text-center mb-6">
                        <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                            <KeyRound size={28} className="text-primary" />
                        </div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                            Buat PIN Akses Laporan
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1.5">
                            Buat PIN 6 digit untuk mengamankan pengisian laporan Anda sebelum masuk ke formulir.
                        </p>
                    </div>

                    {linkMeta && (
                        <div className="mb-5 p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 space-y-1 text-xs">
                            <div className="font-mono font-bold text-gray-900 dark:text-white">
                                {linkMeta.no_surat}
                            </div>
                            <div className="text-gray-600 dark:text-gray-300 line-clamp-2">
                                {linkMeta.judul || linkMeta.tujuan_kegiatan}
                            </div>
                            {linkMeta.expires_at && (
                                <div className="pt-1 flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                                    <Clock size={12} />
                                    Berlaku hingga {formatDateTimeId(linkMeta.expires_at)}
                                </div>
                            )}
                        </div>
                    )}

                    {rejectInfo && <div className="mb-5">{renderRejectBanner(true)}</div>}

                    <form onSubmit={handleSetupPin} className="space-y-5">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 text-center">
                                PIN 6 Digit <span className="text-red-500">*</span>
                            </label>
                            <PinBoxesInput
                                value={pinInput}
                                onChange={setPinInput}
                                autoFocus
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 text-center">
                                Konfirmasi PIN 6 Digit <span className="text-red-500">*</span>
                            </label>
                            <PinBoxesInput
                                value={pinConfirmInput}
                                onChange={setPinConfirmInput}
                            />
                        </div>

                        <p className="text-xs text-gray-500 dark:text-gray-400 text-center leading-relaxed">
                            Simpan baik-baik PIN 6 digit ini untuk melanjutkan draft atau melakukan perbaikan apabila laporan dikembalikan.
                        </p>

                        <Button
                            type="submit"
                            leftIcon={<KeyRound size={16} />}
                            className="w-full h-11 text-sm font-semibold"
                            disabled={loading || pinInput.length !== 6 || pinConfirmInput.length !== 6}
                        >
                            {loading ? 'Menyimpan PIN...' : 'Buat PIN & Lanjutkan'}
                        </Button>
                    </form>
                </Card>
            </div>
        );
    }

    if (view === 'enter_pin') {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
                <PageLoading visible={loading} />
                <Card className="w-full max-w-md p-6 sm:p-8 shadow-lg">
                    <div className="text-center mb-6">
                        <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Lock size={28} className="text-primary" />
                        </div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                            Masukkan PIN Laporan
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1.5">
                            Masukkan PIN 6 digit yang telah Anda buat untuk membuka formulir laporan perjalanan dinas.
                        </p>
                    </div>

                    {linkMeta && (
                        <div className="mb-5 p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 space-y-1 text-xs">
                            <div className="font-mono font-bold text-gray-900 dark:text-white">
                                {linkMeta.no_surat}
                            </div>
                            <div className="text-gray-600 dark:text-gray-300 line-clamp-2">
                                {linkMeta.judul || linkMeta.tujuan_kegiatan}
                            </div>
                            {linkMeta.expires_at && (
                                <div className="pt-1 flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                                    <Clock size={12} />
                                    Berlaku hingga {formatDateTimeId(linkMeta.expires_at)}
                                </div>
                            )}
                        </div>
                    )}

                    {rejectInfo && <div className="mb-5">{renderRejectBanner(true)}</div>}

                    <form onSubmit={handleVerifyPin} className="space-y-5">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 text-center">
                                PIN 6 Digit
                            </label>
                            <PinBoxesInput
                                value={pinInput}
                                onChange={setPinInput}
                                autoFocus
                            />
                        </div>

                        <Button
                            type="submit"
                            leftIcon={<Lock size={16} />}
                            className="w-full h-11 text-sm font-semibold"
                            disabled={loading || pinInput.length !== 6}
                        >
                            {loading ? 'Memverifikasi...' : 'Buka Formulir Laporan'}
                        </Button>

                        <p className="text-center text-xs text-gray-400 pt-1">
                            Lupa PIN 6 digit Anda? Hubungi Admin untuk mereset PIN pada tautan ini.
                        </p>
                    </form>
                </Card>
            </div>
        );
    }

    if (view === 'success') {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
                <Card className="w-full max-w-md p-8 text-center shadow-lg">
                    <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Check size={32} className="text-green-600 dark:text-green-400" />
                    </div>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                        {lastSavedStatus === 'draft'
                            ? 'Draft Laporan Tersimpan'
                            : 'Laporan Berhasil Disubmit'}
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">
                        {lastSavedStatus === 'draft'
                            ? 'Draft laporan Anda telah tersimpan. Anda dapat kembali membuka link ini dan memasukkan PIN 6 digit untuk melanjutkan pengisian.'
                            : 'Laporan Anda telah diteruskan ke tahap pemeriksaan rincian biaya oleh Operator Keuangan. Jika di kemudian hari terdapat catatan perbaikan (reject), Anda dapat mengakses kembali link ini dengan PIN 6 digit Anda.'}
                    </p>
                    {lastSavedStatus === 'draft' && (
                        <Button
                            onClick={() => {
                                setPinInput('');
                                setStep(1);
                                setView('enter_pin');
                            }}
                        >
                            Kembali ke Halaman PIN
                        </Button>
                    )}
                </Card>
            </div>
        );
    }

    // Form view helpers
    const getSuratTugasNo = () => suratTugasData?.no_surat || '-';
    const getLamaHariLabel = () => {
        if (!suratTugasData?.tgl_berangkat) return '-';
        const start = new Date(suratTugasData.tgl_berangkat);
        const end = suratTugasData.tgl_pulang ? new Date(suratTugasData.tgl_pulang) : start;
        const diffDays = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
        return `${formatDateRange(suratTugasData.tgl_berangkat, suratTugasData.tgl_pulang)} (${diffDays} hari)`;
    };

    const totalBiayaAll = biayaItems.reduce((sum, item) => sum + Number(item.total || 0), 0);
    const ketuaTimSelected = (suratTugasData?.ketua_tim || []).find(
        (kt) => String(kt.ketua_id) === String(formData.ketua_tim_nip_baru)
    );

    const stepsList = isAllNotDeparted
        ? [
              { id: 1, label: 'Pelaksana Tugas' },
              { id: 4, label: 'Konfirmasi Pembatalan' },
          ]
        : [
              { id: 1, label: 'Pelaksana Tugas' },
              { id: 2, label: 'Hasil Perjalanan' },
              { id: 3, label: 'Rincian Biaya' },
              { id: 4, label: 'Review Dokumen' },
              { id: 5, label: 'Unggah & Submit' },
          ];

    const attendingPelaksanaOptions = pelaksanaOptions.filter((opt) => {
        const match = pelaksanaChecklist.find((p) => String(p.id) === String(opt.id));
        return match ? Number(match.status_kehadiran) === 1 : true;
    });

    return (
        <div className="min-h-screen bg-gray-50/70 dark:bg-gray-950 flex flex-col">
            <PageLoading visible={loading} />

            {/* STICKY TOP MENUBAR */}
            <header className="sticky top-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 shadow-xs">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
                    {/* Left: App Logo/Icon + Title & Surat Tugas No */}
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 text-primary">
                            <FileText size={20} />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <h1 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white truncate">
                                    Laporan Perjalanan Dinas
                                </h1>
                                {rejectInfo && (
                                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-800">
                                        Perlu Perbaikan
                                    </span>
                                )}
                            </div>
                            <p className="text-xs font-mono text-gray-500 dark:text-gray-400 truncate">
                                {suratTugasData?.no_surat || getSuratTugasNo()}
                            </p>
                        </div>
                    </div>

                    {/* Right: Auto-save status, Preview PDF, & Expiration */}
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        {/* Auto-save Status */}
                        {savingDraft ? (
                            <span className="inline-flex items-center gap-1.5 text-xs text-primary font-medium bg-primary/10 px-2.5 py-1 rounded-full animate-pulse">
                                <span className="w-1.5 h-1.5 bg-primary rounded-full" />
                                Menyimpan draft...
                            </span>
                        ) : lastDraftSavedAt ? (
                            <span className="hidden sm:inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                                <Check size={12} />
                                Draft tersimpan
                            </span>
                        ) : null}

                        {/* Expiry Badge */}
                        {suratTugasData?.expires_at && (
                            <span className="hidden lg:inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-full border border-amber-200 dark:border-amber-800">
                                <Clock size={12} />
                                {formatDateTimeId(suratTugasData.expires_at)}
                            </span>
                        )}

                        {/* Tombol Keluar */}
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 h-8 text-xs font-semibold text-rose-600 dark:text-rose-400 bg-white dark:bg-gray-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg transition-all shadow-2xs hover:border-rose-300 dark:hover:border-rose-800 cursor-pointer"
                            title="Keluar dari sesi formulir laporan"
                        >
                            <LogOut size={14} />
                            <span>Keluar</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* WIDE CONTENT CONTAINER */}
            <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
                {/* Banner Catatan Perbaikan jika reject */}
                {rejectInfo && renderRejectBanner(false)}

                <Card className="p-5 sm:p-8 shadow-sm">
                    {/* Stepper Navigation */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between">
                            {stepsList.map((stepItem, index, arr) => {
                                const isActive = step === stepItem.id;
                                const isCompleted = isAllNotDeparted
                                    ? step === 4 && stepItem.id === 1
                                    : step > stepItem.id;
                                const isLast = index === arr.length - 1;
                                const displayStepNumber =
                                    isAllNotDeparted && stepItem.id === 4 ? 2 : index + 1;

                                return (
                                    <div key={stepItem.id} className="flex-1 flex items-center">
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
                                                {isCompleted ? <Check size={14} /> : displayStepNumber}
                                            </div>
                                            <div
                                                className={`mt-2 text-xs font-medium text-center ${
                                                    isActive || isCompleted
                                                        ? 'text-primary'
                                                        : 'text-gray-400'
                                                }`}
                                            >
                                                {stepItem.label}
                                            </div>
                                        </div>
                                        {!isLast && (
                                            <div
                                                className={`flex-1 h-0.5 mx-2 ${
                                                    (isAllNotDeparted && step === 4) ||
                                                    (!isAllNotDeparted && step > stepItem.id)
                                                        ? 'bg-primary'
                                                        : 'bg-gray-200 dark:bg-gray-700'
                                                }`}
                                            />
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Step 1: Pelaksana Tugas */}
                    {step === 1 && (
                        <div className="space-y-6">
                            {/* Informasi Surat Tugas Card */}
                            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 sm:p-5 rounded-xl border border-blue-100 dark:border-blue-800">
                                <h3 className="flex items-center gap-2 text-sm font-semibold text-blue-800 dark:text-blue-300 mb-3">
                                    <Info size={16} /> Informasi Surat Tugas
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <p className="text-gray-500 dark:text-gray-400 text-xs">No. Surat Tugas</p>
                                        <p className="text-gray-900 dark:text-white font-medium">
                                            {getSuratTugasNo()}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-gray-500 dark:text-gray-400 text-xs">Tujuan Kegiatan</p>
                                        <p className="text-gray-900 dark:text-white font-medium">
                                            {suratTugasData?.tujuan_kegiatan || '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-gray-500 dark:text-gray-400 text-xs">Lokasi Tujuan</p>
                                        <p className="text-gray-900 dark:text-white font-medium">
                                            {suratTugasData?.lokasi_tujuan || '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-gray-500 dark:text-gray-400 text-xs">Waktu Pelaksanaan</p>
                                        <p className="text-gray-900 dark:text-white font-medium">
                                            {getLamaHariLabel()}
                                        </p>
                                    </div>
                                    <div className="md:col-span-2">
                                        <p className="text-gray-500 dark:text-gray-400 text-xs">Sumber Anggaran</p>
                                        <p className="text-gray-900 dark:text-white font-medium">
                                            {(() => {
                                                const sumber = suratTugasData?.sumber_anggaran || '';
                                                const kode = suratTugasData?.kode_anggaran || '';
                                                if (!sumber && !kode) return '-';
                                                if (!kode) return sumber;
                                                if (!sumber) return kode;
                                                return `${sumber} - ${kode}`;
                                            })()}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Pelaksana Tugas & Status Keberangkatan */}
                            <div className="space-y-4 pt-2">
                                <div className="space-y-1">
                                    <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                                        Pelaksana Tugas &amp; Status Keberangkatan
                                    </h3>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Tentukan siapa saja yang berangkat melaksanakan perjalanan dinas. Apabila ada pelaksana yang tidak jadi berangkat, berikan catatan alasannya.
                                    </p>
                                </div>

                                {pelaksanaChecklist.length === 0 ? (
                                    <div className="px-4 py-3 text-sm text-gray-500 border border-dashed border-gray-300 dark:border-gray-700 rounded-lg">
                                        Belum ada pelaksana tugas terdaftar pada surat tugas ini.
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                                            <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800 flex items-center justify-between">
                                                <label className="flex items-center gap-3 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary cursor-pointer"
                                                        checked={
                                                            pelaksanaChecklist.length > 0 &&
                                                            pelaksanaChecklist.every((p) => p.status_kehadiran === 1)
                                                        }
                                                        onChange={(e) => {
                                                            const newVal = e.target.checked ? 1 : 0;
                                                            setPelaksanaChecklist((prev) =>
                                                                prev.map((p) => ({ ...p, status_kehadiran: newVal }))
                                                            );
                                                        }}
                                                    />
                                                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                                        Pilih Semua (Semua Berangkat)
                                                    </span>
                                                </label>
                                                <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                                                    {pelaksanaChecklist.filter((p) => p.status_kehadiran === 1).length} dari {pelaksanaChecklist.length} Berangkat
                                                </span>
                                            </div>
                                            <table className="w-full text-sm">
                                                <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                                                    <tr>
                                                        <th className="w-12 px-4 py-3 text-left font-semibold">No</th>
                                                        <th className="px-4 py-3 text-left font-semibold">Nama Pelaksana</th>
                                                        <th className="w-24 px-4 py-3 text-left font-semibold">Tipe</th>
                                                        <th className="w-44 px-4 py-3 text-center font-semibold">Keberangkatan</th>
                                                        <th className="px-4 py-3 text-left font-semibold">Catatan / Alasan (Jika Tidak Berangkat)</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                                    {pelaksanaChecklist.map((item, index) => {
                                                        const isHadir = item.status_kehadiran === 1;
                                                        return (
                                                            <tr
                                                                key={item.id}
                                                                className={`transition-colors ${
                                                                    isHadir
                                                                        ? 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                                                                        : 'bg-red-50/30 dark:bg-red-950/10'
                                                                }`}
                                                            >
                                                                <td className="px-4 py-3 text-gray-500 align-top">
                                                                    {`${index + 1}.`}
                                                                </td>
                                                                <td className="px-4 py-3 text-gray-900 dark:text-white align-top">
                                                                    <div className="font-medium">{item.nama}</div>
                                                                </td>
                                                                <td className="px-4 py-3 text-gray-600 dark:text-gray-300 align-top">
                                                                    <span
                                                                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                                                            item.tipe === 'Mitra'
                                                                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
                                                                                : item.tipe === 'Stakeholder'
                                                                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                                                                                    : 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
                                                                        }`}
                                                                    >
                                                                        {item.tipe}
                                                                    </span>
                                                                </td>
                                                                <td className="px-4 py-3 text-center align-top">
                                                                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                                                                        <input
                                                                            type="checkbox"
                                                                            className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary cursor-pointer"
                                                                            checked={isHadir}
                                                                            onChange={(e) => {
                                                                                const newVal = e.target.checked ? 1 : 0;
                                                                                setPelaksanaChecklist((prev) =>
                                                                                    prev.map((p) =>
                                                                                        p.id === item.id
                                                                                            ? { ...p, status_kehadiran: newVal }
                                                                                            : p
                                                                                    )
                                                                                );
                                                                            }}
                                                                        />
                                                                        <span
                                                                            className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                                                                                isHadir
                                                                                    ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
                                                                                    : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
                                                                            }`}
                                                                        >
                                                                            {isHadir ? 'Berangkat' : 'Tidak Berangkat'}
                                                                        </span>
                                                                    </label>
                                                                </td>
                                                                <td className="px-4 py-3 align-top">
                                                                    {!isHadir ? (
                                                                        <textarea
                                                                            rows={2}
                                                                            value={item.alasan || ''}
                                                                            onChange={(e) => {
                                                                                const val = e.target.value;
                                                                                setPelaksanaChecklist((prev) =>
                                                                                    prev.map((p) =>
                                                                                        p.id === item.id
                                                                                            ? { ...p, alasan: val }
                                                                                            : p
                                                                                    )
                                                                                );
                                                                            }}
                                                                            placeholder="Tuliskan alasan tidak berangkat (wajib)..."
                                                                            className="w-full px-3 py-1.5 text-xs border border-red-300 dark:border-red-700/60 rounded-lg focus:ring-2 focus:ring-red-400 dark:bg-gray-800 dark:text-white"
                                                                        />
                                                                    ) : (
                                                                        <span className="text-xs text-gray-400 italic">-</span>
                                                                    )}
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>

                                        {isAllNotDeparted && (
                                            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm flex items-start gap-3">
                                                <Info className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" size={18} />
                                                <div className="space-y-1">
                                                    <p className="font-semibold">Semua pelaksana ditandai tidak berangkat (Perjalanan Batal)</p>
                                                    <p className="text-xs text-amber-700 dark:text-amber-400">
                                                        Karena tidak ada yang berangkat, Anda dapat langsung melompat ke tahap <strong>Konfirmasi Pembatalan</strong> tanpa perlu mengisi Uraian Hasil Kegiatan dan Rincian Biaya.
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100 dark:border-gray-700">
                                <Button
                                    onClick={handleStep1Next}
                                    disabled={savingDraft}
                                    rightIcon={<ArrowRight size={16} />}
                                >
                                    {isAllNotDeparted ? 'Lanjut ke Konfirmasi Pembatalan' : 'Selanjutnya'}
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Step 2: Hasil Perjalanan */}
                    {step === 2 && (
                        <div className="space-y-6">
                            {/* Ketua Tim (Pengesahan) - FULL WIDTH */}
                            <div className="w-full">
                                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                                    Ketua Tim (Pengesahan Laporan) <span className="text-red-500">*</span>
                                </label>
                                <Select
                                    required
                                    value={formData.ketua_tim_nip_baru}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            ketua_tim_nip_baru: e.target.value,
                                        })
                                    }
                                    className="w-full"
                                >
                                    <option value="">Pilih Ketua Tim</option>
                                    {(suratTugasData?.ketua_tim || []).map((kt) => (
                                        <option
                                            key={`${kt.ketua_id}-${kt.tim_id}`}
                                            value={kt.ketua_id}
                                        >
                                            {kt.ketua_nama}
                                            {kt.tim_nama ? ` (Ketua Tim ${kt.tim_nama})` : ''}
                                        </option>
                                    ))}
                                </Select>
                            </div>

                            {/* Uraian Hasil Kegiatan */}
                            <div>
                                <RichTextEditor
                                    label="Uraian Hasil Kegiatan"
                                    value={formData.agenda}
                                    onChange={(content) =>
                                        setFormData({ ...formData, agenda: content })
                                    }
                                    placeholder="Tuliskan uraian hasil kegiatan..."
                                />
                            </div>

                            {/* Responsive 2-column: Pejabat dikunjungi & Dokumentasi Foto */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                                {/* Daftar Pejabat */}
                                <div className="space-y-3">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                            Daftar Pejabat yang Dikunjungi
                                        </label>
                                        <p className="text-xs text-gray-500">
                                            Sebutkan nama dan jabatan pejabat / pihak yang ditemui.
                                        </p>
                                    </div>
                                    <div className="space-y-2.5">
                                        {pejabatList.map((item, index) => (
                                            <div key={index} className="flex gap-2">
                                                <Input
                                                    type="text"
                                                    value={item}
                                                    onChange={(e) =>
                                                        handlePejabatChange(index, e.target.value)
                                                    }
                                                    className="flex-1"
                                                    placeholder={`Nama Pejabat / Pihak ${index + 1}`}
                                                />
                                                <Button
                                                    type="button"
                                                    intent="delete"
                                                    aria-label="Hapus Pejabat"
                                                    onClick={() => removePejabat(index)}
                                                >
                                                    <Trash2 size={16} />
                                                </Button>
                                            </div>
                                        ))}
                                        <Button
                                            type="button"
                                            variant="outline"
                                            leftIcon={<Plus size={15} />}
                                            onClick={addPejabat}
                                        >
                                            Tambah Pejabat
                                        </Button>
                                    </div>
                                </div>

                                {/* Dokumentasi Foto */}
                                <div className="space-y-3">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                            Dokumentasi Foto
                                        </label>
                                        <p className="text-xs text-gray-500">
                                            Maksimal 4 foto, maks. 500 KB per foto, dan sertakan caption.
                                        </p>
                                    </div>
                                    <div className="space-y-4">
                                        {photos.map((item, index) => (
                                            <div
                                                key={index}
                                                className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 space-y-3 shadow-xs"
                                            >
                                                {/* Upload Dropzone */}
                                                <div
                                                    className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-3.5 bg-gray-50/50 dark:bg-gray-900/40 hover:border-primary transition-colors"
                                                    onDragOver={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                    }}
                                                    onDrop={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                        handlePhotoFileChange(index, e);
                                                    }}
                                                >
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        className="hidden"
                                                        id={`foto-upload-public-${index}`}
                                                        onChange={(e) => handlePhotoFileChange(index, e)}
                                                    />
                                                    <label
                                                        htmlFor={`foto-upload-public-${index}`}
                                                        className="flex flex-col items-center justify-center cursor-pointer hover:text-primary py-1"
                                                    >
                                                        <Upload size={22} className="mb-1 text-gray-400" />
                                                        <span className="text-xs text-gray-600 dark:text-gray-300 font-medium text-center">
                                                            {item.file
                                                                ? item.file.name
                                                                : item.preview
                                                                ? 'Foto terunggah (klik untuk mengganti)'
                                                                : 'Klik atau seret foto ke sini'}
                                                        </span>
                                                        <span className="text-[11px] text-gray-400 mt-0.5">
                                                            PNG, JPG, JPEG (Maks. 1MB)
                                                        </span>
                                                    </label>
                                                </div>

                                                {/* Preview */}
                                                {item.preview && (
                                                    <div className="relative w-full overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                                                        <img
                                                            src={item.preview}
                                                            alt={item.caption || `Foto ${index + 1}`}
                                                            className="w-full h-40 object-cover"
                                                        />
                                                    </div>
                                                )}

                                                {/* Caption & Delete */}
                                                <div className="flex gap-2 items-center">
                                                    <Input
                                                        type="text"
                                                        value={item.caption}
                                                        onChange={(e) => {
                                                            const p = [...photos];
                                                            p[index] = { ...p[index], caption: e.target.value };
                                                            setPhotos(p);
                                                        }}
                                                        placeholder={`Caption foto ${index + 1}`}
                                                        className="flex-1"
                                                    />
                                                    {photos.length > 1 && (
                                                        <Button
                                                            type="button"
                                                            intent="delete"
                                                            aria-label="Hapus Foto"
                                                            onClick={() => removePhoto(index)}
                                                        >
                                                            <Trash2 size={16} />
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}

                                        {photos.length < 4 ? (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                leftIcon={<Plus size={15} />}
                                                onClick={addPhoto}
                                            >
                                                Tambah Foto
                                            </Button>
                                        ) : (
                                            <p className="text-xs text-gray-400">
                                                Maksimal 4 foto dokumentasi tercapai.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-between gap-3 mt-8 pt-6 border-t border-gray-100 dark:border-gray-700">
                                <Button
                                    variant="outline"
                                    onClick={() => handleStepBack(1)}
                                    disabled={savingDraft}
                                    leftIcon={<ArrowLeft size={16} />}
                                >
                                    Kembali
                                </Button>
                                <Button
                                    onClick={handleStep2Next}
                                    disabled={savingDraft}
                                    rightIcon={<ArrowRight size={16} />}
                                >
                                    Selanjutnya
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Step 3: Rincian Biaya */}
                    {step === 3 && (
                        <div className="space-y-6">
                            <div className="space-y-3">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div>
                                        <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                                            Rincian Biaya Perjalanan Dinas
                                        </h3>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            Isi komponen biaya dan unggah bukti dukung PDF untuk pelaksana yang berangkat.
                                        </p>
                                    </div>
                                    <Button
                                        variant="outline"
                                        leftIcon={<Plus size={16} />}
                                        onClick={() => handleOpenBiayaModal()}
                                    >
                                        Tambah Biaya
                                    </Button>
                                </div>

                                {biayaItems.length > 0 ? (
                                    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                                        <table className="min-w-full text-sm">
                                            <thead className="bg-gray-50 dark:bg-gray-800 text-xs uppercase tracking-wide text-gray-600 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                                                <tr>
                                                    <th className="px-4 py-3 text-left font-semibold">No</th>
                                                    <th className="px-4 py-3 text-left font-semibold">Pelaksana</th>
                                                    <th className="px-4 py-3 text-left font-semibold">Jenis Biaya</th>
                                                    <th className="px-4 py-3 text-right font-semibold">Jumlah</th>
                                                    <th className="px-4 py-3 text-right font-semibold">Satuan</th>
                                                    <th className="px-4 py-3 text-right font-semibold">Total Biaya</th>
                                                    <th className="px-4 py-3 text-center font-semibold">Bukti</th>
                                                    <th className="px-4 py-3 text-center font-semibold">Aksi</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                                {biayaItems.map((item, idx) => {
                                                    const hasFile =
                                                        (item.files && item.files.length > 0) ||
                                                        (item.existingFiles && item.existingFiles.length > 0);
                                                    return (
                                                        <tr
                                                            key={item.id || item.tempKey || idx}
                                                            className="hover:bg-gray-50 dark:hover:bg-gray-800/50"
                                                        >
                                                            <td className="px-4 py-3 text-gray-500">{idx + 1}</td>
                                                            <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                                                                {item.pelaksanaLabel}
                                                            </td>
                                                            <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                                                                {item.jenis}
                                                            </td>
                                                            <td className="px-4 py-3 text-right text-gray-900 dark:text-white">
                                                                {item.jumlah}
                                                            </td>
                                                            <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-300">
                                                                {formatCurrencyID(item.satuan, true)}
                                                            </td>
                                                            <td className="px-4 py-3 text-right text-gray-900 dark:text-white font-semibold">
                                                                {formatCurrencyID(item.total, true)}
                                                            </td>
                                                            <td className="px-4 py-3 text-center">
                                                                {hasFile ? (
                                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                                                                        <FileText size={13} /> PDF
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-xs text-gray-400 italic">-</span>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3 text-center">
                                                                <div className="flex items-center justify-center gap-1">
                                                                    <Button
                                                                        variant="outline"
                                                                        onClick={() => handleOpenBiayaModal(idx)}
                                                                        title="Edit"
                                                                        className="p-1.5"
                                                                    >
                                                                        <Pencil size={14} />
                                                                    </Button>
                                                                    <Button
                                                                        intent="delete"
                                                                        onClick={() =>
                                                                            setBiayaItems((prev) =>
                                                                                prev.filter((_, i) => i !== idx)
                                                                            )
                                                                        }
                                                                        title="Hapus"
                                                                        className="p-1.5"
                                                                    >
                                                                        <Trash2 size={14} />
                                                                    </Button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                            <tfoot className="bg-gray-50 dark:bg-gray-800/80 border-t border-gray-200 dark:border-gray-700 font-semibold">
                                                <tr>
                                                    <td colSpan={5} className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">
                                                        Total Keseluruhan:
                                                    </td>
                                                    <td className="px-4 py-3 text-right text-primary font-bold">
                                                        {formatCurrencyID(totalBiayaAll, true)}
                                                    </td>
                                                    <td colSpan={2} />
                                                </tr>
                                            </tfoot>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="text-sm text-gray-500 text-center py-10 border border-dashed border-gray-300 dark:border-gray-700 rounded-xl">
                                        <p className="font-medium">Belum ada rincian biaya.</p>
                                        <p className="text-xs text-gray-400 mt-1">
                                            Klik tombol "Tambah Biaya" di atas untuk menambahkan rincian biaya perjalanan dinas.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-between gap-3 mt-8 pt-6 border-t border-gray-100 dark:border-gray-700">
                                <Button
                                    variant="outline"
                                    onClick={() => handleStepBack(2)}
                                    disabled={savingDraft}
                                    leftIcon={<ArrowLeft size={16} />}
                                >
                                    Kembali
                                </Button>
                                <Button
                                    onClick={handleStep3Next}
                                    disabled={savingDraft}
                                    rightIcon={<ArrowRight size={16} />}
                                >
                                    Selanjutnya
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Step 4: Review Dokumen */}
                    {step === 4 && (
                        <div className="space-y-6 text-sm">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
                                <div>
                                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                                        {isAllNotDeparted
                                            ? 'Konfirmasi Pembatalan Penugasan'
                                            : 'Review Dokumen Laporan'}
                                    </h2>
                                    <p className="text-xs text-gray-500">
                                        {isAllNotDeparted
                                            ? 'Periksa kembali alasan dan pembatalan seluruh penugasan.'
                                            : 'Periksa kelengkapan laporan, lalu unduh PDF untuk ditandatangani.'}
                                    </p>
                                </div>
                            </div>

                            {/* Ringkasan Informasi Surat Tugas */}
                            <div className="space-y-2">
                                <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                                    <FileText size={16} className="text-primary" /> Informasi Surat Tugas
                                </h3>
                                <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                                    <table className="w-full text-sm">
                                        <tbody>
                                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                                <td className="w-48 px-4 py-2.5 font-semibold text-gray-600 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                                                    No. Surat Tugas
                                                </td>
                                                <td className="px-4 py-2.5 font-mono font-medium text-gray-900 dark:text-white">
                                                    {getSuratTugasNo()}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                                <td className="w-48 px-4 py-2.5 font-semibold text-gray-600 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                                                    Tujuan Kegiatan
                                                </td>
                                                <td className="px-4 py-2.5 text-gray-900 dark:text-white">
                                                    {suratTugasData?.tujuan_kegiatan || '-'}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                                <td className="w-48 px-4 py-2.5 font-semibold text-gray-600 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                                                    Lokasi Tujuan
                                                </td>
                                                <td className="px-4 py-2.5 text-gray-900 dark:text-white">
                                                    {suratTugasData?.lokasi_tujuan || '-'}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                                <td className="w-48 px-4 py-2.5 font-semibold text-gray-600 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                                                    Waktu Pelaksanaan
                                                </td>
                                                <td className="px-4 py-2.5 text-gray-900 dark:text-white">
                                                    {getLamaHariLabel()}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                                <td className="w-48 px-4 py-2.5 font-semibold text-gray-600 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                                                    Sumber Anggaran
                                                </td>
                                                <td className="px-4 py-2.5 text-gray-900 dark:text-white">
                                                    {(() => {
                                                        const sumber = suratTugasData?.sumber_anggaran || '';
                                                        const kode = suratTugasData?.kode_anggaran || '';
                                                        if (!sumber && !kode) return '-';
                                                        if (!kode) return sumber;
                                                        if (!sumber) return kode;
                                                        return `${sumber} - ${kode}`;
                                                    })()}
                                                </td>
                                            </tr>
                                            {!isAllNotDeparted && (
                                                <tr>
                                                    <td className="w-48 px-4 py-2.5 font-semibold text-gray-600 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                                                        Ketua Tim (Pengesahan)
                                                    </td>
                                                    <td className="px-4 py-2.5 text-gray-900 dark:text-white font-medium">
                                                        {ketuaTimSelected
                                                            ? `${ketuaTimSelected.ketua_nama}${
                                                                  ketuaTimSelected.tim_nama
                                                                      ? ` (Ketua Tim ${ketuaTimSelected.tim_nama})`
                                                                      : ''
                                                              }`
                                                            : '-'}
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Status Keberangkatan Pelaksana Table */}
                            <div className="space-y-2">
                                <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                                    Status Keberangkatan Pelaksana
                                </h3>
                                <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                                    <table className="w-full text-sm">
                                        <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                                            <tr>
                                                <th className="w-12 px-4 py-2.5 text-left font-semibold">No</th>
                                                <th className="px-4 py-2.5 text-left font-semibold">Nama Pelaksana</th>
                                                <th className="w-24 px-4 py-2.5 text-left font-semibold">Tipe</th>
                                                <th className="w-36 px-4 py-2.5 text-center font-semibold">Status</th>
                                                <th className="px-4 py-2.5 text-left font-semibold">Alasan / Catatan</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                            {pelaksanaChecklist.map((item, index) => {
                                                const isHadir = Number(item.status_kehadiran) === 1;
                                                return (
                                                    <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                                        <td className="px-4 py-2.5 text-gray-500">{`${index + 1}.`}</td>
                                                        <td className="px-4 py-2.5 text-gray-900 dark:text-white font-medium">
                                                            {item.nama}
                                                        </td>
                                                        <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">{item.tipe}</td>
                                                        <td className="px-4 py-2.5 text-center">
                                                            <span
                                                                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                                                    isHadir
                                                                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                                                        : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                                                                }`}
                                                            >
                                                                {isHadir ? 'Berangkat' : 'Tidak Berangkat'}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">
                                                            {!isHadir ? item.alasan || '-' : '-'}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* If all not departed: Cancellation alert */}
                            {isAllNotDeparted ? (
                                <div className="p-5 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm flex items-start gap-3">
                                    <Info className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" size={22} />
                                    <div className="space-y-1">
                                        <p className="font-semibold text-base">Konfirmasi Pembatalan Perjalanan Dinas</p>
                                        <p className="text-amber-700 dark:text-amber-400">
                                            Seluruh pelaksana ditandai <strong>tidak berangkat</strong>. Penugasan ini akan dilaporkan sebagai dibatalkan/tidak dilaksanakan. Rincian uraian kegiatan, pejabat yang dikunjungi, foto dokumentasi, dan rincian biaya tidak diperlukan (realisasi anggaran Rp0).
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {/* Uraian Hasil Kegiatan */}
                                    <div className="space-y-2">
                                        <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                                            Uraian Hasil Kegiatan
                                        </h3>
                                        <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-4 bg-white dark:bg-gray-900">
                                            <RichTextContent content={formData.agenda} />
                                        </div>
                                    </div>

                                    {/* Daftar Pejabat */}
                                    <div className="space-y-2">
                                        <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                                            Daftar Pejabat yang Dikunjungi
                                        </h3>
                                        <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                                            {pejabatList.filter((v) => v && v.trim()).length === 0 ? (
                                                <div className="px-4 py-3 text-sm text-gray-500 italic">
                                                    Belum ada pejabat yang diisi.
                                                </div>
                                            ) : (
                                                <table className="w-full text-sm">
                                                    <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                                                        <tr>
                                                            <th className="w-12 px-4 py-2.5 text-left font-semibold">No</th>
                                                            <th className="px-4 py-2.5 text-left font-semibold">Nama Pejabat / Pihak</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                                        {pejabatList
                                                            .map((item) => (item || '').trim())
                                                            .filter(Boolean)
                                                            .map((item, index) => (
                                                                <tr key={`${item}-${index}`}>
                                                                    <td className="px-4 py-2.5 text-gray-500">{`${index + 1}.`}</td>
                                                                    <td className="px-4 py-2.5 text-gray-900 dark:text-white font-medium">
                                                                        {item}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                    </tbody>
                                                </table>
                                            )}
                                        </div>
                                    </div>

                                    {/* Dokumentasi Foto Gallery */}
                                    <div className="space-y-2">
                                        <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                                            Dokumentasi Foto
                                        </h3>
                                        {photos.filter((p) => p.preview || p.file).length === 0 ? (
                                            <div className="px-4 py-4 text-sm text-gray-500 border border-dashed border-gray-300 dark:border-gray-700 rounded-xl text-center italic">
                                                Belum ada dokumentasi foto yang diunggah.
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                {photos
                                                    .filter((p) => p.preview || p.file)
                                                    .map((item, index) => (
                                                        <div
                                                            key={index}
                                                            className="flex flex-col overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xs"
                                                        >
                                                            <div className="w-full bg-gray-100 dark:bg-gray-800 aspect-video overflow-hidden">
                                                                <img
                                                                    src={item.preview}
                                                                    alt={item.caption || `Dokumentasi ${index + 1}`}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            </div>
                                                            <div className="p-3 border-t border-gray-100 dark:border-gray-800 text-center">
                                                                <p className="text-sm text-gray-800 dark:text-gray-200 font-medium">
                                                                    {item.caption || '-'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* Tabel Rincian Biaya */}
                                    <div className="space-y-2">
                                        <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                                            Rincian Biaya Perjalanan Dinas
                                        </h3>
                                        <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                                            {biayaItems.length === 0 ? (
                                                <div className="px-4 py-4 text-sm text-gray-500 text-center italic">
                                                    Belum ada rincian biaya yang diisi.
                                                </div>
                                            ) : (
                                                <table className="w-full text-sm">
                                                    <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                                                        <tr>
                                                            <th className="w-12 px-4 py-2.5 text-left font-semibold">No</th>
                                                            <th className="px-4 py-2.5 text-left font-semibold">Pelaksana</th>
                                                            <th className="px-4 py-2.5 text-left font-semibold">Jenis Biaya</th>
                                                            <th className="px-4 py-2.5 text-right font-semibold">Biaya</th>
                                                            <th className="px-4 py-2.5 text-center font-semibold">Bukti</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                                        {biayaItems.map((item, index) => {
                                                            const hasFile =
                                                                (item.files && item.files.length > 0) ||
                                                                (item.existingFiles && item.existingFiles.length > 0);
                                                            return (
                                                                <tr key={item.id || index}>
                                                                    <td className="px-4 py-2.5 text-gray-500">{`${index + 1}.`}</td>
                                                                    <td className="px-4 py-2.5 text-gray-900 dark:text-white font-medium">
                                                                        {item.pelaksanaLabel}
                                                                    </td>
                                                                    <td className="px-4 py-2.5 text-gray-700 dark:text-gray-300">
                                                                        {item.jenis}
                                                                    </td>
                                                                    <td className="px-4 py-2.5 text-right text-gray-900 dark:text-white font-semibold">
                                                                        {formatCurrencyID(item.total, true)}
                                                                    </td>
                                                                    <td className="px-4 py-2.5 text-center">
                                                                        {hasFile ? (
                                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                                                                                <FileText size={12} /> PDF
                                                                            </span>
                                                                        ) : (
                                                                            <span className="text-xs text-gray-400 italic">-</span>
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                    <tfoot className="bg-gray-50 dark:bg-gray-800/80 border-t border-gray-200 dark:border-gray-700 font-semibold">
                                                        <tr>
                                                            <td colSpan={3} className="px-4 py-2.5 text-right text-gray-700 dark:text-gray-300">
                                                                Total Biaya:
                                                            </td>
                                                            <td className="px-4 py-2.5 text-right text-primary font-bold">
                                                                {formatCurrencyID(totalBiayaAll, true)}
                                                            </td>
                                                            <td />
                                                        </tr>
                                                    </tfoot>
                                                </table>
                                            )}
                                        </div>
                                    </div>
                                </>
                            )}

                            {/* Action Buttons Step 4 */}
                            {isAllNotDeparted ? (
                                <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 mt-8 pt-6 border-t border-gray-100 dark:border-gray-700">
                                    <Button
                                        variant="outline"
                                        onClick={() => handleStepBack(1)}
                                        disabled={savingDraft}
                                        leftIcon={<ArrowLeft size={16} />}
                                    >
                                        Kembali
                                    </Button>
                                    <Button
                                        onClick={() => handleSubmit('submit')}
                                        disabled={loading || savingDraft}
                                    >
                                        Simpan Pembatalan
                                    </Button>
                                </div>
                            ) : (
                                <>
                                    {/* Callout box panduan pengesahan */}
                                    <div className="mt-6 p-4 sm:p-5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-2.5">
                                        <div className="flex items-start gap-3">
                                            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                                                <FileText size={18} />
                                            </div>
                                            <div className="text-xs text-blue-900 dark:text-blue-200 space-y-1">
                                                <h4 className="font-bold text-sm text-blue-900 dark:text-blue-100">
                                                    Tahap Pengesahan & Tanda Tangan Laporan:
                                                </h4>
                                                <p>
                                                    1. Klik tombol <strong>"Generate & Unduh Laporan (PDF)"</strong> di bawah untuk mengunduh berkas laporan resmi.
                                                </p>
                                                <p>
                                                    2. Cetak dan bubuhkan tanda tangan fisik (basah) atau sematkan tanda tangan elektronik (e-TTD / TTE).
                                                </p>
                                                <p>
                                                    3. Klik tombol <strong>"Selanjutnya"</strong> untuk mengunggah berkas PDF bertanda tangan tersebut pada Langkah 5 (Submit).
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 mt-8 pt-6 border-t border-gray-100 dark:border-gray-700">
                                        <Button
                                            variant="outline"
                                            onClick={() => handleStepBack(3)}
                                            disabled={savingDraft}
                                            leftIcon={<ArrowLeft size={16} />}
                                        >
                                            Kembali
                                        </Button>
                                        <div className="flex flex-col sm:flex-row gap-3">
                                            <Button
                                                variant="outline"
                                                onClick={handlePreviewLaporanPdf}
                                                disabled={previewLoading || savingDraft}
                                                leftIcon={<Printer size={16} />}
                                            >
                                                Generate & Unduh Laporan (PDF)
                                            </Button>
                                            <Button
                                                onClick={async () => {
                                                    await saveDraft(true);
                                                    setStep(5);
                                                }}
                                                disabled={savingDraft}
                                                rightIcon={<ArrowRight size={16} />}
                                            >
                                                Selanjutnya
                                            </Button>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {/* Step 5: Unggah Laporan Bertanda Tangan & Submit Final */}
                    {step === 5 && !isAllNotDeparted && (
                        <div className="space-y-6 text-sm">
                            <div className="pb-2 border-b border-gray-100 dark:border-gray-800">
                                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                                    Unggah Laporan Bertanda Tangan & Submit
                                </h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                    Unggah dokumen Laporan Perjalanan Dinas yang telah ditandatangani (tanda tangan basah atau e-TTD) untuk verifikasi SPJ.
                                </p>
                            </div>

                            {/* Ringkasan Singkat Surat Tugas */}
                            <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                <div>
                                    <span className="text-gray-500 dark:text-gray-400">Surat Tugas: </span>
                                    <span className="font-mono font-bold text-gray-900 dark:text-white">{getSuratTugasNo()}</span>
                                </div>
                                <div>
                                    <span className="text-gray-500 dark:text-gray-400">Total Biaya Diajukan: </span>
                                    <span className="font-bold text-primary">{formatCurrencyID(totalBiayaAll, true)}</span>
                                </div>
                            </div>

                            {/* Upload Area for Signed PDF */}
                            <div className="space-y-3">
                                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                    Dokumen Laporan Bertanda Tangan (PDF) <span className="text-red-500">*</span>
                                </label>

                                <input
                                    type="file"
                                    id="file-laporan-signed-input"
                                    accept=".pdf"
                                    onChange={handleSignedPdfChange}
                                    className="hidden"
                                />

                                <label
                                    htmlFor="file-laporan-signed-input"
                                    className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-2xl hover:border-primary hover:bg-primary/5 dark:hover:bg-primary/10 transition-all cursor-pointer bg-gray-50/70 dark:bg-gray-800/50 group text-center"
                                >
                                    <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3 group-hover:scale-110 transition-transform shadow-xs">
                                        <Upload size={26} />
                                    </div>
                                    <span className="text-sm font-bold text-gray-800 dark:text-gray-200">
                                        Klik untuk memilih file PDF Laporan bertanda tangan
                                    </span>
                                    <span className="text-xs text-gray-400 mt-1">
                                        Format berkas .pdf • Ukuran maksimal 5 MB
                                    </span>
                                </label>

                                {/* File baru terpilih */}
                                {signedPdfFile && (
                                    <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-emerald-600 shrink-0">
                                                <FileText size={20} />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200 truncate">
                                                    {signedPdfFile.name}
                                                </p>
                                                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                                                    {(signedPdfFile.size / 1024).toFixed(1)} KB • Berkas baru siap diunggah
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setSignedPdfFile(null)}
                                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors shrink-0"
                                        >
                                            Hapus
                                        </button>
                                    </div>
                                )}

                                {/* File yang sudah tersimpan sebelumnya */}
                                {!signedPdfFile && existingSignedPdf && (
                                    <div className="p-4 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 shrink-0">
                                                <FileText size={20} />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-[11px] text-blue-500 dark:text-blue-400 font-semibold uppercase tracking-wider">
                                                    Berkas Laporan Tersimpan
                                                </p>
                                                <p className="text-sm font-semibold text-blue-900 dark:text-blue-200 truncate">
                                                    {existingSignedPdf.file_name}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <button
                                                type="button"
                                                onClick={handleViewSignedPdf}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-white dark:bg-gray-800 hover:bg-blue-50 dark:hover:bg-gray-700 border border-blue-200 dark:border-blue-700 transition-colors shadow-xs"
                                                title="Buka dokumen PDF laporan yang tersimpan"
                                            >
                                                <ExternalLink size={13} />
                                                Lihat Berkas
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Panduan Catatan */}
                            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
                                <Info size={16} className="shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                    <p className="font-semibold text-amber-900 dark:text-amber-200">
                                        Penting Sebelum Melakukan Submit:
                                    </p>
                                    <p>
                                        Pastikan file PDF yang Anda unggah sudah ditandatangani oleh pelaksana dan disahkan oleh Ketua Tim / pejabat terkait. Anda tetap dapat menyimpan sebagai draft jika tanda tangan masih dalam proses.
                                    </p>
                                </div>
                            </div>

                            {/* Action Buttons Step 5 */}
                            <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 mt-8 pt-6 border-t border-gray-100 dark:border-gray-700">
                                <Button
                                    variant="outline"
                                    onClick={() => handleStepBack(4)}
                                    disabled={savingDraft}
                                    leftIcon={<ArrowLeft size={16} />}
                                >
                                    Kembali ke Review
                                </Button>
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <Button
                                        variant="outline"
                                        onClick={() => saveDraft(false)}
                                        disabled={savingDraft}
                                        leftIcon={<Save size={16} />}
                                    >
                                        Simpan Draft
                                    </Button>
                                    <Button
                                        onClick={() => handleSubmit('submit')}
                                        disabled={loading || savingDraft}
                                        leftIcon={<Send size={16} />}
                                    >
                                        {rejectInfo ? 'Submit Perbaikan' : 'Submit Laporan'}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                </Card>
            </main>

            {/* Modal Tambah/Edit Rincian Biaya */}
            <Modal
                isOpen={isBiayaModalOpen}
                onClose={() => {
                    setIsBiayaModalOpen(false);
                    setEditingBiayaIndex(null);
                }}
                title={editingBiayaIndex !== null ? 'Edit Rincian Biaya' : 'Tambah Rincian Biaya'}
                className="max-w-xl"
            >
                <div className="space-y-4 text-sm">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            Pelaksana <span className="text-red-500">*</span>
                        </label>
                        <Select
                            value={selectedPelaksanaId}
                            onChange={(e) => setSelectedPelaksanaId(e.target.value)}
                        >
                            <option value="">Pilih Pelaksana yang Berangkat</option>
                            {attendingPelaksanaOptions.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.label}
                                </option>
                            ))}
                        </Select>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            Jenis Biaya <span className="text-red-500">*</span>
                        </label>
                        <Select
                            value={biayaForm.jenis}
                            onChange={(e) => {
                                setBiayaForm({ ...biayaForm, jenis: e.target.value });
                                setSelectedBiayaType(e.target.value);
                            }}
                        >
                            <option value="">Pilih Jenis Biaya</option>
                            {BIAYA_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                    {opt}
                                </option>
                            ))}
                        </Select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                Jumlah (Volume/Frekuensi)
                            </label>
                            <Input
                                type="number"
                                value={biayaForm.jumlah}
                                onChange={(e) => handleBiayaJumlahSatuanChange('jumlah', e.target.value)}
                                placeholder="Misal: 1"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                Satuan (Rp)
                            </label>
                            <Input
                                type="number"
                                value={biayaForm.satuan}
                                onChange={(e) => handleBiayaJumlahSatuanChange('satuan', e.target.value)}
                                placeholder="Misal: 150000"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            Total Biaya (Rp) <span className="text-red-500">*</span>
                        </label>
                        <Input
                            type="number"
                            value={biayaForm.total}
                            onChange={(e) => setBiayaForm({ ...biayaForm, total: e.target.value })}
                            placeholder="Total Biaya"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            Keterangan {biayaForm.jenis === 'Penginapan 30%' && <span className="text-red-500">*</span>}
                        </label>
                        <Input
                            type="text"
                            value={biayaForm.keterangan}
                            onChange={(e) =>
                                setBiayaForm({ ...biayaForm, keterangan: e.target.value })
                            }
                            placeholder={
                                biayaForm.jenis === 'Penginapan 30%'
                                    ? 'Masukkan alasan (misal: Menginap di rumah saudara)'
                                    : biayaForm.jenis === 'Transport/Taksi Bandara'
                                    ? 'Contoh: Rumah - Terminal Kemiling'
                                    : 'Keterangan tambahan (opsional)'
                            }
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                            Bukti Dukung (PDF, maks. 1MB)
                        </label>
                        <input
                            type="file"
                            id="modal-bukti-pdf-input"
                            accept=".pdf"
                            onChange={handleBiayaFileChange}
                            className="hidden"
                        />
                        <label
                            htmlFor="modal-bukti-pdf-input"
                            className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl hover:border-primary hover:bg-primary/5 dark:hover:bg-primary/10 transition-all cursor-pointer bg-gray-50/70 dark:bg-gray-800/50 group"
                        >
                            <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                                <Upload size={18} />
                            </div>
                            <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                                Klik untuk memilih file PDF
                            </span>
                            <span className="text-[11px] text-gray-400 mt-0.5">
                                Format PDF, maksimal 1 MB
                            </span>
                        </label>

                        {biayaForm.files?.length > 0 && (
                            <div className="mt-2.5 p-2.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg flex items-center justify-between">
                                <div className="flex items-center gap-2 min-w-0">
                                    <FileText size={16} className="text-emerald-600 shrink-0" />
                                    <span className="text-xs font-medium text-emerald-800 dark:text-emerald-300 truncate">
                                        {biayaForm.files[0].name}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setBiayaForm({ ...biayaForm, files: [] })}
                                    className="text-xs text-rose-500 hover:text-rose-700 font-semibold shrink-0 ml-2"
                                >
                                    Hapus
                                </button>
                            </div>
                        )}
                        {(!biayaForm.files || biayaForm.files.length === 0) &&
                            biayaForm.existingFiles?.length > 0 && (
                                <div className="mt-2.5 p-2.5 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg flex items-center gap-2 text-xs text-blue-700 dark:text-blue-300">
                                    <FileText size={16} className="shrink-0" />
                                    <span>Sudah ada {biayaForm.existingFiles.length} file bukti tersimpan. Klik di atas jika ingin mengganti.</span>
                                </div>
                            )}
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                        <Button
                            variant="outline"
                            onClick={() => {
                                setIsBiayaModalOpen(false);
                                setEditingBiayaIndex(null);
                            }}
                        >
                            Batal
                        </Button>
                        <Button onClick={handleSubmitBiaya}>
                            {editingBiayaIndex !== null ? 'Perbarui' : 'Tambahkan'}
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default LaporanPublic;
