import React, { useMemo } from "react";
import { Download, Upload, FileSpreadsheet, Layers, Calendar } from "lucide-react";
import Layout from "../../components/layout/Layout";
import Card from "../../components/ui/Card";
import PageHeader from "../../components/ui/PageHeader";
import PageLoading from "../../components/ui/PageLoading";
import Pagination from "../../components/ui/Pagination";
import TableToolbar from "../../components/ui/TableToolbar";
import SummaryPillTabs from "../../components/ui/SummaryPillTabs";
import Select from "../../components/ui/Select";
import { checkRole } from "../../utils/roleHelper";
import { ANY_ADMIN_ROLES } from '../../constants/roles';

// Sub-komponen modular & Custom Hook
import { usePok } from "./pok/hooks/usePok";
import PokTable from "./pok/components/PokTable";
import PokFormModal from "./pok/components/PokFormModal";

/**
 * POK Page (Orchestrator)
 * 
 * Standar arsitektur GAWI: Halaman utama bertindak sebagai orchestrator layout murni.
 * Seluruh business logic, options, dan operasi CRUD diisolasi dalam usePok hook,
 * sedangkan UI form modal dan tabel dipecah ke sub-komponen terpisah.
 * 
 * Target standar baris kode: < 150 baris.
 */
const POK = () => {
  const {
    user,
    hasPermission,
    filterSatkerId,
    setFilterSatkerId,
    filterTahun,
    setFilterTahun,
    yearOptions,
    satuanKerjaList,
    data,
    loading,
    search,
    pagination,
    handleSearch,
    handlePageChange,
    rawResponse,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    formData,
    setFormData,
    handleCreate,
    handleEdit,
    handleView,
    handleDuplicate,
    handleDelete,
    handleSubmit,
    handleExportData,
    handleDownloadTemplate,
    handleUploadTemplate,
  } = usePok();

  const summary = rawResponse?.summary || {};
  const summaryTabs = useMemo(() => {
    const yearVariants = ["blue", "teal", "indigo", "violet", "amber"];
    const byTahun = summary.by_tahun || summary.per_tahun || {};
    const sortedYears = Array.isArray(yearOptions)
      ? [...yearOptions].sort((a, b) => Number(b) - Number(a)).slice(0, 5)
      : [];

    const tabs = [
      {
        key: "all",
        label: "Semua Tahun",
        count: summary.total ?? pagination.total ?? 0,
        icon: <Layers size={14} />,
        variant: "emerald",
      },
      ...sortedYears.map((year, idx) => {
        const key = String(year);
        const countFromSummary = byTahun[key] ?? byTahun[Number(year)] ?? summary[`tahun_${key}`];
        return {
          key,
          label: `Tahun ${key}`,
          count: countFromSummary !== undefined ? countFromSummary : (String(filterTahun) === key ? pagination.total : undefined),
          icon: <Calendar size={14} />,
          variant: yearVariants[idx % yearVariants.length],
        };
      }),
    ];

    return tabs;
  }, [summary, yearOptions, filterTahun, pagination.total]);

  return (
    <Layout>
      <PageLoading visible={loading} />
      <div className="space-y-6">
        <PageHeader
          icon={<Layers size={22} />}
          title="Master POK"
          subtitle="Kelola Petunjuk Operasional Kegiatan (POK) anggaran di sini."
          breadcrumbItems={[
            { label: "Home", to: "/", icon: "home" },
            { label: "Master Data", to: "#" },
            { label: "POK", to: "#" },
          ]}
        />

        <Card className="p-5">
          <SummaryPillTabs
            items={summaryTabs}
            activeKey={filterTahun ? String(filterTahun) : "all"}
            onChange={(key) => {
              setFilterTahun(key === "all" ? "" : key);
              handlePageChange(1);
            }}
          />
          <TableToolbar
            search={search}
            onSearchChange={handleSearch}
            filterSatkerId={filterSatkerId}
            onFilterSatkerChange={setFilterSatkerId}
            satuanKerjaList={satuanKerjaList.map((s) => ({
              kode: s.kode_satuan_kerja || s.kode,
              nama: s.nama_satuan_kerja || s.nama,
            }))}
            user={user}
            extraFilters={
              <div className="w-full md:w-36">
                <Select
                  value={filterTahun}
                  onChange={(e) => setFilterTahun(e.target.value)}
                >
                  <option value="">Semua Tahun</option>
                  {yearOptions.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </Select>
              </div>
            }
            onAdd={hasPermission("master.pok.create") ? handleCreate : undefined}
            addButtonLabel="Tambah"
            actionDropdownItems={[
              hasPermission("master.pok.import") && {
                key: "template",
                label: "Download Template Excel",
                icon: <Download size={16} className="text-emerald-600" />,
                onClick: handleDownloadTemplate,
              },
              hasPermission("master.pok.import") && {
                key: "upload",
                label: "Upload / Import Data Excel",
                icon: <Upload size={16} className="text-blue-600" />,
                isFileUpload: true,
                fileAccept: ".xlsx, .xls",
                onFileChange: handleUploadTemplate,
              },
              hasPermission("master.pok.export") &&
                checkRole(user, ANY_ADMIN_ROLES) && {
                  key: "export",
                  label: "Export Data Excel",
                  icon: <FileSpreadsheet size={16} className="text-amber-600" />,
                  onClick: handleExportData,
                },
            ].filter(Boolean)}
          />

          {/* Tabel POK */}
          <PokTable
            data={data}
            loading={loading}
            pagination={pagination}
            user={user}
            hasPermission={hasPermission}
            onView={handleView}
            onEdit={handleEdit}
            onDuplicate={handleDuplicate}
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

        {/* Modal Form Tambah/Ubah/Detail POK */}
        <PokFormModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          modalMode={modalMode}
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleSubmit}
          satuanKerjaList={satuanKerjaList}
        />
      </div>
    </Layout>
  );
};

export default POK;
