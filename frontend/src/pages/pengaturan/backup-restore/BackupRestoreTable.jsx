import React from 'react';
import PropTypes from 'prop-types';
import Button from '../../../components/ui/Button';
import { 
    Download, 
    RotateCcw, 
    Trash2, 
    HardDrive, 
    CheckCircle, 
    XCircle, 
    FileText,
    ChevronUp,
    ChevronDown
} from 'lucide-react';
import { formatBytes, getBackupDate } from './useBackupRestore';

/**
 * BackupRestoreTable Component
 * Tabel daftar berkas cadangan dengan tombol download, restore, dan delete berikon
 */
const BackupRestoreTable = ({
    data,
    loading,
    sort,
    onSort,
    onDownload,
    onOpenModal
}) => {
    return (
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs">
            <table className="w-full text-sm text-left">
                <thead className="bg-slate-100/90 dark:bg-gray-800 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
                    <tr>
                        <th className="px-4 py-2 font-semibold tracking-wider cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors" onClick={() => onSort('filename')}>
                            <div className="flex items-center gap-2">
                                Nama File
                                <span className="text-gray-400">
                                    {sort.key === 'filename' && (sort.order === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
                                </span>
                            </div>
                        </th>
                        <th className="px-4 py-2 font-semibold tracking-wider cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors" onClick={() => onSort('created_at')}>
                            <div className="flex items-center gap-2">
                                Tanggal
                                <span className="text-gray-400">
                                    {sort.key === 'created_at' && (sort.order === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
                                </span>
                            </div>
                        </th>
                        <th className="px-4 py-2 font-semibold tracking-wider">Ukuran</th>
                        <th className="px-4 py-2 font-semibold tracking-wider">Tipe</th>
                        <th className="px-4 py-2 font-semibold tracking-wider">Status</th>
                        <th className="px-4 py-2 font-semibold tracking-wider text-center">Aksi</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {loading ? (
                        Array.from({ length: 5 }).map((_, index) => (
                            <tr key={index} className="animate-pulse bg-white dark:bg-gray-800">
                                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48"></div></td>
                                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div></td>
                                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16"></div></td>
                                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16"></div></td>
                                <td className="px-4 py-2"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16"></div></td>
                                <td className="px-4 py-2"><div className="h-8 w-24 bg-gray-200 dark:bg-gray-700 rounded mx-auto"></div></td>
                            </tr>
                        ))
                    ) : data.length === 0 ? (
                        <tr>
                            <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                                <div className="flex flex-col items-center justify-center gap-2">
                                    <HardDrive size={32} className="text-gray-300" />
                                    <p>Tidak ada data backup ditemukan</p>
                                </div>
                            </td>
                        </tr>
                    ) : (
                        data.map((item, index) => {
                            const backupDate = getBackupDate(item);
                            const t = String(item.type || (item.filename?.includes('backup-structure-') ? 'structure' : 'database')).toLowerCase();
                            const isStructure = t === 'structure';

                            return (
                                <tr key={index} className="bg-white dark:bg-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                                    <td className="px-4 py-2 text-sm font-medium text-gray-900 dark:text-white">
                                        <div className="flex items-center gap-2">
                                            <FileText size={16} className="text-gray-400" />
                                            {item.filename}
                                        </div>
                                    </td>
                                    <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                                        {backupDate ? (
                                            <div className="flex flex-col">
                                                <span className="font-medium">
                                                    {backupDate.toLocaleDateString('id-ID', {
                                                        day: 'numeric', month: 'long', year: 'numeric',
                                                        timeZone: 'Asia/Jakarta'
                                                    })}
                                                </span>
                                                <span className="text-xs text-gray-500">
                                                    {backupDate.toLocaleTimeString('id-ID', {
                                                        hour: '2-digit', minute: '2-digit',
                                                        timeZone: 'Asia/Jakarta'
                                                    }).replace('.', ':')} WIB
                                                </span>
                                            </div>
                                        ) : '-'}
                                    </td>
                                    <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 font-mono">
                                        {formatBytes(item.size)}
                                    </td>
                                    <td className="px-4 py-2 text-sm">
                                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${isStructure ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300' : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'}`}>
                                            {isStructure ? 'Struktur Saja' : 'Database (Schema + Data)'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-2 text-sm">
                                        {!item.status || item.status === 'success' ? (
                                            <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                                                <CheckCircle size={14} /> Sukses
                                            </span>
                                        ) : (
                                            <span className="flex items-center gap-1 text-red-600 dark:text-red-400">
                                                <XCircle size={14} /> Gagal
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-2">
                                        <div className="flex justify-center gap-2">
                                            <Button
                                                intent="view"
                                                title="Download"
                                                onClick={() => onDownload(item)}
                                                leftIcon={<Download size={16} />}
                                            >
                                                Unduh
                                            </Button>
                                            <Button
                                                intent="verify"
                                                title="Restore"
                                                onClick={() => onOpenModal('restore', item)}
                                                leftIcon={<RotateCcw size={16} />}
                                            >
                                                Pulihkan
                                            </Button>
                                            <Button
                                                intent="delete"
                                                title="Hapus"
                                                onClick={() => onOpenModal('delete', item)}
                                                leftIcon={<Trash2 size={16} />}
                                            >
                                                Hapus
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
        </div>
    );
};

BackupRestoreTable.propTypes = {
    data: PropTypes.array.isRequired,
    loading: PropTypes.bool.isRequired,
    sort: PropTypes.object.isRequired,
    onSort: PropTypes.func.isRequired,
    onDownload: PropTypes.func.isRequired,
    onOpenModal: PropTypes.func.isRequired
};

export default BackupRestoreTable;
