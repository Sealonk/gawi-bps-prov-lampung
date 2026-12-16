import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import PageLoading from '../../components/ui/PageLoading';
import LaporanCreate from './LaporanCreate';
import { getLaporanDetail } from '../../services/perjalananDinasService';

/**
 * Halaman wrapper untuk mengedit Laporan Perjalanan Dinas menggunakan LaporanCreate.
 */
const LaporanEdit = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [initialData, setInitialData] = useState(null);
  const [laporanId, setLaporanId] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!slug) return;
      try {
        const data = await getLaporanDetail(slug);
        setLaporanId(data.id);
        setInitialData(data);
      } catch (error) {
        console.error('Failed to fetch laporan detail for edit:', error);
      }
    };

    fetchData();
  }, [slug]);

  if (!initialData) {
    return (
      <Layout>
        <PageLoading visible={true} message="Memuat formulir laporan..." />
      </Layout>
    );
  }

  return (
    <LaporanCreate
      mode="edit"
      laporanId={laporanId}
      laporanSlug={slug}
      initialData={initialData}
      onBack={() => navigate('/perjalanan-dinas/laporan')}
    />
  );
};

export default LaporanEdit;
