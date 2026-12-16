import React from 'react';
import PropTypes from 'prop-types';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import RichTextEditor from '../../../components/ui/RichTextEditor';
import { 
    MessageSquare, 
    ThumbsUp, 
    ThumbsDown, 
    Plus, 
    ArrowLeft, 
    Send, 
    RefreshCw, 
    Clock 
} from 'lucide-react';
import { formatTimeAgo } from '../../../lib/dateUtils';
import { getAuthorName } from './useDiskusi';
import { RichContentView } from './RichContentView';

/**
 * DiscussionDetailView Component
 * Menampilkan detail satu topik pembahasan beserta daftar balasan dan form balasan cepat
 */
const DiscussionDetailView = ({
    user,
    currentDiscussion,
    onBackToList,
    onRefreshDetail,
    onOpenReplyModal,
    onVote,
    replyContent,
    setReplyContent,
    onSendReply
}) => {
    return (
        <div className="space-y-6">
            {/* Detail Toolbar Container */}
            <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onBackToList}
                        leftIcon={<ArrowLeft size={16} />}
                    >
                        Kembali ke Daftar Diskusi
                    </Button>
                    <span className="text-xs text-gray-500 dark:text-gray-400 hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-gray-800/80 border border-gray-200/60 dark:border-gray-700/60">
                        <Clock size={12} className="text-primary" />
                        {currentDiscussion ? formatTimeAgo(currentDiscussion.created_at) : ''}
                    </span>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                    <Button
                        onClick={onOpenReplyModal}
                        leftIcon={<MessageSquare size={16} />}
                    >
                        Tulis Balasan
                    </Button>
                    <Button
                        variant="outline"
                        onClick={onRefreshDetail}
                        leftIcon={<RefreshCw size={16} />}
                    >
                        Muat Ulang
                    </Button>
                </div>
            </div>

            {/* Main Post Card */}
            <Card className="p-6 overflow-hidden relative border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
                {currentDiscussion && (
                    <>
                        {/* Author & Meta Bar */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-gray-700/80">
                            <div className="flex items-center gap-3">
                                <div className="size-12 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 text-primary font-black flex items-center justify-center shrink-0 border border-primary/30 text-lg shadow-2xs">
                                    {getAuthorName(currentDiscussion).charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <div className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                        <span>{getAuthorName(currentDiscussion)}</span>
                                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/25">
                                            Penulis Topik
                                        </span>
                                    </div>
                                    <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-0.5">
                                        <Clock size={12} /> Dipublikasikan {formatTimeAgo(currentDiscussion.created_at)}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 self-start sm:self-center">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                                    <MessageSquare size={13} />
                                    {currentDiscussion?.replies?.length || 0} Tanggapan
                                </span>
                            </div>
                        </div>

                        {/* Topic Title & Body */}
                        <div className="py-6">
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-5 leading-snug">
                                {currentDiscussion.judul}
                            </h2>
                            <div className="p-5 sm:p-6 rounded-2xl bg-gray-50/80 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 shadow-2xs">
                                <RichContentView content={currentDiscussion.konten} />
                            </div>
                        </div>

                        {/* Action & Vote Bar */}
                        <div className="pt-4 border-t border-gray-100 dark:border-gray-700/80 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <div className="inline-flex items-center rounded-xl bg-gray-100/90 dark:bg-gray-800 p-1 border border-gray-200 dark:border-gray-700">
                                    <button
                                        type="button"
                                        onClick={() => onVote(currentDiscussion.id, 'like', true)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                                            currentDiscussion.user_vote === 'like'
                                                ? 'bg-blue-600 text-white shadow-xs'
                                                : 'text-gray-600 dark:text-gray-300 hover:text-blue-600'
                                        }`}
                                    >
                                        <ThumbsUp size={14} />
                                        <span>Setuju ({currentDiscussion.likes_count || 0})</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onVote(currentDiscussion.id, 'dislike', true)}
                                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                                            currentDiscussion.user_vote === 'dislike'
                                                ? 'bg-red-600 text-white shadow-xs'
                                                : 'text-gray-600 dark:text-gray-300 hover:text-red-600'
                                        }`}
                                    >
                                        <ThumbsDown size={14} />
                                    </button>
                                </div>
                            </div>

                            <Button
                                onClick={onOpenReplyModal}
                                leftIcon={<MessageSquare size={16} />}
                            >
                                Balas Diskusi Ini
                            </Button>
                        </div>
                    </>
                )}
            </Card>

            {/* Replies Section */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <MessageSquare size={18} className="text-primary" />
                        <span>Semua Balasan & Komentar ({currentDiscussion?.replies?.length || 0})</span>
                    </h3>
                </div>

                {(!currentDiscussion?.replies || currentDiscussion.replies.length === 0) ? (
                    <Card className="p-8 text-center border border-gray-200/80 dark:border-gray-700/80">
                        <div className="size-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3 border border-primary/20 shadow-2xs">
                            <MessageSquare size={24} />
                        </div>
                        <p className="text-base font-bold text-gray-800 dark:text-gray-200">Belum ada balasan untuk diskusi ini.</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Jadilah yang pertama memberikan solusi atau tanggapan!</p>
                        <Button
                            onClick={onOpenReplyModal}
                            variant="outline"
                            className="mt-4 inline-flex items-center gap-2"
                            leftIcon={<Plus size={14} />}
                        >
                            Tulis Balasan Pertama
                        </Button>
                    </Card>
                ) : (
                    currentDiscussion.replies.map((reply, idx) => (
                        <Card
                            key={reply.id || idx}
                            className="p-5 sm:p-6 border-l-4 border-l-primary/70 hover:border-l-primary transition-colors border-y border-r border-gray-200/80 dark:border-gray-700/80 shadow-2xs"
                        >
                            <div className="flex justify-between items-start mb-4 gap-2">
                                <div className="flex items-center gap-3">
                                    <div className="size-9 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-bold flex items-center justify-center text-sm border border-gray-200 dark:border-gray-600">
                                        {getAuthorName(reply).charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <span className="font-bold text-sm text-gray-900 dark:text-white">{getAuthorName(reply)}</span>
                                        <span className="text-[11px] text-gray-500 dark:text-gray-400 block flex items-center gap-1 mt-0.5">
                                            <Clock size={11} />
                                            {formatTimeAgo(new Date(reply.created_at))}
                                        </span>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => onVote(reply.id, 'like', true)}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors border cursor-pointer ${
                                        reply.likes_count > 0
                                            ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 border-blue-200 dark:border-blue-800'
                                            : 'bg-gray-50 dark:bg-gray-800 text-gray-500 border-gray-200 dark:border-gray-700 hover:text-blue-600'
                                    }`}
                                >
                                    <ThumbsUp size={12} />
                                    <span>{reply.likes_count || 0}</span>
                                </button>
                            </div>

                            <div className="pl-0 sm:pl-12">
                                <div className="p-4 rounded-xl bg-gray-50/60 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-700/60">
                                    <RichContentView content={reply.konten} />
                                </div>
                            </div>
                        </Card>
                    ))
                )}

                {/* Quick Inline Reply Card */}
                <Card className="p-5 sm:p-6 border border-primary/20 dark:border-primary/30 bg-gradient-to-r from-primary/5 via-primary/5 to-transparent shadow-2xs">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="size-9 rounded-xl bg-primary text-white font-bold flex items-center justify-center text-sm shadow-sm shadow-primary/30">
                            {(user?.pegawai?.nama || user?.nama || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-gray-900 dark:text-white">Tulis Tanggapan Cepat</h4>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Membalas sebagai <strong>{user?.pegawai?.nama || user?.nama || 'Pengguna'}</strong>
                            </p>
                        </div>
                    </div>
                    
                    <div className="mt-3">
                        <RichTextEditor
                            value={replyContent}
                            onChange={(c) => setReplyContent(c)}
                            placeholder="Ketik tanggapan, panduan, atau solusi Anda di sini..."
                        />
                    </div>

                    <div className="flex justify-end gap-2 mt-4">
                        <Button
                            type="button"
                            onClick={onSendReply}
                            leftIcon={<Send size={15} />}
                        >
                            Kirim Balasan
                        </Button>
                    </div>
                </Card>
            </div>
        </div>
    );
};

DiscussionDetailView.propTypes = {
    user: PropTypes.object,
    currentDiscussion: PropTypes.object,
    onBackToList: PropTypes.func.isRequired,
    onRefreshDetail: PropTypes.func.isRequired,
    onOpenReplyModal: PropTypes.func.isRequired,
    onVote: PropTypes.func.isRequired,
    replyContent: PropTypes.string.isRequired,
    setReplyContent: PropTypes.func.isRequired,
    onSendReply: PropTypes.func.isRequired
};

export default DiscussionDetailView;
