/**
 * Helper terpusat untuk mengekstrak ID dan nama ruangan dari data booking rapat
 * yang mendukung pemilihan 1 hingga 2 ruangan (rapat_rooms / rapat_room_ids / rapat_room_id).
 */

/**
 * Mengambil daftar ID ruangan (string) dari objek booking.
 *
 * @param {object} booking
 * @returns {string[]}
 */
export const getBookingRoomIds = (booking) => {
  if (!booking) return [];
  if (Array.isArray(booking.rapat_rooms) && booking.rapat_rooms.length > 0) {
    return booking.rapat_rooms
      .map((r) => (r?.id != null ? String(r.id) : ''))
      .filter(Boolean);
  }
  if (Array.isArray(booking.rapat_room_ids) && booking.rapat_room_ids.length > 0) {
    return booking.rapat_room_ids
      .map((id) => (id != null && id !== '' ? String(id) : ''))
      .filter(Boolean);
  }
  if (booking.rapat_room_id != null && booking.rapat_room_id !== '') {
    return [String(booking.rapat_room_id)];
  }
  return [];
};

/**
 * Mengambil gabungan nama ruangan dari objek booking (dipisahkan koma).
 *
 * @param {object} booking
 * @returns {string}
 */
export const getBookingRoomNames = (booking) => {
  if (!booking) return '';
  if (Array.isArray(booking.rapat_rooms) && booking.rapat_rooms.length > 0) {
    return booking.rapat_rooms
      .map((r) => r?.nama_room)
      .filter(Boolean)
      .join(', ');
  }
  return booking.rapat_room?.nama_room || '';
};
