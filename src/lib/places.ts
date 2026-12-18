export type Place = {
  id: string;
  name: string;
  area: 'Mậu A' | 'An Thịnh';
  street?: string;
  coordinates?: string;
  hoursLabel?: string;
  hoursLabelEn?: string;
  phone?: string;
  dishes: string[];
  source: string;
  verified: boolean;
};

export type PlaceSource = {
  code: 'A' | 'B' | 'C' | 'D' | 'E';
  url: string;
  noteVi: string;
  noteEn: string;
};

export const placeSources: PlaceSource[] = [
  {
    code: 'A',
    url: 'https://amthucbinhxuyen.com/post/tong-hop-8-quan-an-trua-tai-huyen-van-yen-yen-bai.p2343',
    noteVi: 'Ẩm Thực Bình Xuyên (cập nhật 03/2025)',
    noteEn: 'Am Thuc Binh Xuyen (updated 03/2025)',
  },
  {
    code: 'B',
    url: 'https://tripmap.vn/food_top_rated_restaurants-lao_cai_xa_mau_a.html',
    noteVi: 'TripMap — xã Mậu A, Lào Cai',
    noteEn: 'TripMap — Mau A commune, Lao Cai',
  },
  {
    code: 'C',
    url: 'https://baolaocai.vn/danh-sach-nha-hang-thi-tran-mau-a-post541751.html',
    noteVi: 'Báo Lào Cai (danh sách nhà hàng Mậu A)',
    noteEn: 'Bao Lao Cai (Mau A restaurant directory)',
  },
  {
    code: 'D',
    url: 'https://www.laocai.gov.vn/nha-hang-khach-san/cac-dich-vu-an-uong-tai-xa-mau-a-1530242',
    noteVi: 'Cổng TTĐT tỉnh Lào Cai — xã Mậu A (07/2025)',
    noteEn: 'Lao Cai Provincial Portal — Mau A (07/2025)',
  },
  {
    code: 'E',
    url: 'https://www.google.com/maps/search/?api=1&query=21.881661042192885,104.68768561870571',
    noteVi: 'Ghim tọa độ Google Maps đóng góp tại Mậu A (Cô Khuyên & Chú Thắng)',
    noteEn: 'Community-submitted Google Maps pins in Mau A (Co Khuyen & Chu Thang)',
  },
];

export const mauAAreas: Array<Place['area']> = ['Mậu A', 'An Thịnh'];

