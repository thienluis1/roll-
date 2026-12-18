export type TonightCategory = 'flirt' | 'prank' | 'meme';

export type TonightMemeDare = {
  id: string;
  category: TonightCategory;
  chaosLevel: 1 | 2 | 3 | 4 | 5;
  tag: string;
  accent: string;
  titleVi: string;
  titleEn: string;
  detailVi: string;
  detailEn: string;
  memeQuoteVi: string;
  memeQuoteEn: string;
};

export const TONIGHT_CATEGORIES: Array<{
  id: 'all' | TonightCategory;
  labelVi: string;
  labelEn: string;
}> = [
  { id: 'all', labelVi: 'Tất cả kèo tối nay', labelEn: 'All tonight dares' },
  { id: 'flirt', labelVi: 'Trêu gái · Thả thính', labelEn: 'Flirt & Rizz' },
  { id: 'prank', labelVi: 'Nghịch lầy cùng hội', labelEn: 'Squad Pranks' },
  { id: 'meme', labelVi: 'Meme · Thử thách NPC', labelEn: 'NPC & Meme Chaos' },
];

export const DEFAULT_PRANK_TARGETS: string[] = [
  'Thenmenly',
  'Tăng Đơ',
  'Tâm Đơ',
  'Thức Đơ',
  'Crush / Gái xinh Mậu A',
  'Đứa rep tin nhắn chậm nhất',
  'Đứa hay hủy kèo nhất hội',
  'Cả nhóm cùng gánh',
];

