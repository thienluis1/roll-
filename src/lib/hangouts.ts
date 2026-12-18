export type HangoutCategory = 'squad' | 'mau-a' | 'nearby';

export type HangoutSpot = {
  id: string;
  name: string;
  nameEn: string;
  area: string;
  category: HangoutCategory;
  rarity: 0 | 1 | 2 | 3 | 4;
  coordinates?: string;
  addressNoteVi: string;
  addressNoteEn: string;
  vibeVi: string;
  vibeEn: string;
  quipVi: string;
  quipEn: string;
  art: string;
};

export const HANGOUT_CATEGORIES: Array<{
  id: 'all' | HangoutCategory;
  labelVi: string;
  labelEn: string;
}> = [
  { id: 'all', labelVi: 'Tất cả địa điểm', labelEn: 'All spots' },
  { id: 'squad', labelVi: 'Nhà anh em', labelEn: 'Squad houses' },
  { id: 'mau-a', labelVi: 'Trung tâm Mậu A', labelEn: 'Mau A center' },
  { id: 'nearby', labelVi: 'Các xã xung quanh', labelEn: 'Nearby communes' },
];

export const HANGOUT_SPOTS: HangoutSpot[] = [
  {
    id: 'nha-thenmenly',
    name: 'Nhà Thenmenly',
    nameEn: 'Thenmenly House',
    area: 'Mậu A',
    category: 'squad',
    rarity: 4,
    coordinates: '21.875044935152445, 104.70457261649305',
    addressNoteVi: '21.875045, 104.704573 · Mậu A',
    addressNoteEn: '21.875045, 104.704573 · Mau A',
    vibeVi: 'Tụ tập hội bạn · Chơi game · Chém gió hết nước chấm',
    vibeEn: 'Squad HQ · Gaming · All-day hangout',
    quipVi: 'Cứ tụ tập nhà Thenmenly là auto vui quên lối về.',
    quipEn: 'Squad HQ unlocked — instant good vibes.',
    art: 'hangouts/nha-thenmenly.svg',
  },
  {
    id: 'nha-tang-do',
    name: 'Nhà Tăng Đơ',
    nameEn: 'Tang Do House',
    area: 'Mậu A',
    category: 'squad',
    rarity: 3,
    coordinates: '21.87393313778434, 104.70425722082037',
    addressNoteVi: '21.873933, 104.704257 · Mậu A',
    addressNoteEn: '21.873933, 104.704257 · Mau A',
    vibeVi: 'Tụ tập anh em · Trà đá · Rủ kèo đi lượn',
    vibeEn: 'Friend meetup · Iced tea · Hangout base',
    quipVi: 'Qua nhà Tăng Đơ gọi đồ ăn vặt rồi bàn kèo ngay.',
    quipEn: 'Drop by Tang Do house and plan the night.',
    art: 'hangouts/nha-tang-do.svg',
  },
  {
    id: 'nha-tam-do',
    name: 'Nhà Tâm Đơ',
    nameEn: 'Tam Do House',
    area: 'Mậu A',
    category: 'squad',
    rarity: 3,
    coordinates: '21.871195734975547, 104.70258227740986',
    addressNoteVi: '21.871196, 104.702582 · Mậu A',
    addressNoteEn: '21.871196, 104.702582 · Mau A',
    vibeVi: 'Chill nhẹ nhàng · Uống nước · Ngồi buôn chuyện',
    vibeEn: 'Chill vibes · Drinks · Late chats',
    quipVi: 'Kèo nhà Tâm Đơ mát mẻ, ngồi tâm sự cả buổi không chán.',
    quipEn: 'Relaxed hangout spot at Tam Do house.',
    art: 'hangouts/nha-tam-do.svg',
  },
  {
    id: 'nha-thuc-do',
    name: 'Nhà Thức Đơ',
    nameEn: 'Thuc Do House',
    area: 'Mậu A',
    category: 'squad',
    rarity: 3,
    coordinates: '21.870491755634806, 104.70486369903257',
    addressNoteVi: '21.870492, 104.704864 · Mậu A',
    addressNoteEn: '21.870492, 104.704864 · Mau A',
    vibeVi: 'Tụ hội buổi chiều & tối · Chơi bài · Nghe nhạc',
    vibeEn: 'Afternoon & night squad meetup · Music & games',
    quipVi: 'Đổ bộ nhà Thức Đơ làm kèo tụ tập cực cháy.',
    quipEn: 'Evening hangout session at Thuc Do house.',
    art: 'hangouts/nha-thuc-do.svg',
  },
  {
    id: 'quang-truong-mau-a',
    name: 'Quảng trường & Công viên Mậu A',
    nameEn: 'Mau A Town Square & Park',
    area: 'Mậu A',
    category: 'mau-a',
    rarity: 1,
    addressNoteVi: 'Trung tâm xã Mậu A, Lào Cai',
    addressNoteEn: 'Central Mau A, Lao Cai',
    vibeVi: 'Đi dạo mát · Uống trà chanh · Hóng gió buổi tối',
    vibeEn: 'Evening stroll · Lemon tea · Open-air breeze',
    quipVi: 'Ra quảng trường làm cốc trà chanh hóng gió là hết sẩy.',
    quipEn: 'Breezy evening stroll right in the heart of Mau A.',
    art: 'hangouts/quang-truong-mau-a.svg',
  },
  {
    id: 'cau-mau-a-song-hong',
    name: 'Cầu Mậu A & Bờ kè Sông Hồng',
    nameEn: 'Mau A Bridge & Red River Embankment',
    area: 'Mậu A',
    category: 'mau-a',
    rarity: 2,
    addressNoteVi: 'Cầu Mậu A · Sông Hồng',
    addressNoteEn: 'Mau A Bridge · Red River',
    vibeVi: 'Ngắm hoàng hôn · Lượn xe hóng gió · Chụp ảnh chill',
    vibeEn: 'Sunset views · Scenic ride · Chill photos',
    quipVi: 'Chiều tà ra cầu Mậu A đón gió sông cực thư giãn.',
    quipEn: 'Golden hour breeze overlooking the Red River.',
    art: 'hangouts/cau-mau-a.svg',
  },
  {
    id: 'pho-tra-chanh-mau-a',
    name: 'Phố Ăn Vặt & Trà Chanh Mậu A',
    nameEn: 'Mau A Street-Snack & Tea Strip',
    area: 'Mậu A',
    category: 'mau-a',
    rarity: 1,
    addressNoteVi: 'Khu phố trung tâm Mậu A',
    addressNoteEn: 'Downtown Mau A strip',
    vibeVi: 'Xúc xích · Milo dầm · Trà chanh vỉa hè',
    vibeEn: 'Street snacks · Iced Milo · Sidewalk lemon tea',
    quipVi: 'Làm vòng phố ăn vặt no bụng rồi tính tiếp.',
    quipEn: 'Quick street-food crawl with the whole crew.',
    art: 'hangouts/pho-tra-chanh.svg',
  },
  {
    id: 'khu-do-thi-mau-a',
    name: 'Khu Vui Chơi · Khu Đô Thị Mậu A',
    nameEn: 'Mau A Urban Area Play Zone',
    area: 'Mậu A',
    category: 'mau-a',
    rarity: 3,
    coordinates: '21.869786840449866, 104.68910164089563',
    addressNoteVi: '21.869787, 104.689102 · Khu đô thị Mậu A',
    addressNoteEn: '21.869787, 104.689102 · Mau A Urban Area',
    vibeVi: 'Khu vui chơi rộng thoáng · Lượn xe · Tụ tập buổi tối siêu chill',
    vibeEn: 'Spacious play area · Evening hangout · Neon urban vibe',
    quipVi: 'Ra khu đô thị rộng thênh thang, vừa lượn xe vừa bày trò cực cuốn.',
    quipEn: 'Wide-open urban play zone for evening squad games.',
    art: 'hangouts/khu-do-thi-mau-a.svg',
  },
  {
    id: 'cong-vien-lam-lang',
    name: 'Công Viên Lãm Làng Mậu A',
    nameEn: 'Lam Lang Park Mau A',
    area: 'Mậu A',
    category: 'mau-a',
    rarity: 2,
    coordinates: '21.87859183735238, 104.69009216866924',
    addressNoteVi: '21.878592, 104.690092 · Công viên Lãm Làng',
    addressNoteEn: '21.878592, 104.690092 · Lam Lang Park',
    vibeVi: 'Dạo công viên · Hóng gió cây xanh · Ngồi ghế đá chém gió',
    vibeEn: 'Green park paths · Evening breeze · Bench chats',
    quipVi: 'Lên công viên Lãm Làng hóng gió mát rượi, tối ra đây chill hết bài.',
    quipEn: 'Breezy green park paths right in Mau A.',
    art: 'hangouts/cong-vien-lam-lang.svg',
  },
  {
    id: 'cau-an-thinh',
    name: 'Cụm cầu & Đồi chè An Thịnh',
    nameEn: 'An Thinh Bridge & Tea Hills',
    area: 'An Thịnh',
    category: 'nearby',
    rarity: 2,
    addressNoteVi: 'Xã An Thịnh (giáp Mậu A)',
    addressNoteEn: 'An Thinh commune (next to Mau A)',
    vibeVi: 'Lượn xe đổi gió · Ăn cá sông · Ngắm cảnh xanh',
    vibeEn: 'Scenic ride · River fish · Green tea slopes',
    quipVi: 'Qua cầu An Thịnh đổi gió chỉ vài phút đi xe.',
    quipEn: 'Just across the bridge for green hills and fresh air.',
    art: 'hangouts/an-thinh.svg',
  },
  {
    id: 'den-dong-cuong',
    name: 'Đền Đông Cuông & Bến Sông',
    nameEn: 'Dong Cuong Temple & Riverside',
    area: 'Đông Cuông',
    category: 'nearby',
    rarity: 4,
    addressNoteVi: 'Xã Đông Cuông · ven Sông Hồng',
    addressNoteEn: 'Dong Cuong commune · Red River bank',
    vibeVi: 'Vãn cảnh · Chụp ảnh · Tham quan di tích nổi tiếng',
    vibeEn: 'Cultural visit · Riverside views · Heritage landmark',
    quipVi: 'Kèo đi chơi xa nhẹ — vãn cảnh Đền Đông Cuông cực thanh bình.',
    quipEn: 'Peaceful cultural trip along the Red River.',
    art: 'hangouts/den-dong-cuong.svg',
  },
  {
    id: 'doi-que-ngoi-a',
    name: 'Đồi Quế & Suối Ngòi A',
    nameEn: 'Ngoi A Cinnamon Hills & Stream',
    area: 'Ngòi A',
    category: 'nearby',
    rarity: 2,
    addressNoteVi: 'Xã Ngòi A (lân cận Mậu A)',
    addressNoteEn: 'Ngoi A commune (near Mau A)',
    vibeVi: 'Phượt ngắn · Mùi quế thơm · Không khí trong lành',
    vibeEn: 'Short road trip · Cinnamon forest · Fresh mountain air',
    quipVi: 'Chạy xe lên Ngòi A hít hà hương quế cực đã.',
    quipEn: 'Breathe in fresh cinnamon-scented mountain air.',
    art: 'hangouts/ngoi-a.svg',
  },
  {
    id: 'ho-mau-dong',
    name: 'Hồ & Đường Đồi Mậu Đông',
    nameEn: 'Mau Dong Lake & Hill Road',
    area: 'Mậu Đông',
    category: 'nearby',
    rarity: 2,
    addressNoteVi: 'Xã Mậu Đông (giáp Mậu A)',
    addressNoteEn: 'Mau Dong commune (bordering Mau A)',
    vibeVi: 'Dã ngoại nhẹ · Câu cá · Chụp ảnh đồng quê',
    vibeEn: 'Mini picnic · Countryside views · Chill afternoon',
    quipVi: 'Đổi gió sang Mậu Đông ngồi ngắm hồ cực êm.',
    quipEn: 'Quiet lakeside getaway just outside Mau A.',
    art: 'hangouts/mau-dong.svg',
  },
  {
    id: 'canh-dong-yen-hop',
    name: 'Cánh Đồng & Đồi Xanh Yên Hợp',
    nameEn: 'Yen Hop Green Valley & Rice Fields',
    area: 'Yên Hợp',
    category: 'nearby',
    rarity: 1,
    addressNoteVi: 'Xã Yên Hợp (khu vực quanh Mậu A)',
    addressNoteEn: 'Yen Hop commune (around Mau A)',
    vibeVi: 'Lượn xe chiều · Ngắm lúa · Hóng gió đồng',
    vibeEn: 'Afternoon cruise · Rice paddies · Open valley breeze',
    quipVi: 'Chạy một vòng Yên Hợp ngắm hoàng hôn siêu đẹp.',
    quipEn: 'Golden sunset ride through peaceful green fields.',
    art: 'hangouts/yen-hop.svg',
  },
  {
    id: 'cafe-xuan-ai',
    name: 'Cà Phê & Chợ Xã Xuân Ái',
    nameEn: 'Xuan Ai Cafe & Market Strip',
    area: 'Xuân Ái',
    category: 'nearby',
    rarity: 1,
    addressNoteVi: 'Xã Xuân Ái (khu vực quanh Mậu A)',
    addressNoteEn: 'Xuan Ai commune (near Mau A)',
    vibeVi: 'Cà phê đổi gió · Dạo chợ · Ăn vặt địa phương',
    vibeEn: 'Local coffee · Market stroll · Regional snacks',
    quipVi: 'Đổi quán sang Xuân Ái ngồi cà phê cuối tuần.',
    quipEn: 'Change of scenery with local coffee in Xuan Ai.',
    art: 'hangouts/xuan-ai.svg',
  },
];

export function hangoutDirectionsUrl(spot: Pick<HangoutSpot, 'name' | 'area' | 'coordinates'>): string {
  if (spot.coordinates?.trim()) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(spot.coordinates.trim())}`;
  }
  const loc = spot.area === 'Mậu A' ? 'Mậu A, Lào Cai' : `${spot.area}, Văn Yên, Lào Cai`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${spot.name}, ${loc}`)}`;
}

/**
 * Picks a random hangout spot avoiding the previously rolled spot when >= 2 spots are eligible.
 */
export function pickRandomHangout(
  spots: HangoutSpot[],
  lastId: string | null = null,
  random = Math.random,
): HangoutSpot | null {
  if (!spots.length) return null;
  const pool =
    spots.length > 1 && lastId ? spots.filter((s) => s.id !== lastId) : spots;
  const targetPool = pool.length ? pool : spots;
  const idx = Math.floor(random() * targetPool.length);
  return targetPool[Math.min(targetPool.length - 1, Math.max(0, idx))];
}
