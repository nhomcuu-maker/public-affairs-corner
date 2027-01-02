/**
 * Phân hệ ứng phó lừa đảo trực tuyến: nhận diện tình huống, mức khẩn cấp, từng bước kèm mục đích,
 * bằng chứng, nơi liên hệ, rủi ro tiếp diễn và cách theo dõi. Soạn sẵn, không gọi AI, không kết luận ai có tội.
 * Không nêu điều luật, mức phạt hay số điện thoại ngoài 113, 111 và số chính thức người dân tự tra.
 */
import { fold } from '../search/search.logic';
import type { AssistantAnswer } from './assistant.logic';
import type { AnswerGuide, GuideSection } from './answer-structure';

export type ScamScenarioId =
  | 'CHUYEN_KHOAN' | 'LO_OTP' | 'NGAN_HANG' | 'MANG_XA_HOI' | 'APP_DOC_HAI' | 'VIEC_LAM_DAU_TU' | 'TONG_TIEN' | 'GIA_DANH';
export type Urgency = 'KHẨN CẤP' | 'CAO' | 'CẦN CHÚ Ý';

type Step = [action: string, purpose: string];
type Scenario = {
  label: string; summary: string; now: string[]; steps: Step[]; evidence: string[]; contacts: string[];
  risks: string[]; followUp: string[]; questions: string[]; suggestions: string[];
};

const BANK = 'Ngân hàng hoặc ví điện tử: số tổng đài in sau thẻ hoặc trong ứng dụng chính thức; hoặc đến quầy giao dịch.';
const POLICE = 'Công an xã/phường nơi bạn cư trú để trình báo; gọi 113 khi đang bị đe dọa hoặc có nguy hiểm.';
const TELCO = 'Nhà mạng: tổng đài trên website chính thức hoặc cửa hàng giao dịch, khi mất sóng bất thường hoặc nghi bị chiếm SIM.';
const NO_RECOVERY_FEE = 'Có người hứa lấy lại tiền hoặc gỡ nội dung nếu đóng phí: đó thường là lần lừa tiếp theo.';
const FOLLOW_BANK = 'Ghi mã tiếp nhận, tên người tiếp nhận và ngày hẹn; đến hẹn mà chưa có trả lời thì hỏi lại bằng đúng mã đó.';
const FOLLOW_POLICE = 'Giữ bản sao đơn trình báo và giấy biên nhận; bổ sung ngay khi có thông tin mới (cuộc gọi, tài khoản, đường link khác).';

