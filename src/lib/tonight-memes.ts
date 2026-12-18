export type TonightCategory = 'flirt' | 'phone' | 'prank' | 'raid' | 'bet';

export type TonightMemeDare = {
  id: string;
  category: TonightCategory;
  chaosLevel: 1 | 2 | 3 | 4 | 5;
  tag: string;
  accent: string;
  art: string;
  timerSec: number;
  titleVi: string;
  titleEn: string;
  detailVi: string;
  detailEn: string;
  penaltyVi: string;
  penaltyEn: string;
  memeQuoteVi: string;
  memeQuoteEn: string;
  custom?: boolean;
};

export type SquadScoreEntry = {
  done: number;
  chicken: number;
};

export type SquadScoreboard = Record<string, SquadScoreEntry>;

export const TONIGHT_CATEGORIES: Array<{
  id: 'all' | TonightCategory;
  labelVi: string;
  labelEn: string;
  accent: string;
}> = [
  { id: 'all', labelVi: 'Tất cả kèo tối nay', labelEn: 'All tonight cases', accent: '#e879f9' },
  { id: 'flirt', labelVi: 'Thả thính · Rizz', labelEn: 'Flirt & Rizz', accent: '#f43f8e' },
  { id: 'phone', labelVi: 'Bom điện thoại', labelEn: 'Phone Roulette', accent: '#38bdf8' },
  { id: 'prank', labelVi: 'Bẫy đồng đội', labelEn: 'Squad Pranks', accent: '#f59e0b' },
  { id: 'raid', labelVi: 'Phá đảo Mậu A đêm', labelEn: 'Mau A Night Raid', accent: '#34d399' },
  { id: 'bet', labelVi: 'Kèo cược · Thật/Thách', labelEn: 'Truth, Dare & Bets', accent: '#ef4444' },
];

export const DEFAULT_PRANK_TARGETS: string[] = [
  'Khang',
  'Tú',
  'Tuấn',
  'Dũng',
  'Thiên',
  'Crush / Gái xinh Mậu A',
  'Cả nhóm cùng gánh',
];

