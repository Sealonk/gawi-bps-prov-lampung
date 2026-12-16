export const groupPelaksanasByBlock = pelaksanas => {
  if (!Array.isArray(pelaksanas) || pelaksanas.length === 0) {
    return [];
  }

  const groups = new Map();
  const order = [];

  pelaksanas.forEach(item => {
    const bIdxRaw = item.block_index ?? 0;
    const start = item.tgl_berangkat || item.tglMulai || item.start_date || '';
    const end = item.tgl_pulang || item.tglSelesai || item.end_date || start;
    const lokasiRaw =
      item.lokasi_tujuan ||
      item.tujuan_lainnya ||
      item.tujuan ||
      item.tujuan_satuan_kerja ||
      '';

    const lokasi = lokasiRaw
      ? lokasiRaw
          .replace(/^BPS\s+Provinsi\s+Lampung\s*/i, '')
          .replace(/^BPS\s+/i, '')
          .trim()
      : '';

    const groupKey = `${bIdxRaw}|${start}|${end}|${lokasi}`;

    if (!groups.has(groupKey)) {
      order.push(groupKey);
      const isMitra = item.tipe_pelaksana === 'Mitra' || !!item.mitra_id;
      groups.set(groupKey, {
        type: isMitra ? 'mitra' : 'pegawai',
        pegawai_ids: [],
        mitra_ids: [],
        tujuan_satuan_kerja_kode: item.tujuan_satuan_kerja_kode || null,
        tujuan_lainnya: lokasi || null,
        lokasi_tujuan: item.lokasi_tujuan || lokasi || null,
        tgl_berangkat: start,
        tgl_pulang: end,
        pelaksana_label: '',
        display_names: [],
        is_ketua_tim: false,
        ketua_pelaksana_id: null
      });
    }

    const group = groups.get(groupKey);

    const isPegawai = item.tipe_pelaksana === 'Organik' || !!item.pegawai_id || !!item.pegawai;
    const currentId = isPegawai
      ? (item.pegawai?.id || item.pegawai_id || item.nip_nik)
      : (item.mitra?.id || item.mitra_id || item.nip_nik);

    if (isPegawai && currentId) {
      if (!group.pegawai_ids.includes(String(currentId))) {
        group.pegawai_ids.push(String(currentId));
      }
    } else if (!isPegawai && currentId) {
      if (!group.mitra_ids.includes(String(currentId))) {
        group.mitra_ids.push(String(currentId));
      }
    }

    if (item.is_ketua_tim) {
      if (currentId !== null) {
        group.is_ketua_tim = true;
        group.ketua_pelaksana_id = String(currentId);
      }
    }

    const namaPelaksana =
      (isPegawai && item.pegawai?.nama)
        ? item.pegawai.nama
        : (!isPegawai && item.mitra?.nama)
          ? item.mitra.nama
          : (item.nama_pelaksana || item.pelaksana_label || '');

    if (namaPelaksana) {
      if (!group.display_names.includes(namaPelaksana)) {
        group.display_names.push(namaPelaksana);
      }
      const existingNames = group.pelaksana_label
        ? group.pelaksana_label.split(',').map(x => x.trim())
        : [];
      if (!existingNames.includes(namaPelaksana)) {
        existingNames.push(namaPelaksana);
        group.pelaksana_label = existingNames.join(', ');
      }
    }
  });

  return order
    .filter(k => groups.has(k))
    .map(k => groups.get(k));
};

export const groupPelaksanas = pelaksanas => {
  if (!Array.isArray(pelaksanas) || pelaksanas.length === 0) {
    return [];
  }

  const groupsMap = new Map();

  pelaksanas.forEach(item => {
    const start = item.tgl_berangkat || item.tglMulai || item.start_date;
    const end = item.tgl_pulang || item.tglSelesai || item.end_date || start;
    const lokasiRaw =
      item.lokasi_tujuan ||
      item.tujuan_lainnya ||
      item.tujuan ||
      item.tujuan_satuan_kerja ||
      '';

    const lokasi = lokasiRaw
      ? lokasiRaw
          .replace(/^BPS\s+Provinsi\s+Lampung\s*/i, '')
          .replace(/^BPS\s+/i, '')
          .trim()
      : '';

    const key = `${lokasi}__${start}__${end}`;

    if (!groupsMap.has(key)) {
      const isMitra = item.tipe_pelaksana === 'Mitra' || !!item.mitra_id;
      groupsMap.set(key, {
        type: isMitra ? 'mitra' : 'pegawai',
        pegawai_ids: [],
        mitra_ids: [],
        tujuan_satuan_kerja_kode: item.tujuan_satuan_kerja_kode || null,
        tujuan_lainnya: lokasi || null,
        tgl_berangkat: start,
        tgl_pulang: end,
        pelaksana_label: '',
        display_names: [],
        is_ketua_tim: false,
        ketua_pelaksana_id: null
      });
    }

    const group = groupsMap.get(key);

    const isPegawai = item.tipe_pelaksana === 'Organik' || !!item.pegawai_id || !!item.pegawai;
    const currentId = isPegawai
      ? (item.pegawai?.id || item.pegawai_id || item.nip_nik)
      : (item.mitra?.id || item.mitra_id || item.nip_nik);

    if (isPegawai && currentId) {
      if (!group.pegawai_ids.includes(String(currentId))) {
        group.pegawai_ids.push(String(currentId));
      }
    } else if (!isPegawai && currentId) {
      if (!group.mitra_ids.includes(String(currentId))) {
        group.mitra_ids.push(String(currentId));
      }
    }

    if (item.is_ketua_tim) {
      if (currentId !== null) {
        group.is_ketua_tim = true;
        group.ketua_pelaksana_id = String(currentId);
      }
    }

    const namaPelaksana =
      (isPegawai && item.pegawai?.nama)
        ? item.pegawai.nama
        : (!isPegawai && item.mitra?.nama)
          ? item.mitra.nama
          : (item.nama_pelaksana || item.pelaksana_label || '');

    if (namaPelaksana) {
      if (!group.display_names.includes(namaPelaksana)) {
        group.display_names.push(namaPelaksana);
      }
      const existingNames = group.pelaksana_label
        ? group.pelaksana_label.split(',').map(x => x.trim())
        : [];
      if (!existingNames.includes(namaPelaksana)) {
        existingNames.push(namaPelaksana);
        group.pelaksana_label = existingNames.join(', ');
      }
    }
  });

  return Array.from(groupsMap.values());
};