export const mauAPlaces: Place[] = [
  {
    id: 'phong-tuoi',
    name: 'Nhà hàng Phong Tươi',
    area: 'Mậu A',
    street: '6 ĐT163',
    phone: '0916 432 936',
    dishes: ['phở bò', 'phở gà', 'cơm rang dưa bò', 'mì xào bò', 'bún chả'],
    source: 'A, B',
    verified: false,
  },
  {
    id: 'tung-hoa',
    name: 'Cơm bình dân Tùng Hoa',
    area: 'Mậu A',
    street: '153 ĐT163 (đường Lý Thường Kiệt)',
    phone: '0967 527 557',
    dishes: ['cơm'],
    source: 'A, B',
    verified: false,
  },
  {
    id: 'co-hang',
    name: 'Cơm thố Cô Hằng',
    area: 'Mậu A',
    street: 'Đường Hồng Hà',
    dishes: ['cơm thố', 'bánh tráng cuốn thịt heo'],
    source: 'B',
    verified: false,
  },
  {
    id: 'hoai-trang',
    name: 'Phở gà Hoài Trang',
    area: 'Mậu A',
    street: 'Đường Hồng Hà',
    dishes: ['phở gà'],
    source: 'B',
    verified: false,
  },
  {
    id: 'pho-vu',
    name: 'Phở Vũ gia truyền Nam Định',
    area: 'Mậu A',
    street: 'Đường Trần Hưng Đạo',
    dishes: ['phở'],
    source: 'B',
    verified: false,
  },
  {
    id: '3-nhat-quan',
    name: '3 Nhất Quán',
    area: 'Mậu A',
    street: '6 ĐT163 (đường Lý Thường Kiệt)',
    phone: '0963 575 161',
    dishes: ['cơm', 'lẩu'],
    source: 'A, B',
    verified: false,
  },
  {
    id: 'chien-hai',
    name: 'Dê núi Chiến Hải',
    area: 'Mậu A',
    street: 'Khu phố 3, đường Trần Quốc Toản',
    phone: '0869 831 868',
    dishes: ['dê núi', 'món dê'],
    source: 'B, D',
    verified: false,
  },
  {
    id: 'duong-ca-song',
    name: 'Dương Cá Sông',
    area: 'An Thịnh',
    street: 'Thôn Cửa Ngòi · khu vực An Thịnh',
    phone: '0974 867 207',
    dishes: ['cá sông', 'lẩu cá'],
    source: 'B, D',
    verified: false,
  },
  {
    id: 'hiep-hung',
    name: 'Quán cá Hiệp Hưng',
    area: 'Mậu A',
    street: 'Đường tỉnh 166',
    dishes: ['cá'],
    source: 'B',
    verified: false,
  },
  {
    id: 'manh-oanh',
    name: 'Nhà hàng Mạnh Oanh',
    area: 'An Thịnh',
    street: 'Thôn Đại An, đầu cầu An Thịnh (gần IC14)',
    phone: '0948 376 376',
    dishes: ['cá sông'],
    source: 'A, B, C, D',
    verified: false,
  },
  {
    id: 'ben-song',
    name: 'Nhà hàng Bến Sông',
    area: 'Mậu A',
    street: 'Thôn Hồng Hà, đường vành đai',
    phone: '0989 417 888',
    dishes: [],
    source: 'A, B, C, D',
    verified: false,
  },
  {
    id: 'ngoc-anh',
    name: 'Nhà hàng Ngọc Anh',
    area: 'Mậu A',
    street: 'Bến xe khách',
    phone: '0376 585 555',
    dishes: [],
    source: 'A, B',
    verified: false,
  },
  {
    id: 'bun-cha-binh-xuyen',
    name: 'Quán Bún chả Bình Xuyến',
    area: 'Mậu A',
    street: 'Đường Lý Tự Trọng',
    dishes: ['bún chả'],
    source: 'B',
    verified: false,
  },
  {
    id: 'bun-ca-ngon',
    name: 'Quán Bún Cá Ngon',
    area: 'Mậu A',
    street: 'Đường Lý Tự Trọng',
    dishes: ['bún cá'],
    source: 'B',
    verified: false,
  },
  {
    id: 'ly-nga',
    name: 'Phở bò · Cơm rang Lý Nga',
    area: 'Mậu A',
    street: 'Đường Lý Tự Trọng',
    phone: '0376 333 116',
    dishes: ['phở bò', 'cơm rang'],
    source: 'B',
    verified: false,
  },
  {
    id: 'thao-hoi',
    name: 'Nhà hàng Thảo Hợi',
    area: 'Mậu A',
    street: 'Đường Lý Thường Kiệt',
    phone: '0946 840 666',
    dishes: ['cơm', 'lẩu'],
    source: 'B',
    verified: false,
  },
  {
    id: 'tuan-lan',
    name: 'Nhà hàng Tuấn Lan',
    area: 'Mậu A',
    street: 'Thôn Cầu A, đường Lý Thường Kiệt',
    phone: '0982 759 734',
    dishes: ['lợn mán', 'gà đồi'],
    source: 'A, B, C, D',
    verified: false,
  },
  {
    id: 'bien-xanh',
    name: 'Nhà hàng Biên Xanh',
    area: 'Mậu A',
    street: 'Khu phố 1, đường Thanh Niên',
    phone: '0975 433 537',
    dishes: ['dê núi', 'món dê'],
    source: 'C, D',
    verified: false,
  },
  {
    id: 'hong-hong',
    name: 'Nhà hàng Hồng Hồng',
    area: 'Mậu A',
    street: 'Khu phố 3, đường Chu Văn An',
    phone: '0972 624 039',
    dishes: ['dê núi'],
    source: 'C, D',
    verified: false,
  },
  {
    id: 'huyen-minh',
    name: 'Nhà hàng Huyền Minh',
    area: 'Mậu A',
    street: 'Khu phố 2, đường Tuệ Tĩnh',
    phone: '0978 614 205',
    dishes: ['vịt Tây Bắc'],
    source: 'C, D',
    verified: false,
  },
  {
    id: 'thuc-uyen',
    name: 'Thực Uyên Quán',
    area: 'Mậu A',
    street: 'Khu phố 2, đường Tuệ Tĩnh',
    phone: '0904 810 479',
    dishes: ['ốc mẹt'],
    source: 'C, D',
    verified: false,
  },
  {
    id: 'tuyen-doan',
    name: 'Nhà hàng Tuyến Đoan',
    area: 'An Thịnh',
    street: 'Thôn Đại An, đầu cầu An Thịnh',
    dishes: ['cơm'],
    source: 'B, C, D',
    verified: false,
  },
  {
    id: 'sy-nghia',
    name: 'Nhà hàng Sỹ Nghĩa',
    area: 'Mậu A',
    street: 'Khu phố 4, đường Trần Hưng Đạo',
    phone: '0983 988 708',
    dishes: [],
    source: 'B, C, D',
    verified: false,
  },
  {
    id: 'cay-xanh',
    name: 'Nhà hàng Cây Xanh (Khánh Xuyến)',
    area: 'Mậu A',
    street: 'Thôn Cầu A, đường vành đai',
    phone: '0912 703 022',
    dishes: [],
    source: 'C, D',
    verified: false,
  },
  {
    id: 'dung-trau',
    name: 'Nhà hàng Dũng Trâu',
    area: 'Mậu A',
    street: 'Đường Lý Thường Kiệt',
    phone: '0834 311 985',
    dishes: [],
    source: 'B',
    verified: false,
  },
  {
    id: 'tinh-cuong',
    name: 'Nhà hàng Tình Cường',
    area: 'Mậu A',
    street: 'Thôn Cầu A, đường Lý Thường Kiệt',
    phone: '0987 611 991',
    dishes: [],
    source: 'C, D',
    verified: false,
  },
  {
    id: 'quang-thinh',
    name: 'Nhà hàng Quang Thịnh',
    area: 'Mậu A',
    street: 'Tổ 5, Khu phố 2',
    phone: '0907 079 442',
    dishes: [],
    source: 'C, D',
    verified: false,
  },
  {
    id: 'thien-huong',
    name: 'Nhà hàng Thiên Hương',
    area: 'Mậu A',
    street: 'Khu phố 2, đường Tuệ Tĩnh',
    phone: '0916 576 405',
    dishes: [],
    source: 'C, D',
    verified: false,
  },
  {
    id: 'thanh-quy',
    name: 'Nhà hàng Thành Quy',
    area: 'Mậu A',
    street: 'Khu phố 2, đường Tuệ Tĩnh',
    phone: '0966 660 831',
    dishes: [],
    source: 'C, D',
    verified: false,
  },
  {
    id: 'banh-mi-co-khuyen',
    name: 'Bánh mì Cô Khuyên',
    area: 'Mậu A',
    street: '21.881661, 104.687686 (Mậu A)',
    coordinates: '21.881661042192885, 104.68768561870571',
    hoursLabel: 'Đồ ăn chiều',
    hoursLabelEn: 'Afternoon snacks',
    dishes: [
      'bánh mì cô khuyên',
      'bánh mì pate nhiều ớt',
      'xúc xích cô khuyên',
      'kem cô khuyên',
      'nước cô khuyên',
    ],
    source: 'E',
    verified: false,
  },
  {
    id: 'quan-chu-thang',
    name: 'Quán Chú Thắng',
    area: 'Mậu A',
    street: '21.878632, 104.691009 (Mậu A)',
    coordinates: '21.87863200128604, 104.69100935288192',
    hoursLabel: 'Bán toàn thời gian (Sáng · Trưa · Chiều · Tối)',
    hoursLabelEn: 'All day (Morning · Lunch · Afternoon · Dinner)',
    dishes: [
      'xúc xích chú thắng',
      'nước trà chanh chú thắng',
      'đồ ăn chú thắng',
      'milo dầm chú thắng',
      'nhân trần chú thắng',
      'lạp xưởng chú thắng',
      'rong biển chú thắng',
      'milo nóng chú thắng',
      'trà đào chú thắng',
    ],
    source: 'E',
    verified: false,
  },
  {
    id: 'quan-bac-hang',
    name: 'Quán Bác Hằng',
    area: 'Mậu A',
    street: '21.873014, 104.699318 (Mậu A)',
    coordinates: '21.87301400074608, 104.69931771183744',
    hoursLabel: 'Đồ ăn sáng (5k–10k) & 10k–30k',
    hoursLabelEn: 'Breakfast (5k–10k) & 10k–30k',
    dishes: [
      'xôi bác hằng',
      'bánh mì pate bác hằng',
      'đồ ăn vặt bác hằng',
      'xôi thịt bác hằng',
      'đồ ăn bác hằng',
    ],
    source: 'E',
    verified: false,
  },
];

