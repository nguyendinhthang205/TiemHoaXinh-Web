import { normalizeColorGroup, isCondolenceProduct } from './storeUtils';
import { formatVND } from '../services/api';

const SPECIES_KNOWLEDGE = [
  {
    key: 'lan ho diep',
    name: 'Lan Hồ Điệp',
    terms: ['lan ho diep', 'phalaenopsis', 'chau lan'],
    meaning: 'Sang trọng, phú quý, thịnh vượng và trường tồn; màu trắng tinh khiết/tưởng nhớ, màu vàng tài lộc, màu tím quý phái.',
    durability: '4 – 6 tuần (bền nhất trong các dòng hoa tại tiệm)',
    care: 'Tưới 1–2 lần/tuần vào gốc (tránh đọng nước trên nụ và lá), đặt nơi sáng dịu 20–26°C, tránh nắng gắt và gió máy lạnh.',
    allergyNote: 'Rất ít phấn hoa, an toàn cho người nhạy cảm.',
    petSafety: 'An toàn với chó mèo.',
    bestFor: 'Khai trương, tặng sếp/đối tác, mừng thọ, tang lễ (màu trắng/tím).',
    toneHint: '',
    condolenceOk: true,
  },
  {
    key: 'mau don',
    name: 'Hoa Mẫu Đơn (Peony)',
    terms: ['mau don', 'peony'],
    meaning: 'Vương giả, sắc đẹp kiêu sa, hạnh phúc viên mãn và tình yêu ngọt ngào.',
    durability: '4 – 5 ngày (nở rộ rất đẹp khi gặp nhiệt độ mát)',
    care: 'Cắt vát gốc 45° dưới vòi nước, đặt nơi mát tránh nắng để cánh bung tròn đều, thay nước mỗi ngày.',
    allergyNote: 'Hương thơm dịu nhẹ, phấn ít.',
    petSafety: 'Có thể gây khó chịu tiêu hóa nhẹ nếu thú cưng ăn phải.',
    bestFor: 'Sinh nhật người yêu/vợ, kỷ niệm, quà cao cấp.',
    toneHint: 'Hồng Pastel',
  },
  {
    key: 'tulip',
    name: 'Hoa Tulip',
    terms: ['tulip', 'tu lip'],
    meaning: 'Tình yêu chân thành, tinh tế và hiện đại; tulip trắng tượng trưng thuần khiết, vàng tượng trưng niềm vui rạng rỡ.',
    durability: '3 – 5 ngày (ưa khí hậu mát)',
    care: 'Chỉ đổ khoảng 3–5cm nước LẠNH trong bình (tulip tiếp tục vươn thân sau khi cắt), tránh nắng và hoa quả chín.',
    allergyNote: 'Rất thân thiện, ít phấn bay.',
    petSafety: 'Củ/thân tulip có thể kích ứng với chó mèo — nên để xa tầm với.',
    bestFor: 'Sinh nhật, hoa cưới cầm tay, người thích phong cách tối giản.',
    toneHint: '',
  },
  {
    key: 'huong duong',
    name: 'Hoa Hướng Dương',
    terms: ['huong duong', 'sunflower'],
    meaning: 'Năng lượng tích cực, niềm tin, sự trung thành và lời chúc thành công rạng rỡ.',
    durability: '5 – 7 ngày (rất khỏe)',
    care: 'Thay nước sạch hằng ngày vì thân nhiều nhựa, tuốt sạch lá ngập nước và cắt gốc lại sau mỗi 2 ngày.',
    allergyNote: 'Hầu như không có mùi gắt, khá an toàn.',
    petSafety: 'An toàn với chó mèo.',
    bestFor: 'Tốt nghiệp, khai trương, sinh nhật bạn bè/đồng nghiệp.',
    toneHint: 'Vàng',
  },
  {
    key: 'cam tu cau',
    name: 'Hoa Cẩm Tú Cầu',
    terms: ['cam tu cau', 'hydrangea'],
    meaning: 'Lòng biết ơn, sự chân thành, thấu hiểu và vẻ đẹp tròn đầy viên mãn.',
    durability: '3 – 5 ngày (dễ khát nước)',
    care: 'Ưa ẩm mạnh: giữ mực nước cao, phun sương nhẹ lên mặt cánh hoa khi trời hanh khô; nếu héo có thể ngâm úp bông vào nước mát 20 phút.',
    allergyNote: 'Không mùi gắt, ít phấn.',
    petSafety: 'Nên đặt xa tầm với của chó mèo.',
    bestFor: 'Tri ân mẹ/cô giáo, sinh nhật, kỷ niệm, khai trương sang trọng.',
    toneHint: 'Xanh Dương',
  },
  {
    key: 'lavender',
    name: 'Hoa Oải Hương (Lavender)',
    terms: ['lavender', 'oai huong'],
    meaning: 'Thủy chung, bình yên, thư giãn tinh thần và may mắn lâu dài.',
    durability: 'Rất bền (giữ thơm lâu, phơi khô trưng được nhiều tháng)',
    care: 'Tránh tưới nước trực tiếp lên bông; treo ngược nơi khô thoáng nếu muốn giữ làm hoa khô thơm phòng.',
    allergyNote: 'Hương thảo mộc thư giãn, ít phấn bay.',
    petSafety: 'Nên để cao tránh thú cưng nhai lượng nhiều.',
    bestFor: 'Quà kỷ niệm, người yêu sự nhẹ nhàng/vintage, trang trí phòng ngủ.',
    toneHint: 'Tím',
  },
  {
    key: 'mao luong',
    name: 'Hoa Mao Lương (Ranunculus)',
    terms: ['mao luong', 'ranunculus'],
    meaning: 'Duyên dáng, rạng ngời và lời khen “bạn thật cuốn hút”.',
    durability: '4 – 6 ngày',
    care: 'Thân rỗng mềm nên chỉ đổ ít nước mát (4–5cm), tránh để úng gốc và đặt nơi râm mát.',
    allergyNote: 'Rất ít phấn, không mùi hắc.',
    petSafety: 'Nên để ngoài tầm với của chó mèo.',
    bestFor: 'Sinh nhật, tặng người yêu phong cách Hàn Quốc/châu Âu.',
    toneHint: 'Cam Đào',
  },
  {
    key: 'cam chuong',
    name: 'Hoa Cẩm Chướng',
    terms: ['cam chuong', 'carnation'],
    meaning: 'Biểu tượng kinh điển của tình mẫu tử, lòng biết ơn, sự ngưỡng mộ và dịu dàng.',
    durability: '5 – 8 ngày (khá bền)',
    care: 'Thay nước 2 ngày/lần, tránh đặt gần trái cây chín (khí ethylene làm hoa nhanh tàn).',
    allergyNote: 'Ít phấn, hương cực nhẹ.',
    petSafety: 'Kích ứng nhẹ nếu thú cưng ăn phải.',
    bestFor: 'Tặng Mẹ (8/3, 20/10, sinh nhật mẹ), tri ân thầy cô.',
    toneHint: 'Hồng Pastel',
  },
  {
    key: 'hoa sen',
    name: 'Hoa Sen',
    terms: ['hoa sen', 'sen'],
    meaning: 'Thanh cao, thuần khiết, bình an và nét đẹp Á Đông truyền thống.',
    durability: '3 – 4 ngày',
    care: 'Đổ nước ngập sâu thân, thay nước mát mỗi ngày và đặt nơi thoáng gió; sen thích hợp cắt sớm và gói giấy mộc.',
    allergyNote: 'Hương thanh nhẹ tự nhiên.',
    petSafety: 'An toàn với chó mèo.',
    bestFor: 'Tri ân người lớn tuổi, 20/11, sinh nhật mẹ, người yêu phong cách Á Đông.',
    toneHint: 'Hồng Pastel',
  },
  {
    key: 'thuoc duoc',
    name: 'Hoa Thược Dược (Dahlia)',
    terms: ['thuoc duoc', 'dahlia'],
    meaning: 'Sức sống mãnh liệt, sự trân trọng, gắn bó bền chặt và quý phái.',
    durability: '4 – 5 ngày',
    care: 'Thay nước sạch hằng ngày, cắt gốc chéo và giữ nơi thoáng mát tránh gió nóng.',
    allergyNote: 'Không mùi gắt.',
    petSafety: 'Nên đặt xa tầm với của chó mèo.',
    bestFor: 'Sinh nhật mẹ, chúc mừng, kỷ niệm ấm áp.',
    toneHint: 'Cam Đào',
  },
  {
    key: 'thien dieu',
    name: 'Hoa Thiên Điểu (Strelitzia)',
    terms: ['thien dieu', 'strelitzia'],
    meaning: 'Khát vọng vươn xa, tự do, quyền lực và sự khởi đầu bứt phá.',
    durability: '7 – 10 ngày (rất bền)',
    care: 'Phun nhẹ sương lên lá phụ và thay nước định kỳ, rất hợp thời tiết nóng.',
    allergyNote: 'Ít phấn bay, an toàn.',
    petSafety: 'Tránh để thú cưng cắn nuốt.',
    bestFor: 'Khai trương công ty/showroom, chúc mừng sếp nam/đối tác lớn.',
    toneHint: 'Cam Đào',
  },
  {
    key: 'dong tien',
    name: 'Hoa Đồng Tiền (Gerbera)',
    terms: ['dong tien', 'gerbera'],
    meaning: 'Tài lộc, may mắn, niềm vui tươi sáng và lời chúc làm ăn phát đạt.',
    durability: '5 – 7 ngày',
    care: 'Thân có lông mịn dễ úng nên chỉ để 3–5cm nước sạch, thay nước hằng ngày.',
    allergyNote: 'Không mùi nồng, khá lành tính.',
    petSafety: 'An toàn với chó mèo.',
    bestFor: 'Khai trương, chúc mừng, sinh nhật năng động.',
    toneHint: '',
  },
  {
    key: 'phi yen',
    name: 'Hoa Phi Yến (Delphinium)',
    terms: ['phi yen', 'delphinium'],
    meaning: 'Tình cảm chân thành, sự thanh thoát, tự do và bình yên.',
    durability: '4 – 6 ngày',
    care: 'Ngắt bỏ các bông dưới cùng khi tàn để dinh dưỡng nuôi nụ phía trên nở đều.',
    allergyNote: 'Ít mùi, nhẹ nhàng.',
    petSafety: 'Để xa tầm với của chó mèo.',
    bestFor: 'Sinh nhật tinh tế, trang trí không gian, chúc mừng hiện đại.',
    toneHint: 'Xanh Dương',
  },
  {
    key: 'loa ken',
    name: 'Hoa Loa Kèn Trắng (Calla Lily)',
    terms: ['loa ken', 'calla lily', 'calla'],
    meaning: 'Thanh khiết, sang trọng, sự khởi đầu thiêng liêng và chung thủy.',
    durability: '5 – 7 ngày',
    care: 'Đổ mực nước thấp (4–5cm) vì thân mềm dễ nhũn nếu ngâm sâu; thay nước lạnh mỗi ngày.',
    allergyNote: 'Không mùi nồng, tinh tế.',
    petSafety: 'Nên để xa tầm với của chó mèo.',
    bestFor: 'Hoa cưới cầm tay cô dâu tối giản, chúc mừng sang trọng.',
    toneHint: 'Trắng',
  },
  {
    key: 'linh lan',
    name: 'Hoa Linh Lan (Lily of the Valley)',
    terms: ['linh lan', 'lily of the valley'],
    meaning: '“Sự trở lại của hạnh phúc”, thuần khiết quý hiếm và may mắn trọn đời.',
    durability: '3 – 4 ngày (hoa quý hiếm, nhạy nhiệt)',
    care: 'Ưa lạnh, giữ ẩm nhẹ ở gốc và tránh ánh nắng trực tiếp.',
    allergyNote: 'Hương ngọt thanh rất tinh tế.',
    petSafety: 'Độc với chó mèo — bắt buộc đặt cao ngoài tầm với.',
    bestFor: 'Hoa cưới cao cấp, kỷ niệm đặc biệt, quà VIP.',
    toneHint: 'Trắng',
  },
  {
    key: 'cuc tana',
    name: 'Hoa Cúc Tana (Chamomile)',
    terms: ['cuc tana', 'tana', 'chamomile', 'hoa mi'],
    meaning: 'Trong sáng, giản dị, năng lượng tích cực và tình cảm chân thành như nắng mai.',
    durability: '4 – 6 ngày',
    care: 'Loại bỏ lá ngập nước, thay nước mát mỗi ngày và đặt nơi thoáng gió.',
    allergyNote: 'Hương cúc dịu rất dễ chịu.',
    petSafety: 'Tránh để thú cưng ăn nhiều.',
    bestFor: 'Sinh nhật bạn thân, người yêu thích style Hàn Quốc nhẹ nhàng.',
    toneHint: 'Trắng',
  },
  {
    key: 'hoa ly',
    name: 'Hoa Ly Trắng (Oriental Lily)',
    terms: ['hoa ly', 'oriental lily', 'lily'],
    meaning: 'Thanh cao, trong sạch, quý phái; còn dùng rất trang trọng trong lễ viếng chia buồn.',
    durability: '5 – 7 ngày (thơm ngát)',
    care: 'Gỡ nhẹ nhị phấn vàng khi bông vừa hé để giữ cánh sạch và hoa tươi lâu hơn.',
    allergyNote: 'Hương khá nồng và nhiều phấn — người viêm mũi dị ứng nên tránh đặt trong phòng kín.',
    petSafety: 'CỰC ĐỘC với MÈO (kể cả phấn hoa) — tuyệt đối tránh nếu nhà nuôi mèo.',
    bestFor: 'Chúc mừng tinh tế, tri ân, kệ/vòng hoa tang lễ.',
    toneHint: 'Trắng',
    condolenceOk: true,
  },
  {
    key: 'baby',
    name: 'Hoa Baby (Gypsophila)',
    terms: ['baby', 'hoa baby', 'gypsophila'],
    meaning: 'Tình yêu thuần khiết, ngây thơ, bền bỉ và sự gắn kết trọn đời.',
    durability: '5 – 7 ngày tươi (có thể để khô trang trí lâu dài)',
    care: 'Nếu giữ khô, chỉ cần để nơi khô thoáng tránh ẩm; nếu cắm tươi thì thay nước 2 ngày/lần.',
    allergyNote: 'Không mùi hắc, cực dễ chịu.',
    petSafety: 'Kích ứng nhẹ nếu thú cưng ăn phải.',
    bestFor: 'Hoa cưới cô dâu, sinh nhật, tỏ tình nhẹ nhàng.',
    toneHint: 'Trắng',
  },
  {
    key: 'cuc',
    name: 'Hoa Cúc (Trắng / Vàng)',
    terms: ['cuc trang', 'cuc vang', 'hoa cuc'],
    meaning: 'Hiếu thảo, lòng kính trọng, trường thọ và sự thành kính phân ưu trong lễ viếng.',
    durability: '6 – 10 ngày (rất bền)',
    care: 'Cắt bớt lá dưới gốc, thay nước mỗi 2 ngày và tránh nắng trực tiếp.',
    allergyNote: 'Mùi dịu nhẹ, ít gây dị ứng.',
    petSafety: 'Có thể gây khó chịu tiêu hóa nhẹ ở chó mèo.',
    bestFor: 'Hoa tang lễ / chia buồn, viếng gia tiên, tri ân.',
    toneHint: '',
    condolenceOk: true,
  },
  {
    key: 'hong',
    name: 'Hoa Hồng (Ohara / Juliet / Ecuador)',
    terms: ['hoa hong', 'hong do', 'hong pastel', 'juliet', 'ohara', 'ecuador'],
    meaning: 'Đỏ là tình yêu nồng nàn; hồng phấn là dịu dàng/ngưỡng mộ; cam đào là nhiệt huyết & trân trọng; trắng là thuần khiết; tím là thủy chung.',
    durability: '4 – 6 ngày',
    care: 'Cắt vát gốc 45°, bỏ lá ngập nước, hòa gói dưỡng hoa tiệm tặng và tránh nguồn nhiệt.',
    allergyNote: 'Hương thanh dễ chịu, phấn rất ít.',
    petSafety: 'An toàn với chó mèo (lưu ý gai nếu có).',
    bestFor: 'Mọi dịp: tình yêu, sinh nhật, kỷ niệm, tặng mẹ, khai trương.',
    toneHint: '',
  },
];

