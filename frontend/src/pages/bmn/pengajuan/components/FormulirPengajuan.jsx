import React from 'react';
import { ArrowLeft, CloudCheck, Send } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import Card from '../../../../components/ui/Card';
import FileUpload from '../../../../components/ui/FileUpload';
import { JENIS, LAYANAN } from '../../../../constants/bmnDemo';
import { showAlert } from '../../../../lib/sweetalert';
import FormField, { TextArea } from '../../shared/FormField';
import useFormulirPengajuan from '../hooks/useFormulirPengajuan';
import LayananCards from './LayananCards';
import PemohonSection from './PemohonSection';
import BarangPicker from './BarangPicker';
import PengembalianSection from './PengembalianSection';
import PenyerahanSection from './PenyerahanSection';
import UsulanSection from './UsulanSection';

const MAKS_LAMPIRAN = 10 * 1024 * 1024;
const LABEL_KEPERLUAN = {
  [JENIS.PEMELIHARAAN]: ['Keluhan / kerusakan', 'Misalnya: layar berkedip saat dinyalakan'],
  [JENIS.PENGEMBALIAN]: ['Catatan pengembalian', 'Misalnya: kegiatan sudah selesai'],
  [JENIS.PENGADAAN]: ['Alasan kebutuhan', 'Misalnya: jumlah perangkat belum mencukupi'],
};

const Bagian = ({ nomor, judul, children }) => (
  <Card>
    <h2 className="flex items-center gap-3 mb-4 text-base font-semibold text-gray-900 dark:text-white">
      <span className="size-7 shrink-0 rounded-full bg-primary text-white text-sm flex items-center justify-center">{nomor}</span>
      {judul}
    </h2>
    {children}
  </Card>
);

const BagianBarang = ({ form, ubah, errors, layanan }) => {
  if (layanan.key === JENIS.PENGADAAN) return <UsulanSection form={form} ubah={ubah} errors={errors} />;
  if (layanan.key === JENIS.PENGEMBALIAN) return <PengembalianSection form={form} ubah={ubah} errors={errors} />;
  return (
    <div className="space-y-5">
      {layanan.key === JENIS.PENYERAHAN && <PenyerahanSection form={form} ubah={ubah} errors={errors} />}
      <BarangPicker
        jenis={layanan.key}
        banyak={layanan.banyak}
        ids={form.daftar_barang_ids}
        onChange={(ids) => ubah({ daftar_barang_ids: ids })}
        error={errors.daftar_barang_ids}
      />
    </div>
  );
};

const FormulirPengajuan = ({ onTerkirim, onKembali }) => {
  const { form, ubah, pilihLayanan, nomor, errors, statusDraft, memuat, kirim, proses } = useFormulirPengajuan({ onTerkirim });
  const layanan = LAYANAN.find((l) => l.key === form.jenis_pengajuan);
  const [labelKeperluan, contohKeperluan] = LABEL_KEPERLUAN[form.jenis_pengajuan] ?? ['Keperluan', 'Misalnya: rapat koordinasi'];

  const handleLampiran = (file) => {
    if (file && (!/\.(pdf|jpe?g|png)$/i.test(file.name) || file.size > MAKS_LAMPIRAN)) {
      showAlert.warning('Lampiran harus PDF, JPG, atau PNG dengan ukuran maksimal 10 MB.');
      return;
    }
    ubah({ file_lampiran: file?.name ?? null, ukuran_lampiran: file?.size ?? null });
  };

  if (memuat) return <Card className="py-14 text-center text-sm text-gray-500">Memuat draft...</Card>;

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); kirim(); }} className="space-y-5">
      <Bagian nomor={1} judul="Jenis layanan">
        <LayananCards value={form.jenis_pengajuan} onChange={pilihLayanan} error={errors.jenis_pengajuan} />
      </Bagian>

      {layanan && (
        <>
          <Bagian nomor={2} judul="Pemohon">
            <PemohonSection form={form} ubah={ubah} nomor={nomor} error={errors.pemohon_nip_baru} />
          </Bagian>
          <Bagian nomor={3} judul={layanan.key === JENIS.PENGADAAN ? 'Barang yang diusulkan' : 'Barang'}>
            <BagianBarang form={form} ubah={ubah} errors={errors} layanan={layanan} />
          </Bagian>
          <Bagian nomor={4} judul="Keterangan">
            <div className="space-y-4">
              <FormField label={labelKeperluan} required htmlFor="keperluan" error={errors.keperluan}>
                <TextArea id="keperluan" value={form.keperluan} onChange={(e) => ubah({ keperluan: e.target.value })} placeholder={contohKeperluan} />
              </FormField>
              <FileUpload
                label="Lampiran (opsional)"
                accept=".pdf,.jpg,.jpeg,.png"
                helperText="PDF, JPG, atau PNG, maksimal 10 MB. Pada demo hanya nama file yang dicatat."
                value={form.file_lampiran ? { name: form.file_lampiran, size: form.ukuran_lampiran ?? 0 } : null}
                onChange={handleLampiran}
              />
            </div>
          </Bagian>
        </>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        <p aria-live="polite" className="mr-auto flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
          {statusDraft === 'menyimpan' && 'Menyimpan draft...'}
          {statusDraft === 'gagal' && 'Draft gagal disimpan. Ubah isian untuk mencoba lagi.'}
          {statusDraft instanceof Date && (
            <>
              <CloudCheck size={16} className="text-emerald-600" />
              Draft tersimpan pukul {statusDraft.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
            </>
          )}
        </p>
        <Button type="button" intent="cancel" leftIcon={<ArrowLeft size={16} />} onClick={onKembali}>Kembali</Button>
        <Button type="submit" intent="submit" leftIcon={<Send size={16} />} disabled={!layanan || proses}>Kirim Pengajuan</Button>
      </div>
    </form>
  );
};

export default FormulirPengajuan;
