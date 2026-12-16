import { useState } from 'react';
import { showAlert } from '../../../../lib/sweetalert';

const INITIAL_NEW_PELAKSANA = {
    type: 'pegawai',
    id: '',
    name: '',
    jabatan: '',
    golongan: '',
    pangkat: ''
};

/**
 * Custom Sub-Hook untuk mengelola daftar pelaksana pada Form Wizard Surat Tugas
 * (tambah, ubah, hapus, dan penetapan ketua tim).
 */
export const useSTFormPelaksana = () => {
    const [pelaksanaList, setPelaksanaList] = useState([]);
    const [editingIndex, setEditingIndex] = useState(null);
    const [isPelaksanaModalOpen, setIsPelaksanaModalOpen] = useState(false);
    const [newPelaksana, setNewPelaksana] = useState(INITIAL_NEW_PELAKSANA);

    const handleSavePelaksana = () => {
        if (!newPelaksana.id) return;

        const duplicate = pelaksanaList.some((p, idx) =>
            idx !== editingIndex &&
            (p.pegawai_id === newPelaksana.id || p.mitra_id === newPelaksana.id || p.nip_nik === newPelaksana.id)
        );
        if (duplicate) {
            showAlert.error('Pegawai/Mitra sudah ada dalam daftar');
            return;
        }

        const item = {
            pegawai_id: newPelaksana.type === 'pegawai' ? newPelaksana.id : null,
            mitra_id: newPelaksana.type === 'mitra' ? newPelaksana.id : null,
            nip_nik: newPelaksana.id,
            tipe_pelaksana: newPelaksana.type === 'pegawai' ? 'Organik' : 'Mitra',
            name: newPelaksana.name,
            type: newPelaksana.type,
            status_kehadiran: 0,
            is_ketua_tim: pelaksanaList.length === 0 && editingIndex === null,
            jabatan: newPelaksana.jabatan || '',
            golongan: newPelaksana.golongan || '',
            pangkat: newPelaksana.pangkat || ''
        };

        const nextList = editingIndex !== null
            ? pelaksanaList.map((p, idx) => (idx === editingIndex ? { ...item, is_ketua_tim: p.is_ketua_tim } : p))
            : [...pelaksanaList, item];

        setPelaksanaList(nextList);
        setIsPelaksanaModalOpen(false);
        setEditingIndex(null);
        setNewPelaksana(INITIAL_NEW_PELAKSANA);
    };

    const handleEditPelaksana = (index) => {
        const item = pelaksanaList[index];
        setEditingIndex(index);
        setNewPelaksana({
            type: item.type,
            id: item.type === 'pegawai' ? item.pegawai_id : item.mitra_id,
            name: item.name,
            jabatan: item.jabatan || '',
            golongan: item.golongan || '',
            pangkat: item.pangkat || ''
        });
        setIsPelaksanaModalOpen(true);
    };

    const handleRemovePelaksana = (index) => {
        const next = [...pelaksanaList];
        const wasKetua = next[index].is_ketua_tim;
        next.splice(index, 1);
        if (wasKetua && next.length > 0) next[0].is_ketua_tim = true;
        setPelaksanaList(next);
    };

    const handleSetKetua = (index) => {
        setPelaksanaList(pelaksanaList.map((p, i) => ({ ...p, is_ketua_tim: i === index })));
    };

    return {
        pelaksanaList,
        setPelaksanaList,
        editingIndex,
        isPelaksanaModalOpen,
        setIsPelaksanaModalOpen,
        newPelaksana,
        setNewPelaksana,
        handleSavePelaksana,
        handleEditPelaksana,
        handleRemovePelaksana,
        handleSetKetua
    };
};

export default useSTFormPelaksana;