const COLOR_MEANINGS = [
  {
    tone: 'Hồng Pastel',
    terms: ['mau hong', 'hong pastel', 'hong phan', 'pink'],
    meaning: 'Ngọt ngào, dịu dàng, nữ tính và đầy yêu thương — cực kỳ hợp tặng **người yêu, vợ, mẹ hoặc sinh nhật bạn nữ**.',
  },
  {
    tone: 'Đỏ',
    terms: ['mau do', 'do nhung', 'red'],
    meaning: 'Tình yêu nồng nàn, đam mê, may mắn và tài lộc rực rỡ — hợp **Valentine, kỷ niệm, khai trương hồng phát**. *(Tránh dùng cho tang lễ.)*',
  },
  {
    tone: 'Vàng',
    terms: ['mau vang', 'yellow'],
    meaning: 'Năng lượng tích cực, niềm vui, tình bạn đẹp và phát tài — hợp **khai trương, tốt nghiệp, tặng bạn bè/sếp**.',
  },
  {
    tone: 'Trắng',
    terms: ['mau trang', 'white'],
    meaning: 'Thuần khiết, tinh tế, sang trọng và thành kính — hợp **hoa cưới, tri ân, Lan Hồ Điệp, và hoa tang lễ/chia buồn**.',
  },
  {
    tone: 'Tím',
    terms: ['mau tim', 'purple'],
    meaning: 'Thủy chung, quý phái, tinh tế và sâu sắc — hợp **tặng mẹ, kỷ niệm tình yêu, tặng sếp, hoặc kệ lan tím chia buồn**.',
  },
  {
    tone: 'Cam Đào',
    terms: ['mau cam', 'cam dao', 'peach'],
    meaning: 'Ấm áp, nhiệt huyết, hiện đại và tươi mới — hợp **sinh nhật mẹ, chúc mừng, đồng nghiệp**.',
  },
  {
    tone: 'Xanh Dương',
    terms: ['mau xanh', 'xanh duong', 'blue'],
    meaning: 'Bình yên, chân thành, tin cậy và thư giãn — hợp **sinh nhật, tri ân, động viên người thân**.',
  },
];

