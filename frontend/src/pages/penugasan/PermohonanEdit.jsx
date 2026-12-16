import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { permohonanListKey } from '../../services/perjalananDinasService';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import PageLoading from '../../components/ui/PageLoading';
import PermohonanFormBase from './PermohonanFormBase';
import {
  getPermohonanDetail,
  updatePermohonan,
  submitPermohonan
} from '../../services/perjalananDinasService';
import { groupPelaksanasByBlock } from '../../lib/pelaksanaUtils';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { ADMIN_ROLES } from '../../constants/roles';
import { showAlert } from '../../lib/sweetalert';

const PermohonanEdit = () => {
  const queryClient = useQueryClient();
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [initialData, setInitialData] = useState(null);
  const [permohonanId, setPermohonanId] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!slug) return;
      try {
        const res = await getPermohonanDetail(slug);
        const data = res.data || res;

        // Restriction Check
        const isAdmin = checkRole(user, ADMIN_ROLES);
        const isEditableStatus = data.status === 'draft' || data.status === 'reject';
        const userNipBaru = user?.pegawai?.nip_baru;
        const pembuatNip = data.pembuat?.nip_baru || data.pembuat_nip_baru;
        const isOwner = !!userNipBaru && !!pembuatNip && String(pembuatNip) === String(userNipBaru);

        if (!isAdmin && (!isEditableStatus || !isOwner)) {
          showAlert.error(
            'Akses Ditolak',
            'Hanya permohonan dengan status DRAFT/REJECT yang dapat diedit oleh pembuatnya.'
          );
          navigate('/perjalanan-dinas/permohonan');
          return;
        }

        setPermohonanId(data.id);

        let pelaksana = [];
        if (Array.isArray(data.pelaksana)) {
          pelaksana = data.pelaksana;
        } else if (typeof data.pelaksana === 'string') {
          try {
            const parsed = JSON.parse(data.pelaksana);
            if (Array.isArray(parsed)) {
              pelaksana = parsed;
            }
          } catch {
            pelaksana = [];
          }
        } else if (Array.isArray(data.pelaksanas) && data.pelaksanas.length > 0) {
          pelaksana = groupPelaksanasByBlock(data.pelaksanas);
        }

        setInitialData({
          satuan_kerja_kode: data.satuan_kerja_kode || user?.satuan_kerja_kode || '',
          judul: data.judul || '',
          tujuan_kegiatan: data.tujuan_kegiatan || '',
          output_kegiatan: data.output_kegiatan || '',
          ada_pembebanan:
            data.ada_pembebanan ||
            (data.sumber_anggaran || data.kode_anggaran ? 'ya' : 'tidak'),
          sumber_anggaran: data.sumber_anggaran || '',
          tahun_anggaran: data.tahun_anggaran || new Date().getFullYear(),
          program: data.kode_program || data.program || '',
          kegiatan: data.kode_kegiatan || data.kegiatan || '',
          output: data.kode_output || data.output || '',
          sub_output: data.kode_sub_output || data.sub_output || '',
          komponen: data.kode_komponen || data.komponen || '',
          sub_komponen: data.kode_sub_komponen || data.sub_komponen || '',
          akun: data.kode_akun || data.akun || '',
          kode_anggaran: data.kode_anggaran || '',
          pelaksana,
          menimbang: data.menimbang || '',
          mengingat: data.mengingat || ''
        });
      } catch (error) {
        console.error('Failed to fetch permohonan detail:', error);
      }
    };
    fetchData();
  }, [slug, navigate, user]);

  const handleSubmit = async payload => {
    if (!slug) return;
    const { status, ...rest } = payload;
    await updatePermohonan(slug, rest);
    void queryClient.invalidateQueries({ queryKey: permohonanListKey });

    if (status === 'submit') {
      await submitPermohonan(slug);
      void queryClient.invalidateQueries({ queryKey: permohonanListKey });
    }
  };

  if (!initialData) {
    return (
      <Layout>
        <PageLoading visible={true} message="Memuat formulir permohonan..." />
      </Layout>
    );
  }

  return (
    <PermohonanFormBase
      mode="edit"
      initialData={initialData}
      onSubmit={handleSubmit}
      onBack={() => navigate('/perjalanan-dinas/permohonan')}
      permohonanId={permohonanId}
      slug={slug}
    />
  );
};

export default PermohonanEdit;