export const TONIGHT_MEME_DARES: TonightMemeDare[] = [
  {
    id: 'rizz-van-mau',
    category: 'flirt',
    chaosLevel: 4,
    tag: 'RIZZ 999+',
    accent: '#ec4899',
    titleVi: 'Gửi 1 câu thả thính văn mẫu siêu sến rồi sủi 5 phút',
    titleEn: 'Send a cheesy pickup line then disappear for 5 mins',
    detailVi: 'Nhắn: "Em ơi ở Mậu A có bán trà chanh 10k, còn tim em bán bao nhiêu để anh chuyển khoản?" — gửi xong tắt mạng ngồi run.',
    detailEn: 'Send an ultra-cheesy Mau A lemon tea pickup line and let the squad watch the reply.',
    memeQuoteVi: '“Không dính thì bảo điện thoại bị thằng Tăng Đơ mượn.”',
    memeQuoteEn: '“If rejected, blame the squad for stealing your phone.”',
  },
  {
    id: 'crush-tra-chanh',
    category: 'flirt',
    chaosLevel: 3,
    tag: 'SẾN NHƯNG DÍNH',
    accent: '#f472b6',
    titleVi: 'Rủ crush đi trà chanh Chú Thắng + xúc xích 5k',
    titleEn: 'Invite your crush for 10k Chu Thang lemon tea',
    detailVi: 'Mở kèo sang chảnh nhưng tổng hóa đơn chỉ 30k. Nhớ hỏi câu kinh điển: "Em uống ít đá hay ít xa anh?"',
    detailEn: 'Luxury date energy on a 30k VND street-snack budget.',
    memeQuoteVi: '“Kinh tế khó khăn nhưng độ đẹp trai không bao giờ suy thoái.”',
    memeQuoteEn: '“Budget-friendly rizz still hits critical damage.”',
  },
  {
    id: 'story-lam-lang',
    category: 'flirt',
    chaosLevel: 3,
    tag: 'MAIN CHARACTER',
    accent: '#a855f7',
    titleVi: 'Ra Công Viên Lãm Làng chụp 1 tấm ảnh deep đăng story',
    titleEn: 'Post a dramatic main-character story at Lam Lang Park',
    detailVi: 'Đứng nhìn xa xăm về phía bóng đèn công viên, gắn nhạc buồn suy và caption "Gió Mậu A lạnh nhưng không bằng tim ai đó".',
    detailEn: 'Strike a dramatic silhouette pose at Lam Lang Park with a poetic caption.',
    memeQuoteVi: '“Lượt xem story tăng 0% nhưng độ ảo tưởng tăng 500%.”',
    memeQuoteEn: '“Zero replies guaranteed, 500% cinematic aura.”',
  },
  {
    id: 'like-bai-cu',
    category: 'flirt',
    chaosLevel: 5,
    tag: 'CHIẾN THUẬT TÂM LÝ',
    accent: '#fb7185',
    titleVi: 'Thả tim 1 bài đăng từ 2 năm trước của crush',
    titleEn: 'Accidentally heart a 2-year-old post of your crush',
    detailVi: 'Lướt sâu xuống dòng thời gian rồi thả 1 tim thật chuẩn xác — để lại thông báo gây chấn động lúc nửa đêm.',
    detailEn: 'Scroll way back and leave a mysterious midnight reaction.',
    memeQuoteVi: '“Trượt tay là một nghệ thuật, người trượt tay là nghệ sĩ.”',
    memeQuoteEn: '“Calculated chaos disguised as a slip of the thumb.”',
  },
  {
    id: 'hoi-gio-khu-do-thi',
    category: 'flirt',
    chaosLevel: 4,
    tag: 'CHỐT KÈO TỐI',
    accent: '#f43f5e',
    titleVi: 'Lượn 2 vòng Khu Đô Thị tìm chỗ đứng làm dáng soái ca',
    titleEn: 'Cruise 2 laps around Mau A Urban Area in style',
    detailVi: 'Cả hội dựng xe thẳng hàng dưới đèn đường Khu Đô Thị, nghiêm túc tạo dáng bìa album boyband.',
    detailEn: 'Line up bikes under the Urban Area lights like an album cover.',
    memeQuoteVi: '“Người qua đường tưởng quay MV, thực ra đang đói bụng.”',
    memeQuoteEn: '“Looks like a music video shoot, actually just hungry.”',
  },
  {
    id: 'nick-cut-dat-vang',
    category: 'prank',
    chaosLevel: 5,
    tag: 'PHẢN BỘI TÌNH BẠN',
    accent: '#eab308',
    titleVi: 'Đổi biệt danh Messenger mục tiêu thành "Đại gia Cứt Dát Vàng 1 Tỷ"',
    titleEn: 'Rename target in group chat to "1B Gold Poop Tycoon"',
    detailVi: 'Đổi biệt danh nhóm chat trong vòng 24 giờ tới, ai đổi lại sớm hơn phải bao 1 chầu nhân trần 5k Chú Thắng.',
    detailEn: 'Lock the meme nickname for 24 hours; changing it back costs iced tea for the crew.',
    memeQuoteVi: '“Tình bạn bền lâu chỉ tồn tại trước khi mở phần đổi biệt danh.”',
    memeQuoteEn: '“True friendship survives a legendary group-chat nickname.”',
  },
  {
    id: 'goi-cong-thenmenly',
    category: 'prank',
    chaosLevel: 4,
    tag: 'TỚI CÔNG CHUYỆN',
    accent: '#f59e0b',
    titleVi: 'Gọi điện bảo "Đang đứng trước cổng rồi ra ngay!"',
    titleEn: 'Call target saying "Outside your gate, come out now!"',
    detailVi: 'Gọi với giọng cực kỳ gấp gáp để mục tiêu chạy vội ra cổng, xong bảo: "Định hỏi tối nay ăn gì thôi!"',
    detailEn: 'Sound super urgent until they walk out, then calmly ask what is for dinner.',
    memeQuoteVi: '“Tim đập 180 nhịp/phút chỉ để hỏi một câu vô tri.”',
    memeQuoteEn: '“Maximum panic for a completely harmless question.”',
  },
  {
    id: 'bao-xuc-xich-oantuti',
    category: 'prank',
    chaosLevel: 3,
    tag: 'HẾT NƯỚC CHẤM',
    accent: '#ef4444',
    titleVi: 'Oẳn tù tì sinh tử — ai thua bao xúc xích 5k + milo dầm',
    titleEn: 'Sudden-death Rock Paper Scissors for 5k sausages',
    detailVi: 'Chơi 1 ván duy nhất không gỡ! Người thua khao cả nhóm xúc xích Cô Khuyên hoặc Milo dầm Chú Thắng.',
    detailEn: 'One round, no rematches — loser treats the squad to street snacks.',
    memeQuoteVi: '“Kỹ năng không quan trọng, quan trọng là nhân phẩm lúc ra kéo.”',
    memeQuoteEn: '“Skill issue detected immediately.”',
  },
  {
    id: 'anh-dim-05x',
    category: 'prank',
    chaosLevel: 4,
    tag: 'GÓC MÁY HỦY DIỆT',
    accent: '#38bdf8',
    titleVi: 'Chụp ảnh góc rộng 0.5x siêu dìm mục tiêu làm avatar nhóm',
    titleEn: 'Snap a 0.5x ultra-wide meme photo as group avatar',
    detailVi: 'Dùng camera 0.5x sát trán chụp 1 tấm thật nghệ thuật, treo làm ảnh đại diện nhóm chat hết tuần.',
    detailEn: 'Capture the classic forehead 0.5x lens masterpiece for the group icon.',
    memeQuoteVi: '“Nhìn ảnh này xong cả hội tự động mất ngủ 3 đêm.”',
    memeQuoteEn: '“Certified cursed 0.5x squad memory.”',
  },
  {
    id: 'nhin-cuoi-challenge',
    category: 'prank',
    chaosLevel: 4,
    tag: 'CHÍ MẠNG',
    accent: '#22c55e',
    titleVi: 'Nhìn thẳng mắt nhau 30 giây — ai cười trước làm 10 cái chống đẩy',
    titleEn: '30-second staring contest — first to laugh does 10 push-ups',
    detailVi: 'Cấm nháy mắt, cấm quay mặt đi; mấy đứa xung quanh được quyền chọc cười bằng mọi meme.',
    detailEn: 'Lock eyes while the rest of the squad tries to break you.',
    memeQuoteVi: '“Độ nghiêm túc duy trì được đúng 1.5 giây.”',
    memeQuoteEn: '“Average survival time: 1.5 seconds.”',
  },
  {
    id: 'npc-quang-truong',
    category: 'meme',
    chaosLevel: 4,
    tag: 'NPC ENERGY',
    accent: '#3b82f6',
    titleVi: 'Bật chế độ NPC đi bộ lặp thoại 2 phút',
    titleEn: 'Enter full video-game NPC mode for 2 minutes',
    detailVi: 'Đi đứng cứng đơ như nhân vật GTA, ai hỏi gì cũng chỉ trả lời đúng 2 câu: "Hôm nay trời đẹp nhỉ" hoặc "Bạn có nhiệm vụ mới!"',
    detailEn: 'Walk stiffly and only respond with 2 looped RPG NPC dialogue lines.',
    memeQuoteVi: '“Hệ thống phát hiện 1 NPC lạc từ server GTA sang Mậu A.”',
    memeQuoteEn: '“Pathfinding glitched right in the middle of town.”',
  },
  {
    id: 'kiem-hiep-mau-a',
    category: 'meme',
    chaosLevel: 3,
    tag: 'KIẾM HIỆP MẬU A',
    accent: '#f97316',
    titleVi: 'Nói chuyện giọng lồng tiếng phim kiếm hiệp trong 10 phút',
    titleEn: 'Speak like a dubbed kung-fu movie hero for 10 mins',
    detailVi: 'Gọi bạn là "Các hạ / Huynh đài", gọi nước trà chanh là "Thánh thủy giải độc", ai quên xưng hô bị phạt búng tai.',
    detailEn: 'Address everyone as noble martial arts masters while ordering snacks.',
    memeQuoteVi: '“Tại hạ xin mời huynh đài 1 xiên lạp xưởng 13k kết nghĩa vườn đào.”',
    memeQuoteEn: '“By the sacred lemon tea, we ride at dusk!”',
  },
  {
    id: 'karaoke-khong-nhac',
    category: 'meme',
    chaosLevel: 4,
    tag: 'CA SĨ BẤT ĐẮC DĨ',
    accent: '#c084fc',
    titleVi: 'Hát chay 1 đoạn remix cực sung ở nhà Thức Đơ / Tăng Đơ',
    titleEn: 'Sing a dramatic acapella chorus with zero backing track',
    detailVi: 'Hát thật nhập tâm không cần nhạc nền, cả nhóm ngồi vỗ tay như ban giám khảo The Voice.',
    detailEn: 'Deliver an emotional chorus while the squad judges like talent show hosts.',
    memeQuoteVi: '“Giọng hát đủ sức đánh thức cả hàng xóm lẫn chó mèo quanh xã.”',
    memeQuoteEn: '“Four chair turns purely out of shock.”',
  },
  {
    id: 'english-boi-order',
    category: 'meme',
    chaosLevel: 3,
    tag: 'INTERNATIONAL VIBE',
    accent: '#06b6d4',
    titleVi: 'Bắn tiếng Anh bồi thần thái khi chốt kèo với cả nhóm',
    titleEn: 'Speak dramatic broken English for the next 5 minutes',
    detailVi: 'Ví dụ: "Tonight go to Chu Thang drink lemon tea ten thousand very delicious ok bro!" — phải giữ mặt lạnh như tiền.',
    detailEn: 'Keep a dead-serious face while translating Vietnamese slang word-for-word.',
    memeQuoteVi: '“IELTS 9.0 nhưng là điểm tự tin.”',
    memeQuoteEn: '“100% confidence, 0% grammar.”',
  },
  {
    id: 'all-in-roll-food',
    category: 'meme',
    chaosLevel: 5,
    tag: 'ALL-IN KHÔNG QUAY ĐẦU',
    accent: '#eab308',
    titleVi: 'Lên mục Ăn Gì quay 1 hòm CS:GO — ra gì triển ngay món đó!',
    titleEn: 'Spin the CS:GO food case once — mandatory commitment!',
    detailVi: 'Cấm bấm "Bỏ qua hôm nay"! Nếu quay trúng Cứt Dát Vàng 1 Tỷ thì cả nhóm phải bao nhau 1 vòng trà chanh cười xả stress.',
    detailEn: 'No skipping allowed — if you hit the 1B Gold Mystery, the crew celebrates with drinks.',
    memeQuoteVi: '“Số phận đã định, hòm CS:GO không bao giờ nói dối.”',
    memeQuoteEn: '“The CS:GO wheel has spoken.”',
  },
  {
    id: 'khoe-tai-san-1-ty',
    category: 'meme',
    chaosLevel: 4,
    tag: 'FLEX CHẤN ĐỘNG',
    accent: '#fbbf24',
    titleVi: 'Chụp màn hình quay trúng món 1 Tỷ gửi nhóm flex "tối nay ăn sang"',
    titleEn: 'Flex the 1B Mystery dish screenshot in the group chat',
    detailVi: 'Quay đến khi ra siêu phẩm 1 Tỷ Cứt Dát Vàng rồi chụp màn hình nhắn nhóm: "Tối nay anh mời mỗi đứa một suất!"',
    detailEn: 'Unbox the golden 1B mystery dish and screenshot-flex on the group chat.',
    memeQuoteVi: '“Chưa kịp ăn mà ví đã thấy thơm mùi tiền tỷ.”',
    memeQuoteEn: '“Peak billionaire lunch energy.”',
  },
];

