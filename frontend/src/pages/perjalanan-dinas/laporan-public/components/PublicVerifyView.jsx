import React from 'react';
import PropTypes from 'prop-types';
import Card from '../../../../components/ui/Card';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import { ArrowRight, FileCheck } from 'lucide-react';

/**
 * PublicVerifyView Component
 * Tampilan verifikasi nomor surat tugas sebelum mengakses form laporan
 */
const PublicVerifyView = ({ noSuratInput, setNoSuratInput, handleVerify, loading }) => {
    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
            <Card className="max-w-md w-full p-6 space-y-6">
                <div className="text-center space-y-2">
                    <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto">
                        <FileCheck size={24} />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                        Laporan Perjalanan Dinas
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Masukkan Nomor Surat Tugas yang tertera pada lembar penugasan Anda untuk melanjutkan pengisian laporan.
                    </p>
                </div>

                <div className="space-y-4">
                    <Input
                        label="Nomor Surat Tugas"
                        value={noSuratInput}
                        onChange={(e) => setNoSuratInput(e.target.value)}
                        placeholder="Contoh: B-123/18000/VS.100/2026"
                        required
                    />

                    <Button
                        type="button"
                        onClick={handleVerify}
                        disabled={loading || !noSuratInput.trim()}
                        className="w-full justify-center"
                        rightIcon={<ArrowRight size={18} />}
                    >
                        {loading ? 'Memverifikasi...' : 'Lanjutkan ke Formulir'}
                    </Button>
                </div>
            </Card>
        </div>
    );
};

PublicVerifyView.propTypes = {
    noSuratInput: PropTypes.string.isRequired,
    setNoSuratInput: PropTypes.func.isRequired,
    handleVerify: PropTypes.func.isRequired,
    loading: PropTypes.bool
};

export default PublicVerifyView;