export const TONIGHT_MEME_DARES: TonightMemeDare[] = [
  // ======================== 1. THẢ THÍNH · RIZZ (7 kèo) ========================
  {
    id: 'rizz-voice-tong-tai',
    category: 'flirt',
    chaosLevel: 5,
    tag: 'VOICE TỔNG TÀI',
    accent: '#ec4899',
    art: 'tonight/voice-mic.svg',
    timerSec: 45,
    titleVi: 'Gửi voice 5 giây giọng trầm tổng tài rồi tắt thông báo',
    titleEn: 'Send a 5-second deep-voice rizz audio note',
    detailVi: 'Ghi âm cực nghiêm túc câu: "Tối nay gió Mậu A lạnh đấy, ngủ sớm đi không anh lo" gửi crush hoặc 1 bạn nữ trong list bạn bè. Cười giữa chừng là phải thu lại từ đầu!',
    detailEn: 'Record a dead-serious 5s deep-voice care message. Laughing resets the take!',
    penaltyVi: 'Sủi kèo = Bao cả bàn 1 lượt trà chanh 10k Chú Thắng ngay tối nay.',
    penaltyEn: 'Chicken out = Buy 10k lemon tea for the whole squad.',
    memeQuoteVi: '“Giọng nghe như tổng tài, ví tiền nghe như sinh viên cuối tháng.”',
    memeQuoteEn: '“Billionaire voice, end-of-month student wallet.”',
  },
  {
    id: 'rizz-bill-tra-chanh',
    category: 'flirt',
    chaosLevel: 4,
    tag: 'RIZZ 999+',
    accent: '#f43f8e',
    art: 'tonight/flirt-rizz.svg',
    timerSec: 40,
    titleVi: 'Thả thính bằng kèo trà chanh 10k + xúc xích 5k Chú Thắng',
    titleEn: 'Drop the 10k Chu Thang lemon tea pickup line',
    detailVi: 'Nhắn: "Ở Mậu A trà chanh Chú Thắng bán 10k, xúc xích 5k, còn tim em bán bao nhiêu để anh xin trả góp?" — cả hội ngồi hóng rep 5 phút.',
    detailEn: 'Send the legendary Mau A 10k lemon tea pickup line and let the squad judge the reply.',
    penaltyVi: 'Sủi kèo = Tự quay story khen thằng ngồi bên trái đẹp trai nhất Mậu A.',
    penaltyEn: 'Chicken out = Post a story praising the friend on your left.',
    memeQuoteVi: '“Không dính thì bảo điện thoại bị thằng Khang với thằng Tú giật.”',
    memeQuoteEn: '“If rejected, blame Khang and Tu for stealing your phone.”',
  },
  {
    id: 'rizz-story-moi-cau',
    category: 'flirt',
    chaosLevel: 3,
    tag: 'MỒI CÂU STORY',
    accent: '#c084fc',
    art: 'tonight/flirt-rizz.svg',
    timerSec: 60,
    titleVi: 'Đăng story 1 chiếc ghế trống + caption thả thính cực suy',
    titleEn: 'Post an empty-chair midnight thirst-trap story',
    detailVi: 'Chụp 1 góc quán nước hoặc đường Mậu A kèm caption: "Gió Mậu A tối nay mát ghê, tiếc là thiếu người ngồi sau xe." Để yên ít nhất 2 tiếng, ai tim đầu tiên cả hội soi profile!',
    detailEn: 'Post a moody Mau A night story and leave it live for 2 hours to see who reacts first.',
    penaltyVi: 'Sủi kèo = Góp 10k vào quỹ Milo dầm đêm cho cả nhóm.',
    penaltyEn: 'Chicken out = Drop 10k into the squad Milo snack fund.',
    memeQuoteVi: '“Câu cá không cần cần xịn, chỉ cần 1 dòng caption đủ sâu.”',
    memeQuoteEn: '“Zero replies guaranteed, 500% main-character aura.”',
  },
  {
    id: 'rizz-like-bai-2-nam',
    category: 'flirt',
    chaosLevel: 5,
    tag: 'TÂM LÝ CHIẾN',
    accent: '#fb7185',
    art: 'tonight/phone-bomb.svg',
    timerSec: 30,
    titleVi: 'Lội ngược dòng 2 năm thả 1 tim thật chuẩn cho crush',
    titleEn: 'Heart a 2-year-old post on your crush profile',
    detailVi: 'Lướt sâu xuống trang cá nhân của crush (hoặc người yêu cũ/bạn cũ) ít nhất 2 năm trước, thả đúng 1 tim rồi thoát app — để lại thông báo gây chấn động lúc nửa đêm!',
    detailEn: 'Scroll 2 years back, drop one surgical heart reaction, and immediately lock the phone.',
    penaltyVi: 'Sủi kèo = Chống đẩy 20 cái trước mặt anh em + nhận danh hiệu Gà Công Nghiệp.',
    penaltyEn: 'Chicken out = 20 push-ups on the spot.',
    memeQuoteVi: '“Trượt tay là một nghệ thuật, người trượt tay lúc 11h đêm là nghệ sĩ.”',
    memeQuoteEn: '“Calculated psychological warfare disguised as a thumb slip.”',
  },
  {
    id: 'rizz-to-tinh-dong-doi',
    category: 'flirt',
    chaosLevel: 4,
    tag: 'NGÔN TÌNH HỦY DIỆT',
    accent: '#e879f9',
    art: 'tonight/flirt-rizz.svg',
    timerSec: 30,
    titleVi: 'Nhìn thẳng mắt 1 ông trong nhóm đọc 3 câu tỏ tình không cười',
    titleEn: 'Deliver 3 dramatic love lines to a squadmate without laughing',
    detailVi: 'Chọn 1 đứa trong nhóm Khang, Tú, Tuấn, Dũng, Thiên — đứng cách 1 mét, nhìn sâu vào mắt nó đọc trọn 3 câu ngôn tình sến nhất quả đất trong 20 giây mà không được nhếch mép.',
    detailEn: 'Lock eyes with a friend and recite 3 ultra-cheesy romance lines for 20s straight-faced.',
    penaltyVi: 'Cười giữa chừng hoặc sủi = Nạn nhân khao người bị tỏ tình 1 xiên xúc xích + 1 cốc nước.',
    penaltyEn: 'Break character = Buy that friend a snack and drink.',
    memeQuoteVi: '“Tình anh em chắc có bền lâu sau pha nhìn nhau 20 giây này không?”',
    memeQuoteEn: '“Brotherly bond tested at maximum cringe intensity.”',
  },
  {
    id: 'rizz-doi-bio-2h',
    category: 'flirt',
    chaosLevel: 4,
    tag: 'BIO CHIÊU MỘ',
    accent: '#f472b6',
    art: 'tonight/phone-bomb.svg',
    timerSec: 45,
    titleVi: 'Đổi Bio Facebook / TikTok thành mẫu tuyển người yêu Mậu A',
    titleEn: 'Change social bio to a Mau A dating ad for 2 hours',
    detailVi: 'Đổi tiểu sử trong 2 tiếng thành: "Đang ế bền vững ở Mậu A · Ai ăn được bánh mì Cô Khuyên nhiều ớt inbox chốt đơn liền".',
    detailEn: 'Update bio to a spicy Mau A banh mi dating advertisement for 2 hours.',
    penaltyVi: 'Xóa sớm hơn 2 tiếng = Đóng phạt 15k cho cả nhóm ăn vặt.',
    penaltyEn: 'Delete early = 15k fine to the snack pot.',
    memeQuoteVi: '“Biết đâu lại vớ được mối thật, còn không thì cả làng cười ké.”',
    memeQuoteEn: '“High risk, comedic reward.”',
  },
  {
    id: 'rizz-rep-tin-triet-ly',
    category: 'flirt',
    chaosLevel: 3,
    tag: 'VĂN MẪU 22H',
    accent: '#db2777',
    art: 'tonight/flirt-rizz.svg',
    timerSec: 45,
    titleVi: 'Nhắn "Em ăn cơm chưa?" lúc tối muộn rồi chốt câu cực tỉnh',
    titleEn: 'Text "Have you eaten?" late at night with a deadpan punchline',
    detailVi: 'Gửi câu hỏi kinh điển "Ăn cơm chưa?" — khi người ta trả lời xong thì bồi thêm: "Ăn rồi thì thôi, tưởng chưa thì anh mời đi ăn... gói rong biển 5k Chú Thắng".',
    detailEn: 'Drop the classic opener followed by a 5k roasted seaweed dinner invite.',
    penaltyVi: 'Sủi kèo = Tự bao bản thân 0 đồng, nhưng phải bao người bên phải 1 cốc nhân trần 5k.',
    penaltyEn: 'Chicken out = Buy iced herbal tea for the friend on your right.',
    memeQuoteVi: '“Cách nhanh nhất để bị seen nhưng vẫn giữ phong độ tấu hài.”',
    memeQuoteEn: '“Fastest speedrun to getting left on read.”',
  },

  // ======================== 2. BOM ĐIỆN THOẠI · BÓC PHỐT (7 kèo) ========================
  {
    id: 'phone-roulette-top5',
    category: 'phone',
    chaosLevel: 5,
    tag: 'BOM MESSENGER',
    accent: '#38bdf8',
    art: 'tonight/phone-bomb.svg',
    timerSec: 35,
    titleVi: 'Quay số top 5 chat gần nhất, gửi đúng 1 câu: "Ê vụ hôm qua tính sao?"',
    titleEn: 'Text a random top-5 chat: "Hey, what about yesterday?"',
    detailVi: 'Đưa người ngồi bên trái chọn 1 cuộc trò chuyện trong top 5 Messenger/Zalo gần nhất (trừ bố mẹ & thầy cô), nhắn đúng câu: "Ê vụ hôm qua tính sao đây?" rồi để điện thoại úp xuống bàn 3 phút.',
    detailEn: 'Let your neighbor pick a top-5 chat (excluding family/teachers) and send a cliffhanger text.',
    penaltyVi: 'Sủi kèo = Công khai 3 ảnh gần nhất trong thư viện cho cả nhóm xem.',
    penaltyEn: 'Chicken out = Show the last 3 photos in your camera roll.',
    memeQuoteVi: '“Người nhận đọc xong tự lục lại trí nhớ 7 ngày gần nhất trong hoang mang.”',
    memeQuoteEn: '“Instant existential confusion delivered in 7 words.”',
  },
  {
    id: 'phone-lich-su-tim-kiem',
    category: 'phone',
    chaosLevel: 5,
    tag: 'THẨM ĐỊNH NHÂN PHẨM',
    accent: '#0ea5e9',
    art: 'tonight/truth-spotlight.svg',
    timerSec: 30,
    titleVi: 'Mở lịch sử tìm kiếm TikTok / YouTube cho cả hội soi 10 giây',
    titleEn: 'Reveal your recent TikTok or YouTube search bar for 10 seconds',
    detailVi: 'Mở thanh tìm kiếm gần đây trên TikTok hoặc YouTube, không được bấm xóa trước, đặt giữa bàn 10 giây cho Khang, Tú, Tuấn, Dũng, Thiên cùng thẩm định độ trong sáng!',
    detailEn: 'Place your open search history on the table for 10 seconds with zero deletions.',
    penaltyVi: 'Sủi kèo = Tự nhận 2 điểm Sủi Kèo + khao 1 lượt xúc xích 5k.',
    penaltyEn: 'Chicken out = Take +2 Chicken points and buy snacks.',
    memeQuoteVi: '“Không có gì phản bội con người nhanh bằng thanh lịch sử tìm kiếm.”',
    memeQuoteEn: '“Nothing exposes a soul faster than recent searches.”',
  },
  {
    id: 'phone-cam-05x-mat-xau',
    category: 'phone',
    chaosLevel: 4,
    tag: 'CAM 0.5X HỦY DIỆT',
    accent: '#6366f1',
    art: 'tonight/phone-bomb.svg',
    timerSec: 30,
    titleVi: 'Chụp ngay 1 tấm cam 0.5x dí sát mũi gửi thẳng nhóm chat 24h',
    titleEn: 'Snap a 0.5x ultrawide nose selfie and post it to group chat',
    detailVi: 'Bật góc rộng 0.5x để sát mặt, trợn mắt tạo kiểu xấu nhất có thể rồi gửi vào nhóm chat chung (hoặc đặt làm ảnh nhóm 24h), cấm thu hồi!',
    detailEn: 'Take the ugliest 0.5x close-up possible and leave it in the squad chat for 24h.',
    penaltyVi: 'Thu hồi ảnh = Đóng phạt 10k quỹ nước cho cả nhóm.',
    penaltyEn: 'Unsend photo = 10k fine to the drink pot.',
    memeQuoteVi: '“Ảnh này đủ tư liệu dìm hàng cho tới sinh nhật năm sau.”',
    memeQuoteEn: '“Blackmail material secured for the next 12 months.”',
  },
  {
    id: 'phone-nick-cut-dat-vang',
    category: 'phone',
    chaosLevel: 5,
    tag: '★ BIỆT DANH 1 TỶ',
    accent: '#eab308',
    art: 'tonight/king-crown.svg',
    timerSec: 30,
    titleVi: 'Đổi biệt danh nhóm chat thành "Đại gia Cứt Dát Vàng 1 Tỷ" trong 24h',
    titleEn: 'Lock nickname "1B Gold Poop Tycoon" in group chat for 24h',
    detailVi: 'Cả nhóm đặt biệt danh cho nạn nhân là "Đại gia Cứt Dát Vàng 1 Tỷ" (hoặc tên bựa nhất cả hội thống nhất). Đổi lại sớm hơn 24 giờ = tự giác bao nước!',
    detailEn: 'Wear the legendary 1B Gold Poop nickname in the group chat for 24 full hours.',
    penaltyVi: 'Đổi sớm = Bao 1 lượt Milo dầm 10k hoặc trà đào Chú Thắng.',
    penaltyEn: 'Change early = Buy Milo or peach tea for the group.',
    memeQuoteVi: '“Tình bạn chỉ đẹp cho đến khi 1 đứa mở mục Chỉnh sửa biệt danh.”',
    memeQuoteEn: '“True friendship survives a legendary group nickname.”',
  },
  {
    id: 'phone-voice-bao-nhom',
    category: 'phone',
    chaosLevel: 3,
    tag: 'BẰNG CHỨNG LỊCH SỬ',
    accent: '#22d3ee',
    art: 'tonight/voice-mic.svg',
    timerSec: 30,
    titleVi: 'Gửi voice tuyên bố hùng hồn vào nhóm chat + ghim tin nhắn',
    titleEn: 'Record a bold pinned voice declaration in the squad chat',
    detailVi: 'Đọc giọng phát thanh viên thời sự: "Tôi xin trân trọng thông báo, từ hôm nay ai cần đi chơi Mậu A cứ gọi tôi, tôi không bao giờ sủi kèo!" — rồi ghim thẳng lên đầu nhóm.',
    detailEn: 'Record a news-anchor promise never to flake on Mau A hangouts and pin it.',
    penaltyVi: 'Sủi kèo = Sau này đi muộn 5 phút phạt luôn 5k không giải thích.',
    penaltyEn: 'Chicken out = Automatic 5k late fee next hangout.',
    memeQuoteVi: '“Ghim lên để mỗi lần nó sủi kèo cả hội lại bật lại nghe.”',
    memeQuoteEn: '“Pinned forever as courtroom evidence.”',
  },
  {
    id: 'phone-review-michelin',
    category: 'phone',
    chaosLevel: 4,
    tag: 'TIKTOKER 5 SAO',
    accent: '#818cf8',
    art: 'tonight/voice-mic.svg',
    timerSec: 45,
    titleVi: 'Quay clip 10 giây review que xúc xích / chai nước kiểu Michelin',
    titleEn: 'Film a 10s Michelin-star food critic review of a 5k snack',
    detailVi: 'Cầm bất kỳ món đồ ăn/nước uống nào trên bàn, quay video review bằng giọng sang chảnh nhất kiểu "Hương vị tinh tế, hậu vị giòn tan, xứng đáng 1 tỷ VNĐ".',
    detailEn: 'Give a dramatic fine-dining critique of a 5k street snack on camera.',
    penaltyVi: 'Sủi kèo = Làm nhân viên phục vụ rót nước cho cả nhóm trong 15 phút.',
    penaltyEn: 'Chicken out = Play waiter for the table for 15 minutes.',
    memeQuoteVi: '“Gordon Ramsay xem xong chắc cũng phải xin địa chỉ Quán Chú Thắng.”',
    memeQuoteEn: '“Gordon Ramsay could never.”',
  },
  {
    id: 'phone-anh-dim-cu-nhat',
    category: 'phone',
    chaosLevel: 4,
    tag: 'KHO TƯ LIỆU CẤM',
    accent: '#06b6d4',
    art: 'tonight/phone-bomb.svg',
    timerSec: 35,
    titleVi: 'Kéo xuống ảnh cũ nhất năm ngoái khoe cả nhóm — ai cười mất 5k',
    titleEn: 'Show your oldest embarrassing photo — whoever laughs pays 5k',
    detailVi: 'Mở 1 tấm ảnh ngố nhất trong máy của mình đặt lên bàn 15 giây. Đứa nào trong hội bật cười thành tiếng trước phải đóng 5k vào quỹ ăn đêm!',
    detailEn: 'Put an old awkward photo on the table for 15s; first friend to laugh pays 5k.',
    penaltyVi: 'Sủi kèo = Đóng luôn 10k thay vì thử thách anh em.',
    penaltyEn: 'Chicken out = Pay 10k straight into the pot.',
    memeQuoteVi: '“Bán đứng nhan sắc quá khứ để thu phí cười của đồng đội.”',
    memeQuoteEn: '“Weaponize your past cringe to tax the squad.”',
  },

  // ======================== 3. BẪY ĐỒNG ĐỘI · MIND GAME (8 kèo) ========================
  {
    id: 'prank-king-15-phut',
    category: 'prank',
    chaosLevel: 5,
    tag: '★ CHẾ ĐỘ ĐỆ TỬ VIP',
    accent: '#f59e0b',
    art: 'tonight/king-crown.svg',
    timerSec: 60,
    titleVi: 'Làm "Đệ tử ngoan" phục vụ cả nhóm trong 15 phút tới',
    titleEn: 'Become the squad butler for the next 15 minutes',
    detailVi: 'Trong 15 phút tới, nạn nhân lo gọi đồ, lấy giấy ăn, rót nước và mỗi khi Khang, Tú, Tuấn, Dũng, Thiên gọi tên đều phải đáp to: "Dạ đại ca có em!"',
    detailEn: 'Fetch napkins, order snacks, and answer every friend with "Yes boss!" for 15 minutes.',
    penaltyVi: 'Quên thưa "Dạ đại ca" = Cộng thêm 5 phút phục vụ hoặc chống đẩy 10 cái.',
    penaltyEn: 'Forget "Yes boss" = +5 minutes or 10 push-ups.',
    memeQuoteVi: '“Vòng quay không chọn sai người, chỉ chọn đúng người cần rèn lễ phép.”',
    memeQuoteEn: '“Royalty for the squad, humble servant for the chosen one.”',
  },
  {
    id: 'prank-cam-tu-cam',
    category: 'prank',
    chaosLevel: 4,
    tag: 'BẪY NGÔN TỪ',
    accent: '#fb923c',
    art: 'tonight/squad-prank.svg',
    timerSec: 60,
    titleVi: 'Cấm nói từ "Không", "Ừ", "Đéo/Đếch" trong 5 phút tới',
    titleEn: 'Forbidden words trap: no "No", "Yeah", or swearing for 5 mins',
    detailVi: 'Cả nhóm thay phiên hỏi bẫy dồn dập (VD: "Tối nay mày bao trà chanh nhé?"). Nạn nhân không được im lặng quá 3 giây và cấm thốt ra 3 từ cấm!',
    detailEn: 'Squad fires rapid trap questions; victim cannot stay silent or say any forbidden word.',
    penaltyVi: 'Lỡ mồm 1 lần = Chống đẩy 10 cái hoặc góp 5k tiền xúc xích.',
    penaltyEn: 'Slip up once = 10 push-ups or 5k snack fine.',
    memeQuoteVi: '“Câu hỏi bẫy kinh điển: Mày có đồng ý bao cả nhóm không?”',
    memeQuoteEn: '“Every sentence is a linguistic minefield.”',
  },
  {
    id: 'prank-paranoia-thi-tham',
    category: 'prank',
    chaosLevel: 5,
    tag: 'PARANOIA TÂM LÝ',
    accent: '#a855f7',
    art: 'tonight/truth-spotlight.svg',
    timerSec: 45,
    titleVi: 'Trò chơi Thì Thầm Paranoia — Gieo rắc nghi ngờ cả hội',
    titleEn: 'Play Paranoia Whisper — maximum squad suspicion',
    detailVi: 'Nạn nhân thì thầm vào tai người bên phải 1 câu hỏi về 1 người trong nhóm (VD: "Ai dễ bị cắm sừng / ai hay chém gió nhất?"). Người nghe nói TO tên 1 đứa. Tung xu: Ngửa = đọc to câu hỏi, Sấp = giữ bí mật mãi mãi!',
    detailEn: 'Whisper a spicy "who in the group" question; neighbor shouts a name; coin flip decides if the question is revealed!',
    penaltyVi: 'Nạn nhân không dám nghĩ câu hỏi chất = Cả nhóm tự đặt câu hỏi thay.',
    penaltyEn: 'Boring question = Squad picks the next question for you.',
    memeQuoteVi: '“Nghe tên mình bị gọi to mà đồng xu ra mặt Sấp — tối nay khỏi ngủ luôn.”',
    memeQuoteEn: '“Hearing your name shouted and losing the coin flip hurts forever.”',
  },
  {
    id: 'prank-impostor-chi-tay',
    category: 'prank',
    chaosLevel: 4,
    tag: 'IMPOSTOR MẬU A',
    accent: '#f97316',
    art: 'tonight/squad-prank.svg',
    timerSec: 40,
    titleVi: 'Đếm 1-2-3 cả hội chỉ tay bầu chọn "Chúa tể sủi kèo / Mê gái nhất"',
    titleEn: '1-2-3 Point Vote: Who is the biggest flake / simp in the squad?',
    detailVi: 'Nạn nhân nêu 1 danh hiệu bựa (VD: hay đi muộn nhất, mê gái nhất, sĩ diện nhất). Đếm 1-2-3 cả nhóm cùng chỉ tay — người nhận nhiều phiếu nhất phải kể 1 chuyện quê độ thật của mình!',
    detailEn: 'Count to 3 and point at who fits the roast best; majority winner must tell an embarrassing story.',
    penaltyVi: 'Chối tội không chịu kể = Gánh luôn kèo quay tiếp theo cho cả nhóm.',
    penaltyEn: 'Refuse to confess = Automatically take the next spun dare.',
    memeQuoteVi: '“Dân chủ 5 phiếu: 4 phiếu chỉ cùng 1 hướng thì cãi sao được.”',
    memeQuoteEn: '“Democracy hits hardest when 4 fingers point straight at you.”',
  },
  {
    id: 'prank-shipper-1-ty',
    category: 'prank',
    chaosLevel: 4,
    tag: 'SHIPPER 0 ĐỒNG',
    accent: '#fbbf24',
    art: 'tonight/squad-prank.svg',
    timerSec: 45,
    titleVi: 'Đóng vai shipper gọi điện giao "đơn Cứt Dát Vàng 1 Tỷ" cho đồng đội',
    titleEn: 'Prank-call a friend pretending to deliver the 1B Gold Mystery order',
    detailVi: 'Gọi cho 1 đứa vắng mặt (hoặc đóng tiểu phẩm gọi tới Nhà Thenmenly / Tăng Đơ / Tâm Đơ / Thức Đơ) giọng nghiêm túc: "Alo anh ra cổng nhận đơn hàng đặc sản 1 tỷ, phí ship 5k tiền xúc xích!"',
    detailEn: 'Deliver a deadpan courier phone call announcing a 1-billion-VND mystery parcel at the gate.',
    penaltyVi: 'Bật cười trước khi nói hết câu = Bị cả nhóm quay video làm meme.',
    penaltyEn: 'Laugh mid-call = Squad films your reaction as a meme.',
    memeQuoteVi: '“Diễn xuất đạt chuẩn Oscar nếu không bị đứa kia chửi ngược.”',
    memeQuoteEn: '“Oscar-level voice acting or instant hang-up.”',
  },
  {
    id: 'prank-chi-tra-loi-bang-cau-hoi',
    category: 'prank',
    chaosLevel: 3,
    tag: 'XOẮN NÃO 3 PHÚT',
    accent: '#f59e0b',
    art: 'tonight/squad-prank.svg',
    timerSec: 60,
    titleVi: 'Thử thách "Chỉ được trả lời bằng câu hỏi" trong 3 phút',
    titleEn: 'Question-Only Challenge for 3 minutes',
    detailVi: 'Trong 3 phút tới, bất cứ ai hỏi nạn nhân điều gì đều chỉ được đáp lại bằng 1 câu hỏi khác (cấm dùng câu khẳng định, cấm lặp câu "Cái gì?"). Bí sau 3 giây là thua!',
    detailEn: 'Respond to every squad prompt solely with another question for 3 minutes.',
    penaltyVi: 'Bí câu hoặc nói câu khẳng định = Góp 5k vào quỹ ăn đêm.',
    penaltyEn: 'Freeze or slip up = 5k into the midnight snack fund.',
    memeQuoteVi: '“Hỏi: Tối nay ăn gì? Đáp: Sao mày lại hỏi tao ăn gì?”',
    memeQuoteEn: '“Why are you asking me why I am asking you?”',
  },
  {
    id: 'prank-hoan-doi-tinh-cach',
    category: 'prank',
    chaosLevel: 4,
    tag: 'NHẬP VAI ĐỒNG ĐỘI',
    accent: '#eab308',
    art: 'tonight/squad-prank.svg',
    timerSec: 45,
    titleVi: 'Bắt chước điệu bộ + câu cửa miệng của 1 ông trong nhóm trong 30s',
    titleEn: 'Impersonate a squadmate signature walk & catchphrase for 30s',
    detailVi: 'Đứng dậy diễn lại dáng đi, cách nói chuyện và câu cửa miệng đặc trưng nhất của 1 trong 4 ông còn lại (Khang, Tú, Tuấn, Dũng, Thiên) để cả nhóm đoán xem đang nhái ai!',
    detailEn: 'Act out one teammate iconic catchphrases and mannerisms until the crew guesses who.',
    penaltyVi: 'Cả hội đoán không ra vì diễn nhạt = Diễn lại phiên bản lố gấp đôi.',
    penaltyEn: 'Nobody guesses = Redo at 200% drama.',
    memeQuoteVi: '“Độ giống tỉ lệ thuận với nguy cơ bị nó ném dép.”',
    memeQuoteEn: '“Accuracy directly correlates with flying sandals.”',
  },
  {
    id: 'prank-noi-tieng-anh-boi',
    category: 'prank',
    chaosLevel: 3,
    tag: 'INTERNATIONAL VIBE',
    accent: '#38bdf8',
    art: 'tonight/voice-mic.svg',
    timerSec: 45,
    titleVi: 'Chỉ được bắn tiếng Anh bồi thần thái trong 3 phút tới',
    titleEn: 'Speak broken dramatic English only for the next 3 minutes',
    detailVi: 'Mọi câu giao tiếp với cả hội trong 3 phút tới đều phải dùng tiếng Anh kiểu "Bro, tonight go Mau A drink lemon tea, very chill no cap!" — lỡ bật tiếng Việt là tính phạm lỗi!',
    detailEn: 'Communicate exclusively in dramatic English with the crew for 3 straight minutes.',
    penaltyVi: 'Lỡ nói tiếng Việt = Búng tai 1 cái hoặc nộp 5k quỹ nước.',
    penaltyEn: 'Slip into Vietnamese = 5k drink fund fine.',
    memeQuoteVi: '“IELTS 9.0 speaking nhưng ngữ pháp của tổ dân phố Mậu A.”',
    memeQuoteEn: '“Fluency 2/10, confidence 11/10.”',
  },

  // ======================== 4. PHÁ ĐẢO MẬU A ĐÊM · NIGHT RAID (7 kèo) ========================
  {
    id: 'raid-combo-15k-chu-thang',
    category: 'raid',
    chaosLevel: 3,
    tag: 'SINH TỒN 15K',
    accent: '#10b981',
    art: 'tonight/night-raid.svg',
    timerSec: 60,
    titleVi: 'Thử thách sinh tồn 15k tại Quán Chú Thắng — Gọi món sang chảnh',
    titleEn: '15k survival feast challenge at Chu Thang stall',
    detailVi: 'Cầm đúng 15k (VD: 1 trà chanh 10k + 1 xúc xích 5k hoặc 1 Milo dầm + 1 rong biển) ra Quán Chú Thắng gọi món bằng phong thái chủ tịch rồi chụp 1 tấm ảnh sống ảo như tiệc 5 sao.',
    detailEn: 'Order a 15k combo at Chu Thang with billionaire posture and snap a luxury check-in.',
    penaltyVi: 'Sủi không ra quán = Bao đứa gần nhất 1 cốc trà đào 10k.',
    penaltyEn: 'Skip the raid = Buy peach tea for the closest teammate.',
    memeQuoteVi: '“15 nghìn đồng nhưng khí chất trị giá 15 triệu.”',
    memeQuoteEn: '“15k budget, 15 million aura.”',
  },
  {
    id: 'raid-mv-khu-do-thi',
    category: 'raid',
    chaosLevel: 4,
    tag: 'BOYBAND KHU ĐÔ THỊ',
    accent: '#34d399',
    art: 'tonight/night-raid.svg',
    timerSec: 60,
    titleVi: 'Xếp hàng chữ V dưới đèn đường Khu Đô Thị quay MV slow-mo 5 giây',
    titleEn: 'Shoot a 5s boyband slow-mo MV walk at Mau A Urban Area',
    detailVi: 'Cả 5 anh em Khang, Tú, Tuấn, Dũng, Thiên dựng xe thẳng hàng ở Khu Đô Thị Mậu A, bước đi slow-motion mặt cực ngầu trong 5 giây — nạn nhân đi đầu làm Center!',
    detailEn: 'Line up in V-formation under Urban Area streetlights with the target walking lead center.',
    penaltyVi: 'Ai đi cười phá đội hình = Quay lại từ đầu cho tới khi đủ ngầu.',
    penaltyEn: 'Laugh during the take = Reshoot until cinema perfection.',
    memeQuoteVi: '“Người qua đường tưởng quay MV rap triệu view, thực ra đang tìm quán trà chanh.”',
    memeQuoteEn: '“Looks like a music video, actually searching for iced tea.”',
  },
  {
    id: 'raid-npc-lam-lang',
    category: 'raid',
    chaosLevel: 4,
    tag: 'NPC LÃM LÀNG',
    accent: '#22d3ee',
    art: 'tonight/night-raid.svg',
    timerSec: 30,
    titleVi: 'Bật chế độ NPC GTA đi giật lùi / đứng im 15s ở Công Viên Lãm Làng',
    titleEn: 'Trigger GTA NPC idle stance for 15s at Lam Lang Park',
    detailVi: 'Ra lối đi Công Viên Lãm Làng Mậu A, đi kiểu nhân vật game bị lag hoặc đứng im tạo dáng T-pose / nhìn xa xăm đúng 15 giây không chớp mắt, không cười!',
    detailEn: 'Hold a bugged video-game NPC idle pose for 15 unbroken seconds at Lam Lang Park.',
    penaltyVi: 'Phá dáng sớm = Chống đẩy 15 cái ngay tại công viên.',
    penaltyEn: 'Break pose early = 15 park push-ups.',
    memeQuoteVi: '“Độ dày da mặt +100, độ ngầu trong mắt hội bạn +999.”',
    memeQuoteEn: '“Zero shame, maximum legendary squad clip.”',
  },
  {
    id: 'raid-hat-chuc-mung-nha-ban',
    category: 'raid',
    chaosLevel: 5,
    tag: 'ĐỘT KÍCH CỔNG NHÀ',
    accent: '#14b8a6',
    art: 'tonight/night-raid.svg',
    timerSec: 60,
    titleVi: 'Gõ cổng nhà anh em rồi đồng loạt hát "Chúc mừng sinh nhật"',
    titleEn: 'Surprise doorbell raid singing Happy Birthday on a random night',
    detailVi: 'Kéo sang Nhà Thenmenly, Tăng Đơ, Tâm Đơ hoặc Thức Đơ — gọi ra cổng rồi cả hội đồng thanh hát to "Chúc mừng sinh nhật" thật nghiêm túc dù chẳng phải sinh nhật ai cả!',
    detailEn: 'Gather at a squadmate gate and seriously sing Happy Birthday on a non-birthday night.',
    penaltyVi: 'Ai đứng nấp không chịu hát = Gánh tiền nước lượt về.',
    penaltyEn: 'Hide in the back = Pay for the ride-home drinks.',
    memeQuoteVi: '“Chủ nhà mở cổng xong đứng hình 5 giây nghi ngờ lại ngày tháng năm sinh.”',
    memeQuoteEn: '“Host immediately checks calendar in pure confusion.”',
  },
  {
    id: 'raid-dua-bien-so-xe',
    category: 'raid',
    chaosLevel: 3,
    tag: 'ĐUA BIỂN SỐ MAY MẮN',
    accent: '#10b981',
    art: 'tonight/squad-bet.svg',
    timerSec: 60,
    titleVi: 'Mỗi đứa chọn 1 số cuối biển số xe (0–9) — Xe đi qua nổ số ai ăn thưởng',
    titleEn: 'Street license-plate roulette: pick 0–9, first passing match wins',
    detailVi: 'Đứng/ngồi bên lề đường Mậu A, mỗi ông trong hội chọn 1 số cuối (0–9). Trong 60 giây, xe máy nào đi qua trúng đuôi số ai trước thì người đó được miễn góp quỹ trà chanh tối nay!',
    detailEn: 'Each friend picks a last digit 0–9; first passing motorbike match gets a free drink.',
    penaltyVi: 'Không trúng xe nào sau 60s = Cả nhóm chia đều tiền nước vui vẻ.',
    penaltyEn: 'No match in 60s = Split the bill evenly.',
    memeQuoteVi: '“Cảm giác hồi hộp ngang mở hòm dao đỏ CS:GO giữa đường Mậu A.”',
    memeQuoteEn: '“Pure street roulette right by the roadside.”',
  },
  {
    id: 'raid-duong-sinh-nua-dem',
    category: 'raid',
    chaosLevel: 4,
    tag: 'DƯỠNG SINH 22H',
    accent: '#2dd4bf',
    art: 'tonight/night-raid.svg',
    timerSec: 30,
    titleVi: 'Đứng hàng ngang tập 5 nhịp thể dục dưỡng sinh giữa sân Khu Đô Thị',
    titleEn: 'Perform 5 synchronized Tai-Chi stretches in public for 20s',
    detailVi: 'Nạn nhân làm huấn luyện viên đứng trước hô nhịp "1-2-3-4 hít vào thở ra!" thật trang trọng, cả hội đứng sau tập theo trong 20 giây cực kỳ nghiêm túc.',
    detailEn: 'Lead the squad through 20 seconds of overly serious midnight stretching exercises.',
    penaltyVi: 'Huấn luyện viên cười trước = Tập thêm 10 cái nhảy cóc.',
    penaltyEn: 'Coach laughs first = 10 frog jumps.',
    memeQuoteVi: '“Sống lành mạnh ở tuổi 18: tối đi trà chanh, đêm tập dưỡng sinh.”',
    memeQuoteEn: '“Peak wellness energy at 10 PM.”',
  },
  {
    id: 'raid-goi-mon-english-quan-quen',
    category: 'raid',
    chaosLevel: 4,
    tag: 'ORDER CHUẨN TÂY',
    accent: '#059669',
    art: 'tonight/voice-mic.svg',
    timerSec: 40,
    titleVi: 'Gọi đồ ở quán nước bằng câu tiếng Anh cực sang rồi cười trừ dịch lại',
    titleEn: 'Order street drinks in dramatic English then politely translate',
    detailVi: 'Ra gọi đồ nói thật trôi chảy: "Excuse me, one lemon tea less ice and two grilled sausages please!" — xong lễ phép dịch ngay sang tiếng Việt cho cô/chú vui vẻ nhé!',
    detailEn: 'Deliver a posh English order at the stall, then politely translate with a smile.',
    penaltyVi: 'Ngượng không dám mở lời = Khao cả hội 1 gói rong biển + 1 xúc xích.',
    penaltyEn: 'Chicken out = Buy seaweed and sausage snacks.',
    memeQuoteVi: '“Vừa luyện giao tiếp quốc tế vừa giúp quán có thêm tiếng cười.”',
    memeQuoteEn: '“Duolingo streak +100 at the local tea stall.”',
  },

  // ======================== 5. KÈO CƯỢC · THẬT HAY THÁCH (7 kèo) ========================
  {
    id: 'bet-oantuti-ganh-bill',
    category: 'bet',
    chaosLevel: 5,
    tag: '★ SINH TỬ GÁNH BILL',
    accent: '#ef4444',
    art: 'tonight/squad-bet.svg',
    timerSec: 30,
    titleVi: 'Oẳn tù tì 1 ván sinh tử với người đối diện — Thua gánh lượt nước!',
    titleEn: '1-round sudden-death Rock-Paper-Scissors for the drink round',
    detailVi: 'Không chơi 3 thắng 2 — chơi đúng 1 ván duy nhất quyết định vận mệnh với người ngồi đối diện! Người thua bao 1 lượt nhân trần 5k hoặc trà chanh 10k cho bàn.',
    detailEn: 'Single-round sudden-death RPS against the friend across from you; loser covers drinks!',
    penaltyVi: 'Từ chối thách đấu = Tự động tính thua ván cược!',
    penaltyEn: 'Decline the duel = Automatic forfeit.',
    memeQuoteVi: '“Kéo - Búa - Bao: trò chơi khiến tình anh em căng thẳng nhất lịch sử.”',
    memeQuoteEn: '“One hand gesture separates glory from paying the tab.”',
  },
  {
    id: 'bet-khai-ten-crush',
    category: 'bet',
    chaosLevel: 5,
    tag: 'THẬT 100% · CẤM NÉ',
    accent: '#f43f5e',
    art: 'tonight/truth-spotlight.svg',
    timerSec: 45,
    titleVi: 'Bật đèn tra khảo: Khai thật tên (hoặc chữ cái đầu) crush gần nhất!',
    titleEn: 'Truth Spotlight: Confess the name or initials of your latest crush',
    detailVi: 'Trả lời thật lòng trước hội đồng Khang, Tú, Tuấn, Dũng, Thiên: Người gần nhất mình thích là ai, học/ở đâu và ấn tượng điểm gì nhất? Không được nói "không có ai"!',
    detailEn: 'Answer honestly before the squad tribunal — no dodging with "nobody"!',
    penaltyVi: 'Né tránh không khai = Chịu phạt x2: Chống đẩy 20 cái + bao 1 cốc trà chanh.',
    penaltyEn: 'Dodge the truth = Double penalty: 20 push-ups + 1 lemon tea.',
    memeQuoteVi: '“Nói thật thì bị trêu 1 tuần, nói dối thì bị tra khảo cả năm.”',
    memeQuoteEn: '“Honesty hurts for a week; lying haunts you all year.”',
  },
  {
    id: 'bet-try-not-to-laugh-30s',
    category: 'bet',
    chaosLevel: 4,
    tag: 'TRY NOT TO LAUGH',
    accent: '#f97316',
    art: 'tonight/squad-bet.svg',
    timerSec: 30,
    titleVi: 'Thử thách mặt lạnh 30 giây — 4 ông còn lại tổng tấn công chọc cười',
    titleEn: '30-second Try Not To Laugh gauntlet vs the whole squad',
    detailVi: 'Bấm đồng hồ đếm ngược 30 giây! Nạn nhân ngồi giữa giữ mặt lạnh tanh, 4 người còn lại được quyền làm mặt xấu, kể chuyện bựa, giả giọng để chọc cười (cấm cù/chạm người).',
    detailEn: 'Start the 30s timer! Keep a stone face while all 4 teammates unleash peak comedy.',
    penaltyVi: 'Cười hở răng trước khi hết 30s = Thua cược, góp 10k quỹ ăn vặt!',
    penaltyEn: 'Crack a smile before 0s = 10k snack fine!',
    memeQuoteVi: '“30 giây tưởng ngắn nhưng nhìn mặt thằng Tuấn với thằng Dũng là bay màu sau 3 giây.”',
    memeQuoteEn: '“30 seconds feels like an eternity against 4 comedians.”',
  },
  {
    id: 'bet-rap-freestyle-nhom',
    category: 'bet',
    chaosLevel: 4,
    tag: 'RAP VIỆT MẬU A',
    accent: '#dc2626',
    art: 'tonight/voice-mic.svg',
    timerSec: 45,
    titleVi: 'Rap freestyle 4 câu nhắc đủ tên anh em trong nhóm (vần ngang cũng chơi)',
    titleEn: 'Drop a 4-bar freestyle rap shouting out the whole squad',
    detailVi: 'Cả nhóm gõ nhịp beatbox lên mặt bàn — nạn nhân phải rap liền 4 câu nhắc đủ tên Khang, Tú, Tuấn, Dũng, Thiên. Vần càng ngang càng tạo huyền thoại!',
    detailEn: 'Squad taps a beat while the target drops 4 freestyle bars naming every teammate.',
    penaltyVi: 'Bỏ mic giữa chừng = Hát to 1 đoạn điệp khúc nhạc thiếu nhi thay thế.',
    penaltyEn: 'Drop the mic early = Sing a nursery rhyme chorus loud.',
    memeQuoteVi: '“JustaTee nghe xong cũng phải quăng nón vàng... xuống đất.”',
    memeQuoteEn: '“Zero rhythm, 100% brotherhood bars.”',
  },
  {
    id: 'bet-vat-tay-solo',
    category: 'bet',
    chaosLevel: 4,
    tag: 'SOLO SỨC MẠNH',
    accent: '#b91c1c',
    art: 'tonight/squad-bet.svg',
    timerSec: 30,
    titleVi: 'Chọn 1 đối thủ đấu vật tay 1 hiệp duy nhất — Thua chống đẩy 15 cái',
    titleEn: 'Pick 1 squadmate for a sudden-death arm-wrestle — loser does 15 push-ups',
    detailVi: 'Nạn nhân được toàn quyền chọn 1 đối thủ trong nhóm đấu vật tay 1 ván sinh tử ngay trên bàn (hoặc đấu mắt không chớp). Ai thua thực hiện ngay 15 cái chống đẩy tại chỗ!',
    detailEn: 'Challenge any teammate to a single arm-wrestle (or staring contest); loser drops for 15.',
    penaltyVi: 'Sủi không đấu = Nhận danh hiệu Yếu Sinh Lý Tối Nay + góp 5k nước.',
    penaltyEn: 'Refuse the duel = Take the Chicken badge + 5k fine.',
    memeQuoteVi: '“Chọn nhầm đối thủ là mất cả thể diện lẫn sức tay.”',
    memeQuoteEn: '“Choose your opponent wisely.”',
  },
  {
    id: 'bet-chuyen-que-do-nhat',
    category: 'bet',
    chaosLevel: 4,
    tag: 'BÓC PHỐT QUÁ KHỨ',
    accent: '#c026d3',
    art: 'tonight/truth-spotlight.svg',
    timerSec: 60,
    titleVi: 'Kể 1 pha quê độ nhất cuộc đời chưa từng kể với cả nhóm',
    titleEn: 'Confess your most embarrassing untold life moment',
    detailVi: 'Phải là chuyện có thật 100% và đủ độ quê để ít nhất 2 người trong nhóm bật cười. Kể nhạt quá cả hội có quyền vote "Kể lại chuyện khác chất hơn!"',
    detailEn: 'Share a 100% real embarrassing story funny enough to make at least 2 teammates laugh.',
    penaltyVi: 'Kể qua loa hoặc từ chối = Tự giác nộp 10k vào quỹ xúc xích Chú Thắng.',
    penaltyEn: 'Weak story or pass = 10k fine to the snack pot.',
    memeQuoteVi: '“Mỗi câu chuyện quê độ của 1 người là niềm vui bất tận của 4 người còn lại.”',
    memeQuoteEn: '“One man trauma is four friends comedy gold.”',
  },
  {
    id: 'bet-hoang-de-doi-keo',
    category: 'bet',
    chaosLevel: 5,
    tag: '★ THẺ QUYỀN LỰC VÀNG',
    accent: '#eab308',
    art: 'tonight/king-crown.svg',
    timerSec: 30,
    titleVi: 'JACKPOT: Thẻ Miễn Tử + Quyền chỉ định 1 ông khác chịu kèo kế tiếp!',
    titleEn: 'JACKPOT: Immunity Shield + Assign the next dare to anyone!',
    detailVi: 'Chúc mừng quay trúng lá bài Hoàng Kim hiếm nhất hòm! Bạn được miễn phạt lượt này và có quyền chỉ định thẳng 1 người trong Khang, Tú, Tuấn, Dũng, Thiên làm nạn nhân bắt buộc ở vòng quay tiếp theo!',
    detailEn: 'Rare Gold Pull! You are immune this round and get to force any teammate to take the next spin!',
    penaltyVi: 'Không có phạt — nhưng nhớ dùng quyền lực một cách "có tâm" kẻo bị hội đồng úp sọt lại!',
    penaltyEn: 'Zero penalty — wield your golden power wisely!',
    memeQuoteVi: '“Một phát quay lật kèo cả bàn: từ nạn nhân lên làm Chủ tịch hội đồng!”',
    memeQuoteEn: '“Uno Reverse Card pulled straight out of a CS:GO gold case.”',
  },
];

