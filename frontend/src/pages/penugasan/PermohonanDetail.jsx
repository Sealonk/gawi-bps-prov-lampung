import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import PageLoading from '../../components/ui/PageLoading';
import PermohonanFormBase from './PermohonanFormBase';
import { getPermohonanDetail } from '../../services/perjalananDinasService';
import { groupPelaksanasByBlock } from '../../lib/pelaksanaUtils';

const PermohonanDetail = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [initialData, setInitialData] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!slug) return;
      try {
        const res = await getPermohonanDetail(slug);
        const data = res.data || res;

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
          pelaksana
        });
      } catch (error) {
        console.error('Failed to fetch permohonan detail:', error);
      }
    };
    fetchData();
  }, [slug]);

  if (!initialData) {
    return (
      <Layout>
        <PageLoading visible={true} message="Memuat detail permohonan..." />
      </Layout>
    );
  }

  return (
    <PermohonanFormBase
      mode="view"
      initialData={initialData}
      onSubmit={() => {}}
      onBack={() => navigate('/penugasan/permohonan')}
    />
  );
};

export default PermohonanDetail;
