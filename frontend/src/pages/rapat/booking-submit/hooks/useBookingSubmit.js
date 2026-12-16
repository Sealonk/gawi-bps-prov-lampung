import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { showAlert } from '../../../../lib/sweetalert';
import { getRapatBooking, submitRapatBooking, saveDraftRapatBooking } from '../../../../services/rapatService';
import { usePegawaiLookup } from '../../../../hooks/useMasterLookups';
import { useAuth } from '../../../../contexts/AuthContext';
import { checkRole } from '../../../../utils/roleHelper';
import { RAPAT_ADMIN_ROLES } from '../../../../constants/roles';

export const MAX_FILE_BYTES = 3 * 1024 * 1024;

export const validateFile = (file) => {
    if (!file) return null;
    if (file.type !== 'application/pdf') {
        return `File "${file.name}" harus berformat PDF.`;
    }
    if (file.size > MAX_FILE_BYTES) {
        return `File "${file.name}" melebihi batas maksimal 3 MB.`;
    }
    return null;
};

/**
 * Custom Hook useBookingSubmit
 * Memisahkan state manajemen upload berkas rapat, notulensi, dan tindak lanjut
 */
export const useBookingSubmit = () => {
    const navigate = useNavigate();
    const { slug } = useParams();
    const { user } = useAuth();

    const [loading, setLoading] = useState(true);
    const [booking, setBooking] = useState(null);
    const { data: pegawaiList } = usePegawaiLookup();
    const [currentStep, setCurrentStep] = useState(1);
    const [submitting, setSubmitting] = useState(false);

    const [files, setFiles] = useState({
        undangan: null,
        daftar_hadir: null,
        notulensi_file: null,
        dokumentasi: [],
    });
    const [notulensi, setNotulensi] = useState('');
    const [statusTindakLanjut, setStatusTindakLanjut] = useState('proses');
    const [tindakLanjut, setTindakLanjut] = useState([]);

    const [tlModalOpen, setTlModalOpen] = useState(false);
    const [tlForm, setTlForm] = useState({
        uraian: '',
        penanggung_jawab_nip_baru: '',
        status: 'draft',
    });
    const [tlEditIndex, setTlEditIndex] = useState(-1);

    useEffect(() => {
        const load = async () => {
            try {
                const resB = await getRapatBooking(slug);
                const bookingData = resB.data;

                const userNipBaru = user ? (user.nip_baru || user.pegawai?.nip_baru || null) : null;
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

                if (bookingData?.notulen_content) {
                    setNotulensi(bookingData.notulen_content);
                }
                if (bookingData?.tindakLanjut && Array.isArray(bookingData.tindakLanjut)) {
                    setTindakLanjut(bookingData.tindakLanjut);
                }
            } catch (err) {
                showAlert.error('Gagal memuat data booking: ' + (err.message || 'Error'));
                navigate('/rapat/booking');
            } finally {
                setLoading(false);
            }
        };

        if (slug) {
            load();
        }
    }, [slug, user, navigate]);

    const pegawaiOptions = useMemo(() => {
        return (pegawaiList || []).map(p => ({
            value: p.nip_baru,
            label: `${p.nama_gelar || p.nama} (${p.nip_baru})`,
        }));
    }, [pegawaiList]);

    const handleSingleFileChange = (field, e) => {
        const file = e.target.files?.[0] || null;
        const err = validateFile(file);
        if (err) {
            showAlert.error(err);
            e.target.value = '';
            return;
        }
        setFiles(prev => ({ ...prev, [field]: file }));
    };

    const handleMultipleFileChange = (field, e) => {
        const selected = Array.from(e.target.files || []);
        for (const file of selected) {
            const err = validateFile(file);
            if (err) {
                showAlert.error(err);
                e.target.value = '';
                return;
            }
        }
        setFiles(prev => ({ ...prev, [field]: selected }));
    };

    const handleOpenAddTl = () => {
        setTlForm({ uraian: '', penanggung_jawab_nip_baru: '', status: 'draft' });
        setTlEditIndex(-1);
        setTlModalOpen(true);
    };

    const handleOpenEditTl = (index) => {
        const item = tindakLanjut[index];
        setTlForm({
            uraian: item.uraian || '',
            penanggung_jawab_nip_baru: item.penanggung_jawab_nip_baru || item.pic_nip_baru || '',
            status: item.status || 'draft',
        });
        setTlEditIndex(index);
        setTlModalOpen(true);
    };

    const handleSaveTl = () => {
        if (!tlForm.uraian.trim()) {
            showAlert.error('Uraian tindak lanjut wajib diisi');
            return;
        }

        const pj = (pegawaiList || []).find(p => p.nip_baru === tlForm.penanggung_jawab_nip_baru);
        const item = {
            ...tlForm,
            penanggung_jawab_nama: pj ? (pj.nama_gelar || pj.nama) : '',
        };

        if (tlEditIndex >= 0) {
            setTindakLanjut(prev => {
                const next = [...prev];
                next[tlEditIndex] = item;
                return next;
            });
        } else {
            setTindakLanjut(prev => [...prev, item]);
        }
        setTlModalOpen(false);
    };

    const handleDeleteTl = (index) => {
        setTindakLanjut(prev => prev.filter((_, i) => i !== index));
    };

    const handleSaveDraft = async () => {
        setSubmitting(true);
        try {
            const formData = new FormData();
            if (notulensi) formData.append('notulensi', notulensi);
            formData.append('status_tindak_lanjut', statusTindakLanjut);

            if (files.undangan) formData.append('undangan', files.undangan);
            if (files.daftar_hadir) formData.append('daftar_hadir', files.daftar_hadir);
            if (files.notulensi_file) formData.append('notulensi_file', files.notulensi_file);
            files.dokumentasi.forEach(f => formData.append('dokumentasi[]', f));

            tindakLanjut.forEach((tl, i) => {
                formData.append(`tindak_lanjut[${i}][uraian]`, tl.uraian);
                if (tl.penanggung_jawab_nip_baru) {
                    formData.append(`tindak_lanjut[${i}][penanggung_jawab_nip_baru]`, tl.penanggung_jawab_nip_baru);
                }
                if (tl.penanggung_jawab_nama) {
                    formData.append(`tindak_lanjut[${i}][penanggung_jawab_nama]`, tl.penanggung_jawab_nama);
                }
                formData.append(`tindak_lanjut[${i}][status]`, tl.status || 'draft');
            });

            await saveDraftRapatBooking(slug, formData);
            showAlert.success('Draf berhasil disimpan');
        } catch (err) {
            showAlert.error(err.response?.data?.message || err.message || 'Gagal menyimpan draf');
        } finally {
            setSubmitting(false);
        }
    };

    const handleSubmit = async () => {
        const confirm = await showAlert.confirm(
            'Submit Dokumen Rapat?',
            'Pastikan semua dokumen dan notulensi yang Anda masukkan sudah benar.',
            'Ya, Submit!'
        );
        if (!confirm.isConfirmed) return;

        setSubmitting(true);
        try {
            const formData = new FormData();
            if (notulensi) formData.append('notulensi', notulensi);
            formData.append('status_tindak_lanjut', statusTindakLanjut);

            if (files.undangan) formData.append('undangan', files.undangan);
            if (files.daftar_hadir) formData.append('daftar_hadir', files.daftar_hadir);
            if (files.notulensi_file) formData.append('notulensi_file', files.notulensi_file);
            files.dokumentasi.forEach(f => formData.append('dokumentasi[]', f));

            tindakLanjut.forEach((tl, i) => {
                formData.append(`tindak_lanjut[${i}][uraian]`, tl.uraian);
                if (tl.penanggung_jawab_nip_baru) {
                    formData.append(`tindak_lanjut[${i}][penanggung_jawab_nip_baru]`, tl.penanggung_jawab_nip_baru);
                }
                if (tl.penanggung_jawab_nama) {
                    formData.append(`tindak_lanjut[${i}][penanggung_jawab_nama]`, tl.penanggung_jawab_nama);
                }
                formData.append(`tindak_lanjut[${i}][status]`, tl.status || 'draft');
            });

            await submitRapatBooking(slug, formData);
            showAlert.success('Dokumen rapat berhasil disubmit');
            navigate(`/rapat/booking/view/${slug}`);
        } catch (err) {
            showAlert.error(err.response?.data?.message || err.message || 'Gagal submit dokumen');
        } finally {
            setSubmitting(false);
        }
    };

    return {
        navigate,
        slug,
        loading,
        booking,
        pegawaiList,
        currentStep,
        setCurrentStep,
        submitting,
        files,
        setFiles,
        notulensi,
        setNotulensi,
        statusTindakLanjut,
        setStatusTindakLanjut,
        tindakLanjut,
        setTindakLanjut,
        tlModalOpen,
        setTlModalOpen,
        tlForm,
        setTlForm,
        tlEditIndex,
        pegawaiOptions,
        handleSingleFileChange,
        handleMultipleFileChange,
        handleOpenAddTl,
        handleOpenEditTl,
        handleSaveTl,
        handleDeleteTl,
        handleSaveDraft,
        handleSubmit,
    };
};

export default useBookingSubmit;