export const SCAM_SCENARIOS: Record<ScamScenarioId, Scenario> = {
  CHUYEN_KHOAN: {
    label: 'Đã chuyển tiền cho người nghi lừa đảo',
    summary: 'Bạn đã chuyển tiền cho người có dấu hiệu lừa đảo. Việc quan trọng nhất là báo ngân hàng ngay; càng sớm càng có cơ hội giữ lại tiền, nhưng không chắc lấy lại được.',
    now: ['Gọi ngân hàng hoặc ví bạn đã dùng để chuyển.', 'Dừng chuyển thêm bất kỳ khoản nào.'],
    steps: [
      ['Báo ngân hàng đây là giao dịch nghi lừa đảo, đề nghị tra soát và giữ tiền ở tài khoản nhận nếu còn kịp; xin mã tiếp nhận', 'để ngân hàng có cơ sở can thiệp trước khi tiền bị rút hoặc chuyển tiếp'],
      ['Chụp và lưu biên lai, số tài khoản nhận, đoạn chat, số điện thoại, đường link', 'để có chứng cứ khi trình báo, kể cả khi đối phương xóa tin nhắn hay khóa tài khoản'],
      ['Nộp đơn trình báo công an kèm bằng chứng và mã tiếp nhận của ngân hàng', 'để cơ quan chức năng xác minh người nhận tiền và phối hợp với ngân hàng'],
      ['Đổi mật khẩu các tài khoản liên quan nếu đã đưa thông tin cho họ', 'để chặn việc họ tiếp tục vào tài khoản của bạn'],
    ],
    evidence: ['Biên lai hoặc ảnh chụp giao dịch (thời gian, số tiền, tài khoản nhận)', 'Toàn bộ tin nhắn, email, lịch sử cuộc gọi', 'Đường link, trang web, tài khoản mạng xã hội của đối phương'],
    contacts: [BANK, POLICE],
    risks: [NO_RECOVERY_FEE, 'Đối phương giục chuyển thêm để “hoàn tiền” hoặc “mở khóa”.', 'Thông tin cá nhân đã gửi có thể bị dùng để lừa bạn hoặc người thân lần nữa.'],
    followUp: [FOLLOW_BANK, FOLLOW_POLICE, 'Kiểm tra sao kê trong những ngày tiếp theo.'],
    questions: ['Bạn chuyển lúc nào, qua ngân hàng hay ví nào?', 'Bạn đã đưa OTP, mật khẩu hoặc cài ứng dụng nào theo yêu cầu của họ chưa? (Không gửi các mã vào đây.)'],
    suggestions: ['Tôi cần chuẩn bị bằng chứng gì để trình báo công an?', 'Có người hứa lấy lại tiền nếu đóng phí, tôi có nên tin không?'],
  },
  LO_OTP: {
    label: 'Lộ mã OTP hoặc mật khẩu',
    summary: 'Mã OTP hoặc mật khẩu đã lộ thì người khác có thể vào tài khoản hoặc thực hiện giao dịch. Hãy khóa và đổi thông tin xác thực ngay, kể cả khi chưa thấy gì bất thường.',
    now: ['Liên hệ đơn vị quản lý tài khoản qua kênh chính thức để khóa phiên đăng nhập.', 'Đổi mật khẩu từ thiết bị tin cậy.'],
    steps: [
      ['Xác định mã hoặc mật khẩu đó dùng cho dịch vụ nào', 'để khóa đúng tài khoản đang bị đe dọa'],
      ['Gọi ngân hàng/ví nếu mã liên quan tiền, đề nghị khóa giao dịch trực tuyến tạm thời', 'để ngăn tiền bị chuyển đi trong lúc bạn xử lý'],
      ['Đổi mật khẩu, đăng xuất mọi thiết bị, bật xác thực hai lớp', 'để người đã có mật khẩu cũ bị đẩy ra và khó vào lại'],
      ['Đổi mật khẩu ở những nơi khác đang dùng chung mật khẩu đó', 'vì kẻ gian thường thử lại cùng mật khẩu ở nhiều dịch vụ'],
    ],
    evidence: ['Tin nhắn/cuộc gọi xin mã', 'Thời điểm cung cấp mã', 'Thông báo đăng nhập hoặc giao dịch lạ'],
    contacts: [BANK, TELCO, POLICE],
    risks: ['Giao dịch trái phép có thể xảy ra sau đó vài giờ hoặc vài ngày.', 'Có người gọi lại tự xưng nhân viên hỗ trợ để xin mã tiếp theo.'],
    followUp: [FOLLOW_BANK, 'Xem lại danh sách thiết bị đăng nhập và lịch sử giao dịch hằng ngày trong ít nhất một tuần.'],
    questions: ['Mã hoặc mật khẩu đó của dịch vụ nào?', 'Bạn còn đăng nhập được không và có giao dịch lạ không?'],
    suggestions: ['Đổi mật khẩu rồi thì còn cần làm gì nữa?', 'Làm sao biết tài khoản đã bị đăng nhập ở máy khác?'],
  },
  NGAN_HANG: {
    label: 'Tài khoản ngân hàng hoặc ví bị chiếm đoạt',
    summary: 'Giao dịch lạ hoặc mất quyền truy cập tài khoản ngân hàng là tình huống khẩn cấp. Hãy yêu cầu khóa tài khoản trước, tìm nguyên nhân sau.',
    now: ['Gọi ngân hàng/ví yêu cầu khóa tài khoản và thẻ.'],
    steps: [
      ['Gọi tổng đài chính thức (từ máy khác nếu điện thoại có ứng dụng lạ), yêu cầu khóa tài khoản, thẻ và phiên đăng nhập', 'để dừng ngay các giao dịch tiếp theo'],
      ['Yêu cầu mở phiếu tra soát cho từng giao dịch bạn không thực hiện', 'để ngân hàng ghi nhận khiếu nại và kiểm tra dòng tiền'],
      ['Đến quầy giao dịch mang giấy tờ tùy thân để khôi phục quyền truy cập', 'để xác minh bạn đúng là chủ tài khoản'],
      ['Trình báo công an kèm sao kê', 'để điều tra người nhận tiền'],
    ],
    evidence: ['Sao kê, thông báo trừ tiền', 'Tin nhắn OTP, email cảnh báo đăng nhập', 'Danh sách ứng dụng mới cài trên máy'],
    contacts: [BANK, TELCO, POLICE],
    risks: ['Tài khoản liên kết (ví, thẻ, mua sắm) có thể bị rút tiếp.', NO_RECOVERY_FEE],
    followUp: [FOLLOW_BANK, FOLLOW_POLICE],
    questions: ['Bạn dùng ngân hàng hay ví nào và đã gọi tổng đài chưa?', 'Trước đó bạn có bấm link, cài ứng dụng hoặc đọc mã cho ai không?'],
    suggestions: ['Ngân hàng yêu cầu tra soát thì tôi cần cung cấp gì?', 'Điện thoại có ứng dụng lạ thì xử lý thế nào?'],
  },
  MANG_XA_HOI: {
    label: 'Bị chiếm quyền tài khoản mạng xã hội',
    summary: 'Kẻ chiếm tài khoản thường nhắn cho người quen để vay tiền. Hãy cảnh báo người thân trước, đồng thời khôi phục tài khoản qua kênh chính thức của nền tảng.',
    now: ['Báo cho người thân, bạn bè qua số điện thoại: không chuyển tiền theo tin nhắn từ tài khoản đó.', 'Dùng chức năng khôi phục tài khoản chính thức.'],
    steps: [
      ['Đăng cảnh báo hoặc nhờ người quen đăng giúp, gọi trực tiếp cho những người hay giao dịch', 'để không ai bị lừa chuyển tiền bằng danh nghĩa của bạn'],
      ['Khôi phục tài khoản qua trang trợ giúp chính thức (email, số điện thoại đã đăng ký)', 'để lấy lại quyền kiểm soát mà không phải nhờ “dịch vụ” trên mạng'],
      ['Đổi mật khẩu email liên kết, đăng xuất mọi thiết bị, bật xác thực hai lớp', 'vì nếu email còn bị giữ thì tài khoản sẽ bị chiếm lại'],
      ['Nếu người quen đã chuyển tiền, hướng dẫn họ báo ngân hàng và trình báo công an', 'để giữ tiền và có hồ sơ vụ việc'],
    ],
    evidence: ['Ảnh chụp tin nhắn vay tiền gửi cho người quen', 'Email thông báo đổi mật khẩu/số điện thoại', 'Số tài khoản kẻ gian đưa ra'],
    contacts: ['Trung tâm trợ giúp chính thức trong ứng dụng hoặc website của nền tảng.', POLICE, BANK],
    risks: ['Ảnh, tin nhắn riêng có thể bị dùng để tống tiền.', 'Các tài khoản đăng nhập bằng mạng xã hội đó cũng có thể bị vào.'],
    followUp: ['Theo dõi email phản hồi của nền tảng và lưu mã yêu cầu hỗ trợ.', 'Sau khi lấy lại được, kiểm tra tin nhắn đã gửi, thiết bị đăng nhập và thông tin khôi phục.'],
    questions: ['Nền tảng nào (Facebook, Zalo, TikTok...)?', 'Đã có ai chuyển tiền theo tin nhắn đó chưa?'],
    suggestions: ['Bạn bè tôi đã chuyển tiền theo tin nhắn giả thì làm sao?', 'Cách bảo vệ tài khoản mạng xã hội sau khi lấy lại?'],
  },
  APP_DOC_HAI: {
    label: 'Bị dụ cài ứng dụng hoặc bấm link độc hại',
    summary: 'Ứng dụng cài từ đường link lạ có thể đọc tin nhắn, mã OTP và điều khiển điện thoại. Hãy ngắt mạng thiết bị đó trước khi làm việc khác.',
    now: ['Tắt wifi và dữ liệu di động trên điện thoại đã cài.', 'Dùng máy khác gọi ngân hàng.'],
    steps: [
      ['Ngắt mạng, không mở ứng dụng ngân hàng trên máy đó', 'để kẻ gian không điều khiển máy hoặc nhận dữ liệu thêm'],
      ['Dùng máy khác yêu cầu ngân hàng khóa tài khoản, thẻ', 'để bảo vệ tiền trong lúc máy chưa an toàn'],
      ['Ghi lại tên ứng dụng và nguồn tải, rồi gỡ; nếu không gỡ được thì mang đến nơi hỗ trợ kỹ thuật tin cậy, cân nhắc khôi phục cài đặt gốc', 'để loại bỏ quyền điều khiển còn lại'],
      ['Đổi mật khẩu từ thiết bị sạch và bật xác thực hai lớp', 'vì mật khẩu gõ trên máy nhiễm có thể đã bị ghi lại'],
    ],
    evidence: ['Đường link, tin nhắn hướng dẫn cài', 'Tên ứng dụng, biểu tượng, quyền đã cấp (ảnh chụp)', 'Giao dịch hoặc đăng nhập lạ'],
    contacts: [BANK, TELCO, POLICE],
    risks: ['Mất tiền có thể xảy ra vào lúc bạn không dùng máy.', 'Danh bạ bị lấy để lừa người quen.'],
    followUp: [FOLLOW_BANK, 'Theo dõi giao dịch và thông báo đăng nhập; báo người thân đề phòng tin nhắn từ số của bạn.'],
    questions: ['Bạn đã cài ứng dụng, cấp quyền trợ năng hay mới chỉ bấm link?', 'Máy đó có ứng dụng ngân hàng không?'],
    suggestions: ['Làm sao biết điện thoại còn bị điều khiển?', 'Chỉ bấm vào link mà chưa nhập gì thì có sao không?'],
  },
  VIEC_LAM_DAU_TU: {
    label: 'Lừa tuyển dụng, làm nhiệm vụ hoặc đầu tư trực tuyến',
    summary: 'Yêu cầu nạp tiền để nhận việc, làm “nhiệm vụ” hoặc rút lãi là dấu hiệu lừa đảo rõ rệt. Đừng nạp thêm để “gỡ” số đã mất.',
    now: ['Ngừng nạp tiền, kể cả khi được hứa hoàn cả gốc lẫn lãi.', 'Báo ngân hàng các giao dịch đã chuyển.'],
    steps: [
      ['Dừng mọi khoản nạp và không vay thêm để làm “nhiệm vụ” tiếp', 'vì hệ thống lừa đảo thường chỉ cho rút ít lúc đầu rồi khóa tiền lớn'],
      ['Chụp lại tài khoản trên sàn/ứng dụng, nhóm chat, lệnh nạp rút trước khi bị xóa khỏi nhóm', 'để giữ chứng cứ về số tiền và cách thức'],
      ['Báo ngân hàng, đề nghị tra soát các lệnh chuyển', 'để tài khoản nhận được kiểm tra sớm'],
      ['Trình báo công an kèm bảng kê từng lần chuyển (ngày, số tiền, tài khoản)', 'để vụ việc được xác minh đầy đủ'],
    ],
    evidence: ['Tin tuyển dụng/quảng cáo đầu tư, nhóm chat', 'Bảng kê các lần nạp tiền và biên lai', 'Tên sàn, website, ứng dụng, số điện thoại người hướng dẫn'],
    contacts: [BANK, POLICE],
    risks: ['Bị đòi đóng “thuế”, “phí rút tiền”, “xác minh tài khoản”.', NO_RECOVERY_FEE],
    followUp: [FOLLOW_BANK, FOLLOW_POLICE],
    questions: ['Bạn đã nạp tiền chưa, qua tài khoản nào?', 'Họ đang yêu cầu thêm điều gì?'],
    suggestions: ['Họ bảo đóng phí mới rút được tiền, tôi nên làm gì?', 'Dấu hiệu nhận biết sàn đầu tư lừa đảo là gì?'],
  },
  TONG_TIEN: {
    label: 'Bị đe dọa, tống tiền trên mạng',
    summary: 'Trả tiền thường không làm việc đe dọa dừng lại. Hãy giữ bằng chứng, đừng chuyển tiền và báo công an; bạn là người bị hại, không phải tự xử lý một mình.',
    now: ['Không chuyển tiền, không gửi thêm ảnh hay thông tin.', 'Gọi 113 nếu bị đe dọa đến an toàn thân thể.'],
    steps: [
      ['Chụp màn hình lời đe dọa, tài khoản, số điện thoại, số tài khoản nhận tiền trước khi chặn', 'để không mất chứng cứ khi đối phương xóa tin'],
      ['Ngừng trả lời, chặn sau khi đã lưu; khóa bớt quyền riêng tư và danh sách bạn bè', 'để giảm khả năng họ tiếp cận bạn và người quen'],
      ['Báo cáo nội dung cho nền tảng', 'để nội dung bị phát tán được gỡ sớm'],
      ['Trình báo công an; nói với một người bạn tin cậy', 'để được bảo vệ và không bị cô lập theo lời dọa'],
    ],
    evidence: ['Tin nhắn, cuộc gọi, hình ảnh đe dọa', 'Tài khoản, đường link nơi phát tán', 'Biên lai nếu đã chuyển tiền'],
    contacts: [POLICE, 'Người dưới 18 tuổi: tổng đài bảo vệ trẻ em 111.', 'Chức năng báo cáo vi phạm của nền tảng mạng xã hội.'],
    risks: ['Đòi thêm tiền sau lần trả đầu tiên.', 'Gửi lời đe dọa cho người thân, đồng nghiệp.', NO_RECOVERY_FEE],
    followUp: [FOLLOW_POLICE, 'Định kỳ tìm xem nội dung có bị đăng lại và báo cáo tiếp.'],
    questions: ['Bạn đã chuyển tiền chưa?', 'Người bị đe dọa có phải trẻ em không?'],
    suggestions: ['Ảnh của tôi đã bị đăng lên mạng thì làm gì?', 'Trình báo công an cần mang theo gì?'],
  },
  GIA_DANH: {
    label: 'Giả danh cơ quan nhà nước',
    summary: 'Công an, viện kiểm sát, tòa án, thuế hay bảo hiểm xã hội không yêu cầu chuyển tiền hoặc đọc mã OTP qua điện thoại, tin nhắn. Hãy dừng liên lạc và tự xác minh.',
    now: ['Cúp máy, không chuyển tiền, không đọc mã, không cài ứng dụng.'],
    steps: [
      ['Dừng cuộc gọi, không gọi lại số họ đưa', 'vì số đó vẫn do kẻ gian nghe máy'],
      ['Tự tra số chính thức hoặc đến trực tiếp cơ quan được nhắc tên', 'để kiểm tra có việc đó thật hay không'],
      ['Kể cho người thân, kể cả khi bị dặn giữ bí mật', 'vì yêu cầu giữ bí mật là cách cô lập nạn nhân'],
      ['Lưu số, tin nhắn, giấy tờ “giả” họ gửi và báo công an', 'để ngăn chặn đối tượng lừa người khác'],
    ],
    evidence: ['Số điện thoại, thời gian gọi', 'Tin nhắn, ảnh “lệnh bắt”, “quyết định” họ gửi', 'Số tài khoản họ yêu cầu chuyển vào'],
    contacts: [POLICE, BANK],
    risks: ['Đối phương đổi vai (viện kiểm sát, tòa án) để gọi tiếp.', 'Yêu cầu cài ứng dụng “phục vụ điều tra” để chiếm điện thoại.'],
    followUp: [FOLLOW_POLICE],
    questions: ['Bạn đã chuyển tiền hoặc đưa mã, mật khẩu cho họ chưa?'],
    suggestions: ['Đã lỡ chuyển tiền cho người giả danh công an thì làm gì?', 'Làm sao xác minh cuộc gọi của cơ quan nhà nước?'],
  },
};

