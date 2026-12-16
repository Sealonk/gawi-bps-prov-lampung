import React from 'react';
import PropTypes from 'prop-types';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import { Database, AlertTriangle, Trash2, RotateCcw, X } from 'lucide-react';

/**
 * BackupRestoreModal Component
 * Menampilkan modal buat backup, konfirmasi restore, dan konfirmasi hapus cadangan
 */
const BackupRestoreModal = ({
    isOpen,
    onClose,
    modalType,
    selectedBackup,
    backupType,
    setBackupType,
    onCreateBackup,
    onRestore,
    onDelete
}) => {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                modalType === 'create' ? 'Buat Backup Baru' :
                modalType === 'restore' ? 'Konfirmasi Restore' : 'Konfirmasi Hapus'
            }
            className="animate-modal-slide-up"
        >
            {modalType === 'create' && (
                <div className="space-y-4">
                    <p className="text-gray-600 dark:text-gray-300">
                        Pilih jenis backup yang ingin Anda buat.
                    </p>
                    <div className="space-y-2">
                        <label className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                            <input 
                                type="radio" 
                                name="backupType" 
                                value="database" 
                                checked={backupType === 'database'}
                                onChange={(e) => setBackupType(e.target.value)}
                                className="mr-3"
                            />
                            <div>
                                <div className="font-medium">Database (Schema + Data)</div>
                                <div className="text-xs text-gray-500">Backup struktur dan isi data database</div>
                            </div>
                        </label>
                        <label className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                            <input 
                                type="radio" 
                                name="backupType" 
                                value="structure" 
                                checked={backupType === 'structure'}
                                onChange={(e) => setBackupType(e.target.value)}
                                className="mr-3"
                            />
                            <div>
                                <div className="font-medium">Struktur Saja</div>
                                <div className="text-xs text-gray-500">Hanya backup struktur (schema) tanpa data</div>
                            </div>
                        </label>
                    </div>
                    <div className="flex justify-end gap-2 mt-4">
                        <Button variant="outline" onClick={onClose} leftIcon={<X size={16} />}>
                            Batal
                        </Button>
                        <Button onClick={onCreateBackup} intent="submit" leftIcon={<Database size={16} />}>
                            Mulai Backup
                        </Button>
                    </div>
                </div>
            )}

            {modalType === 'restore' && selectedBackup && (
                <div className="space-y-4">
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg flex gap-3 text-yellow-800 dark:text-yellow-200">
                        <AlertTriangle className="flex-shrink-0" />
                        <div className="text-sm">
                            <strong>Peringatan!</strong> Proses restore akan menimpa data saat ini dengan data dari backup 
                            <span className="font-mono mx-1">{selectedBackup.filename}</span>. 
                            Tindakan ini tidak dapat dibatalkan.
                        </div>
                    </div>
                    <div className="text-sm text-gray-700 dark:text-gray-300">
                        Jenis backup: <span className="font-medium">
                            {String(selectedBackup.type || (selectedBackup.filename?.includes('backup-structure-') ? 'structure' : 'database')).toLowerCase() === 'structure'
                                ? 'Struktur Saja'
                                : 'Database (Schema + Data)'}
                        </span>
                    </div>
                    <div className="flex justify-end gap-2 mt-4">
                        <Button variant="outline" onClick={onClose} leftIcon={<X size={16} />}>
                            Batal
                        </Button>
                        <Button variant="danger" onClick={onRestore} leftIcon={<RotateCcw size={16} />}>
                            Ya, Restore Data
                        </Button>
                    </div>
                </div>
            )}

            {modalType === 'delete' && selectedBackup && (
                <div className="space-y-4">
                    <p className="text-gray-600 dark:text-gray-300">
                        Apakah Anda yakin ingin menghapus file backup <span className="font-semibold">{selectedBackup.filename}</span>?
                    </p>
                    <div className="flex justify-end gap-2 mt-4">
                        <Button variant="outline" onClick={onClose} leftIcon={<X size={16} />}>
                            Batal
                        </Button>
                        <Button variant="danger" onClick={onDelete} leftIcon={<Trash2 size={16} />}>
                            Hapus
                        </Button>
                    </div>
                </div>
            )}
        </Modal>
    );
};

BackupRestoreModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    modalType: PropTypes.string.isRequired,
    selectedBackup: PropTypes.object,
    backupType: PropTypes.string.isRequired,
    setBackupType: PropTypes.func.isRequired,
    onCreateBackup: PropTypes.func.isRequired,
    onRestore: PropTypes.func.isRequired,
    onDelete: PropTypes.func.isRequired
};

export default BackupRestoreModal;
