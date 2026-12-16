import React from 'react';
import PropTypes from 'prop-types';
import Card from '../../../../components/ui/Card';
import { Calendar, Clock, MapPin, Video, Users } from 'lucide-react';

const formatTanggal = (val) => {
    if (!val) return '-';
    const d = new Date(val);
    if (isNaN(d)) return String(val);
    return d.toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
};

const formatJam = (val) => {
    if (!val) return '-';
    return String(val).slice(0, 5).replace(':', '.') + ' WIB';
};

const resolveNamaPegawai = (relasi, nip, list) => {
    if (relasi?.nama || relasi?.nama_gelar) return relasi.nama_gelar || relasi.nama;
    if (!nip) return '-';
    const found = (list || []).find(p => String(p.nip_baru) === String(nip));
    return found ? (found.nama_gelar || found.nama) : nip;
};

/**
 * Step 1: Informasi Umum Rapat
 */
const Step1InfoUmum = ({ booking, pegawaiList }) => {
    if (!booking) return null;

    return (
        <Card className="space-y-6">
            <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {booking.nama_kegiatan || '-'}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Satuan Kerja: {booking.satuanKerja?.nama || booking.satuan_kerja_kode || '-'}
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
                    <Calendar size={18} className="text-primary flex-shrink-0" />
                    <div>
                        <div className="text-xs text-gray-500">Tanggal Pelaksanaan</div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">
                            {formatTanggal(booking.tanggal)}
                            {booking.tanggal_selesai && booking.tanggal_selesai !== booking.tanggal && (
                                ` s/d ${formatTanggal(booking.tanggal_selesai)}`
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
                    <Clock size={18} className="text-primary flex-shrink-0" />
                    <div>
                        <div className="text-xs text-gray-500">Waktu</div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">
                            {formatJam(booking.waktu_mulai)} - {formatJam(booking.waktu_selesai)}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
                    {booking.jenis_rapat === 'online' ? (
                        <Video size={18} className="text-primary flex-shrink-0" />
                    ) : (
                        <MapPin size={18} className="text-primary flex-shrink-0" />
                    )}
                    <div>
                        <div className="text-xs text-gray-500">
                            {booking.jenis_rapat === 'online' ? 'Media Online' : 'Lokasi / Ruangan'}
                        </div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">
                            {booking.jenis_rapat === 'online'
                                ? (booking.zoomAccount?.nama_account || 'Zoom Meeting')
                                : (booking.rapatRoom?.nama_room || 'Ruang Rapat')}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
                    <Users size={18} className="text-primary flex-shrink-0" />
                    <div>
                        <div className="text-xs text-gray-500">Estimasi Peserta</div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">
                            {booking.jumlah_peserta ? `${booking.jumlah_peserta} Orang` : '-'}
                        </div>
                    </div>
                </div>
            </div>

            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                    <div className="text-xs text-gray-500">Penanggung Jawab</div>
                    <div className="font-medium text-gray-900 dark:text-gray-100">
                        {resolveNamaPegawai(booking.penanggungJawab, booking.penanggung_jawab_nip_baru, pegawaiList)}
                    </div>
                </div>
                <div>
                    <div className="text-xs text-gray-500">Pemimpin Rapat</div>
                    <div className="font-medium text-gray-900 dark:text-gray-100">
                        {resolveNamaPegawai(booking.pemimpinRapat, booking.pemimpin_rapat_nip_baru, pegawaiList)}
                    </div>
                </div>
                <div>
                    <div className="text-xs text-gray-500">Notulis</div>
                    <div className="font-medium text-gray-900 dark:text-gray-100">
                        {resolveNamaPegawai(booking.notulis, booking.notulis_nip_baru, pegawaiList)}
                    </div>
                </div>
            </div>
        </Card>
    );
};

Step1InfoUmum.propTypes = {
    booking: PropTypes.object,
    pegawaiList: PropTypes.array.isRequired
};

export default Step1InfoUmum;