const TARGETS_STORAGE_KEY = 'truanayangi.prankTargets.v2';
const CUSTOM_DARES_KEY = 'truanayangi.customTonightDares.v1';
const SCOREBOARD_KEY = 'truanayangi.tonightScoreboard.v1';

export function loadPrankTargets(): string[] {
  if (typeof window === 'undefined') return DEFAULT_PRANK_TARGETS;
  try {
    const raw = window.localStorage.getItem(TARGETS_STORAGE_KEY);
    if (!raw) return DEFAULT_PRANK_TARGETS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_PRANK_TARGETS;
    const clean = parsed
      .filter((x): x is string => typeof x === 'string')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);
    return clean.length > 0 ? clean : DEFAULT_PRANK_TARGETS;
  } catch {
    return DEFAULT_PRANK_TARGETS;
  }
}

export function savePrankTargets(targets: string[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TARGETS_STORAGE_KEY, JSON.stringify(targets.slice(0, 20)));
  } catch {}
}

export function loadCustomDares(): TonightMemeDare[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_DARES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (d): d is TonightMemeDare =>
          Boolean(d) && typeof d.id === 'string' && typeof d.titleVi === 'string' && d.titleVi.trim().length > 0,
      )
      .slice(0, 30);
  } catch {
    return [];
  }
}

