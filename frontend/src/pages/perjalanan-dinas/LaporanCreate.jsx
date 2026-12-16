import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, Upload, X, Plus, Trash2, Info, Check, Printer, FileText, Edit, Copy, RotateCcw } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import PageLoading from '../../components/ui/PageLoading';
import RichTextEditor, { RichTextContent } from '../../components/ui/RichTextEditor';
import Modal from '../../components/ui/Modal';
import PdfIcon from '../../components/ui/PdfIcon';
import { showAlert } from '../../lib/sweetalert';
import { formatDateRange, formatCurrencyID } from '../../lib/dateUtils';
import {
    createLaporan,
    updateLaporan,
    getEligibleSuratTugasForLaporan,
    getSuratTugasDetail,
    getLaporanDetail,
    generateLaporanPdf,
    generateSuratPernyataanTidakMenginapHotel,
    generateSuratPernyataanTidakMenggunakanKendaraanDinas,
    updatePelaksanaStatus
} from '../../services/perjalananDinasService';
import { useAuth } from '../../contexts/AuthContext';
import { formatErrorMessage } from '../../utils/errorHandler';
import { useSatkerLookup } from '../../hooks/useMasterLookups';
import { checkRole } from '../../utils/roleHelper';
import { ADMIN_ROLES } from '../../constants/roles';

const DEFAULT_AGENDA_PLAIN_TEXT = `Agenda
Hari 1
- ...

Hari 2
- ...

Hari 3
- ...

Permasalahan yang Ditemui
1. ...

Solusi Pemecahan Masalah
1. ...

Pekerjaan yang Telah Diselesaikan
1. ...

Dukungan dari Provinsi
1. ...`;

const DEFAULT_AGENDA_TEMPLATE = JSON.stringify([
    { "type": "paragraph", "children": [{ "text": "Agenda", "bold": true, "fontSize": "14px" }] },
    { "type": "paragraph", "children": [{ "text": "Hari 1", "fontSize": "14px" }] },
    { "type": "bulleted-list", "children": [{ "type": "list-item", "children": [{ "text": "...", "fontSize": "14px" }] }] },
    { "type": "paragraph", "children": [{ "text": "", "fontSize": "14px" }] },
    { "type": "paragraph", "children": [{ "text": "Hari 2", "fontSize": "14px"}] },
    { "type": "bulleted-list", "children": [{ "type": "list-item", "children": [{ "text": "...", "fontSize": "14px" }] }] },
    { "type": "paragraph", "children": [{ "text": "", "fontSize": "14px" }] },
    { "type": "paragraph", "children": [{ "text": "Hari 3", "fontSize": "14px" }] },
    { "type": "bulleted-list", "children": [{ "type": "list-item", "children": [{ "text": "...", "fontSize": "14px" }] }] },
    { "type": "paragraph", "children": [{ "text": "", "fontSize": "14px" }] },
    { "type": "paragraph", "children": [{ "text": "Permasalahan yang Ditemui", "bold": true, "fontSize": "14px" }] },
    { "type": "numbered-list", "children": [{ "type": "list-item", "children": [{ "text": "...", "fontSize": "14px" }] }] },
    { "type": "paragraph", "children": [{ "text": "", "fontSize": "14px" }] },
    { "type": "paragraph", "children": [{ "text": "Solusi Pemecahan Masalah", "bold": true, "fontSize": "14px" }] },
    { "type": "numbered-list", "children": [{ "type": "list-item", "children": [{ "text": "...", "fontSize": "14px" }] }] },
    { "type": "paragraph", "children": [{ "text": "", "fontSize": "14px" }] },
    { "type": "paragraph", "children": [{ "text": "Pekerjaan yang Telah Diselesaikan", "bold": true, "fontSize": "14px" }] },
    { "type": "numbered-list", "children": [{ "type": "list-item", "children": [{ "text": "...", "fontSize": "14px" }] }] },
    { "type": "paragraph", "children": [{ "text": "", "fontSize": "14px" }] },
    { "type": "paragraph", "children": [{ "text": "Dukungan dari Provinsi", "bold": true, "fontSize": "14px" }] },
    { "type": "numbered-list", "children": [{ "type": "list-item", "children": [{ "text": "...", "fontSize": "14px" }] }] }
]);

/**
 * Form pembuatan dan pengeditan Laporan Perjalanan Dinas (multi-step).
 */