const ROSE_COUNTS = [
  { n: 1, text: 'Duy nhất một mình em trong tim anh.' },
  { n: 3, text: '“Anh yêu em” (I Love You).' },
  { n: 5, text: 'Yêu em từ tận đáy lòng.' },
  { n: 9, text: 'Tình yêu vĩnh cửu, mãi mãi bên nhau.' },
  { n: 10, text: 'Tình yêu trọn vẹn, hoàn hảo (điểm 10).' },
  { n: 11, text: 'Chỉ yêu một người duy nhất trọn đời.' },
  { n: 15, text: 'Lời xin lỗi chân thành nhất.' },
  { n: 19, text: 'Chờ đợi và luôn hướng về nhau.' },
  { n: 20, text: 'Tình cảm chân thành không thay đổi.' },
  { n: 24, text: 'Nhớ em 24/24 mỗi ngày.' },
  { n: 33, text: '“Ba đời ba kiếp” — yêu sâu đậm.' },
  { n: 36, text: 'Những khoảnh khắc lãng mạn khó quên.' },
  { n: 50, text: 'Tình yêu vô điều kiện.' },
  { n: 99, text: 'Tình yêu không bao giờ phai nhạt.' },
  { n: 100, text: '100% trọn vẹn yêu em.' },
  { n: 108, text: '“Em đồng ý làm vợ anh nhé?” (cầu hôn).' },
];