const TARGETS_STORAGE_KEY = 'truanayangi.prankTargets.v1';

export function loadPrankTargets(): string[] {
  try {
    if (typeof window === 'undefined') return DEFAULT_PRANK_TARGETS;
    const raw = window.localStorage.getItem(TARGETS_STORAGE_KEY);
    if (!raw) return DEFAULT_PRANK_TARGETS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_PRANK_TARGETS;
    const cleaned = parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
    return cleaned.length ? cleaned : DEFAULT_PRANK_TARGETS;
  } catch {
    return DEFAULT_PRANK_TARGETS;
  }
}

export function savePrankTargets(targets: string[]): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(TARGETS_STORAGE_KEY, JSON.stringify(targets.slice(0, 24)));
    }
  } catch {}
}

export function pickTonightCombo(
  dares: TonightMemeDare[],
  targets: string[],
  lastDareId: string | null = null,
  lastTarget: string | null = null,
  random = Math.random,
): { dare: TonightMemeDare; target: string } | null {
  if (!dares.length || !targets.length) return null;
  const darePool =
    dares.length > 1 && lastDareId ? dares.filter((d) => d.id !== lastDareId) : dares;
  const targetPool =
    targets.length > 1 && lastTarget ? targets.filter((t) => t !== lastTarget) : targets;
  const dIdx = Math.floor(random() * darePool.length);
  const tIdx = Math.floor(random() * targetPool.length);
  return {
    dare: darePool[Math.min(darePool.length - 1, Math.max(0, dIdx))],
    target: targetPool[Math.min(targetPool.length - 1, Math.max(0, tIdx))],
  };
}