const LaporanCreate = ({ mode = 'create', laporanId, laporanSlug, initialData, onBack }) => {
    const navigate = useNavigate();
    const params = useParams();
    const { user } = useAuth();
    const isAdmin = checkRole(user, ADMIN_ROLES);
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(1);
    const [selectedSatkerKode, setSelectedSatkerKode] = useState('');
    const [agendaEditorKey, setAgendaEditorKey] = useState(0);
    const { data: satuanKerjaOptions } = useSatkerLookup({ enabled: isAdmin, sortByKode: true });

    const [formData, setFormData] = useState({
        surat_tugas_id:
            initialData?.surat_tugas_id ||
            initialData?.surat_tugas?.id ||
            initialData?.suratTugas?.id ||
            '',
        pembuat_laporan_nip_baru: initialData?.pembuat_laporan_nip_baru || '',
        ketua_tim_nip_baru: initialData?.ketua_tim_nip_baru || '',
        agenda: initialData?.agenda || DEFAULT_AGENDA_TEMPLATE,
        status_laporan: initialData?.status_laporan || initialData?.status || 'draft'
    });

    const [selectedST, setSelectedST] = useState(null);
    const [pejabatList, setPejabatList] = useState(['']);
    const [photos, setPhotos] = useState([{ id: null, file: null, caption: '', preview: '' }]);
    const [deletedPhotoIds, setDeletedPhotoIds] = useState([]);

    const [suratTugasOptions, setSuratTugasOptions] = useState([]);
    const [ketuaTimOptions, setKetuaTimOptions] = useState([]);
    const [pelaksanaOptions, setPelaksanaOptions] = useState([]);
    const [selectedPelaksanaId, setSelectedPelaksanaId] = useState('');
    const [selectedBiayaType, setSelectedBiayaType] = useState('');
    const [biayaItems, setBiayaItems] = useState([]);
    const [isBiayaModalOpen, setIsBiayaModalOpen] = useState(false);
    const [editingBiayaIndex, setEditingBiayaIndex] = useState(null);
    const [biayaForm, setBiayaForm] = useState({
        jenis: '',
        jumlah: '',
        satuan: '',
        total: '',
        keterangan: '',
        files: []
    });
    const [generatingSuratPernyataan, setGeneratingSuratPernyataan] = useState(false);
    const [savedSlug, setSavedSlug] = useState(laporanSlug || null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [pelaksanaChecklist, setPelaksanaChecklist] = useState([]);
    const [savingDraft, setSavingDraft] = useState(false);

    const isAllNotDeparted = pelaksanaChecklist.length > 0 && pelaksanaChecklist.every(p => Number(p.status_kehadiran) === 0);

    /**
     * Merender konten rich text menjadi elemen React yang terformat.
     */
    const renderRichSummary = (value) => <RichTextContent content={value} />;

    /**
     * Menghasilkan label periode dan lama hari perjalanan dari surat tugas terpilih.
     */
    const getLamaHariLabel = () => {
        if (!selectedST || !selectedST.tgl_berangkat) return '-';
        const start = new Date(selectedST.tgl_berangkat);
        const end = selectedST.tgl_pulang ? new Date(selectedST.tgl_pulang) : start;
        const startTime = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
        const endTime = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
        const diffDays = Math.floor((endTime - startTime) / (1000 * 60 * 60 * 24)) + 1;
        if (!Number.isFinite(diffDays) || diffDays <= 0) return '-';
        return `${formatDateRange(selectedST.tgl_berangkat, selectedST.tgl_pulang)} (${diffDays} hari)`;
    };

    /**
     * Mengambil nomor surat tugas.
     */
    const getSuratTugasNo = (item) => {
        if (!item) return '-';
        return item.nomor_surat || item.no_surat || '-';
    };

    useEffect(() => {
        const fetchOptions = async () => {
            try {
                const paramsQuery = { per_page: 100 };
                if (isAdmin && selectedSatkerKode) {
                    paramsQuery.satuan_kerja_kode = selectedSatkerKode;
                }
                const stRes = await getEligibleSuratTugasForLaporan(paramsQuery);

                const dataPayload = stRes?.data;

                const stData = Array.isArray(dataPayload?.data)
                    ? dataPayload.data
                    : Array.isArray(dataPayload)
                    ? dataPayload
                    : Array.isArray(stRes)
                    ? stRes
                    : [];

                const ketuaList = Array.isArray(stRes?.ketua_tim)
                    ? stRes.ketua_tim
                    : Array.isArray(dataPayload?.ketua_tim)
                    ? dataPayload.ketua_tim
                    : [];

                setSuratTugasOptions(prev => {
                    if (mode === 'create' && isAdmin) {
                        return stData;
                    }
                    const existing = Array.isArray(prev) ? prev : [];
                    const stDataIds = new Set(stData.map(item => item.id));
                    return [
                        ...existing.filter(e => !stDataIds.has(e.id)),
                        ...stData
                    ];
                });

                setKetuaTimOptions(ketuaList);
            } catch (error) {
                console.error('Failed to fetch options:', error);
                if (error?.response?.status === 403) {
                    setSuratTugasOptions([]);
                    setKetuaTimOptions([]);
                }
            }
        };

        fetchOptions();
    }, [isAdmin, mode, selectedSatkerKode]);

    useEffect(() => {
        const loadInitial = async () => {
            const effectiveId = laporanId || laporanSlug || params.id || params.slug;
            if (mode !== 'edit' || !effectiveId) return;
            try {
                let data = initialData || null;
                if (!data) {
                    data = await getLaporanDetail(effectiveId);
                }

                const suratTugasDataRaw = data.surat_tugas || data.suratTugas || null;

                let suratTugasData = suratTugasDataRaw
                    ? {
                        ...suratTugasDataRaw,
                        no_surat: suratTugasDataRaw.nomor_surat || suratTugasDataRaw.no_surat || '-',
                        sumber_anggaran:
                            suratTugasDataRaw.sumber_anggaran || data.sumber_anggaran || ''
                    }
                    : null;

                if (suratTugasData) {
                    const pelaksanasFromData =
                        (Array.isArray(data.pelaksanas) && data.pelaksanas.length > 0 && data.pelaksanas) ||
                        (Array.isArray(data.pelaksana) && data.pelaksana.length > 0 && data.pelaksana) ||
                        null;

                    if (pelaksanasFromData) {
                        suratTugasData = {
                            ...suratTugasData,
                            pelaksanas: pelaksanasFromData
                        };
                    }
                }

                if (suratTugasData && !suratTugasData.no_surat && suratTugasData.nomor_surat) {
                    suratTugasData.no_surat = suratTugasData.nomor_surat;
                }

                // Auto-set ketua tim if not set but available in pelaksanas
                let autoKetuaTimId = data.ketua_tim_nip_baru;
                if (!autoKetuaTimId && suratTugasData && Array.isArray(suratTugasData.pelaksanas)) {
                    const ketua = suratTugasData.pelaksanas.find(p => p.is_ketua_tim);
                    if (ketua) {
                        autoKetuaTimId = String(
                            ketua.nip_nik ??
                                ketua.pegawai_nip_baru ??
                                ketua.pegawai?.nip_baru ??
                                ketua.id ??
                                ''
                        );
                    }
                }

                setFormData(prev => {
                    const suratTugasId =
                        data.surat_tugas_id ||
                        (suratTugasData && (suratTugasData.id || suratTugasData.surat_tugas_id)) ||
                        prev.surat_tugas_id;

                    return {
                        ...prev,
                        surat_tugas_id: suratTugasId,
                        pembuat_laporan_nip_baru: data.pembuat_laporan_nip_baru || prev.pembuat_laporan_nip_baru,
                        ketua_tim_nip_baru: autoKetuaTimId || prev.ketua_tim_nip_baru,
                        agenda: data.agenda || DEFAULT_AGENDA_TEMPLATE,
                        status_laporan: data.status_laporan || data.status || 'draft'
                    };
                });

                if (suratTugasData) {
                    setSelectedST(suratTugasData);

                    setSuratTugasOptions(prev => {
                        const base = Array.isArray(prev) ? prev : [];
                        const existsIndex = base.findIndex(opt => opt.id == suratTugasData.id);

                        if (existsIndex >= 0) {
                            const newList = [...base];
                            newList[existsIndex] = { ...newList[existsIndex], ...suratTugasData };
                            return newList;
                        }
                        return [suratTugasData, ...base];
                    });

                    let pelaksanaRaw = [];

                    if (Array.isArray(data.pelaksanas) && data.pelaksanas.length > 0) {
                        pelaksanaRaw = data.pelaksanas;
                    } else if (Array.isArray(data.pelaksana) && data.pelaksana.length > 0) {
                        pelaksanaRaw = data.pelaksana;
                    } else if (Array.isArray(suratTugasData.pelaksanas) && suratTugasData.pelaksanas.length > 0) {
                        pelaksanaRaw = suratTugasData.pelaksanas;
                    } else if (Array.isArray(suratTugasData.pelaksana) && suratTugasData.pelaksana.length > 0) {
                        pelaksanaRaw = suratTugasData.pelaksana;
                    }

                    if (pelaksanaRaw.length > 0) {
                        const mappedPelaksana = pelaksanaRaw.map(p => {
                            // Support structure: { id, tipe, is_ketua_tim, nama }
                            if (p.nama && p.tipe && !p.pegawai && !p.mitra) {
                                return {
                                    id: String(p.id),
                                    label: p.nama,
                                    refId: p.id
                                };
                            }

                            const isPegawai = p.tipe_pelaksana === 'Organik' || !!p.pegawai;
                            const sumber = isPegawai ? (p.pegawai || {}) : (p.mitra || {});
                            const directName = p.nama || p.nama_gelar || p.name || '';
                            const relatedName = sumber.nama || sumber.nama_gelar || '';
                            const name = directName || relatedName || 'Unknown';
                            const primaryId = p.id != null ? p.id : (p.nip_nik || name);
                            const key = String(primaryId);
                            return {
                                id: key,
                                label: name,
                                refId: p.id || p.nip_nik || null
                            };
                        });

                        setPelaksanaOptions(mappedPelaksana);
                        setSelectedPelaksanaId(mappedPelaksana[0]?.id || '');

                        const checklist = pelaksanaRaw.map(p => {
                            const isPegawai = p.tipe_pelaksana === 'Organik' || !!p.pegawai;
                            const sumber = isPegawai ? (p.pegawai || {}) : (p.mitra || {});
                            const directName = p.nama || p.nama_gelar || p.name || '';
                            const relatedName = sumber.nama || sumber.nama_gelar || '';
                            const name = directName || relatedName || 'Unknown';
                            const tipe = p.tipe_pelaksana || (p.pegawai ? 'Organik' : p.mitra ? 'Mitra' : '-');
                            const alasan = p.alasan_tidak_berangkat || p.keterangan?.alasan_tidak_berangkat || p.keterangan?.alasan || (typeof p.keterangan === 'string' ? p.keterangan : '');
                            return {
                                id: p.id,
                                nama: name,
                                tipe,
                                is_ketua_tim: !!p.is_ketua_tim,
                                status_kehadiran: p.status_kehadiran !== undefined && p.status_kehadiran !== null ? (p.status_kehadiran ? 1 : 0) : 0,
                                alasan: alasan || '',
                            };
                        });
                        setPelaksanaChecklist(checklist);
                    }
                }

                const pejabatRaw = data.daftar_pejabat || data.pejabat_list || data.pejabat;
                if (Array.isArray(pejabatRaw)) {
                    const mappedPejabat = pejabatRaw
                        .map(item => {
                            if (typeof item === 'string') return item;
                            if (item && typeof item === 'object') {
                                return (
                                    item.nama_gelar ||
                                    item.nama ||
                                    item.nama_pejabat ||
                                    item.label ||
                                    ''
                                );
                            }
                            return '';
                        })
                        .filter(Boolean);
                    setPejabatList(mappedPejabat.length > 0 ? mappedPejabat : ['']);
                } else if (typeof pejabatRaw === 'string') {
                    try {
                        const parsed = JSON.parse(pejabatRaw);
                        if (Array.isArray(parsed) && parsed.length > 0) {
                            const mapped = parsed.map(item => {
                                if (typeof item === 'string') return item.trim();
                                if (item && typeof item === 'object') {
                                    return (item.nama_gelar || item.nama || item.nama_pejabat || item.label || '').trim();
                                }
                                return String(item || '').trim();
                            }).filter(Boolean);
                            setPejabatList(mapped.length > 0 ? mapped : ['']);
                        }
                    } catch {
                        const parts = pejabatRaw
                            .split(/\r?\n/)
                            .map(p => p.trim())
                            .filter(Boolean);
                        setPejabatList(parts.length > 0 ? parts : ['']);
                    }
                }

                const photosRaw = data.fotos || data.photos || [];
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

                const rincianRaw =
                    data.rincian_biaya || data.rincianBiaya || data.biaya || data.rincian_biayas || [];
                let rincianList = [];
                if (Array.isArray(rincianRaw)) {
                    rincianList = rincianRaw;
                } else if (typeof rincianRaw === 'string') {
                    try {
                        const parsed = JSON.parse(rincianRaw);
                        if (Array.isArray(parsed)) {
                            rincianList = parsed;
                        }
                    } catch {
                        rincianList = [];
                    }
                }
                if (rincianList.length > 0) {
                    const regulerRincianList = rincianList.filter(item =>
                        (item.created_category || item.createdCategory || '')
                            .toString()
                            .toLowerCase() === 'reguler'
                    );

                    const pelaksanasFromST =
                        (suratTugasData && Array.isArray(suratTugasData.pelaksanas) && suratTugasData.pelaksanas) ||
                        (suratTugasData && Array.isArray(suratTugasData.pelaksana) && suratTugasData.pelaksana) ||
                        [];

                    const getPelaksanaLabel = (pelaksanaId) => {
                        if (!pelaksanaId || !Array.isArray(pelaksanasFromST)) return '';
                        const found = pelaksanasFromST.find(p => String(p.id) === String(pelaksanaId));
                        if (!found) return '';
                        const isPegawai = found.tipe_pelaksana === 'Organik' || !!found.pegawai;
                        const sumber = isPegawai ? (found.pegawai || {}) : (found.mitra || {});
                        return (
                            sumber.nama_gelar ||
                            sumber.nama ||
                            ''
                        );
                    };

                    setBiayaItems(
                        regulerRincianList.map((item, index) => {
                            let jenis = item.jenis_biaya || item.jenis || '-';

                            const pelaksanaId = item.pelaksana_id || item.pelaksanaId || '';
                            let pelaksanaLabel =
                                item.pelaksanaLabel ||
                                item.pelaksana_nama ||
                                getPelaksanaLabel(pelaksanaId) ||
                                '';

                            if ((!pelaksanaLabel || pelaksanaLabel === '') && item.pelaksana && typeof item.pelaksana === 'object') {
                                const isPegawai = item.pelaksana.tipe_pelaksana === 'Organik' || !!item.pelaksana.pegawai;
                                const sumber = isPegawai ? (item.pelaksana.pegawai || {}) : (item.pelaksana.mitra || {});
                                pelaksanaLabel =
                                    sumber.nama_gelar ||
                                    sumber.nama ||
                                    pelaksanaLabel ||
                                    '';
                            }

                            const totalRaw = item.biaya || item.total || item.total_biaya || 0;
                            const jumlahRaw =
                                item.jumlah ??
                                item.quantity ??
                                item.jumlah_hari ??
                                item.jumlah_kali ??
                                item.jumlah_hari_kali ??
                                null;
                            const satuanRaw =
                                item.satuan ??
                                item.unit ??
                                item.unit_amount ??
                                item.jumlah_satuan ??
                                null;

                            let existingFiles = [];
                            const buktiRaw =
                                item.bukti_file ??
                                item.buktiFiles ??
                                item.bukti_files ??
                                item.bukti ??
                                item.files ??
                                null;
                            if (buktiRaw) {
                                if (typeof buktiRaw === 'string') {
                                    try {
                                        const parsed = JSON.parse(buktiRaw);
                                        if (Array.isArray(parsed)) {
                                            existingFiles = parsed;
                                        }
                                    } catch {
                                        existingFiles = [];
                                    }
                                } else if (Array.isArray(buktiRaw)) {
                                    existingFiles = buktiRaw;
                                }
                            }

                            return {
                                id: item.id || index + 1,
                                pelaksanaId: pelaksanaId ? String(pelaksanaId) : '',
                                pelaksanaLabel: pelaksanaLabel || '',
                                jenis,
                                jumlah: jumlahRaw != null ? String(jumlahRaw) : '',
                                satuan: satuanRaw != null ? String(satuanRaw) : '',
                                total: Number(totalRaw || 0),
                                keterangan: item.keterangan ?? '',
                                files: [],
                                existingFiles
                            };
                        })
                    );
                }
            } catch (e) {
                console.error('Failed to load laporan for edit:', e);
            }
        };

        loadInitial();
    }, [mode, laporanId, laporanSlug, initialData, params.id, params.slug]);

    useEffect(() => {
        const nip = user?.nip_baru || user?.pegawai?.nip_baru;
        if (nip && !formData.pembuat_laporan_nip_baru) {
            setFormData(prev => ({
                ...prev,
                pembuat_laporan_nip_baru: nip
            }));
        }
    }, [user, formData.pembuat_laporan_nip_baru]);

    const filteredSTOptions = Array.isArray(suratTugasOptions) ? suratTugasOptions : [];

    const allKetuaOptions = Array.isArray(ketuaTimOptions)
        ? ketuaTimOptions
            .map(item => {
                const ketuaPegawaiId =
                    item?.ketua_nip_baru ??
                    item?.ketua_tim_nip_baru ??
                    item?.pegawai_id ??
                    item?.ketua_id ??
                    item?.pegawai_nip_baru ??
                    '';

                return {
                    id: ketuaPegawaiId ? String(ketuaPegawaiId) : '',
                    nama:
                        item?.ketua_nama ||
                        item?.nama_ketua ||
                        item?.ketua ||
                        '-',
                    timNama: item?.tim_nama || item?.nama_tim || item?.tim?.nama || '',
                    timId: item?.tim_id || item?.tim?.id || item?.id || '',
                    satuanKerjaKode: item?.satuan_kerja_kode || '',
                    kode:
                        item?.tim_kode ||
                        item?.kode_tim ||
                        item?.tim?.kode ||
                        item?.tim?.kode_tim ||
                        item?.tim?.tim_kode ||
                        item?.kodeTim ||
                        item?.timKode ||
                        item?.kode_tim_kerja ||
                        item?.tim_kode_kerja ||
                        item?.kodeTimKerja ||
                        item?.kode ||
                        ''
                };
            })
            .filter(item => item && item.id)
            .sort((a, b) => {
                const ka = (a.kode ?? '').toString().trim();
                const kb = (b.kode ?? '').toString().trim();
                if (!ka && !kb) return 0;
                if (!ka) return 1;
                if (!kb) return -1;
                return ka.localeCompare(kb, 'id', { numeric: true, sensitivity: 'base' });
            })
        : [];

    const activeSatkerForKetua =
        selectedST?.satuan_kerja_kode ||
        selectedST?.satuan_kerja?.kode ||
        selectedSatkerKode ||
        '';
    const satkerFilteredKetua = activeSatkerForKetua
        ? allKetuaOptions.filter(
            (opt) => !opt.satuanKerjaKode || String(opt.satuanKerjaKode) === String(activeSatkerForKetua)
          )
        : allKetuaOptions;
    const ketuaOptions = satkerFilteredKetua.length > 0 ? satkerFilteredKetua : allKetuaOptions;

    const handleSatkerFilterChange = (e) => {
        const nextKode = e.target.value;
        setSelectedSatkerKode(nextKode);
        setSelectedST(null);
        setPelaksanaOptions([]);
        setPelaksanaChecklist([]);
        setFormData((prev) => ({
            ...prev,
            surat_tugas_id: '',
            ketua_tim_nip_baru: ''
        }));
    };

    const handleCopyAgendaTemplate = async () => {
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(DEFAULT_AGENDA_PLAIN_TEXT);
                showAlert.success('Template uraian kegiatan berhasil disalin ke clipboard. Anda bisa langsung menempelkannya (Ctrl+V).');
                return;
            }
            showAlert.warning('Browser tidak mendukung penyalinan otomatis. Gunakan tombol "Terapkan Template".');
        } catch {
            showAlert.warning('Gagal menyalin ke clipboard. Gunakan tombol "Terapkan Template" untuk mengisi otomatis.');
        }
    };

    const handleApplyAgendaTemplate = async () => {
        const isAlreadyDefault = formData.agenda === DEFAULT_AGENDA_TEMPLATE;
        if (!isAlreadyDefault && formData.agenda && formData.agenda.trim() !== '') {
            const result = await showAlert.confirm({
                title: 'Terapkan Template Bawaan?',
                description: 'Isi Uraian Hasil Kegiatan saat ini akan diganti dengan template bawaan. Lanjutkan?',
                confirmButtonText: 'Ya, Terapkan',
                cancelButtonText: 'Batal'
            });
            if (!result.isConfirmed) return;
        }
        setFormData((prev) => ({ ...prev, agenda: DEFAULT_AGENDA_TEMPLATE }));
        setAgendaEditorKey((k) => k + 1);
        showAlert.success('Template bawaan Uraian Hasil Kegiatan berhasil diterapkan.');
    };

    const handleSTChange = async (e) => {
        const id = e.target.value;
        const st = suratTugasOptions.find(s => s.id == id);
        setSelectedST(st || null);

        setFormData(prev => ({
            ...prev,
            surat_tugas_id: id,
            ketua_tim_nip_baru: ''
        }));

        if (!id) {
            setPelaksanaOptions([]);
            setSelectedPelaksanaId('');
            setBiayaItems([]);
            setPelaksanaChecklist([]);
            return;
        }

        try {
            const detailRes = await getSuratTugasDetail(id);
            const data = detailRes.data || detailRes;

            let pelaksanaRaw = [];
            if (Array.isArray(data.pelaksanas) && data.pelaksanas.length > 0) {
                pelaksanaRaw = data.pelaksanas;
            } else if (Array.isArray(data.pelaksana) && data.pelaksana.length > 0) {
                pelaksanaRaw = data.pelaksana;
            }

            let autoKetuaTimId = '';

            const mappedPelaksana = pelaksanaRaw.map(p => {
                if (p.is_ketua_tim) {
                    autoKetuaTimId = String(
                        p.nip_nik ??
                            p.pegawai_nip_baru ??
                            p.pegawai?.nip_baru ??
                            p.id ??
                            ''
                    );
                }

                // Support structure: { id, tipe, is_ketua_tim, nama }
                if (p.nama && p.tipe && !p.pegawai && !p.mitra) {
                    return {
                        id: String(p.id),
                        label: p.nama,
                        refId: p.id
                    };
                }

                const isPegawai = p.tipe_pelaksana === 'Organik' || !!p.pegawai;
                const sumber = isPegawai ? (p.pegawai || {}) : (p.mitra || {});
                const name = sumber.nama || sumber.nama_gelar || p.name || 'Unknown';
                const primaryId = p.id != null ? p.id : (p.nip_nik || name);
                const key = String(primaryId);
                return {
                    id: key,
                    label: name,
                    refId: p.id || p.nip_nik || null
                };
            });

            if (autoKetuaTimId) {
                setFormData(prev => ({ ...prev, ketua_tim_nip_baru: autoKetuaTimId }));
            }

            setPelaksanaOptions(mappedPelaksana);
            setSelectedPelaksanaId(mappedPelaksana[0]?.id || '');
            setBiayaItems([]);

            const checklist = pelaksanaRaw.map(p => {
                const isPegawai = p.tipe_pelaksana === 'Organik' || !!p.pegawai;
                const sumber = isPegawai ? (p.pegawai || {}) : (p.mitra || {});
                const directName = p.nama || p.nama_gelar || p.name || '';
                const relatedName = sumber.nama || sumber.nama_gelar || '';
                const name = directName || relatedName || 'Unknown';
                const tipe = p.tipe_pelaksana || (p.pegawai ? 'Organik' : p.mitra ? 'Mitra' : '-');
                const alasan = p.alasan_tidak_berangkat || p.keterangan?.alasan_tidak_berangkat || p.keterangan?.alasan || (typeof p.keterangan === 'string' ? p.keterangan : '');
                return {
                    id: p.id,
                    nama: name,
                    tipe,
                    is_ketua_tim: !!p.is_ketua_tim,
                    status_kehadiran: p.status_kehadiran !== undefined && p.status_kehadiran !== null ? (p.status_kehadiran ? 1 : 0) : 0,
                    alasan: alasan || '',
                };
            });
            setPelaksanaChecklist(checklist);
        } catch (error) {
            console.error('Failed to fetch pelaksana for surat tugas:', error);
            setPelaksanaOptions([]);
            setSelectedPelaksanaId('');
            setBiayaItems([]);
        }
    };

    const handlePejabatChange = (index, value) => {
        const list = [...pejabatList];
        list[index] = value;
        setPejabatList(list);
    };

    const addPejabat = () => {
        setPejabatList(prev => [...prev, '']);
    };

    const removePejabat = (index) => {
        if (pejabatList.length === 1) {
            setPejabatList(['']);
            return;
        }
        setPejabatList(prev => prev.filter((_, i) => i !== index));
    };

    const handleSelectPelaksana = (e) => {
        const id = e.target.value;
        setSelectedPelaksanaId(id);
    };

    const handlePhotoFileChange = (index, e) => {
        const fileList = e.target?.files || e.dataTransfer?.files;
        const file = fileList && fileList[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            showAlert.error('File harus berupa gambar (JPG, PNG, atau sejenisnya)');
            if (e.target) e.target.value = '';
            return;
        }
        if (file.size > 500 * 1024) {
            showAlert.error('Ukuran setiap foto maksimal 500 KB');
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
            list[index] = {
                id: null,
                file,
                preview,
                caption: list[index]?.caption || ''
            };
            return list;
        });
    };

    const resetBiayaForm = () => {
        setBiayaForm({
            jenis: selectedBiayaType || '',
            jumlah: '',
            satuan: '',
            total: '',
            keterangan: '',
            files: []
        });
    };

    const handleOpenBiayaModal = (index = null) => {
        const activePelaksana = pelaksanaOptions.filter(opt => {
            const check = pelaksanaChecklist.find(c => c.id === opt.id);
            return check ? Number(check.status_kehadiran) === 1 : true;
        });

        if (activePelaksana.length === 0) {
            showAlert.error('Tidak ada pelaksana yang berstatus berangkat untuk diinput rincian biayanya.');
            return;
        }

        if (index !== null && biayaItems[index]) {
            // Edit mode: prefill form with existing item data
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
                existingFiles: item.existingFiles || []
            });
        } else {
            // Add mode: reset form
            resetBiayaForm();
            setEditingBiayaIndex(null);
        }
        setIsBiayaModalOpen(true);
    };

    const handleEditBiayaItem = (id) => {
        const index = biayaItems.findIndex(item => item.id === id);
        if (index !== -1) {
            handleOpenBiayaModal(index);
        }
    };

    const handleCancelEditBiaya = () => {
        resetBiayaForm();
        setEditingBiayaIndex(null);
        setIsBiayaModalOpen(false);
    };

    const handleBiayaFileChange = (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;

        const file = files[0];
        if (file.type !== 'application/pdf') {
            showAlert.error('File harus berupa PDF');
            e.target.value = '';
            return;
        }
        if (file.size > 1024 * 1024) {
            showAlert.error('Ukuran file maksimal 1MB');
            e.target.value = '';
            return;
        }

        setBiayaForm(prev => ({
            ...prev,
            files: [file]
        }));

        e.target.value = '';
    };

    const handleRemoveBiayaFile = (index) => {
        setBiayaForm(prev => ({
            ...prev,
            files: (prev.files || []).filter((_, i) => i !== index)
        }));
    };

    const getAkunFromSelectedST = () => {
        const kode = selectedST?.kode_anggaran || selectedST?.kode_anggaran_pok || '';
        const parts = String(kode || '').split('.');
        return parts.length ? String(parts[parts.length - 1] || '').trim() : '';
    };

    const getSelectedPelaksanaRaw = () => {
        const list =
            (selectedST && Array.isArray(selectedST.pelaksanas) && selectedST.pelaksanas) ||
            (selectedST && Array.isArray(selectedST.pelaksana) && selectedST.pelaksana) ||
            [];
        return list.find(p => String(p?.id) === String(selectedPelaksanaId)) || null;
    };

    const downloadBlobResponse = (response, filename) => {
        const blob = response?.data;
        if (!blob) return;
        const header =
            response?.headers?.['content-disposition'] ||
            response?.headers?.['Content-Disposition'] ||
            '';
        let headerFilename = '';
        if (typeof header === 'string' && header) {
            const utf8Match = header.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
            if (utf8Match && utf8Match[1]) {
                try {
                    headerFilename = decodeURIComponent(utf8Match[1].trim());
                } catch {
                    headerFilename = utf8Match[1].trim();
                }
            } else {
                const plainMatch = header.match(/filename\s*=\s*"?([^";]+)"?/i);
                if (plainMatch && plainMatch[1]) headerFilename = plainMatch[1].trim();
            }
        }
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = headerFilename || filename || 'document.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    };

    const handleGenerateSuratPernyataanTidakMenginapHotel = async () => {
        if (!selectedST || !selectedPelaksanaId) {
            showAlert.error('Pilih surat tugas dan pelaksana terlebih dahulu');
            return;
        }
        if (!biayaForm.keterangan || !biayaForm.keterangan.trim()) {
            showAlert.error('Isi alasan Penginapan 30% terlebih dahulu');
            return;
        }

        try {
            setGeneratingSuratPernyataan(true);
            const response = await generateSuratPernyataanTidakMenginapHotel({
                surat_tugas_id: selectedST.id || selectedST.slug,
                pelaksana_id: Number(selectedPelaksanaId),
                alasan: biayaForm.keterangan
            });
            downloadBlobResponse(response, 'Surat_pernyataan_tidak_menginap_di_hotel.pdf');
        } catch (error) {
            console.error('Failed to generate surat pernyataan tidak menginap hotel:', error);
            if (error?.response?.status === 403) {
                showAlert.error('Tidak punya akses generate surat pernyataan');
            } else if (error?.response?.status === 422) {
                showAlert.error(error?.response?.data?.message || 'Data belum memenuhi syarat generate');
            } else {
                showAlert.error('Gagal generate surat pernyataan');
            }
        } finally {
            setGeneratingSuratPernyataan(false);
        }
    };

    const handleGenerateSuratPernyataanTidakMenggunakanKendaraanDinas = async () => {
        if (!selectedST || !selectedPelaksanaId) {
            showAlert.error('Pilih surat tugas dan pelaksana terlebih dahulu');
            return;
        }
        const akun = getAkunFromSelectedST();
        if (String(akun) !== '524113') {
            showAlert.error('Surat pernyataan ini hanya untuk akun 524113');
            return;
        }

        try {
            setGeneratingSuratPernyataan(true);
            const response = await generateSuratPernyataanTidakMenggunakanKendaraanDinas({
                surat_tugas_id: selectedST.id || selectedST.slug,
                pelaksana_id: Number(selectedPelaksanaId)
            });
            downloadBlobResponse(response, 'Surat_pernyataan_tidak_menggunakan_kendaraan_dinas.pdf');
        } catch (error) {
            console.error('Failed to generate surat pernyataan tidak menggunakan kendaraan dinas:', error);
            if (error?.response?.status === 403) {
                showAlert.error('Tidak punya akses generate surat pernyataan');
            } else if (error?.response?.status === 422) {
                showAlert.error(error?.response?.data?.message || 'Data belum memenuhi syarat generate');
            } else {
                showAlert.error('Gagal generate surat pernyataan');
            }
        } finally {
            setGeneratingSuratPernyataan(false);
        }
    };

    const handleSubmitBiaya = () => {
        if (!selectedPelaksanaId) {
            showAlert.error('Pilih pelaksana terlebih dahulu');
            return;
        }

        const pelaksana = pelaksanaOptions.find(p => p.id === selectedPelaksanaId);
        if (!pelaksana) {
            showAlert.error('Pelaksana tidak ditemukan');
            return;
        }

        if (!biayaForm.jenis) {
            showAlert.error('Pilih jenis biaya');
            return;
        }
        if (!biayaForm.jumlah) {
            showAlert.error('Isi jumlah (kali/hari/malam)');
            return;
        }
        if (!biayaForm.satuan || !biayaForm.satuan.trim()) {
            showAlert.error('Isi satuan');
            return;
        }
        if (!biayaForm.total) {
            showAlert.error('Isi total biaya');
            return;
        }
        if (biayaForm.jenis === "Penginapan 30%" && (!biayaForm.keterangan || !biayaForm.keterangan.trim())) {
            showAlert.error('Isi keterangan/alasan untuk Penginapan 30%');
            return;
        }
        if (biayaForm.jenis === 'Transport/Taksi Bandara' && String(getAkunFromSelectedST()) !== '524113') {
            const ket = (biayaForm.keterangan || '').trim();
            if (!ket) {
                showAlert.error('Isi keterangan format: Asal - Tujuan. Contoh: Rumah - Terminal Kemiling');
                return;
            }
            const parts = ket.split(/\s*-\s*/).map(p => p.trim()).filter(Boolean);
            if (parts.length !== 2) {
                showAlert.error('Format keterangan harus "Asal - Tujuan". Contoh: Terminal Kemiling - BPS Kabupaten Tanggamus');
                return;
            }
            if (parts[0].length < 3 || parts[1].length < 3) {
                showAlert.error('Asal dan tujuan harus diisi jelas. Contoh: Kalibalok - BPS Kabupaten Lampung Selatan');
                return;
            }
            const normalized = `${parts[0]} - ${parts[1]}`;
            if (ket !== normalized) {
                setBiayaForm(prev => ({ ...prev, keterangan: normalized }));
            }
        }
        const akun = getAkunFromSelectedST();
        const mustUploadSuratPernyataan =
            biayaForm.jenis === 'Penginapan 30%' ||
            (biayaForm.jenis === 'Transport/Taksi Bandara' && String(akun) === '524113');
        if (mustUploadSuratPernyataan && (!Array.isArray(biayaForm.files) || biayaForm.files.length === 0) && (!biayaForm.existingFiles || biayaForm.existingFiles.length === 0)) {
            showAlert.error('Upload surat pernyataan (PDF) sebagai bukti');
            return;
        }

        const newItem = {
            id: editingBiayaIndex !== null ? biayaItems[editingBiayaIndex].id : `${selectedPelaksanaId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            pelaksanaId: selectedPelaksanaId,
            pelaksanaLabel: pelaksana.label,
            jenis: biayaForm.jenis,
            jumlah: biayaForm.jumlah,
            satuan: biayaForm.satuan,
            total: Number(biayaForm.total || 0),
            keterangan: biayaForm.keterangan || '',
            files: biayaForm.files || [],
            existingFiles: biayaForm.existingFiles || []
        };

        setBiayaItems(prev => {
            if (editingBiayaIndex !== null) {
                // Update existing item
                const newItems = [...prev];
                newItems[editingBiayaIndex] = newItem;
                return newItems;
            } else {
                // Add new item
                return [...prev, newItem];
            }
        });
        resetBiayaForm();
        setEditingBiayaIndex(null);
        setIsBiayaModalOpen(false);
    };

    const handleDeleteBiayaItem = (id) => {
        setBiayaItems(prev => prev.filter(item => item.id !== id));
    };

    const handlePhotoCaptionChange = (index, value) => {
        setPhotos(prev => {
            const list = [...prev];
            list[index] = { ...list[index], caption: value };
            return list;
        });
    };

    const addPhoto = () => {
        setPhotos(prev => {
            if (prev.length >= 4) {
                showAlert.error('Maksimal 4 foto dokumentasi');
                return prev;
            }
            return [...prev, { id: null, file: null, caption: '', preview: '' }];
        });
    };

    const removePhoto = (index) => {
        setPhotos(prev => {
            const target = prev[index];
            if (target?.id) {
                setDeletedPhotoIds(d => d.includes(target.id) ? d : [...d, target.id]);
            }
            if (prev.length === 1) {
                return [{ id: null, file: null, caption: '', preview: '' }];
            }
            return prev.filter((_, i) => i !== index);
        });
    };

    const openPdfFile = (file) => {
        if (!file) return;
        const url = window.URL.createObjectURL(file);
        window.open(url, '_blank', 'noopener,noreferrer');
        window.setTimeout(() => {
            window.URL.revokeObjectURL(url);
        }, 60_000);
    };

    const saveDraft = useCallback(async () => {
        if (!formData.surat_tugas_id || !formData.pembuat_laporan_nip_baru || !formData.ketua_tim_nip_baru) {
            return null;
        }
        try {
            setSavingDraft(true);
            let finalAgenda = formData.agenda || '';
            if (isAllNotDeparted && (!finalAgenda || finalAgenda === DEFAULT_AGENDA_TEMPLATE)) {
                finalAgenda = 'Perjalanan dinas ini tidak dilaksanakan karena seluruh pelaksana tidak berangkat.';
            }

            const payload = new FormData();
            payload.append('surat_tugas_id', formData.surat_tugas_id);
            payload.append('pembuat_laporan_nip_baru', formData.pembuat_laporan_nip_baru);
            payload.append('ketua_tim_nip_baru', formData.ketua_tim_nip_baru);
            payload.append('agenda', finalAgenda);
            payload.append('daftar_pejabat', JSON.stringify(pejabatList.filter(v => v && v.trim())));
            payload.append('status_laporan', 'draft');

            const pelaksanaStatus = pelaksanaChecklist.map(p => ({
                id: p.id,
                status_kehadiran: p.status_kehadiran,
                alasan: p.alasan || ''
            }));
            payload.append('pelaksana_checklist', JSON.stringify(pelaksanaStatus));

            const rincianBiaya = biayaItems.map((item, index) => ({
                index,
                pelaksana_id: item.pelaksanaId,
                jenis_biaya: item.jenis,
                jumlah: Number(item.jumlah || 0) || null,
                satuan: Number(item.satuan || 0) || null,
                biaya: Number(item.total || 0),
                keterangan: item.keterangan || '',
                status: false
            }));
            payload.append('rincian_biaya', JSON.stringify(rincianBiaya));

            const validPhotos = photos.filter(p => p.file || p.preview);
            const keptFotoIds = validPhotos.filter(p => p.id).map(p => p.id);
            payload.append('kept_foto_ids', JSON.stringify(keptFotoIds));
            payload.append('deleted_foto_ids', JSON.stringify(deletedPhotoIds));
            payload.append('fotos_meta', JSON.stringify(validPhotos.map(p => ({
                id: p.id || null,
                caption: p.caption || ''
            }))));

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

            const effectiveId = savedSlug || laporanSlug || laporanId || params.id;
            let result;
            if ((mode === 'edit' || savedSlug) && effectiveId) {
                payload.append('id', effectiveId);
                result = await updateLaporan(effectiveId, payload);
            } else {
                result = await createLaporan(payload);
                if (result?.data?.slug) {
                    setSavedSlug(result.data.slug);
                } else if (result?.slug) {
                    setSavedSlug(result.slug);
                }
            }

            const returnedLaporan = result?.data || result;
            if (returnedLaporan?.fotos && Array.isArray(returnedLaporan.fotos)) {
                const baseUrl = import.meta.env.VITE_API_BASE_URL || '';
                setPhotos(
                    returnedLaporan.fotos.map(p => {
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
            } else {
                setDeletedPhotoIds([]);
            }

            return result;
        } catch (error) {
            console.error('Save draft failed:', error);
            return null;
        } finally {
            setSavingDraft(false);
        }
    }, [formData, pejabatList, biayaItems, photos, deletedPhotoIds, savedSlug, laporanSlug, laporanId, params.id, mode]);

    const handleNext = async () => {
        if (savingDraft) return;

        if (step === 1) {
            if (!formData.surat_tugas_id) {
                showAlert.error('Pilih surat tugas terlebih dahulu');
                return;
            }
            if (!formData.ketua_tim_nip_baru) {
                showAlert.error('Pilih ketua tim terlebih dahulu');
                return;
            }
            if (pelaksanaChecklist.length === 0) {
                showAlert.error('Surat tugas belum memiliki pelaksana');
                return;
            }

            // Validasi alasan untuk pelaksana yang tidak berangkat
            const missingReason = pelaksanaChecklist.find(
                p => Number(p.status_kehadiran) === 0 && (!p.alasan || !p.alasan.trim())
            );
            if (missingReason) {
                showAlert.error(`Mohon tuliskan alasan tidak berangkat untuk ${missingReason.nama}`);
                return;
            }

            // Simpan status kehadiran & alasan pelaksana saat berpindah dari step 1
            try {
                if (pelaksanaChecklist.length > 0) {
                    await Promise.all(
                        pelaksanaChecklist.map(p => updatePelaksanaStatus(p.id, { 
                            status_kehadiran: p.status_kehadiran,
                            alasan: p.alasan || ''
                        }))
                    );
                }
            } catch (err) {
                console.error('Failed to update status kehadiran:', err);
                showAlert.error('Gagal memperbarui status kehadiran pelaksana');
                return;
            }

            // Simpan draft
            try {
                await saveDraft();
            } catch (e) {
                console.error('Save draft failed:', e);
            }

            // Jika semua tidak berangkat, langsung lompat ke step 4 (Konfirmasi Pembatalan)
            if (isAllNotDeparted) {
                setStep(4);
            } else {
                setStep(2);
            }
            return;
        }

        if (step === 2) {
            try {
                await saveDraft();
            } catch (e) {
                console.error('Save draft failed:', e);
            }
            setStep(3);
            return;
        }

        if (step === 3) {
            const akun = getAkunFromSelectedST();
            if (String(akun) === '524113') {
                const hasTransport = biayaItems.some(item => item.jenis === 'Transport/Taksi Bandara');
                if (!hasTransport) {
                    showAlert.error('Akun 524113 wajib memiliki minimal 1 rincian biaya dengan jenis Transport/Taksi Bandara');
                    return;
                }
            }

            try {
                await saveDraft();
            } catch (e) {
                console.error('Save draft failed:', e);
            }
            setStep(4);
            return;
        }
    };

    const handleBack = async () => {
        if (savingDraft) return;

        // Simpan draft saat klik Kembali
        try {
            await saveDraft();
        } catch (e) {
            console.error('Save draft failed:', e);
        }

        if (step === 4 && isAllNotDeparted) {
            // Jika semua tidak berangkat, kembali langsung ke Step 1
            setStep(1);
        } else if (step > 1) {
            setStep(prev => prev - 1);
        }
    };

    const handlePreviewLaporan = async () => {
        let slug = savedSlug || laporanSlug;
        if (!slug) {
            showAlert.error('Simpan draft terlebih dahulu sebelum preview');
            return;
        }
        try {
            setPreviewLoading(true);
            await handleSubmit('draft', true);
            slug = savedSlug || laporanSlug;
            showAlert.loading('Sedang generate PDF...');
            const response = await generateLaporanPdf(slug);
            showAlert.close();
            const blob = new Blob([response.data], { type: response.data.type || 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            window.open(url, '_blank', 'noopener,noreferrer');
            window.setTimeout(() => {
                window.URL.revokeObjectURL(url);
            }, 60_000);
        } catch (error) {
            showAlert.close();
            console.error('Preview laporan PDF failed:', error);
            const message = error?.response?.data?.message || error?.message || 'Gagal generate PDF preview';
            showAlert.error({ title: 'Gagal Preview PDF', description: message });
        } finally {
            setPreviewLoading(false);
        }
    };

    const handleSubmit = async (status, isAutoSave = false) => {
        if (!formData.surat_tugas_id) {
            showAlert.error('Pilih surat tugas terlebih dahulu');
            return;
        }
        if (!formData.pembuat_laporan_nip_baru) {
            showAlert.error('Pembuat laporan tidak ditemukan');
            return;
        }
        if (!formData.ketua_tim_nip_baru) {
            showAlert.error('Pilih ketua tim terlebih dahulu');
            return;
        }

            const validPhotos = photos.filter(p => p.file || p.preview);

        if (!isAllNotDeparted) {
            if (validPhotos.length > 4) {
                showAlert.error('Maksimal 4 foto dokumentasi');
                return;
            }

            const akun = getAkunFromSelectedST();
            if (String(akun) === '524113') {
                const hasTransport = biayaItems.some(item => item.jenis === 'Transport/Taksi Bandara');
                if (!hasTransport) {
                    showAlert.error('Akun 524113 wajib memiliki minimal 1 rincian biaya dengan jenis Transport/Taksi Bandara');
                    return;
                }
            }

            if (status !== 'draft') {
                if (validPhotos.length === 0) {
                    showAlert.error('Wajib upload minimal 1 foto dokumentasi');
                    return;
                }

                const result = await showAlert.confirm(
                    'Submit Laporan?',
                    'Apakah Anda yakin akan submit laporan? Data yang dikirimkan tidak bisa diperbaiki lagi.',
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
            payload.append('surat_tugas_id', formData.surat_tugas_id);
            payload.append('pembuat_laporan_nip_baru', formData.pembuat_laporan_nip_baru);
            payload.append('ketua_tim_nip_baru', formData.ketua_tim_nip_baru);
            payload.append('agenda', finalAgenda);
            payload.append('daftar_pejabat', JSON.stringify(pejabatList.filter(v => v && v.trim())));
            payload.append('status_laporan', status);

            const rincianBiaya = biayaItems.map((item, index) => {
                const keterangan = item.keterangan || '';

                return {
                    index,
                    pelaksana_id: item.pelaksanaId,
                    jenis_biaya: item.jenis,
                    jumlah: Number(item.jumlah || 0) || null,
                    satuan: Number(item.satuan || 0) || null,
                    biaya: Number(item.total || 0),
                    keterangan,
                    status: false
                };
            });

            payload.append('rincian_biaya', JSON.stringify(rincianBiaya));

            const pelaksanaStatus = pelaksanaChecklist.map(p => ({
                id: p.id,
                status_kehadiran: p.status_kehadiran,
                alasan: p.alasan || ''
            }));
            payload.append('pelaksana_checklist', JSON.stringify(pelaksanaStatus));

            if (pelaksanaChecklist.length > 0) {
                try {
                    await Promise.all(
                        pelaksanaChecklist.map(p => updatePelaksanaStatus(p.id, { 
                            status_kehadiran: p.status_kehadiran,
                            alasan: p.alasan || ''
                        }))
                    );
                } catch (e) {
                    console.error('Failed to sync pelaksana status on submit:', e);
                }
            }

            const validPhotos = photos.filter(p => p.file || p.preview);
            const keptFotoIds = validPhotos.filter(p => p.id).map(p => p.id);
            payload.append('kept_foto_ids', JSON.stringify(keptFotoIds));
            payload.append('deleted_foto_ids', JSON.stringify(deletedPhotoIds));
            payload.append('fotos_meta', JSON.stringify(validPhotos.map(p => ({
                id: p.id || null,
                caption: p.caption || ''
            }))));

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
            const effectiveId = savedSlug || laporanSlug || laporanId || params.id;

            let result;

            if ((mode === 'edit' || savedSlug) && effectiveId) {
                payload.append('id', effectiveId);
                result = await updateLaporan(effectiveId, payload);
                showAlert.success(isAutoSave ? 'Draft berhasil diperbarui' : 'Laporan berhasil diperbarui');
            } else {
                result = await createLaporan(payload);
                if (result?.data?.slug) {
                    setSavedSlug(result.data.slug);
                } else if (result?.slug) {
                    setSavedSlug(result.slug);
                }
                showAlert.success(isAutoSave ? 'Draft berhasil disimpan' : 'Laporan berhasil disimpan');
            }

            setDeletedPhotoIds([]);

            if (!isAutoSave) {
                if (onBack) {
                    onBack();
                } else {
                    navigate('/perjalanan-dinas/laporan');
                }
            }

            return result;
        } catch (error) {
            console.error('Submit failed:', error);
            if (!isAutoSave) {
                showAlert.error(formatErrorMessage(error, 'Gagal menyimpan laporan'));
            }
        } finally {
            setLoading(false);
        }
    };

    const ketuaTim = ketuaOptions.find(opt => opt.id == formData.ketua_tim_nip_baru);

    return (
        <Layout>
            <PageLoading visible={loading} />
            <div className="space-y-6">
                <PageHeader
                    icon={<FileText size={22} />}
                    title={mode === 'edit' ? 'Edit Laporan Perjalanan' : 'Buat Laporan Perjalanan'}
                    subtitle={mode === 'edit' ? 'Perbarui form laporan hasil kegiatan perjalanan dinas.' : 'Isi form laporan hasil kegiatan perjalanan dinas.'}
                    badge={savingDraft ? (
                        <span className="inline-flex items-center gap-1 text-xs text-primary font-medium">
                            <span className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse" />
                            Menyimpan...
                        </span>
                    ) : null}
                    breadcrumbItems={[
                        { label: 'Home', to: '/', icon: 'home' },
                        { label: 'Perjalanan Dinas', to: '#' },
                        { label: 'Laporan', to: '/perjalanan-dinas/laporan' },
                        { label: mode === 'edit' ? 'Edit' : 'Buat Baru', to: '#' }
                    ]}
                />

                <Card className="p-6">
                    <div className="mb-6">
                        <div className="flex items-center justify-between">
                            {(isAllNotDeparted
                                ? [
                                    { id: 1, label: 'Pelaksana Tugas' },
                                    { id: 4, label: 'Konfirmasi Pembatalan' }
                                ]
                                : [
                                    { id: 1, label: 'Pelaksana Tugas' },
                                    { id: 2, label: 'Hasil Perjalanan' },
                                    { id: 3, label: 'Rincian Biaya' },
                                    { id: 4, label: 'Review & Submit' }
                                ]
                            ).map((stepItem, index, arr) => {
                                const isActive = step === stepItem.id;
                                const isCompleted = isAllNotDeparted ? (step === 4 && stepItem.id === 1) : (step > stepItem.id);
                                const isLast = index === arr.length - 1;
                                const displayStepNumber = isAllNotDeparted && stepItem.id === 4 ? 2 : index + 1;
                                return (
                                    <div key={stepItem.id} className="flex-1 flex items-center">
                                        <div className="flex flex-col items-center">
                                            <div
                                                className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-semibold ${isActive
                                                        ? 'bg-primary text-white shadow'
                                                        : isCompleted
                                                            ? 'bg-primary text-white'
                                                            : 'bg-gray-100 dark:bg-gray-800 text-gray-400'
                                                    }`}
                                            >
                                                {isCompleted ? <Check size={14} /> : displayStepNumber}
                                            </div>
                                            <div
                                                className={`mt-2 text-xs font-medium ${isActive || isCompleted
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
                                                    (isAllNotDeparted && step === 4) || (!isAllNotDeparted && step > stepItem.id)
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

                    {step === 1 && (
                        <div className="space-y-6">
                            <div className="space-y-4">
                                {isAdmin && mode === 'create' && (
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                            Satuan Kerja
                                        </label>
                                        <Select
                                            value={selectedSatkerKode}
                                            onChange={handleSatkerFilterChange}
                                        >
                                            <option value="">Semua Satuan Kerja</option>
                                            {(satuanKerjaOptions || []).map((sk) => (
                                                <option key={sk.id || sk.kode} value={sk.kode}>
                                                    [{sk.kode}] {sk.nama}
                                                </option>
                                            ))}
                                        </Select>
                                    </div>
                                )}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                            Surat Tugas <span className="text-red-500">*</span>
                                        </label>
                                        <Select
                                            required
                                            disabled={mode === 'edit'}
                                            value={formData.surat_tugas_id}
                                            onChange={handleSTChange}
                                        >
                                            {!formData.surat_tugas_id && <option value="">Pilih Surat Tugas</option>}
                                            {filteredSTOptions.map(opt => {
                                                const noSurat = getSuratTugasNo(opt);
                                                return (
                                                    <option key={opt.id} value={opt.id}>
                                                        {noSurat}
                                                    </option>
                                                );
                                            })}
                                        </Select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                            Ketua Tim (Pengesahan) <span className="text-red-500">*</span>
                                        </label>
                                        <Select
                                            required
                                            value={formData.ketua_tim_nip_baru}
                                            onChange={(e) => setFormData({ ...formData, ketua_tim_nip_baru: e.target.value })}
                                        >
                                            <option value="">Pilih Ketua Tim</option>
                                            {ketuaOptions.map(opt => (
                                                <option key={opt.id} value={opt.id}>
                                                    {opt.timNama ? `${opt.nama} - ${opt.timNama}` : opt.nama}
                                                </option>
                                            ))}
                                        </Select>
                                    </div>
                                </div>

                                {selectedST && (
                                    <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-100 dark:border-blue-800">
                                        <h3 className="flex items-center gap-2 text-sm font-semibold text-blue-800 dark:text-blue-300 mb-3">
                                            <Info size={16} />
                                            Informasi Surat Tugas
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <p className="text-gray-500 dark:text-gray-400 text-xs">Nomor Surat Tugas</p>
                                                <p className="text-gray-900 dark:text-white font-medium">
                                                    {getSuratTugasNo(selectedST)}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-gray-500 dark:text-gray-400 text-xs">Tujuan Kegiatan</p>
                                                <p className="text-gray-900 dark:text-white font-medium">
                                                    {selectedST.tujuan_kegiatan || selectedST.maksud || '-'}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-gray-500 dark:text-gray-400 text-xs">Lokasi</p>
                                                <p className="text-gray-900 dark:text-white font-medium">
                                                    {selectedST.lokasi_tujuan || selectedST.tujuan || '-'}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-gray-500 dark:text-gray-400 text-xs">Waktu Pelaksanaan</p>
                                                <p className="text-gray-900 dark:text-white font-medium">
                                                    {formatDateRange(selectedST.tgl_berangkat, selectedST.tgl_pulang)}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-gray-500 dark:text-gray-400 text-xs">Sumber Anggaran</p>
                                                <p className="text-gray-900 dark:text-white font-medium">
                                                    {(() => {
                                                        const sumber = selectedST.sumber_anggaran || '';
                                                        const kode = selectedST.kode_anggaran || selectedST.kode_anggaran_pok || '';
                                                        if (!sumber && !kode) return '-';
                                                        if (!kode) return sumber;
                                                        if (!sumber) return kode;
                                                        return `${sumber} - ${kode}`;
                                                    })()}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Pelaksana Tugas & Status Keberangkatan */}
                            <div className="space-y-4 pt-4 border-t border-gray-100 dark:border-gray-800">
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
                                        {formData.surat_tugas_id ? 'Memuat pelaksana tugas...' : 'Belum ada pelaksana tugas. Silakan pilih surat tugas terlebih dahulu.'}
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                                            <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800 flex items-center justify-between">
                                                <label className="flex items-center gap-3 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary cursor-pointer"
                                                        checked={pelaksanaChecklist.length > 0 && pelaksanaChecklist.every(p => p.status_kehadiran === 1)}
                                                        onChange={(e) => {
                                                            const newVal = e.target.checked ? 1 : 0;
                                                            setPelaksanaChecklist(prev => prev.map(p => ({ ...p, status_kehadiran: newVal })));
                                                        }}
                                                    />
                                                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                                        Pilih Semua (Semua Berangkat)
                                                    </span>
                                                </label>
                                                <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                                                    {pelaksanaChecklist.filter(p => p.status_kehadiran === 1).length} dari {pelaksanaChecklist.length} Berangkat
                                                </span>
                                            </div>
                                            <table className="w-full text-sm">
                                                <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800">
                                                    <tr>
                                                        <th className="w-12 px-4 py-3 text-left font-semibold">No</th>
                                                        <th className="px-4 py-3 text-left font-semibold">Nama Pelaksana</th>
                                                        <th className="w-28 px-4 py-3 text-left font-semibold">Tipe</th>
                                                        <th className="w-44 px-4 py-3 text-center font-semibold">Keberangkatan</th>
                                                        <th className="px-4 py-3 text-left font-semibold">Catatan / Alasan (Jika Tidak Berangkat)</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                                    {pelaksanaChecklist.map((item, index) => {
                                                        const isHadir = item.status_kehadiran === 1;
                                                        return (
                                                            <tr key={item.id} className={`transition-colors ${isHadir ? 'hover:bg-gray-50 dark:hover:bg-gray-800/50' : 'bg-red-50/30 dark:bg-red-950/10'}`}>
                                                                <td className="px-4 py-3 text-gray-500 align-top">
                                                                    {`${index + 1}.`}
                                                                </td>
                                                                <td className="px-4 py-3 text-gray-900 dark:text-white align-top">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="font-medium">{item.nama}</span>
                                                                    </div>
                                                                </td>
                                                                <td className="px-4 py-3 text-gray-600 dark:text-gray-300 align-top">
                                                                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${item.tipe === 'Mitra' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300' : 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'}`}>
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
                                                                                setPelaksanaChecklist(prev =>
                                                                                    prev.map(p => p.id === item.id ? { ...p, status_kehadiran: newVal } : p)
                                                                                );
                                                                            }}
                                                                        />
                                                                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isHadir ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'}`}>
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
                                                                                setPelaksanaChecklist(prev =>
                                                                                    prev.map(p => p.id === item.id ? { ...p, alasan: val } : p)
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
                                            <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm flex items-start gap-3">
                                                <Info className="flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" size={18} />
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
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-6">
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                                Uraian Hasil Kegiatan
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    leftIcon={<Copy size={14} />}
                                                    onClick={handleCopyAgendaTemplate}
                                                >
                                                    Salin Template
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    leftIcon={<RotateCcw size={14} />}
                                                    onClick={handleApplyAgendaTemplate}
                                                >
                                                    Terapkan Template
                                                </Button>
                                            </div>
                                        </div>
                                        <RichTextEditor
                                            key={agendaEditorKey}
                                            value={formData.agenda}
                                            onChange={(content) => setFormData({ ...formData, agenda: content })}
                                            placeholder="Tuliskan uraian hasil kegiatan secara rinci..."
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                            Contoh Uraian Hasil Kegiatan
                                        </label>
                                        <div className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 space-y-3 sticky top-4">
                                            <div className="space-y-3">
                                                <div>
                                                    <strong className="block mb-1 text-primary text-sm">Agenda</strong>
                                                    <p className="font-medium text-sm">Hari 1 (XX Januari 202X)</p>
                                                    <ul className="list-disc pl-4 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                                                        <li>Perjalanan menuju BPS...</li>
                                                        <li>Koordinasi dengan...</li>
                                                    </ul>
                                                    <p className="font-medium text-sm mt-2">Hari 2 (XX Januari 202X)</p>
                                                    <ul className="list-disc pl-4 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                                                        <li>Pengawasan lapangan...</li>
                                                        <li>Perjalanan kembali...</li>
                                                    </ul>
                                                </div>
                                                <div className="border-t border-gray-200 dark:border-gray-700 pt-2">
                                                    <strong className="block mb-1 text-primary text-sm">Permasalahan</strong>
                                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                                        Isikan apa saja permasalahan yang ditemui selama kegiatan.
                                                    </p>
                                                </div>
                                                <div className="border-t border-gray-200 dark:border-gray-700 pt-2">
                                                    <strong className="block mb-1 text-primary text-sm">Solusi Pemecahan Masalah</strong>
                                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                                        Isikan apa saja solusi dari permasalahan yang ditemui.
                                                    </p>
                                                </div>
                                                <div className="border-t border-gray-200 dark:border-gray-700 pt-2">
                                                    <strong className="block mb-1 text-primary text-sm">Pekerjaan yang Telah Diselesaikan</strong>
                                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                                        Isikan apa saja pekerjaan-pekerjaan yang telah diselesaikan.
                                                    </p>
                                                </div>
                                                <div className="border-t border-gray-200 dark:border-gray-700 pt-2">
                                                    <strong className="block mb-1 text-primary text-sm">Dukungan dari Provinsi</strong>
                                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                                        Isikan apa saja dukungan yang telah diberikan oleh Provinsi.
                                                    </p>
                                                </div>
                                                <p>Catatan: Anda bisa mengikuti template yang sudah disediakan tanpa harus mengubah-ubah formatnya.</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-3">
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                        Daftar Pejabat dan Tempat yang dikunjungi
                                    </label>
                                    <div className="space-y-2">
                                        {pejabatList.map((item, index) => (
                                            <div key={index} className="flex gap-2">
                                                <Input
                                                    type="text"
                                                    value={item}
                                                    onChange={(e) => handlePejabatChange(index, e.target.value)}
                                                    className="flex-1"
                                                    placeholder={`Pejabat ${index + 1}`}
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
                                            onClick={addPejabat}
                                            intent="submit"
                                            leftIcon={<Plus size={14} />}
                                        >
                                            Tambah Pejabat
                                        </Button>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                        Dokumentasi Foto (maks. 4 foto, maks. 500 KB per foto dan sertakan Caption Foto)
                                    </label>
                                    <div className="space-y-3">
                                        {photos.map((item, index) => (
                                            <div key={index} className="grid grid-cols-1 gap-3 items-start">
                                                <div className="space-y-2">
                                                    <div
                                                        className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-3"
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
                                                            id={`foto-upload-${index}`}
                                                            onChange={(e) => handlePhotoFileChange(index, e)}
                                                        />
                                                        <label
                                                            htmlFor={`foto-upload-${index}`}
                                                            className="flex flex-col items-center justify-center cursor-pointer hover:text-primary"
                                                        >
                                                            <Upload size={20} className="mb-1 text-gray-400" />
                                                            <span className="text-xs text-gray-500">
                                                                {item.file ? item.file.name : (item.preview ? 'Foto terunggah (klik untuk ganti)' : 'Klik untuk upload foto (maks. 500 KB)')}
                                                            </span>
                                                        </label>
                                                    </div>
                                                    {item.preview && (
                                                        <div className="relative w-full overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                                                            <img
                                                                src={item.preview}
                                                                alt={item.caption || `Foto ${index + 1}`}
                                                                className="w-full h-40 object-cover"
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex gap-2 items-start">
                                                    <Input
                                                        type="text"
                                                        value={item.caption}
                                                        onChange={(e) => handlePhotoCaptionChange(index, e.target.value)}
                                                        className="flex-1"
                                                        placeholder="Caption foto"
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
                                        <Button
                                            type="button"
                                            onClick={addPhoto}
                                            intent="submit"
                                            leftIcon={<Plus size={14} />}
                                            disabled={photos.length >= 4}
                                        >
                                            Tambah Foto
                                        </Button>
                                        {photos.length >= 4 && (
                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                Maksimal 4 foto dokumentasi. Hapus salah satu untuk menambah.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-6">
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                        Rincian Biaya per Pelaksana
                                    </h3>
                                    <Button
                                        type="button"
                                        onClick={handleOpenBiayaModal}
                                        intent="submit"
                                        leftIcon={<Plus size={14} />}
                                    >
                                        Tambah
                                    </Button>
                                </div>
                                <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                                    <table className="min-w-full text-sm">
                                        <thead className="bg-gray-50 dark:bg-gray-800 text-text-muted uppercase text-xs border-b border-gray-100 dark:border-gray-700">
                                            <tr>
                                                <th className="px-4 py-3 text-left font-semibold tracking-wide">No</th>
                                                <th className="px-4 py-3 text-left font-semibold tracking-wide">Nama Pelaksana</th>
                                                <th className="px-4 py-3 text-left font-semibold tracking-wide">Jenis Biaya</th>
                                                <th className="px-4 py-3 text-right font-semibold tracking-wide">Jumlah</th>
                                                <th className="px-4 py-3 text-right font-semibold tracking-wide">Satuan</th>
                                                <th className="px-4 py-3 text-left font-semibold tracking-wide">Keterangan</th>
                                                <th className="px-4 py-3 text-right font-semibold tracking-wide">Jumlah Biaya</th>
                                                <th className="px-4 py-3 text-left font-semibold tracking-wide">Bukti</th>
                                                <th className="px-4 py-3 text-center font-semibold tracking-wide">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                            {biayaItems.length === 0 ? (
                                                <tr>
                                                    <td
                                                        className="px-3 py-3 text-center text-gray-500 dark:text-gray-400"
                                                        colSpan={9}
                                                    >
                                                        Belum ada rincian biaya. Klik tombol Tambah untuk menambahkan.
                                                    </td>
                                                </tr>
                                            ) : (
                                                biayaItems.map((item, index) => {
                                                    const jenisLabel =
                                                        item.jenis || '-';
                                                    const detail = item.keterangan || '-';

                                                    const existingFiles = Array.isArray(item.existingFiles)
                                                        ? item.existingFiles
                                                        : [];
                                                    const newFiles = Array.isArray(item.files) ? item.files : [];
                                                    const hasExisting = existingFiles.length > 0;

                                                    let firstUrl = '';
                                                    if (hasExisting) {
                                                        const first = existingFiles[0];
                                                        if (typeof first === 'string') {
                                                            firstUrl = first;
                                                        } else if (first && typeof first === 'object') {
                                                            firstUrl =
                                                                first.url ||
                                                                first.link ||
                                                                first.path ||
                                                                '';
                                                        }
                                                    }

                                                    const jumlahBiaya = Number(item.total || 0);

                                                    return (
                                                        <tr
                                                            key={item.id}
                                                            className="hover:bg-gray-50 dark:hover:bg-gray-800/60"
                                                        >
                                                            <td className="px-3 py-2 align-top">
                                                                {`${index + 1}.`}
                                                            </td>
                                                            <td className="px-3 py-2 align-top">
                                                                <div className="font-medium text-gray-900 dark:text-white">
                                                                    {item.pelaksanaLabel}
                                                                </div>
                                                            </td>
                                                            <td className="px-3 py-2 align-top text-gray-800 dark:text-gray-100">
                                                                {jenisLabel}
                                                            </td>
                                                            <td className="px-3 py-2 align-top text-right text-gray-700 dark:text-gray-200">
                                                                {item.jumlah || '-'}
                                                            </td>
                                                            <td className="px-3 py-2 align-top text-right text-gray-700 dark:text-gray-200">
                                                                {item.satuan
                                                                    ? formatCurrencyID(Number(item.satuan), true)
                                                                    : '-'}
                                                            </td>
                                                            <td className="px-3 py-2 align-top text-gray-700 dark:text-gray-200">
                                                                {detail}
                                                            </td>
                                                            <td className="px-3 py-2 align-top text-right text-gray-800 dark:text-gray-100">
                                                                {jumlahBiaya > 0
                                                                    ? formatCurrencyID(jumlahBiaya, true)
                                                                    : '-'}
                                                            </td>
                                                            <td className="px-3 py-2 align-top text-gray-700 dark:text-gray-200">
                                                                {hasExisting && firstUrl ? (
                                                                    <a
                                                                        href={firstUrl}
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                        className="inline-flex items-center text-red-600 hover:text-red-700"
                                                                        title="Lihat Bukti (PDF)"
                                                                    >
                                                                        <PdfIcon width={16} height={16} />
                                                                    </a>
                                                                ) : newFiles.length > 0 ? (
                                                                    <Button
                                                                        type="button"
                                                                        intent="view"
                                                                        aria-label="Bukti (PDF) baru"
                                                                        onClick={() => openPdfFile(newFiles[0])}
                                                                        title="Bukti (PDF) baru"
                                                                    >
                                                                        <PdfIcon width={16} height={16} />
                                                                    </Button>
                                                                ) : (
                                                                    <span className="text-gray-400 dark:text-gray-500">
                                                                        -
                                                                    </span>
                                                                )}
                                                            </td>
                                                            <td className="px-3 py-2 align-top text-center">
                                                                <div className="flex items-center justify-center gap-2">
                                                                    <Button
                                                                        type="button"
                                                                        variant="outline"
                                                                        onClick={() => handleEditBiayaItem(item.id)}
                                                                        aria-label="Edit Biaya"
                                                                        className="h-8 w-8 p-0"
                                                                    >
                                                                        <Edit size={14} />
                                                                    </Button>
                                                                    <Button
                                                                        type="button"
                                                                        intent="delete"
                                                                        aria-label="Hapus Biaya"
                                                                        onClick={() => handleDeleteBiayaItem(item.id)}
                                                                        className="h-8 w-8 p-0"
                                                                    >
                                                                        <Trash2 size={14} />
                                                                    </Button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            )}
                                        </tbody>
                                        <tfoot className="bg-gray-50 dark:bg-gray-800">
                                            <tr>
                                                <td className="px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300"
                                                    colSpan={7}
                                                >
                                                    Total Biaya
                                                </td>
                                                <td className="px-3 py-2 text-right font-semibold text-gray-900 dark:text-white">
                                                    {formatCurrencyID(
                                                        biayaItems.reduce(
                                                            (sum, item) => sum + Number(item.total || 0),
                                                            0
                                                        ),
                                                        true
                                                    )}
                                                </td>
                                                <td />
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <div className="space-y-6 text-sm">
                            <div className="space-y-2">
                                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Ringkasan Laporan</h2>
                                <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                                    <table className="w-full">
                                        <tbody>
                                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                                <td className="w-40 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                                                    Nomor Surat Tugas
                                                </td>
                                                <td className="px-4 py-2 text-gray-900 dark:text-white">
                                                    {getSuratTugasNo(selectedST)}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                                <td className="w-40 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                                                    Tujuan
                                                </td>
                                                <td className="px-4 py-2 text-gray-900 dark:text-white">
                                                    {selectedST
                                                        ? selectedST.tujuan_kegiatan || selectedST.maksud || '-'
                                                        : '-'}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                                <td className="w-40 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                                                    Lokasi
                                                </td>
                                                <td className="px-4 py-2 text-gray-900 dark:text-white">
                                                    {selectedST
                                                        ? selectedST.lokasi_tujuan || selectedST.tujuan || '-'
                                                        : '-'}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                                <td className="w-40 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                                                    Waktu (lama hari)
                                                </td>
                                                <td className="px-4 py-2 text-gray-900 dark:text-white">
                                                    {getLamaHariLabel()}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                                <td className="w-40 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                                                    Sumber Anggaran
                                                </td>
                                                <td className="px-4 py-2 text-gray-900 dark:text-white">
                                                    {(() => {
                                                        if (!selectedST) return '-';
                                                        const sumber = selectedST.sumber_anggaran || '';
                                                        const kode =
                                                            selectedST.kode_anggaran ||
                                                            selectedST.kode_anggaran_pok ||
                                                            '';
                                                        if (!sumber && !kode) return '-';
                                                        if (!kode) return sumber;
                                                        if (!sumber) return kode;
                                                        return `${sumber} - ${kode}`;
                                                    })()}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                                <td className="w-40 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                                                    Pelaksana
                                                </td>
                                                <td className="px-4 py-2 text-gray-900 dark:text-white">
                                                    {(() => {
                                                        if (!selectedST) return '-';
                                                        const rawPelaksana = Array.isArray(selectedST.pelaksanas) && selectedST.pelaksanas.length > 0
                                                            ? selectedST.pelaksanas
                                                            : Array.isArray(selectedST.pelaksana)
                                                                ? selectedST.pelaksana
                                                                : [];
                                                        const names = rawPelaksana
                                                            .map(p => {
                                                                const isPegawai = p.tipe_pelaksana === 'Organik' || !!p.pegawai;
                                                                const sumber = isPegawai ? (p.pegawai || {}) : (p.mitra || {});
                                                                const directName =
                                                                    p.nama ||
                                                                    p.nama_gelar ||
                                                                    p.name ||
                                                                    '';
                                                                const relatedName =
                                                                    sumber.nama ||
                                                                    sumber.nama_gelar ||
                                                                    '';
                                                                return directName || relatedName || '';
                                                            })
                                                            .filter(name => name && name.trim());
                                                        if (names.length === 0) return '-';
                                                        return names.join(', ');
                                                    })()}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                                <td className="w-40 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                                                    Ketua Tim
                                                </td>
                                                <td className="px-4 py-2 text-gray-900 dark:text-white">
                                                    {ketuaTim ? (
                                                        <>
                                                            <div>{ketuaTim.nama}</div>
                                                            {ketuaTim.timNama && (
                                                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                                                    {`Tim ${ketuaTim.timNama}`}
                                                                </div>
                                                            )}
                                                        </>
                                                    ) : (
                                                        '-'
                                                    )}
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Status Keberangkatan Pelaksana */}
                            <div className="space-y-2">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                    Status Keberangkatan Pelaksana
                                </h3>
                                <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                                    <table className="w-full text-sm">
                                        <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                                            <tr>
                                                <th className="w-12 px-4 py-2.5 text-left font-semibold">No</th>
                                                <th className="px-4 py-2.5 text-left font-semibold">Nama Pelaksana</th>
                                                <th className="w-28 px-4 py-2.5 text-left font-semibold">Tipe</th>
                                                <th className="w-36 px-4 py-2.5 text-center font-semibold">Status</th>
                                                <th className="px-4 py-2.5 text-left font-semibold">Catatan / Alasan</th>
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
                                                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${isHadir ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'}`}>
                                                                {isHadir ? 'Berangkat' : 'Tidak Berangkat'}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">
                                                            {!isHadir ? (item.alasan || '-') : '-'}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {isAllNotDeparted ? (
                                <div className="p-5 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm flex items-start gap-3">
                                    <Info className="flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" size={22} />
                                    <div className="space-y-1">
                                        <p className="font-semibold text-base">Konfirmasi Pembatalan Perjalanan Dinas</p>
                                        <p className="text-amber-700 dark:text-amber-400">
                                            Seluruh pelaksana ditandai <strong>tidak berangkat</strong>. Penugasan ini akan dilaporkan sebagai dibatalkan/tidak dilaksanakan. Rincian uraian kegiatan, pejabat yang dikunjungi, foto dokumentasi, dan rincian biaya tidak diperlukan (realisasi anggaran Rp0).
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <>
                            <div className="space-y-2">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                    Ringkasan Hasil Kegiatan
                                </h3>
                                <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                                    <table className="w-full">
                                        <tbody>
                                            <tr className="border-b border-gray-100 dark:border-gray-800 align-top">
                                                <td className="w-40 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                                                    Ringkasan Hasil Kegiatan
                                                </td>
                                                <td className="px-4 py-2 text-gray-900 dark:text-white">
                                                    <RichTextContent content={formData.agenda} />
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                    Daftar Pejabat yang Dikunjungi
                                </h3>
                                <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                                    {pejabatList.filter(v => v && v.trim()).length === 0 ? (
                                        <div className="px-4 py-3 text-sm text-gray-500">
                                            Belum ada pejabat yang diisi.
                                        </div>
                                    ) : (
                                        <table className="w-full">
                                            <thead className="bg-gray-50 dark:bg-gray-800 text-sm text-gray-600 dark:text-gray-300">
                                                <tr>
                                                    <th className="w-12 px-4 py-2 text-left font-semibold">No</th>
                                                    <th className="px-4 py-2 text-left font-semibold">Nama Pejabat</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                                {pejabatList
                                                    .map(item => (item || '').trim())
                                                    .filter(Boolean)
                                                    .map((item, index) => (
                                                        <tr key={`${item}-${index}`}>
                                                            <td className="px-4 py-2 text-sm text-gray-500">
                                                                {`${index + 1}.`}
                                                            </td>
                                                            <td className="px-4 py-2 text-gray-900 dark:text-white">
                                                                {item}
                                                            </td>
                                                        </tr>
                                                    ))}
                                            </tbody>
                                        </table>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                    Dokumentasi Foto
                                </h3>
                                {photos.filter(p => p.preview || p.file).length === 0 ? (
                                    <div className="px-4 py-3 text-sm text-gray-500 border border-dashed border-gray-300 dark:border-gray-700 rounded-lg">
                                        Belum ada dokumentasi foto yang diupload.
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {photos
                                            .filter(p => p.preview || p.file)
                                            .map((item, index) => (
                                                <div
                                                    key={index}
                                                    className="flex flex-col overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900"
                                                >
                                                    <div className="w-full bg-gray-50 dark:bg-gray-800">
                                                        <img
                                                            src={
                                                                item.preview ||
                                                                (item.file ? URL.createObjectURL(item.file) : '')
                                                            }
                                                            alt={item.caption || `Dokumentasi ${index + 1}`}
                                                            className="w-full h-56 object-cover"
                                                        />
                                                    </div>
                                                    <div className="px-4 py-3 border-t border-gray-100 dark:border-gray-800">
                                                        <p className="text-gray-900 dark:text-white text-center">
                                                            {item.caption || '-'}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Rincian Biaya</h3>
                                <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                                    {biayaItems.length === 0 ? (
                                        <div className="px-4 py-3 text-sm text-gray-500">
                                            Belum ada rincian biaya yang diisi.
                                        </div>
                                    ) : (
                                        <table className="w-full">
                                            <thead className="bg-gray-50 dark:bg-gray-800 text-sm text-gray-600 dark:text-gray-300">
                                                <tr>
                                                    <th className="w-12 px-3 py-2 text-left font-semibold">No</th>
                                                    <th className="px-3 py-2 text-left font-semibold">Pelaksana</th>
                                                    <th className="px-3 py-2 text-left font-semibold">Jenis Biaya</th>
                                                    <th className="px-3 py-2 text-left font-semibold">Keterangan</th>
                                                    <th className="px-3 py-2 text-right font-semibold">Biaya</th>
                                                    <th className="px-3 py-2 text-left font-semibold">Bukti</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                                {biayaItems.map((item, index) => {
                                                    const jenisLabel = item.jenis || '-';
                                                    const keterangan = item.keterangan || '-';

                                                    const existingFiles = Array.isArray(item.existingFiles)
                                                        ? item.existingFiles
                                                        : [];
                                                    const newFiles = Array.isArray(item.files) ? item.files : [];
                                                    const hasExisting = existingFiles.length > 0;

                                                    let firstUrl = '';
                                                    if (hasExisting) {
                                                        const first = existingFiles[0];
                                                        if (typeof first === 'string') {
                                                            firstUrl = first;
                                                        } else if (first && typeof first === 'object') {
                                                            firstUrl = first.url || first.link || first.path || '';
                                                        }
                                                    }

                                                    return (
                                                        <tr key={item.id}>
                                                            <td className="px-3 py-2 align-top text-gray-500">
                                                                {`${index + 1}.`}
                                                            </td>
                                                            <td className="px-3 py-2 align-top text-gray-900 dark:text-white">
                                                                {item.pelaksanaLabel}
                                                            </td>
                                                            <td className="px-3 py-2 align-top text-gray-800 dark:text-gray-100">
                                                                {jenisLabel}
                                                            </td>
                                                            <td className="px-3 py-2 align-top text-gray-700 dark:text-gray-200">
                                                                {keterangan}
                                                            </td>
                                                            <td className="px-3 py-2 align-top text-right text-gray-900 dark:text-white">
                                                                {formatCurrencyID(item.total || 0, true)}
                                                            </td>
                                                            <td className="px-3 py-2 align-top text-gray-700 dark:text-gray-200">
                                                                {hasExisting && firstUrl ? (
                                                                    <a
                                                                        href={firstUrl}
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                        className="inline-flex items-center text-red-600 hover:text-red-700"
                                                                        title="Lihat Bukti (PDF)"
                                                                    >
                                                                        <PdfIcon width={16} height={16} />
                                                                    </a>
                                                                ) : newFiles.length > 0 ? (
                                                                    <Button
                                                                        type="button"
                                                                        intent="view"
                                                                        aria-label="Bukti (PDF) baru"
                                                                        onClick={() => openPdfFile(newFiles[0])}
                                                                        title="Bukti (PDF) baru"
                                                                    >
                                                                        <PdfIcon width={16} height={16} />
                                                                    </Button>
                                                                ) : (
                                                                    <span className="text-gray-400 dark:text-gray-500">
                                                                        -
                                                                    </span>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                                <tr className="bg-gray-50 dark:bg-gray-800">
                                                    <td className="px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300" colSpan={4}>
                                                        Total Biaya
                                                    </td>
                                                    <td className="px-3 py-2 text-right font-semibold text-gray-900 dark:text-white">
                                                        {formatCurrencyID(
                                                            biayaItems.reduce(
                                                                (sum, item) => sum + Number(item.total || 0),
                                                                0
                                                            ),
                                                            true
                                                        )}
                                                    </td>
                                                    <td />
                                                </tr>
                                            </tbody>
                                        </table>
                                    )}
                                </div>
                            </div>
                                </>
                            )}
                        </div>
                    )}

                    <div className="flex justify-between gap-3 mt-8 pt-6 border-t border-gray-100 dark:border-gray-700">
                        <div>
                            <Button type="button" variant="outline" onClick={() => navigate('/perjalanan-dinas/laporan')}>
                                Batal
                            </Button>
                        </div>
                        <div className="flex gap-3">
                            {step > 1 && (
                                <Button type="button" variant="outline" onClick={handleBack} disabled={savingDraft}>
                                    Kembali
                                </Button>
                            )}
                            {step < 4 && (
                                <Button type="button" onClick={handleNext} disabled={savingDraft}>
                                    {savingDraft
                                        ? 'Menyimpan...'
                                        : (step === 1 && isAllNotDeparted
                                            ? 'Lanjut ke Konfirmasi Pembatalan'
                                            : 'Berikutnya')}
                                </Button>
                            )}
                            {step === 4 && (
                                <>
                                    {!isAllNotDeparted && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={previewLoading || loading}
                                            onClick={handlePreviewLaporan}
                                            className="flex items-center gap-2"
                                        >
                                            <Printer size={18} />
                                            {previewLoading ? 'Loading...' : 'Preview Laporan'}
                                        </Button>
                                    )}
                                    <Button
                                        type="button"
                                        variant="outline"
                                        leftIcon={null}
                                        disabled={loading}
                                        onClick={() => handleSubmit('draft')}
                                    >
                                        {loading ? 'Menyimpan...' : 'Draft'}
                                    </Button>
                                    <Button
                                        type="button"
                                        disabled={loading}
                                        className={`flex items-center gap-2 text-white ${
                                            isAllNotDeparted
                                                ? 'bg-amber-600 hover:bg-amber-700'
                                                : 'bg-indigo-600 hover:bg-indigo-700'
                                        }`}
                                        onClick={() => handleSubmit('submit')}
                                    >
                                        <span className="material-symbols-outlined text-[18px] leading-none">
                                            {isAllNotDeparted ? 'cancel' : 'arrow_upward'}
                                        </span>
                                        {loading
                                            ? 'Menyimpan...'
                                            : (isAllNotDeparted ? 'Konfirmasi Pembatalan' : 'Submit')}
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </Card>
            </div>

            <Modal
                isOpen={isBiayaModalOpen}
                onClose={handleCancelEditBiaya}
                title={editingBiayaIndex !== null ? "Edit Rincian Biaya" : "Tambah Rincian Biaya"}
                className="max-w-3xl"
            >
                <div className="space-y-6 text-sm">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Nama Pelaksana
                            </label>
                            {pelaksanaOptions.length === 0 ? (
                                <p className="text-xs text-gray-500">
                                    Pelaksana tidak tersedia. Pastikan surat tugas sudah dipilih dan memiliki pelaksana.
                                </p>
                            ) : (
                                <Select
                                    value={selectedPelaksanaId}
                                    onChange={handleSelectPelaksana}
                                >
                                    <option value="">Pilih Pelaksana</option>
                                    {pelaksanaOptions
                                        .filter(opt => {
                                            const check = pelaksanaChecklist.find(c => c.id === opt.id);
                                            return check ? Number(check.status_kehadiran) === 1 : true;
                                        })
                                        .map(opt => (
                                            <option key={opt.id} value={opt.id}>
                                                {opt.label}
                                            </option>
                                        ))}
                                </Select>
                            )}
                        </div>
                        <div className="space-y-1">
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Jenis Biaya
                            </label>
                            <Select
                                value={selectedBiayaType}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    setSelectedBiayaType(value);
                                    setBiayaForm(prev => ({
                                        ...prev,
                                        jenis: value
                                    }));
                                }}
                            >
                                <option value="">Pilih Jenis Biaya</option>
                                <option value="Tiket Pesawat">Tiket Pesawat</option>
                                <option value="Kapal/Kereta">Kapal/Kereta</option>
                                <option value="E-Toll">E-Toll</option>
                                <option value="Transport/Taksi Bandara">Transport/Taksi Bandara</option>
                                <option value="Penginapan">Penginapan</option>
                                <option value="Penginapan 30%">Penginapan 30%</option>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Jumlah (kali/hari/malam)
                            </label>
                            <Input
                                type="number"
                                min="1"
                                value={biayaForm.jumlah}
                                onChange={(e) => {
                                    const jumlah = e.target.value;
                                    setBiayaForm(prev => {
                                        const j = Number(jumlah) || 0;
                                        const s = Number(prev.satuan) || 0;
                                        return {
                                            ...prev,
                                            jumlah,
                                            total: j && s ? String(j * s) : ''
                                        };
                                    });
                                }}
                                placeholder="Masukkan jumlah (kali/hari/malam)"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Satuan (Rp per kali/hari/malam)
                            </label>
                            <Input
                                type="number"
                                min="0"
                                value={biayaForm.satuan}
                                onChange={(e) => {
                                    const satuan = e.target.value;
                                    setBiayaForm(prev => {
                                        const j = Number(prev.jumlah) || 0;
                                        const s = Number(satuan) || 0;
                                        return {
                                            ...prev,
                                            satuan,
                                            total: j && s ? String(j * s) : ''
                                        };
                                    });
                                }}
                                placeholder="Masukkan nilai satuan (Rp)"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Total (Rp)
                            </label>
                            <Input
                                type="number"
                                min="0"
                                value={biayaForm.total}
                                disabled
                                placeholder="Total otomatis dari jumlah x satuan"
                            />
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-1">
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Keterangan
                                {(selectedBiayaType === 'Penginapan 30%' ||
                                  (selectedBiayaType === 'Transport/Taksi Bandara' && String(getAkunFromSelectedST()) !== '524113')) && (
                                  <span className="text-red-500"> *</span>
                                )}
                            </label>
                            {selectedBiayaType === 'Transport/Taksi Bandara' && String(getAkunFromSelectedST()) !== '524113' && (
                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                    Wajib isi format: Asal - Tujuan. Contoh: Rumah - Terminal Kemiling; Terminal Kemiling - BPS Kabupaten Tanggamus; Kalibalok - BPS Kabupaten Lampung Selatan; Bundaran Hajimena - Terminal Kota Metro.
                                </div>
                            )}
                            <textarea
                                rows={3}
                                value={biayaForm.keterangan}
                                onChange={(e) =>
                                    setBiayaForm(prev => ({
                                        ...prev,
                                        keterangan: e.target.value
                                    }))
                                }
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                                placeholder={
                                    selectedBiayaType === "Penginapan 30%"
                                        ? "Masukkan alasan, misal: Menginap di rumah saudara"
                                        : selectedBiayaType === 'Transport/Taksi Bandara' && String(getAkunFromSelectedST()) !== '524113'
                                        ? "Contoh: Rumah - Terminal Kemiling"
                                        : "Tuliskan keterangan rincian biaya (opsional)"
                                }
                            />
                        </div>

                        <div className="space-y-2">
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                Upload bukti biaya (maks. 1 file, PDF, maks. 1MB).
                            </div>
                            {selectedBiayaType === 'Penginapan 30%' && (
                                <div className="flex items-center justify-between gap-3">
                                    <div className="text-xs text-gray-600 dark:text-gray-300">
                                        Generate surat pernyataan tidak menginap di hotel, lalu upload PDF-nya sebagai bukti.
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        intent="submit"
                                        onClick={handleGenerateSuratPernyataanTidakMenginapHotel}
                                        leftIcon={<FileText size={16} />}
                                        disabled={generatingSuratPernyataan || !biayaForm.keterangan || !biayaForm.keterangan.trim()}
                                    >
                                        Generate
                                    </Button>
                                </div>
                            )}
                            {selectedBiayaType === 'Transport/Taksi Bandara' && String(getAkunFromSelectedST()) === '524113' && (
                                <div className="flex items-center justify-between gap-3">
                                    <div className="text-xs text-gray-600 dark:text-gray-300">
                                        Generate surat pernyataan tidak menggunakan kendaraan dinas, lalu upload PDF-nya sebagai bukti.
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        intent="submit"
                                        onClick={handleGenerateSuratPernyataanTidakMenggunakanKendaraanDinas}
                                        leftIcon={<FileText size={16} />}
                                        disabled={generatingSuratPernyataan}
                                    >
                                        Generate
                                    </Button>
                                </div>
                            )}
                            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center">
                                <input
                                    type="file"
                                    accept="application/pdf"
                                    onChange={handleBiayaFileChange}
                                    className="hidden"
                                    id="modal-bukti-biaya"
                                />
                                <label
                                    htmlFor="modal-bukti-biaya"
                                    className="flex flex-col items-center justify-center cursor-pointer hover:text-primary"
                                >
                                    <Upload size={24} className="mb-2 text-gray-400" />
                                    <span className="text-xs text-gray-500">
                                        Klik untuk upload bukti biaya (maks. 1 file)
                                    </span>
                                </label>
                            </div>
                            {biayaForm.files && biayaForm.files.length > 0 && (
                                <ul className="mt-2 space-y-1 text-xs text-gray-700 dark:text-gray-200 text-left">
                                    {biayaForm.files.map((file, index) => (
                                        <li
                                            key={index}
                                            className="flex items-center justify-between gap-2"
                                        >
                                            <span className="truncate flex-1">{file.name}</span>
                                            <Button
                                                type="button"
                                                intent="delete"
                                                aria-label="Remove file"
                                                onClick={() => handleRemoveBiayaFile(index)}
                                                className="rounded-full"
                                            >
                                                <X size={12} />
                                            </Button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleCancelEditBiaya}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            onClick={handleSubmitBiaya}
                        >
                            Simpan
                        </Button>
                    </div>
                </div>
            </Modal>
        </Layout>
    );
};

export default LaporanCreate;