// Câu hỏi tìm hiểu ("dấu hiệu", "cách phòng tránh") thì để trợ lý trả lời theo tài liệu, không coi là đang gặp nạn.
const LEARNING = /^(?:canh bao|thu doan|dau hieu|cach (?:nhan biet|phong tranh)|lam sao (?:de )?(?:nhan biet|phong tranh)|tim hieu|the nao la|lua dao .* la gi)/;
const INCIDENT = /\b(?:toi|minh|em|tui|me toi|bo toi|ba toi|nguoi nha)\b|\bbi\b|\bda\b|\bvua\b|\blo\b|\bdang\b|\bco nguoi\b/;

const DETECTORS: Array<[ScamScenarioId, (q: string) => boolean]> = [
  ['TONG_TIEN', q => /(?:tong tien|de doa.{0,40}(?:anh|clip|video|tien|phat tan|tung)|(?:phat tan|tung).{0,20}(?:anh|clip|video)|anh nhay cam|anh rieng tu)/.test(q)],
  ['MANG_XA_HOI', q => /(?:hack|chiem|cuop|mat).{0,30}(?:facebook|zalo|tiktok|telegram|instagram|nick|mang xa hoi)|(?:facebook|zalo|tiktok|telegram|instagram|nick).{0,30}(?:bi hack|bi chiem|bi cuop|bi mat|khong dang nhap|khong vao duoc|vay tien|muon tien)/.test(q)],
  ['APP_DOC_HAI', q => /(?:cai|tai|bam|nhan|click|quet).{0,25}(?:app|ung dung|link|duong dan|duong link|ma qr|phan mem)/.test(q) && /(?:la\b|la mat|gia\b|gia mao|gia danh|nguoi la|so la|vneid|mat tien|bi hack|lua|xung|doc hai|cong an)/.test(q)],
  ['VIEC_LAM_DAU_TU', q => /(?:lam nhiem vu|viec nhe|cong tac vien|chot don|tuyen dung|viec lam online|dau tu|san giao dich|tien ao|crypto|chung khoan|forex)/.test(q) && /(?:mat tien|nap tien|nap them|dong phi|khong rut|khong cho rut|rut tien|chuyen tien|chuyen khoan)/.test(q)],
  ['LO_OTP', q => /(?:otp|mat khau|ma xac minh|ma xac thuc|ma pin)/.test(q) && /(?:lo\b|bi lo|da doc|vua doc|da gui|vua gui|da cung cap|da nhap|lo doc|lo gui|lo cung cap|lo nhap|danh cap|yeu cau|xin)/.test(q)],
  ['GIA_DANH', q => /(?:gia danh|mao danh|tu xung|xung la|gia lam|gia mao).{0,30}(?:cong an|canh sat|vien kiem sat|toa an|thue|bao hiem|dien luc|ngan hang|can bo|nhan vien)|(?:cong an|vien kiem sat|toa an).{0,25}(?:goi|nhan tin).{0,60}(?:chuyen tien|nop tien|otp|dieu tra|lenh bat)/.test(q)],
  ['NGAN_HANG', q => /(?:tai khoan ngan hang|tai khoan|the ngan hang|the atm|vi dien tu|momo|zalopay|app ngan hang|so du).{0,40}(?:bi chiem|bi hack|bi tru|tru tien|mat tien|giao dich la|bi rut|khong dang nhap|khong vao duoc|bi khoa)|(?:mat|bi tru|bi rut).{0,20}tien.{0,30}(?:tai khoan|ngan hang|the|vi)/.test(q)],
  ['CHUYEN_KHOAN', q => /(?:bi lua|lua mat|bi gat|lua chuyen)/.test(q) && /(?:tien|chuyen|trieu|\d)/.test(q) || /(?:da|vua|lo) (?:chuyen|gui|nap).{0,20}(?:tien|khoan|coc).{0,60}(?:lua|gia\b|bien mat|chan|khong giao|mat lien lac)/.test(q)],
];

