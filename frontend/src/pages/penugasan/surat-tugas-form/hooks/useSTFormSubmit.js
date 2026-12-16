import { useState } from 'react';
import { showAlert } from '../../../../lib/sweetalert';
import {
    createSuratTugas,
    updateSuratTugas,
    savePelaksana,
    createLaporan
} from '../../../../services/perjalananDinasService';

/**
 * Custom Sub-Hook untuk menangani proses submit Form Wizard Surat Tugas,
 * sinkronisasi daftar pelaksana, serta auto-pembuatan draft laporan beranggaran.
 */
export const useSTFormSubmit = ({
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
}) => {
    const [loading, setLoading] = useState(false);

    const buildPelaksanaPayload = () => ({
        pegawai: pelaksanaList
            .filter(p => p.type === 'pegawai')
            .map(p => ({
                pegawai_id: p.pegawai_id,
                nip_nik: p.nip_nik || p.pegawai_id,
                tipe_pelaksana: 'Organik',
                status_kehadiran: p.status_kehadiran,
                is_ketua_tim: p.is_ketua_tim
            })),
        mitra: pelaksanaList
            .filter(p => p.type === 'mitra')
            .map(p => ({
                mitra_id: p.mitra_id,
                nip_nik: p.nip_nik || p.mitra_id,
                tipe_pelaksana: 'Mitra',
                status_kehadiran: p.status_kehadiran,
                is_ketua_tim: p.is_ketua_tim
            }))
    });

    const autoCreateDraftLaporan = async (savedId) => {
        try {
            const pembuatId = user?.nip_baru || user?.pegawai?.nip_baru || null;
            const ketua = pelaksanaList.find(p => p.is_ketua_tim && p.type === 'pegawai');
            const ketuaId = ketua?.pegawai_id || ketua?.nip_nik || null;
            if (!pembuatId || !ketuaId) return;

            const lap = new FormData();
            lap.append('surat_tugas_id', savedId);
            lap.append('pembuat_laporan_nip_baru', pembuatId);
            lap.append('ketua_tim_nip_baru', ketuaId);
            lap.append('status_laporan', 'draft');
            await createLaporan(lap);
        } catch (err) {
            console.error('Gagal membuat draft laporan otomatis:', err);
        }
    };

    const handleSubmit = async (e, isDraft = false) => {
        if (e) e.preventDefault();
        setLoading(true);

        try {
            if (!isDraft && pelaksanaList.length === 0) {
                showAlert.error('Pilih minimal satu pelaksana');
                return;
            }

            const locations = (formData.lokasi_tujuan || []).filter(l => l !== 'Lainnya');
            if (formData.lokasi_tujuan.includes('Lainnya') && lokasiLainnya.trim()) {
                locations.push(lokasiLainnya.trim());
            }

            const baseData = {
                ...formData,
                no_surat: getFullNoSuratPreview(),
                status: isDraft ? 0 : 1,
                mengingat: mengingatItems.map(item => item.trim()).filter(Boolean),
                lokasi_tujuan: locations.join(', ')
            };

            let payload;
            if (formData.file_surat_tugas instanceof File) {
                payload = new FormData();
                Object.keys(baseData).forEach(key => {
                    if (key !== 'pelaksana') payload.append(key, baseData[key] === null ? '' : baseData[key]);
                });
                if (mode === 'edit') payload.append('_method', 'PUT');
            } else {
                payload = { ...baseData, pelaksana: [] };
            }

            let savedId = suratTugasId;
            if (mode === 'create') {
                const response = await createSuratTugas(payload);
                savedId = response.data?.id || response.id;
            } else {
                await updateSuratTugas(slug, payload);
            }

            if (savedId && pelaksanaList.length > 0) {
                await savePelaksana(savedId, buildPelaksanaPayload());

                if (mode === 'create' && !isDraft && formData.ada_pembebanan === 'ya') {
                    await autoCreateDraftLaporan(savedId);
                }
            }

            const successMsg = isDraft
                ? 'Data disimpan sebagai draft'
                : (mode === 'edit' ? 'Data berhasil diperbarui' : 'Data berhasil ditambahkan');
            showAlert.success(successMsg);
            navigate('/penugasan/surat-tugas');
        } catch (error) {
            console.error('Gagal menyimpan surat tugas:', error);
            showAlert.error(error?.response?.data?.message || 'Gagal menyimpan data');
        } finally {
            setLoading(false);
        }
    };

    return { loading, handleSubmit };
};

export default useSTFormSubmit;
