import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Tag, Calendar, Search, RefreshCw, Copy, Check, Filter, History } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import ActionDropdown from '../../components/ui/ActionDropdown';
import PageLoading from '../../components/ui/PageLoading';
import api from '../../lib/axios';
import { showAlert } from '../../lib/sweetalert';

const TYPE_LABELS = {
  added: { label: 'Added', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300' },
  fixed: { label: 'Fixed', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' },
  changed: { label: 'Changed', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' },
  removed: { label: 'Removed', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' },
  security: { label: 'Security', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300' },
};

const formatTanggalRilis = (raw) => {
  if (!raw) return '';
  const s = String(raw).trim();
  try {
    const d = new Date(s);
    if (isNaN(d.getTime())) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
        const [y, m, day] = s.split('-');
        const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        const dayNum = Number(day);
        const mIdx = Number(m) - 1;
        if (mIdx >= 0 && mIdx < 12) {
          return `${dayNum} ${months[mIdx]} ${y}`;
        }
      }
      return s;
    }
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return s;
  }
};

const LogPerubahan = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedVersion, setSelectedVersion] = useState('');
  const [copied, setCopied] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/master/configs/by-key/CHANGE_LOGS');
      const raw = res.data?.data?.value;
      if (Array.isArray(raw)) {
        setLogs(raw);
      } else if (typeof raw === 'string') {
        try {
          const parsed = JSON.parse(raw);
          setLogs(Array.isArray(parsed) ? parsed : []);
        } catch {
          setLogs([]);
        }
      } else {
        setLogs([]);
      }
    } catch (error) {
      console.warn('Failed to fetch remote changelogs', error);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter((release) => {
      const matchesVersion = !selectedVersion || release.version === selectedVersion;
      if (!matchesVersion) return false;

      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const versionMatch = String(release.version).toLowerCase().includes(q);
      const titleMatch = String(release.title || '').toLowerCase().includes(q);
      const changesMatch = (release.changes || []).some(
        c => (c.description || '').toLowerCase().includes(q) || (c.scope || '').toLowerCase().includes(q)
      );

      return versionMatch || titleMatch || changesMatch;
    });
  }, [logs, search, selectedVersion]);

  const handleCopyLatest = () => {
    if (logs.length > 0) {
      const latest = logs[0];
      const text = `GAWI v${latest.version} (${latest.date})\n${latest.title || ''}\n` +
        (latest.changes || []).map(c => `- [${c.type.toUpperCase()}] (${c.scope || 'General'}): ${c.description}`).join('\n');
      navigator.clipboard.writeText(text);
      setCopied(true);
      showAlert.success('Ringkasan log versi terbaru berhasil disalin ke clipboard');
      setTimeout(() => setCopied(false), 2000);
    } else {
      showAlert.info('Belum ada log perubahan yang dapat disalin');
    }
  };

  const actionDropdownItems = [
    {
      label: copied ? 'Tersalin!' : 'Salin Log Versi Terbaru',
      icon: copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />,
      onClick: handleCopyLatest
    },
    {
      label: 'Muat Ulang Riwayat',
      icon: <RefreshCw size={16} />,
      onClick: fetchLogs
    },
    { divider: true },
    {
      label: 'Tampilkan Semua Rilis',
      onClick: () => {
        setSelectedVersion('');
        setSearch('');
      }
    }
  ];

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        {/* Header */}
        <PageHeader
          icon={<History size={22} />}
          title="Log Perubahan"
          subtitle="Riwayat pembaruan, perbaikan bug, dan penambahan fitur aplikasi GAWI."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Pusat Informasi', to: '#' },
            { label: 'Log Perubahan', to: '/dokumentasi/log-perubahan' }
          ]}
        />

        {/* Toolbar */}
        <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto flex-1">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
              <Input
                type="text"
                placeholder="Cari deskripsi, fitur, atau versi..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-3 h-10 text-sm w-full"
              />
            </div>

            <div className="w-full sm:w-48">
              <Select
                value={selectedVersion}
                onChange={(e) => setSelectedVersion(e.target.value)}
              >
                <option value="">Semua Versi</option>
                {logs.map((item) => (
                  <option key={item.version} value={item.version}>
                    Versi {item.version}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
            <Button
              variant="outline"
              onClick={handleCopyLatest}
              className="flex items-center gap-1.5"
            >
              {copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
              <span>Salin Terkini</span>
            </Button>
            <ActionDropdown items={actionDropdownItems} label="Aksi Rilis" />
          </div>
        </div>

        {/* Changelog Cards Timeline */}
        {filteredLogs.length === 0 && !loading ? (
          <Card className="p-8 text-center">
            <FileText size={40} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
            <p className="text-gray-500 dark:text-gray-400">
              {search || selectedVersion
                ? 'Tidak ada log perubahan yang cocok dengan pencarian Anda.'
                : 'Belum ada catatan log perubahan rilis di database.'}
            </p>
          </Card>
        ) : (
          <div className="space-y-5">
            {filteredLogs.map((release, idx) => (
              <Card key={idx} className="p-5 overflow-hidden transition-all hover:border-primary/40 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-4 border-b border-gray-100 dark:border-gray-700/80">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1.5 px-3 py-1 rounded-xl text-sm font-bold bg-primary text-white shadow-xs">
                      <Tag size={14} />
                      v{release.version}
                    </span>
                    {release.title && (
                      <h3 className="text-base font-bold text-gray-900 dark:text-white">
                        {release.title}
                      </h3>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                    <Calendar size={14} className="text-gray-400" />
                    <span>Rilis: {formatTanggalRilis(release.date)}</span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {(release.changes || []).map((change, cIdx) => {
                    const typeInfo = TYPE_LABELS[change.type] || TYPE_LABELS.added;
                    return (
                      <div key={cIdx} className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                        <span className={`inline-block text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shrink-0 mt-0.5 ${typeInfo.color}`}>
                          {typeInfo.label}
                        </span>
                        <div className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                          {change.scope && (
                            <span className="inline-block font-mono text-xs font-semibold bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded mr-2">
                              {change.scope}
                            </span>
                          )}
                          <span>{change.description}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default LogPerubahan;