const BIRTH_MONTHS = {
  1: { flower: 'Cẩm chướng', note: 'Thể hiện sự ấm áp, thủy chung và lòng biết ơn.', search: 'cam chuong' },
  2: { flower: 'Oải hương / Tím', note: 'Dịu dàng, chung thủy và đầy sáng tạo.', search: 'lavender' },
  3: { flower: 'Thược dược / Tulip', note: 'Rực rỡ, tươi mới như nắng xuân.', search: 'tulip' },
  4: { flower: 'Cúc tana / Họa mi', note: 'Trong trẻo, chân thành và lạc quan.', search: 'cuc tana' },
  5: { flower: 'Linh lan', note: 'Hạnh phúc ngọt ngào và may mắn trọn vẹn.', search: 'linh lan' },
  6: { flower: 'Hoa hồng', note: 'Lãng mạn, duyên dáng và nhiệt huyết.', search: 'hong' },
  7: { flower: 'Phi yến (Delphinium)', note: 'Tự do, thanh thoát và bình yên.', search: 'phi yen' },
  8: { flower: 'Hướng dương', note: 'Rạng rỡ, năng lượng và quyết đoán.', search: 'huong duong' },
  9: { flower: 'Cẩm tú cầu', note: 'Tinh tế, sâu sắc và đầy trân trọng.', search: 'cam tu cau' },
  10: { flower: 'Đồng tiền / Mao lương', note: 'Vui tươi, ấm áp và hút may mắn.', search: 'dong tien' },
  11: { flower: 'Cúc / Hoa sen', note: 'Kiên cường, thanh cao và hiếu thảo.', search: 'hoa sen' },
  12: { flower: 'Lan hồ điệp / Hoa ly', note: 'Sang trọng, thành đạt và tinh khiết.', search: 'lan ho diep' },
};

