import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import PageLoading from '../../components/ui/PageLoading';
import PermohonanFormBase from './PermohonanFormBase';
import { getPermohonanDetail } from '../../services/perjalananDinasService';
import { groupPelaksanasByBlock } from '../../lib/pelaksanaUtils';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { PERJADIN_VERIFY_ALLOWED_ROLES, PERJADIN_VERIFY_ADMIN_ROLES, PERJADIN_PPK_ROLES, PERJADIN_SDM_ROLES } from '../../constants/roles';
import { showAlert } from '../../lib/sweetalert';

const PermohonanVerify = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [initialData, setInitialData] = useState(null);
  const [permohonanId, setPermohonanId] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!slug) return;
      if (!checkRole(user, PERJADIN_VERIFY_ALLOWED_ROLES)) {
        showAlert.error('Akses Ditolak', 'Anda tidak memiliki akses untuk verifikasi permohonan.');
        navigate('/penugasan/permohonan');
        return;
      }
      try {
        const res = await getPermohonanDetail(slug);
        const data = res.data || res;
        setPermohonanId(data.id);

        const hasPembebanan =
          (data.sumber_anggaran && String(data.sumber_anggaran).trim() !== '') ||
          (data.kode_anggaran && String(data.kode_anggaran).trim() !== '');
        const canVerify =
          checkRole(user, PERJADIN_VERIFY_ADMIN_ROLES) ||
          (checkRole(user, PERJADIN_PPK_ROLES) && hasPembebanan) ||
          (checkRole(user, PERJADIN_SDM_ROLES) && !hasPembebanan);
        if (!canVerify) {
          showAlert.error('Akses Ditolak', 'Anda tidak memiliki akses untuk verifikasi permohonan ini.');
          navigate('/penugasan/permohonan');
          return;
        }

        let pelaksana = [];
        if (Array.isArray(data.pelaksanas) && data.pelaksanas.length > 0) {
          pelaksana = groupPelaksanasByBlock(data.pelaksanas);
        } else if (Array.isArray(data.pelaksana)) {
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
        }

        setInitialData({
          satuan_kerja_kode: data.satuan_kerja_kode || '',
          judul: data.judul || '',
          tujuan_kegiatan: data.tujuan_kegiatan || '',
          output_kegiatan: data.output_kegiatan || '',
          ada_pembebanan:
            typeof data.ada_pembebanan !== 'undefined'
              ? data.ada_pembebanan
              : data.sumber_anggaran
              ? 'ya'
              : 'tidak',
          sumber_anggaran: data.sumber_anggaran || '',
          tahun_anggaran: data.tahun_anggaran || new Date().getFullYear(),
          program: data.program || '',
          kegiatan: data.kegiatan || '',
          output: data.output || '',
          sub_output: data.sub_output || '',
          komponen: data.komponen || '',
          sub_komponen: data.sub_komponen || '',
          akun: data.akun || '',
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
  }, [slug, user, navigate]);

  if (!initialData) {
    return (
      <Layout>
        <PageLoading visible={true} message="Memuat data verifikasi..." />
      </Layout>
    );
  }

  return (
    <PermohonanFormBase
      mode="verify"
      initialData={initialData}
      onSubmit={() => {}}
      onBack={() => navigate('/perjalanan-dinas/permohonan')}
      permohonanId={permohonanId}
      slug={slug}
    />
  );
};

export default PermohonanVerify;