export function detectScamScenario(question: string, history: string[] = []): ScamScenarioId | null {
  const q = fold(question);
  if (LEARNING.test(q) || !INCIDENT.test(q)) return null;
  for (const [id, match] of DETECTORS) if (match(q)) return id;
  // Câu nối tiếp ngắn ("rồi sao nữa?", "cần bằng chứng gì?") giữ tình huống vừa kể.
  if (q.length < 60 && /(?:lam gi|bang chung|trinh bao|tiep theo|sao nua|lien he|theo doi)/.test(q)) {
    for (const prev of [...history].reverse().slice(0, 2)) {
      const p = fold(prev);
      for (const [id, match] of DETECTORS) if (match(p)) return id;
    }
  }
  return null;
}

export function urgencyOf(id: ScamScenarioId, question: string): Urgency {
  const q = fold(question);
  const harmed = /(?:da chuyen|vua chuyen|lo chuyen|mat tien|bi tru|bi rut|da doc|vua doc|da cai|da cung cap|lo cung cap|da gui|bi hack|bi chiem|de doa|tong tien|bi lua)/.test(q);
  if (harmed) return 'KHẨN CẤP';
  return id === 'GIA_DANH' || id === 'LO_OTP' || id === 'TONG_TIEN' ? 'CAO' : 'CẦN CHÚ Ý';
}

