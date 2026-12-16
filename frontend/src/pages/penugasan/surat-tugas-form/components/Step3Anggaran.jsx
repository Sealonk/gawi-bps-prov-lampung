import React from 'react';
import PropTypes from 'prop-types';
import Select from '../../../../components/ui/Select';
import SearchableSelect from '../../../../components/ui/SearchableSelect';
import Input from '../../../../components/ui/Input';

/**
 * Step 3: Pembebanan Anggaran Surat Tugas
 */
const Step3Anggaran = ({
    formData,
    setFormData,
    programOptions,
    kegiatanOptions,
    outputOptions,
    subOutputOptions,
    komponenOptions,
    subKomponenOptions,
    akunOptions
}) => {
    const isPembebanan = formData.ada_pembebanan === 'ya';
    const sumberAnggaranList = ['DIPA-BPS Provinsi', 'DIPA-BPS Kabupaten/Kota', 'Lainnya'];

    return (
        <div className="space-y-6">
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Apakah kegiatan ini dibebankan pada anggaran? *
                </label>
                <div className="flex items-center gap-6">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-sm">
                        <input
                            type="radio"
                            name="ada_pembebanan"
                            value="ya"
                            checked={isPembebanan}
                            onChange={() => setFormData(prev => ({ ...prev, ada_pembebanan: 'ya' }))}
                        />
                        <span>Ya, Ada Pembebanan Anggaran</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer text-sm">
                        <input
                            type="radio"
                            name="ada_pembebanan"
                            value="tidak"
                            checked={!isPembebanan}
                            onChange={() => setFormData(prev => ({
                                ...prev,
                                ada_pembebanan: 'tidak',
                                sumber_anggaran: '',
                                program: '',
                                kegiatan: '',
                                output: '',
                                sub_output: '',
                                komponen: '',
                                sub_komponen: '',
                                akun: '',
                                kode_anggaran: ''
                            }))}
                        />
                        <span>Tidak (Bukan Pembebanan DIPA)</span>
                    </label>
                </div>
            </div>

            {isPembebanan && (
                <div className="space-y-4 p-4 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50/50 dark:bg-gray-800/30">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                Sumber Anggaran *
                            </label>
                            <Select
                                value={formData.sumber_anggaran}
                                onChange={(e) => setFormData(prev => ({ ...prev, sumber_anggaran: e.target.value }))}
                                required={isPembebanan}
                            >
                                <option value="">Pilih Sumber Anggaran</option>
                                {sumberAnggaranList.map(item => (
                                    <option key={item} value={item}>{item}</option>
                                ))}
                            </Select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                Program
                            </label>
                            <SearchableSelect
                                options={programOptions}
                                value={formData.program}
                                onChange={(val) => setFormData(prev => ({ ...prev, program: val }))}
                                placeholder="Pilih Program..."
                                disabled={!formData.tahun_anggaran}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                Kegiatan
                            </label>
                            <SearchableSelect
                                options={kegiatanOptions}
                                value={formData.kegiatan}
                                onChange={(val) => setFormData(prev => ({ ...prev, kegiatan: val }))}
                                placeholder="Pilih Kegiatan..."
                                disabled={!formData.program}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                Output (KRO)
                            </label>
                            <SearchableSelect
                                options={outputOptions}
                                value={formData.output}
                                onChange={(val) => setFormData(prev => ({ ...prev, output: val }))}
                                placeholder="Pilih Output..."
                                disabled={!formData.kegiatan}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                Sub Output (RO)
                            </label>
                            <SearchableSelect
                                options={subOutputOptions}
                                value={formData.sub_output}
                                onChange={(val) => setFormData(prev => ({ ...prev, sub_output: val }))}
                                placeholder="Pilih Sub Output..."
                                disabled={!formData.output}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                Komponen
                            </label>
                            <SearchableSelect
                                options={komponenOptions}
                                value={formData.komponen}
                                onChange={(val) => setFormData(prev => ({ ...prev, komponen: val }))}
                                placeholder="Pilih Komponen..."
                                disabled={!formData.sub_output}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                Sub Komponen
                            </label>
                            <SearchableSelect
                                options={subKomponenOptions}
                                value={formData.sub_komponen}
                                onChange={(val) => setFormData(prev => ({ ...prev, sub_komponen: val }))}
                                placeholder="Pilih Sub Komponen..."
                                disabled={!formData.komponen}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                Akun
                            </label>
                            <SearchableSelect
                                options={akunOptions}
                                value={formData.akun}
                                onChange={(val) => setFormData(prev => ({ ...prev, akun: val }))}
                                placeholder="Pilih Akun..."
                                disabled={!formData.sub_komponen}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            Kode Pembebanan Anggaran Lengkap (Otomatis)
                        </label>
                        <Input
                            type="text"
                            value={formData.kode_anggaran || '-'}
                            disabled
                            className="bg-gray-100 dark:bg-gray-700 font-mono text-xs cursor-not-allowed"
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
    programOptions: PropTypes.array.isRequired,
    kegiatanOptions: PropTypes.array.isRequired,
    outputOptions: PropTypes.array.isRequired,
    subOutputOptions: PropTypes.array.isRequired,
    komponenOptions: PropTypes.array.isRequired,
    subKomponenOptions: PropTypes.array.isRequired,
    akunOptions: PropTypes.array.isRequired
};

export default Step3Anggaran;
