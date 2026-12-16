import React, { useMemo } from "react";
import { Download, Upload, FileSpreadsheet, Network, Layers, CheckCircle2, XCircle, UserCheck, UserX } from "lucide-react";
import Layout from "../../components/layout/Layout";
import Card from "../../components/ui/Card";
import PageHeader from "../../components/ui/PageHeader";
import PageLoading from "../../components/ui/PageLoading";
import Pagination from "../../components/ui/Pagination";
import TableToolbar from "../../components/ui/TableToolbar";
import SummaryPillTabs from "../../components/ui/SummaryPillTabs";
import { checkRole } from "../../utils/roleHelper";
import { ANY_ADMIN_ROLES } from '../../constants/roles';

// Sub-komponen modular & Custom Hook
import { useTimKerja } from "./tim-kerja/hooks/useTimKerja";
import TimKerjaTable from "./tim-kerja/components/TimKerjaTable";
import TimKerjaFormModal from "./tim-kerja/components/TimKerjaFormModal";
import TimKerjaExportModal from "./tim-kerja/components/TimKerjaExportModal";

/**
 * TimKerja Page (Orchestrator)
 * 
 * Standar arsitektur GAWI: Halaman utama bertindak sebagai orchestrator layout murni.
 * Seluruh business logic, async options, dan operasi CRUD diisolasi dalam useTimKerja hook,
 * sedangkan UI form modal dan tabel dipecah ke sub-komponen terpisah.
 * 
 * Target standar baris kode: < 150 baris.
 */
const TimKerja = () => {
  const {
    user,
    hasPermission,
    filterSatkerKode,
    setFilterSatkerKode,
    filterStatus,
    setFilterStatus,
    satuanKerjaList,
    pegawaiList,
    fetchPegawai,
    initialKetuaLabel,
    data,
    loading,
    search,
    sort,
    pagination,
    handleSort,
    handleSearch,
    handlePageChange,
    rawResponse,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    isExportModalOpen,
    setIsExportModalOpen,
    exportColumns,
    setExportColumns,
    handleDownloadTemplate,
    handleUploadTemplate,
    handleProcessExport,
    handleAdd,
    handleEdit,
    handleView,
    handleDelete,
    handleSubmit,
  } = useTimKerja();

  const summary = rawResponse?.summary || {};
  const summaryTabs = useMemo(() => {
    const useKetuaMode =
      summary.aktif === undefined &&
      (summary.dengan_ketua !== undefined || summary.tanpa_ketua !== undefined);

    if (useKetuaMode) {
      return [
        {
          key: "all",
          label: "Semua",
          count: summary.total ?? pagination.total ?? 0,
          icon: <Layers size={14} />,
          variant: "emerald",
        },
        {
          key: "dengan_ketua",
          label: "Dengan Ketua",
          count: summary.dengan_ketua ?? 0,
          icon: <UserCheck size={14} />,
          variant: "teal",
        },
        {
          key: "tanpa_ketua",
          label: "Tanpa Ketua",
          count: summary.tanpa_ketua ?? 0,
          icon: <UserX size={14} />,
          variant: "amber",
        },
      ];
    }

    return [
      {
        key: "all",
        label: "Semua",
        count: summary.total ?? pagination.total ?? 0,
        icon: <Layers size={14} />,
        variant: "emerald",
      },
      {
        key: "1",
        label: "Aktif",
        count: summary.aktif ?? 0,
        icon: <CheckCircle2 size={14} />,
        variant: "teal",
      },
      {
        key: "0",
        label: "Tidak Aktif",
        count: summary.nonaktif ?? summary.tidak_aktif ?? 0,
        icon: <XCircle size={14} />,
        variant: "rose",
      },
    ];
  }, [summary, pagination.total]);

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<Network size={22} />}
          title="Master Tim Kerja"
          subtitle="Kelola struktur tim kerja satuan kerja di sini."
          breadcrumbItems={[
            { label: "Home", to: "/", icon: "home" },
            { label: "Master Data", to: "#" },
            { label: "Tim Kerja", to: "#" },
          ]}
        />

        <Card className="p-5">
          <SummaryPillTabs
            items={summaryTabs}
            activeKey={filterStatus === "" ? "all" : String(filterStatus)}
            onChange={(key) => {
              setFilterStatus(key === "all" ? "" : key);
              handlePageChange(1);
            }}
          />
          <TableToolbar
            search={search}
            onSearchChange={handleSearch}
            filterSatkerId={filterSatkerKode}
            onFilterSatkerChange={setFilterSatkerKode}
            satuanKerjaList={satuanKerjaList}
            user={user}
            onAdd={hasPermission("master.tim-kerja.create") ? handleAdd : undefined}
            addButtonLabel="Tambah"
            actionDropdownItems={[
              hasPermission("master.tim-kerja.import") && {
                key: "template",
                label: "Download Template Excel",
                icon: <Download size={16} className="text-emerald-600" />,
                onClick: handleDownloadTemplate,
              },
              hasPermission("master.tim-kerja.import") && {
                key: "upload",
                label: "Upload / Import Data Excel",
                icon: <Upload size={16} className="text-blue-600" />,
                isFileUpload: true,
                fileAccept: ".xlsx, .xls",
                onFileChange: handleUploadTemplate,
              },
              hasPermission("master.tim-kerja.export") &&
                checkRole(user, ANY_ADMIN_ROLES) && {
                  key: "export",
                  label: "Export Data Excel",
                  icon: <FileSpreadsheet size={16} className="text-amber-600" />,
                  onClick: () => setIsExportModalOpen(true),
                },
            ].filter(Boolean)}
          />

          {/* Tabel Tim Kerja */}
          <TimKerjaTable
            data={data}
            loading={loading}
            sort={sort}
            onSort={handleSort}
            pagination={pagination}
            user={user}
            hasPermission={hasPermission}
            onView={handleView}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />

          {/* Navigasi Paginasi */}
          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.lastPage || 1}
            totalItems={pagination.total}
            itemsPerPage={pagination.limit}
            onPageChange={handlePageChange}
          />
        </Card>

        {/* Modal Form Tambah/Ubah/Detail */}
        <TimKerjaFormModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          modalMode={modalMode}
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleSubmit}
          satuanKerjaList={satuanKerjaList}
          fetchPegawai={fetchPegawai}
          pegawaiList={pegawaiList}
          initialKetuaLabel={initialKetuaLabel}
        />

        {/* Modal Ekspor Data Excel */}
        <TimKerjaExportModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          exportColumns={exportColumns}
          setExportColumns={setExportColumns}
          onProcessExport={handleProcessExport}
        />
      </div>
    </Layout>
  );
};

export default TimKerja;
