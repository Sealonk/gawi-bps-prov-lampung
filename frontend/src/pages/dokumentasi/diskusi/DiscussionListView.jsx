import React from 'react';
import PropTypes from 'prop-types';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import ActionDropdown from '../../../components/ui/ActionDropdown';
import { 
    MessageSquare, 
    ThumbsUp, 
    ThumbsDown, 
    Plus, 
    User, 
    Search, 
    TrendingUp, 
    Clock, 
    RefreshCw 
} from 'lucide-react';
import { formatTimeAgo } from '../../../lib/dateUtils';
import { renderPlainText, getAuthorName } from './useDiskusi';

/**
 * DiscussionListView Component
 * Menampilkan daftar topik diskusi dengan filter pencarian, sortir populer/terbaru, dan tombol aksi
 */
const DiscussionListView = ({
    discussions,
    filteredDiscussions,
    loading,
    searchQuery,
    setSearchQuery,
    sortBy,
    onSortChange,
    onOpenCreateModal,
    onRefresh,
    onViewDetail,
    onVote
}) => {
    const actionDropdownItems = [
        {
            label: 'Buat Diskusi Baru',
            icon: <Plus size={16} />,
            onClick: onOpenCreateModal
        },
        {
            label: 'Urutkan Paling Populer',
            icon: <TrendingUp size={16} />,
            onClick: () => onSortChange('popular')
        },
        {
            label: 'Urutkan Diskusi Terbaru',
            icon: <Clock size={16} />,
            onClick: () => onSortChange('latest')
        },
        { divider: true },
        {
            label: 'Muat Ulang Forum',
            icon: <RefreshCw size={16} />,
            onClick: onRefresh
        }
    ];

    return (
        <>
            {/* Toolbar */}
            <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto flex-1">
                    <div className="relative w-full sm:w-72">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <Input
                            type="text"
                            placeholder="Cari topik atau konten diskusi..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9 pr-3 h-10 text-sm w-full"
                        />
                    </div>

                    <div className="flex items-center gap-1.5 p-1 bg-gray-200/60 dark:bg-gray-700/60 rounded-xl text-xs font-medium w-full sm:w-auto">
                        <button
                            type="button"
                            onClick={() => onSortChange('popular')}
                            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 flex-1 sm:flex-initial justify-center ${
                                sortBy === 'popular'
                                    ? 'bg-white dark:bg-gray-800 text-primary font-bold shadow-xs'
                                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
                            }`}
                        >
                            <TrendingUp size={14} />
                            Populer
                        </button>
                        <button
                            type="button"
                            onClick={() => onSortChange('latest')}
                            className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 flex-1 sm:flex-initial justify-center ${
                                sortBy === 'latest'
                                    ? 'bg-white dark:bg-gray-800 text-primary font-bold shadow-xs'
                                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
                            }`}
                        >
                            <Clock size={14} />
                            Terbaru
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
                    <Button onClick={onOpenCreateModal} leftIcon={<Plus size={16} />}>
                        Buat Diskusi
                    </Button>
                    <ActionDropdown items={actionDropdownItems} label="Aksi Forum" />
                </div>
            </div>

            <Card className="p-5">
                <div className="space-y-4">
                    {loading ? (
                        <div className="text-center py-10 text-gray-500">Sedang memuat data...</div>
                    ) : discussions.length === 0 ? (
                        <div className="text-center py-10 text-gray-500">Belum ada diskusi. Jadilah yang pertama bertanya!</div>
                    ) : filteredDiscussions.length === 0 ? (
                        <div className="text-center py-10 text-gray-500">Tidak ada diskusi yang cocok dengan pencarian.</div>
                    ) : (
                        filteredDiscussions.map((item) => (
                            <div key={item.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow bg-white dark:bg-gray-800">
                                <div className="flex gap-4">
                                    <div className="flex flex-col items-center gap-1 min-w-[3rem]">
                                        <div className="flex flex-col items-center p-1 rounded bg-gray-50 dark:bg-gray-700 w-full">
                                            <Button variant="ghost" size="sm" onClick={() => onVote(item.id, 'like')} className="p-0 h-6 w-6">
                                                <ThumbsUp size={14} className={item.user_vote === 'like' ? 'text-blue-600' : 'text-gray-400'} />
                                            </Button>
                                            <span className="text-xs font-bold my-1">{item.likes_count || 0}</span>
                                        </div>
                                        <div className="flex flex-col items-center p-1 rounded bg-gray-50 dark:bg-gray-700 w-full mt-1">
                                            <Button variant="ghost" size="sm" onClick={() => onVote(item.id, 'dislike')} className="p-0 h-6 w-6">
                                                <ThumbsDown size={14} className={item.user_vote === 'dislike' ? 'text-red-600' : 'text-gray-400'} />
                                            </Button>
                                        </div>
                                    </div>
                                    <div className="flex-1 cursor-pointer" onClick={() => onViewDetail(item.id)}>
                                        <div className="flex justify-between items-start gap-2 mb-1">
                                            <h3 className="text-lg font-semibold text-primary hover:underline">{item.judul}</h3>
                                            <span className="text-xs text-gray-500 whitespace-nowrap">{formatTimeAgo(item.created_at)}</span>
                                        </div>
                                        <p className="text-gray-600 dark:text-gray-300 text-sm line-clamp-2 mb-2">
                                            {renderPlainText(item.konten)}
                                        </p>
                                        <div className="flex items-center gap-4 text-xs text-gray-500">
                                            <span className="flex items-center gap-1">
                                                <User size={12} /> {getAuthorName(item)}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <MessageSquare size={12} /> {item.replies_count || 0} Balasan
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </Card>
        </>
    );
};

DiscussionListView.propTypes = {
    discussions: PropTypes.array.isRequired,
    filteredDiscussions: PropTypes.array.isRequired,
    loading: PropTypes.bool.isRequired,
    searchQuery: PropTypes.string.isRequired,
    setSearchQuery: PropTypes.func.isRequired,
    sortBy: PropTypes.string.isRequired,
    onSortChange: PropTypes.func.isRequired,
    onOpenCreateModal: PropTypes.func.isRequired,
    onRefresh: PropTypes.func.isRequired,
    onViewDetail: PropTypes.func.isRequired,
    onVote: PropTypes.func.isRequired
};

export default DiscussionListView;