const HOLIDAY_GUIDES = [
  {
    terms: ['14/2', '14 2', 'valentine', 'le tinh nhan'],
    title: 'Valentine (14/02)',
    text: 'Nên chọn **Hồng Đỏ Ecuador, Hộp hoa trái tim, Mẫu đơn hồng hoặc Tulip**. Nên đặt trước **1–2 ngày** vì giá và đơn tăng rất mạnh (+165% mùa cao điểm).',
    search: 'tinh yeu',
    tone: 'Đỏ',
  },
  {
    terms: ['8/3', '8 3', 'quoc te phu nu'],
    title: 'Quốc tế Phụ nữ (08/03)',
    text: 'Tặng **người yêu/vợ**: Hồng Ohara, Mẫu đơn, Tulip pastel. Tặng **mẹ/cô/sếp nữ**: Giỏ hoa, Cẩm chướng, Lan Hồ Điệp. Đặt sớm tránh hết mẫu đẹp (+190% cao điểm).',
    search: 'pastel',
    tone: 'Hồng Pastel',
  },
  {
    terms: ['20/10', '20 10', 'phu nu viet nam'],
    title: 'Phụ nữ Việt Nam (20/10)',
    text: 'Ưu tiên **Hồng Juliet cam đào, Mẫu đơn, Giỏ cẩm tú cầu, Hộp hoa cao cấp** kèm thiệp viết tay miễn phí.',
    search: 'gio hoa',
    tone: 'Cam Đào',
  },
  {
    terms: ['20/11', '20 11', 'nha giao', 'thay co'],
    title: 'Ngày Nhà giáo Việt Nam (20/11)',
    text: 'Rất hợp **Hoa sen, Cẩm chướng, Hướng dương, Giỏ cát tường & Lan Hồ Điệp** — lịch sự, trang nhã và giàu ý nghĩa tri ân.',
    search: 'tri an',
    tone: '',
  },
  {
    terms: ['tet', 'xuan', 'nam moi', 'dau nam'],
    title: 'Dịp Tết & Đầu năm mới',
    text: '**Lan Hồ Điệp (trắng/vàng/tím)** và **kệ/giỏ hoa đồng tiền** là lựa chọn bền đẹp nhất (chưng xuyên Tết **4–6 tuần**).',
    search: 'lan ho diep',
    tone: 'Vàng',
  },
];