export function saveCustomDares(dares: TonightMemeDare[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_DARES_KEY, JSON.stringify(dares.slice(0, 30)));
  } catch {}
}

const CATEGORY_ART_MAP: Record<TonightCategory, string> = {
  flirt: 'tonight/flirt-rizz.svg',
  phone: 'tonight/phone-bomb.svg',
  prank: 'tonight/squad-prank.svg',
  raid: 'tonight/night-raid.svg',
  bet: 'tonight/squad-bet.svg',
};

const CATEGORY_ACCENT_MAP: Record<TonightCategory, string> = {
  flirt: '#f43f8e',
  phone: '#38bdf8',
  prank: '#f59e0b',
  raid: '#34d399',
  bet: '#ef4444',
};

export function createCustomDare(input: {
  title: string;
  penalty?: string;
  category: TonightCategory;
  chaosLevel: 1 | 2 | 3 | 4 | 5;
}): TonightMemeDare {
  const cleanTitle = input.title.trim().slice(0, 120);
  const cleanPenalty = (input.penalty || '').trim().slice(0, 120);
  return {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category: input.category,
    chaosLevel: input.chaosLevel,
    tag: 'KÈO TỰ CHẾ',
    accent: CATEGORY_ACCENT_MAP[input.category],
    art: CATEGORY_ART_MAP[input.category],
    timerSec: 45,
    titleVi: cleanTitle,
    titleEn: cleanTitle,
    detailVi: 'Kèo nội bộ do nhóm Khang, Tú, Tuấn, Dũng, Thiên tự chế riêng cho buổi tối hôm nay!',
    detailEn: 'Custom inside-joke dare added by the squad for tonight!',
    penaltyVi: cleanPenalty || 'Sủi kèo = Bao cả nhóm 1 lượt trà chanh 10k Chú Thắng!',
    penaltyEn: cleanPenalty || 'Chicken out = Buy lemon tea for the whole squad!',
    memeQuoteVi: '“Kèo tự chế lúc nào cũng đau hơn kèo hệ thống.”',
    memeQuoteEn: '“Homemade squad dares hit twice as hard.”',
    custom: true,
  };
}