/** Hỏi riêng bằng chứng hay nơi trình báo thì chỉ đưa phần đó (kèm việc làm ngay); theo dõi chỉ hiện khi được hỏi. */
function askedSections(sections: GuideSection[], question: string): GuideSection[] {
  const q = fold(question);
  const wanted = /bang chung/.test(q) ? ['evidence'] : /(?:trinh bao|lien he|bao cho ai|o dau)/.test(q) ? ['contacts']
    : /(?:theo doi|tiep theo|sau do)/.test(q) ? ['steps', 'followUp'] : ['steps', 'evidence', 'contacts', 'risks'];
  return sections.filter(x => x.key === 'now' || wanted.includes(x.key));
}

export function scamGuide(id: ScamScenarioId, question: string): AnswerGuide {
  const s = SCAM_SCENARIOS[id];
  const urgency = urgencyOf(id, question);
  const sections: GuideSection[] = [
    { key: 'assessment', title: 'Đánh giá tình huống', items: [`Tình huống: ${s.label}.`, `Mức độ: ${urgency}.`], tone: urgency === 'KHẨN CẤP' ? 'warning' : undefined },
    { key: 'now', title: 'Việc cần làm ngay', items: s.now, tone: 'warning' },
    { key: 'steps', title: 'Hướng dẫn từng bước', items: s.steps.map(([action, purpose]) => `${action} — ${purpose}.`), ordered: true },
    { key: 'evidence', title: 'Bằng chứng cần lưu giữ', items: s.evidence },
    { key: 'contacts', title: 'Nơi liên hệ hỗ trợ', items: s.contacts },
    { key: 'risks', title: 'Rủi ro có thể tiếp diễn', items: s.risks, tone: 'warning' },
    { key: 'followUp', title: 'Theo dõi quá trình xử lý', items: s.followUp },
  ];
  return { type: 'SCAM', title: s.label, urgency, sections: askedSections(sections, question), legalBasis: [], followUps: s.suggestions };
}

/** Câu trả lời soạn sẵn cho tình huống chưa có luồng sơ cứu riêng. */
export function scamAnswer(id: ScamScenarioId): AssistantAnswer {
  const s = SCAM_SCENARIOS[id];
  return {
    summary: s.summary,
    nextSteps: s.steps.map(([action, purpose]) => `${action} — ${purpose}.`),
    warnings: [...s.now.slice(0, 1), s.risks[0]],
    conditions: s.questions,
    citationIds: [],
  };
}
