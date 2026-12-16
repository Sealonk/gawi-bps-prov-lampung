import React from 'react';
import PropTypes from 'prop-types';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import SearchableSelect from '../../../../components/ui/SearchableSelect';

/**
 * Step 3: Pembebanan Anggaran POK
 */
const Step3Anggaran = ({
  formData,
  setFormData,
  isReadOnly,
  programOptions,
  kegiatanOptions,
  outputOptions,
  subOutputOptions,
  komponenOptions,
  subKomponenOptions,
  akunOptions
}) => {
  const adaPembebanan = formData.ada_pembebanan === 'ya';

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Apakah Kegiatan Ini Dibebankan pada Anggaran? *
        </label>
        <div className="flex items-center gap-6">
          <label className="inline-flex items-center gap-2 cursor-pointer text-sm">
            <input
              type="radio"
              name="ada_pembebanan"
              value="ya"
              checked={adaPembebanan}
              disabled={isReadOnly}
              onChange={(e) => setFormData((prev) => ({ ...prev, ada_pembebanan: e.target.value }))}
              className="text-primary focus:ring-primary"
            />
            <span>Ya, Dibebankan ke DIPA / POK</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer text-sm">
            <input
              type="radio"
              name="ada_pembebanan"
              value="tidak"
              checked={!adaPembebanan}
              disabled={isReadOnly}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  ada_pembebanan: e.target.value,
                  sumber_anggaran: '',
                  program: '',
                  kegiatan: '',
                  output: '',
                  sub_output: '',
                  komponen: '',
                  sub_komponen: '',
                  akun: '',
                  kode_anggaran: ''
                }))
              }
              className="text-primary focus:ring-primary"
            />
            <span>Tidak (Non-Budgeter)</span>
          </label>
        </div>
      </div>

      {adaPembebanan && (
        <div className="space-y-4 p-4 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50/50 dark:bg-gray-800/40">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Sumber Anggaran
              </label>
              <Input
                type="text"
                value={formData.sumber_anggaran}
                onChange={(e) => setFormData((prev) => ({ ...prev, sumber_anggaran: e.target.value }))}
                placeholder="Contoh: DIPA BPS Provinsi Lampung"
                disabled={isReadOnly}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Program
              </label>
              <SearchableSelect
                options={programOptions}
                value={formData.program || ''}
                onChange={(val) =>
                  setFormData((prev) => ({
                    ...prev,
                    program: val,
                    kegiatan: '',
                    output: '',
                    sub_output: '',
                    komponen: '',
                    sub_komponen: '',
                    akun: ''
                  }))
                }
                placeholder="Pilih Program"
                disabled={isReadOnly}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Kegiatan
              </label>
              <SearchableSelect
                options={kegiatanOptions}
                value={formData.kegiatan || ''}
                onChange={(val) =>
                  setFormData((prev) => ({
                    ...prev,
                    kegiatan: val,
                    output: '',
                    sub_output: '',
                    komponen: '',
                    sub_komponen: '',
                    akun: ''
                  }))
                }
                placeholder="Pilih Kegiatan"
                disabled={isReadOnly || !formData.program}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Output
              </label>
              <SearchableSelect
                options={outputOptions}
                value={formData.output || ''}
                onChange={(val) =>
                  setFormData((prev) => ({
                    ...prev,
                    output: val,
                    sub_output: '',
                    komponen: '',
                    sub_komponen: '',
                    akun: ''
                  }))
                }
                placeholder="Pilih Output"
                disabled={isReadOnly || !formData.kegiatan}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Sub Output
              </label>
              <SearchableSelect
                options={subOutputOptions}
                value={formData.sub_output || ''}
                onChange={(val) =>
                  setFormData((prev) => ({
                    ...prev,
                    sub_output: val,
                    komponen: '',
                    sub_komponen: '',
                    akun: ''
                  }))
                }
                placeholder="Pilih Sub Output"
                disabled={isReadOnly || !formData.output}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Komponen
              </label>
              <SearchableSelect
                options={komponenOptions}
                value={formData.komponen || ''}
                onChange={(val) =>
                  setFormData((prev) => ({
                    ...prev,
                    komponen: val,
                    sub_komponen: '',
                    akun: ''
                  }))
                }
                placeholder="Pilih Komponen"
                disabled={isReadOnly || !formData.sub_output}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Sub Komponen
              </label>
              <SearchableSelect
                options={subKomponenOptions}
                value={formData.sub_komponen || ''}
                onChange={(val) =>
                  setFormData((prev) => ({
                    ...prev,
                    sub_komponen: val,
                    akun: ''
                  }))
                }
                placeholder="Pilih Sub Komponen"
                disabled={isReadOnly || !formData.komponen}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Akun
              </label>
              <SearchableSelect
                options={akunOptions}
                value={formData.akun || ''}
                onChange={(val) => setFormData((prev) => ({ ...prev, akun: val }))}
                placeholder="Pilih Akun"
                disabled={isReadOnly || !formData.sub_komponen}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Kode Anggaran Lengkap
            </label>
            <Input
              type="text"
              name="kode_anggaran"
              disabled
              value={formData.kode_anggaran}
              className="bg-gray-100 dark:bg-gray-700 cursor-not-allowed font-mono text-xs"
            />
          </div>
        </div>
      )}
    </div>
  );
};

Step3Anggaran.propTypes = {
  formData: PropTypes.object.isRequired,
  setFormData: PropTypes.func.isRequired,
  isReadOnly: PropTypes.bool.isRequired,
  programOptions: PropTypes.array.isRequired,
  kegiatanOptions: PropTypes.array.isRequired,
  outputOptions: PropTypes.array.isRequired,
  subOutputOptions: PropTypes.array.isRequired,
  komponenOptions: PropTypes.array.isRequired,
  subKomponenOptions: PropTypes.array.isRequired,
  akunOptions: PropTypes.array.isRequired
};

export default Step3Anggaran;