export function loadSquadScoreboard(): SquadScoreboard {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SCOREBOARD_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as SquadScoreboard;
  } catch {
    return {};
  }
}

export function saveSquadScoreboard(board: SquadScoreboard) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SCOREBOARD_KEY, JSON.stringify(board));
  } catch {}
}

export function recordVerdict(
  board: SquadScoreboard,
  target: string,
  verdict: 'done' | 'chicken',
): SquadScoreboard {
  const prev = board[target] ?? { done: 0, chicken: 0 };
  return {
    ...board,
    [target]: {
      done: prev.done + (verdict === 'done' ? 1 : 0),
      chicken: prev.chicken + (verdict === 'chicken' ? 1 : 0),
    },
  };
}

export function pickTonightCombo(
  dares: TonightMemeDare[],
  targets: string[],
  lastDareId?: string | null,
  lastTarget?: string | null,
  rng: () => number = Math.random,
): { dare: TonightMemeDare; target: string } | null {
  if (!dares.length || !targets.length) return null;
  const darePool = dares.length > 1 && lastDareId ? dares.filter((d) => d.id !== lastDareId) : dares;
  const targetPool = targets.length > 1 && lastTarget ? targets.filter((t) => t !== lastTarget) : targets;
  const dare = darePool[Math.floor(rng() * darePool.length)] ?? dares[0];
  const target = targetPool[Math.floor(rng() * targetPool.length)] ?? targets[0];
  return { dare, target };
}
