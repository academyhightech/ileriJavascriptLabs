export function reserve(room, size) {
  if (!room || !Number.isSafeInteger(room.capacity) ||
      room.capacity <= 0 || !Number.isSafeInteger(room.occupied) ||
      room.occupied < 0 || room.occupied > room.capacity) {
    return "Geçersiz salon";
  }
  if (!Number.isSafeInteger(size) || size <= 0) {
    return "Geçersiz istek";
  }
  if (size > room.capacity - room.occupied) {
    return "Yer yok";
  }
  room.occupied += size;
  return "Kabul";
}

export async function loadAndReserve(loadRoom, size) {
  const room = await loadRoom();
  return reserve(room, size);
}

export async function reserveNow(room, size) {
  return reserve(room, size);
}