export function normalizeDishName(value: string): string {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');
}

/**
 * Match strictly by normalized dish name inside `place.dishes`.
 * Avoids guessing (e.g. a rice eatery listing "cơm" does not match every rice dish).
 */
export function findPlacesForDish(dishName: string, limit = 3): Place[] {
  const key = normalizeDishName(dishName);
  if (!key) return [];
  const matched: Place[] = [];
  for (const place of mauAPlaces) {
    if (place.dishes.some((dish) => normalizeDishName(dish) === key)) {
      matched.push(place);
      if (matched.length >= limit) break;
    }
  }
  return matched;
}

export function hasPlaceForDish(dishName: string): boolean {
  return findPlacesForDish(dishName, 1).length > 0;
}

export function placeDirectionsUrl(
  placeOrName: Pick<Place, 'name' | 'area' | 'street' | 'coordinates'> | string,
  area?: Place['area'],
  street?: string,
): string {
  if (typeof placeOrName !== 'string' && placeOrName.coordinates?.trim()) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeOrName.coordinates.trim())}`;
  }
  const name = typeof placeOrName === 'string' ? placeOrName : placeOrName.name;
  const resolvedArea = typeof placeOrName === 'string' ? area : placeOrName.area;
  const resolvedStreet = typeof placeOrName === 'string' ? street : placeOrName.street;
  const loc = resolvedArea && resolvedArea !== 'Mậu A' ? `${resolvedArea}, Văn Yên, Lào Cai` : 'Mậu A, Lào Cai';
  const parts = [name.trim(), resolvedStreet?.trim(), loc].filter(Boolean);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(', '))}`;
}

export function dishSearchUrl(dishName: string, area?: Place['area'] | 'all'): string {
  const loc = area && area !== 'all' && area !== 'Mậu A' ? `${area}, Văn Yên, Lào Cai` : 'Mậu A, Lào Cai';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${dishName.trim()}, ${loc}`)}`;
}

export function phoneHref(phone: string): string {
  return `tel:${phone.trim().replace(/(?!^\+)[^0-9]/g, '')}`;
}