const SPECIAL_SCENARIOS = [
  {
    key: 'xin-loi',
    terms: ['xin loi', 'lam lanh', 'gian doi', 'sai lam', 'nang gian'],
    title: 'Hoa xin lỗi người yêu',
    text: '• **Nên chọn:** Tông dịu nhẹ (**Hồng Pastel, Trắng, Tím nhạt**), mẫu **Hồng Ohara, Tulip trắng, Cẩm tú cầu hoặc 15 bông hồng** thể hiện sự chân thành.\n• **Nên tránh:** Hoa quá sặc sỡ hoặc thiếu thiệp xin lỗi viết tay cụ thể.',
    occasionId: 'tinh-yeu',
    tone: 'Hồng Pastel',
  },
  {
    key: 'to-tinh',
    terms: ['to tinh', 'lan dau tang', 'moi quen', 'hen ho dau', 'crush'],
    title: 'Lần đầu tặng hoa / Tỏ tình',
    text: '• **Nên chọn:** Bó gọn nhẹ tinh tế như **Cúc tana, Baby trắng, Tulip, Hồng pastel** — vừa lãng mạn vừa không gây áp lực.\n• **Nên tránh:** Kệ hoa quá lớn hoặc hộp quá nặng nghi lễ ngay lần đầu.',
    occasionId: 'tinh-yeu',
    tone: 'Hồng Pastel',
  },
  {
    key: 'tham-benh',
    terms: ['tham benh', 'om', 'nam vien', 'mau khoi', 'suc khoe', 'benh vien'],
    title: 'Hoa thăm người bệnh',
    text: '• **Nên chọn:** Hoa **ít phấn, không mùi nồng**, màu tươi sáng tạo năng lượng như **Hướng dương, Cẩm tú cầu xanh, Đồng tiền, Hồng cam đào**.\n• **Nên tránh:** **Hoa ly mùi nồng** (gây khó chịu phòng kín), hoa trắng toàn bộ kiểu tang lễ.',
    occasionId: 'tri-an',
    tone: 'Vàng',
  },
  {
    key: 'tan-gia',
    terms: ['tan gia', 'nha moi', 've nha moi', 'mung nha'],
    title: 'Hoa chúc mừng tân gia',
    text: '• **Nên chọn:** **Lan Hồ Điệp** (bền 4–6 tuần), **Giỏ hoa đồng tiền / hướng dương**, hoặc **Hộp hoa** để bàn phòng khách.',
    occasionId: 'khai-truong',
    tone: 'Vàng',
  },
  {
    key: 'tot-nghiep',
    terms: ['tot nghiep', 'ra truong', 'le tot nghiep', 'bao ve do an'],
    title: 'Hoa chúc mừng tốt nghiệp',
    text: '• **Nên chọn:** **Bó hướng dương** (biểu tượng thành công & năng lượng) hoặc **Baby / Cúc tana** chụp ảnh kỷ yếu cực đẹp.',
    occasionId: 'sinh-nhat',
    tone: 'Vàng',
  },
  {
    key: 'sau-sinh',
    terms: ['sau sinh', 'moi sinh', 'em be', 'day thang', 'day nam'],
    title: 'Hoa chúc mừng mẹ sau sinh / đầy tháng',
    text: '• **Nên chọn:** Hoa **không mùi nồng, ít phấn** như **Cẩm chướng, Hồng pastel, Đồng tiền, Cẩm tú cầu**.\n• **Nên tránh:** Hoa ly hay loài hương quá gắt ảnh hưởng bé sơ sinh.',
    occasionId: 'tri-an',
    tone: 'Hồng Pastel',
  },
  {
    key: 'tang-le-kieng',
    terms: ['kieng', 'khong nen tang', 'tranh tang', 'tang le kieng', 'tang le mau gi'],
    title: 'Lưu ý & kiêng kỵ khi chọn hoa tang lễ',
    text: '• **Nên chọn:** Tông **Trắng, Tím nhạt, Vàng dịu** (Lan trắng/tím, Hoa ly trắng, Cúc trắng/vàng, Cát tường tím).\n• **Tuyệt đối tránh:** Tông **đỏ chói, hồng rực, cam neon**, hộp trái tim hay nơ chúc mừng.\n• **Nên kèm:** Dải băng ghi đúng lời phân ưu (*Thành Kính Phân Ưu / Kính Viếng*).',
    isCondolence: true,
  },
];

