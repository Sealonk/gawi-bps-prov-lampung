import React from 'react';
import Card from '../../../../components/ui/Card';
import { CheckCircle2 } from 'lucide-react';

/**
 * PublicSuccessView Component
 * Tampilan konfirmasi keberhasilan pengiriman laporan publik
 */
const PublicSuccessView = () => {
    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
            <Card className="max-w-md w-full p-8 text-center space-y-4">
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 size={36} />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    Laporan Berhasil Terkirim!
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                    Terima kasih telah mengisi laporan perjalanan dinas. Data laporan dan bukti dukung telah tersimpan di sistem BPS untuk proses verifikasi.
                </p>
                <div className="pt-4 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-400">
                    Anda dapat menutup halaman ini.
                </div>
            </Card>
        </div>
    );
};

export default PublicSuccessView;