function matchSpeciesInText(norm) {
  const hits = [];
  SPECIES_KNOWLEDGE.forEach((sp) => {
    const matched = sp.terms.some((t) => {
      const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`).test(norm);
    });
    if (matched) hits.push(sp);
  });
  return hits;
}

function pickRelatedProducts(products, { terms = [], tone = '', condolenceOnly = false, excludeCondolence = true, limit = 2 }) {
  let pool = (Array.isArray(products) ? products : []).filter((p) => Number(p.soLuongTon ?? 15) > 0);
  if (condolenceOnly) {
    const f = pool.filter(isCondolenceProduct);
    if (f.length > 0) pool = f;
  } else if (excludeCondolence) {
    pool = pool.filter((p) => !isCondolenceProduct(p));
  }

  const scored = pool
    .map((p) => {
      const txt = `${p.tenSanPham || ''} ${p.loaiHoa || ''} ${p.tenDanhMuc || ''} ${p.moTa || ''}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd');
      let score = 0;
      terms.forEach((t) => {
        if (txt.includes(t)) score += 3;
      });
      if (tone && normalizeColorGroup(p.tongMauSac) === tone) score += 2;
      return {
        product: p,
        score: score > 0 ? Math.min(0.98, 0.72 + score * 0.05) : 0,
        raw: score,
        reason: tone && normalizeColorGroup(p.tongMauSac) === tone ? `Đúng tông ${tone}` : 'Mẫu nổi bật liên quan',
      };
    })
    .filter((x) => x.raw > 0)
    .sort((a, b) => b.raw - a.raw || (b.product.maSanPham || 0) - (a.product.maSanPham || 0));

  return scored.slice(0, limit).map(({ product, score, reason }) => ({ product, score, reason }));
}

export function tryAnswerFloralKnowledge({ norm, products = [], context }) {
  const matchedSpecies = matchSpeciesInText(norm);

  // 1. So sánh 2 loài hoa
  if (
    matchedSpecies.length >= 2 &&
    /(so sanh|hay|khac nhau|nen chon|tot hon|ben hon|dep hon)/.test(norm)
  ) {
    const [a, b] = matchedSpecies;
    const cardsA = pickRelatedProducts(products, { terms: a.terms, excludeCondolence: !a.condolenceOk, limit: 1 });
    const cardsB = pickRelatedProducts(products, { terms: b.terms, excludeCondolence: !b.condolenceOk, limit: 1 });
    const priceA = cardsA[0] ? formatVND(cardsA[0].product.giaBan) : 'Tùy thiết kế';
    const priceB = cardsB[0] ? formatVND(cardsB[0].product.giaBan) : 'Tùy thiết kế';
    return {
      text: `So sánh nhanh **${a.name}** vs **${b.name}**:\n\n• **${a.name}** (${priceA}):\n  - Độ bền: ${a.durability}\n  - Ý nghĩa: ${a.meaning}\n• **${b.name}** (${priceB}):\n  - Độ bền: ${b.durability}\n  - Ý nghĩa: ${b.meaning}\n\nBạn ưu tiên **độ bền lâu** hay **phong cách/ý nghĩa** nào hơn ạ?`,
      nextContext: context,
      products: [...cardsA, ...cardsB],
      followUps: [`Chăm sóc ${a.name}`, `Chăm sóc ${b.name}`, 'Viết lời chúc phù hợp'],
    };
  }

  // 2. An toàn thú cưng, dị ứng phấn, hoa bền nhất / thơm nhất
  if (/(meo|cho|thu cung|doc voi|an toan cho meo)/.test(norm)) {
    const cards = pickRelatedProducts(products, {
      terms: ['lan ho diep', 'huong duong', 'hoa hong', 'dong tien', 'sen'],
      limit: 3,
    });
    return {
      text: `**Lưu ý an toàn cho chó/mèo khi cắm hoa:**\n• **NÊN TRÁNH:** **Hoa ly (Lily)** (rất độc với thận mèo kể cả phấn hoa) và **Linh lan**.\n• **AN TOÀN HƠN:** **Lan Hồ Điệp, Hoa Hướng Dương, Hoa Hồng, Đồng Tiền, Hoa Sen**.`,
      nextContext: context,
      products: cards,
      followUps: ['Hoa an toàn cho người dị ứng', 'Hoa nào bền lâu nhất?'],
    };
  }

  if (/(di ung|phan hoa|viem mui|mui nong|khong mui|it mui)/.test(norm)) {
    const cards = pickRelatedProducts(products, {
      terms: ['lan ho diep', 'cam tu cau', 'tulip', 'cam chuong', 'dong tien'],
      limit: 3,
    });
    return {
      text: `Nếu người nhận **nhạy cảm mùi hoặc dị ứng phấn hoa**:\n• **Nên chọn:** **Lan Hồ Điệp, Cẩm Tú Cầu, Tulip, Cẩm Chướng, Đồng Tiền** (rất ít phấn, hương cực dịu).\n• **Nên tránh:** **Hoa ly** đặt trong phòng kín (nếu vẫn chọn ly thì gỡ bỏ nhị vàng trước khi tặng).`,
      nextContext: context,
      products: cards,
      followUps: ['Hoa nào bền lâu nhất?', 'Hoa thăm người bệnh'],
    };
  }

  if (/(ben nhat|lau tan nhat|giu duoc lau nhat|tuoi lau nhat)/.test(norm)) {
    const cards = pickRelatedProducts(products, {
      terms: ['lan ho diep', 'thien dieu', 'cam chuong', 'huong duong'],
      limit: 3,
    });
    return {
      text: `**Top hoa bền lâu nhất tại tiệm:**\n1. **Lan Hồ Điệp:** **4 – 6 tuần**\n2. **Thiên điểu:** **7 – 10 ngày**\n3. **Hoa cúc:** **6 – 10 ngày**\n4. **Cẩm chướng:** **5 – 8 ngày**\n5. **Hướng dương / Đồng tiền:** **5 – 7 ngày**\n*(Mẹo: Lavender và Baby còn có thể giữ làm hoa khô trưng nhiều tháng.)*`,
      nextContext: context,
      products: cards,
      followUps: ['Cách chăm Lan Hồ Điệp', 'Hoa cho người dị ứng'],
    };
  }

  // 3. Ý nghĩa số lượng bông hồng
  if (/(so luong|bao nhieu bong|bong hong)/.test(norm)) {
    const numMatch = norm.match(/\b(\d{1,3})\s*bong\b/);
    if (numMatch) {
      const n = parseInt(numMatch[1], 10);
      const found = ROSE_COUNTS.find((x) => x.n === n);
      if (found) {
        const cards = pickRelatedProducts(products, { terms: ['hong'], limit: 2 });
        return {
          text: `**${n} bông hồng** mang ý nghĩa:\n“${found.text}”\n*(Tiệm nhận gói theo số lượng bông riêng khi bạn ghi chú trong đơn hoặc nhắn Admin nhé!)*`,
          nextContext: { ...context, species: 'hong' },
          products: cards,
          followUps: ['Viết lời chúc tình yêu', 'Chuyển sang Chat Admin'],
        };
      }
    }
    const summary = ROSE_COUNTS.filter((x) => [1, 9, 15, 19, 36, 99, 108].includes(x.n))
      .map((x) => `• **${x.n} bông:** ${x.text}`)
      .join('\n');
    return {
      text: `**Ý nghĩa số lượng bông hồng phổ biến:**\n${summary}`,
      nextContext: context,
      products: pickRelatedProducts(products, { terms: ['hong'], limit: 2 }),
      followUps: ['36 bông hồng có sẵn không?', 'Gợi ý hoa tình yêu'],
    };
  }

  // 4. Hoa theo tháng sinh
  const monthMatch = norm.match(/(?:sinh\s*)?thang\s*(\d{1,2})\b/);
  if (monthMatch && /(thang|sinh|y nghia|nen tang|hop)/.test(norm)) {
    const m = parseInt(monthMatch[1], 10);
    if (BIRTH_MONTHS[m]) {
      const bm = BIRTH_MONTHS[m];
      const cards = pickRelatedProducts(products, { terms: [bm.search], limit: 2 });
      return {
        text: `Người sinh **tháng ${m}** rất hợp với **${bm.flower}** — *${bm.note}*`,
        nextContext: context,
        products: cards,
        followUps: [`Viết lời chúc sinh nhật`, 'Hoa sinh nhật dưới 600k'],
      };
    }
  }

  // 5. Dịp lễ Việt Nam (8/3, 20/10, 14/2, 20/11, Tết)
  const holiday = HOLIDAY_GUIDES.find((h) => h.terms.some((t) => norm.includes(t)));
  if (holiday && /(nen|chon|tang|dip|le|ngay|y nghia|goi y|co gi)/.test(norm)) {
    const cards = pickRelatedProducts(products, {
      terms: [holiday.search],
      tone: holiday.tone,
      limit: 3,
    });
    return {
      text: `Gợi ý chọn hoa cho **${holiday.title}**:\n${holiday.text}`,
      nextContext: { ...context, tone: holiday.tone || context.tone },
      products: cards,
      followUps: ['Viết lời chúc phù hợp', 'Xem mã giảm giá'],
    };
  }

  // 6. Kịch bản đặc biệt & kiêng kỵ
  const scenario = SPECIAL_SCENARIOS.find((s) => s.terms.some((t) => norm.includes(t)));
  if (scenario) {
    const cards = pickRelatedProducts(products, {
      terms: scenario.isCondolence ? ['tang le', 'chia buon', 'vieng'] : [],
      tone: scenario.tone || '',
      condolenceOnly: Boolean(scenario.isCondolence),
      excludeCondolence: !scenario.isCondolence,
      limit: 3,
    });
    return {
      text: `**${scenario.title}**\n${scenario.text}`,
      nextContext: {
        ...context,
        occasionId: scenario.isCondolence ? 'tang-le' : scenario.occasionId || context.occasionId,
        tone: scenario.tone || context.tone,
      },
      products: cards,
      followUps: scenario.isCondolence
        ? ['Gợi ý lời chia buồn', 'Ship 4km bao nhiêu?']
        : ['Viết lời chúc phù hợp', 'Mẫu khác'],
    };
  }

  // 7. Chăm sóc riêng cho từng loài hoa
  if (matchedSpecies.length === 1 && /(cham|bao quan|tuoi|heo|nuoc|trong|giu)/.test(norm)) {
    const sp = matchedSpecies[0];
    const cards = pickRelatedProducts(products, {
      terms: sp.terms,
      excludeCondolence: !sp.condolenceOk,
      limit: 2,
    });
    return {
      text: `**Cách chăm ${sp.name}** *(độ bền: ${sp.durability})*:\n• ${sp.care}\n• *Dị ứng:* ${sp.allergyNote}\n• *Thú cưng:* ${sp.petSafety}`,
      nextContext: { ...context, species: sp.key },
      products: cards,
      followUps: [`Ý nghĩa ${sp.name}`, 'Hoa nào bền lâu nhất?'],
    };
  }

  // 8. Ý nghĩa 1 loài hoa cụ thể
  if (
    matchedSpecies.length === 1 &&
    /(y nghia|tuong trung|dai dien|hop tang|dung cho|thong diep|la gi|nhu the nao|gioi thieu|ben khong|thom khong)/.test(norm)
  ) {
    const sp = matchedSpecies[0];
    const cards = pickRelatedProducts(products, {
      terms: sp.terms,
      tone: sp.toneHint,
      excludeCondolence: !sp.condolenceOk,
      limit: 2,
    });
    return {
      text: `**${sp.name}**\n• **Ý nghĩa:** ${sp.meaning}\n• **Độ bền:** ${sp.durability}\n• **Hợp dịp:** ${sp.bestFor}\n• **Lưu ý:** ${sp.petSafety}`,
      nextContext: { ...context, species: sp.key },
      products: cards,
      followUps: [`Cách chăm ${sp.name}`, 'So sánh với hoa khác', 'Mẫu khác'],
    };
  }

  // 9. Ý nghĩa 7 tông màu hoa
  if (/(y nghia|tuong trung|dai dien|nen chon|hop voi)/.test(norm) && /(mau|tong)/.test(norm)) {
    const col = COLOR_MEANINGS.find((c) => c.terms.some((t) => norm.includes(t)));
    if (col) {
      const isFuneralTone = col.tone === 'Trắng' && context?.occasionId === 'tang-le';
      const cards = pickRelatedProducts(products, {
        tone: col.tone,
        condolenceOnly: isFuneralTone,
        excludeCondolence: !isFuneralTone,
        limit: 3,
      });
      return {
        text: `**Ý nghĩa hoa tông ${col.tone}:**\n${col.meaning}`,
        nextContext: { ...context, tone: col.tone },
        products: cards,
        followUps: [`Mẫu khác tông ${col.tone}`, 'Ý nghĩa số lượng bông hồng'],
      };
    }
  }

  return null;
}
