import {
  STORE_INFO,
  normalizeColorGroup,
  isCondolenceProduct,
  formatVietnamPhone,
} from './storeUtils';
import { formatVND } from '../services/api';
import { tryAnswerFloralKnowledge } from './floralKnowledge';

const VOUCHERS_INFO = [
  { code: 'GIAM25K', desc: 'Giảm 25.000đ cho đơn từ 300.000đ' },
  { code: 'GIAM50K', desc: 'Giảm 50.000đ cho đơn từ 600.000đ' },
  { code: 'GIAM10', desc: 'Giảm 10% (tối đa 80.000đ) cho đơn từ 400.000đ' },
  { code: 'FREESHIP', desc: 'Hỗ trợ phí giao hàng cho đơn ship tận nơi' },
];

const STOP_WORDS = new Set([
  'la', 'va', 'cua', 'cho', 'voi', 'cac', 'nhung', 'mot', 'co', 'khong', 'gi',
  'nao', 'oi', 'a', 'nhe', 'nha', 'di', 'em', 'anh', 'chi', 'minh', 'toi', 'ban',
  'shop', 'tiem', 'muon', 'can', 'tim', 'tu', 'van', 'goi', 'y', 'xem', 'mau',
  'nay', 'kia', 'do', 'duoc', 'hay', 'dep', 'nhat', 'hoa', 'loai', 'cai', 'chiec',
  'giup', 'voi', 'them', 'nua', 'hon', 'rat', 'qua', 'thi', 'ma', 'trong', 'ngoai',
]);

const ABBR_RULES = [
  [/\bsn\b/g, 'sinh nhat'],
  [/\bkt\b/g, 'khai truong'],
  [/\bny\b/g, 'nguoi yeu'],
  [/\bbg\b/g, 'ban gai'],
  [/\btl\b/g, 'tang le'],
  [/\bcb\b/g, 'chia buon'],
  [/\bko\b|\bhk\b|\bk\b/g, 'khong'],
  [/\bdc\b/g, 'duoc'],
  [/\bbn\b|\bbnh\b/g, 'bao nhieu'],
  [/\bgd\b/g, 'gia dinh'],
  [/\bck\b/g, 'chuyen khoan'],
  [/\bvc\b/g, 'vo chong'],
  [/\bsdt\b/g, 'so dien thoai'],
  [/\bgia mem\b/g, 're hon'],
  [/\bphai chang\b/g, 're hon'],
];

const OCCASION_RULES = [
  {
    id: 'tang-le',
    label: 'Tang lễ / Chia buồn',
    terms: ['tang le', 'chia buon', 'vieng', 'dam tang', 'phung dieu', 'thanh kinh', 'tuong nho', 'vong hoa', 'mat', 'phan uu'],
  },
  {
    id: 'cuoi',
    label: 'Hoa cưới cầm tay',
    terms: ['cuoi', 'co dau', 'cam tay', 'dam cuoi', 'le cuoi', 'wedding', 'bridal'],
  },
  {
    id: 'khai-truong',
    label: 'Khai trương / Chúc mừng',
    terms: ['khai truong', 'hong phat', 'dai cat', 'mung tho', 'khanh thanh', 'tan gia', 'chuc mung', 'tot nghiep'],
  },
  {
    id: 'tinh-yeu',
    label: 'Tình yêu & Kỷ niệm',
    terms: ['tinh yeu', 'ky niem', 'valentine', '14/2', 'lang man', 'cau hon', 'hen ho', 'to tinh', '8/3', '20/10'],
  },
  {
    id: 'tri-an',
    label: 'Tri ân / Tặng Mẹ',
    terms: ['tri an', 'tang me', 'me', 'co giao', 'thay co', '20/11', 'cam on', 'ba', 'gia dinh', 'bo me'],
  },
  {
    id: 'sinh-nhat',
    label: 'Sinh nhật',
    terms: ['sinh nhat', 'mung tuoi', 'tuoi moi', 'birthday', 'hbd'],
  },
];

const RECIPIENT_RULES = [
  {
    id: 'condolence',
    label: 'Gia quyến / Kính viếng',
    terms: ['gia quyen', 'tang le', 'chia buon', 'vieng', 'nguoi mat', 'dam tang'],
    preferredCats: [6, 3, 2],
    preferredTones: ['Trắng', 'Tím', 'Vàng'],
  },
  {
    id: 'lover',
    label: 'Người yêu / Vợ',
    terms: ['nguoi yeu', 'ban gai', 'vo', 'cr', 'crush', 'em yeu', 'ng yeu'],
    preferredCats: [1, 4],
    preferredTones: ['Hồng Pastel', 'Đỏ', 'Trắng', 'Tím'],
  },
  {
    id: 'mom',
    label: 'Mẹ / Gia đình',
    terms: ['me', 'ba', 'gia dinh', 'co', 'di', 'chi', 'bo me', 'phu huynh'],
    preferredCats: [2, 4, 1],
    preferredTones: ['Cam Đào', 'Hồng Pastel', 'Tím', 'Xanh Dương'],
  },
  {
    id: 'partner',
    label: 'Sếp / Đối tác',
    terms: ['sep', 'doi tac', 'cong ty', 'khach hang', 'doanh nghiep', 'giam doc'],
    preferredCats: [2, 3],
    preferredTones: ['Vàng', 'Đỏ', 'Trắng', 'Tím'],
  },
  {
    id: 'friend',
    label: 'Bạn bè / Đồng nghiệp',
    terms: ['ban be', 'ban than', 'dong nghiep', 'ban'],
    preferredCats: [1, 2],
    preferredTones: ['Vàng', 'Cam Đào', 'Hồng Pastel', 'Xanh Dương'],
  },
];

const COLOR_RULES = [
  { tone: 'Hồng Pastel', terms: ['hong pastel', 'mau hong', 'hong nhat', 'hong phan', 'pastel', 'pink', 'hong'] },
  { tone: 'Đỏ', terms: ['mau do', 'do nhung', 'do tham', 'red', 'do'] },
  { tone: 'Vàng', terms: ['mau vang', 'vang kim', 'vang tuoi', 'yellow', 'vang'] },
  { tone: 'Trắng', terms: ['mau trang', 'trang tinh khoi', 'trang kem', 'white', 'trang'] },
  { tone: 'Tím', terms: ['mau tim', 'tim nhat', 'purple', 'lavender', 'tim'] },
  { tone: 'Cam Đào', terms: ['cam dao', 'mau cam', 'peach', 'san ho', 'cam'] },
  { tone: 'Xanh Dương', terms: ['xanh duong', 'mau xanh', 'xanh bien', 'blue', 'xanh'] },
];

const STYLE_RULES = [
  { id: 6, label: 'Hoa tang lễ', terms: ['vong hoa', 'tang le', 'chia buon', 'vieng'] },
  { id: 5, label: 'Hoa cưới cầm tay', terms: ['hoa cuoi', 'cam tay', 'co dau'] },
  { id: 4, label: 'Hộp hoa cao cấp', terms: ['hop hoa', 'hop trai tim', 'hop tron', 'hop go', 'hop'] },
  { id: 3, label: 'Kệ / Lẵng hoa', terms: ['ke hoa', 'lang hoa', 'ke dung', 'ke khai truong'] },
  { id: 2, label: 'Giỏ hoa', terms: ['gio hoa', 'chau lan', 'chau hoa', 'gio'] },
  { id: 1, label: 'Bó hoa', terms: ['bo hoa', 'bo tron', 'bo'] },
];

const SPECIES_TERMS = [
  'mau don', 'peony', 'tulip', 'huong duong', 'lan ho diep', 'lan', 'cam tu cau',
  'oai huong', 'lavender', 'mao luong', 'ranunculus', 'cam chuong', 'hoa sen', 'sen',
  'thuoc duoc', 'dahlia', 'thien dieu', 'dong tien', 'gerbera', 'phi yen', 'delphinium',
  'loa ken', 'calla lily', 'linh lan', 'cuc tana', 'tana', 'hoa ly', 'lily', 'baby',
  'juliet', 'ohara', 'cat tuong', 'cuc vang', 'cuc trang', 'cuc', 'hong',
];

const CARD_WISHES = {
  'sinh-nhat': [
    'Chúc bạn tuổi mới thật nhiều sức khỏe, niềm vui và luôn rạng rỡ như những đóa hoa tươi.',
    'Happy Birthday! Chúc mọi dự định trong năm mới đều nở rộ thành công và hạnh phúc.',
    'Gửi tặng bạn bó hoa nhỏ thay lời chúc sinh nhật bình an, ngập tràn yêu thương.',
  ],
  'tinh-yeu': [
    'Cảm ơn em vì đã luôn ở bên anh. Chúc tình yêu của chúng mình mãi ngọt ngào và bền lâu.',
    'Mỗi ngày bên em đều là một ngày đẹp. Yêu em nhiều hơn cả những cánh hoa này.',
    'Chúc em luôn xinh đẹp, rạng ngời và hạnh phúc trong từng khoảnh khắc bên anh.',
  ],
  'tri-an': [
    'Con kính chúc Mẹ luôn mạnh khỏe, bình an và lúc nào cũng giữ nụ cười tươi trên môi.',
    'Cảm ơn Mẹ vì tất cả yêu thương và hy sinh thầm lặng dành cho gia đình mình.',
    'Kính chúc Thầy/Cô thật nhiều sức khỏe, niềm vui và luôn thành công trong sự nghiệp trồng người.',
  ],
  'khai-truong': [
    'Chúc Quý công ty khai trương hồng phát, vạn sự hanh thông, tài lộc dồi dào.',
    'Mừng khai trương đại cát! Chúc việc kinh doanh ngày càng phát đạt và vươn xa.',
    'Gửi lẵng hoa chúc mừng khởi đầu rực rỡ, thuận buồm xuôi gió và thắng lợi lớn.',
  ],
  cuoi: [
    'Chúc hai bạn trăm năm hạnh phúc, gắn kết bền lâu và luôn nắm chặt tay nhau.',
    'Mừng ngày trọng đại! Chúc tổ ấm mới ngập tràn tiếng cười, bình an và viên mãn.',
    'Chúc tình yêu của hai bạn mãi đơm hoa kết trái qua năm tháng.',
  ],
  'tang-le': [
    'Thành Kính Phân Ưu — Kính viếng hương hồn người đã khuất.',
    'Vô Cùng Thương Tiếc — Cầu chúc linh hồn sớm siêu thoát về cõi vĩnh hằng.',
    'Xin chia buồn sâu sắc cùng gia quyến, mong gia đình sớm vượt qua nỗi đau mất mát này.',
  ],
};

export const INITIAL_AI_CONTEXT = {
  occasionId: '',
  recipientId: '',
  tone: '',
  categoryId: null,
  minPrice: null,
  maxPrice: null,
  species: '',
  shownIds: [],
  lastShownPrices: [],
};

export function normalizeVi(raw = '') {
  let s = String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .replace(/[^a-z0-9.,/\-\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  ABBR_RULES.forEach(([pattern, replacement]) => {
    s = s.replace(pattern, replacement);
  });
  return s.replace(/\s+/g, ' ').trim();
}

function tokenize(text) {
  return normalizeVi(text)
    .replace(/[.,/]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function parseMoneyToken(numStr, unitStr = '') {
  const cleaned = String(numStr || '').trim();
  if (!cleaned) return null;

  const u = normalizeVi(unitStr);
  if (u === 'tr' || u === 'trieu' || u === 'cu' || u === 'm') {
    const val = parseFloat(cleaned.replace(',', '.'));
    return Number.isFinite(val) ? Math.round(val * 1000000) : null;
  }
  if (u === 'k' || u === 'nghin' || u === 'ngan' || u === 'ng') {
    const val = parseFloat(cleaned.replace(',', '.'));
    return Number.isFinite(val) ? Math.round(val * 1000) : null;
  }

  // dạng "500.000" hoặc "1.200.000"
  if (/^\d{1,3}([.,]\d{3})+$/.test(cleaned)) {
    const val = parseInt(cleaned.replace(/[.,]/g, ''), 10);
    return Number.isFinite(val) ? val : null;
  }
  const plain = parseInt(cleaned, 10);
  if (!Number.isFinite(plain)) return null;
  if (plain >= 10000) return plain;
  if (plain >= 100 && plain <= 5000) return plain * 1000;
  return null;
}

function extractPriceFilter(normText, context) {
  let minPrice = null;
  let maxPrice = null;

  // Dạng "1tr2", "1tr5"
  const compactTr = normText.match(/(\d)\s*tr\s*(\d)/);
  if (compactTr) {
    const approx = parseInt(compactTr[1], 10) * 1000000 + parseInt(compactTr[2], 10) * 100000;
    if (/duoi|toi da|khong qua/.test(normText)) {
      return { minPrice: null, maxPrice: approx, touched: true };
    }
    if (/tren|tro len/.test(normText)) {
      return { minPrice: approx, maxPrice: null, touched: true };
    }
    return {
      minPrice: Math.round(approx * 0.75),
      maxPrice: Math.round(approx * 1.25),
      touched: true,
    };
  }

  // Dạng khoảng "từ X đến Y" hoặc "X - Y"
  const rangeRe = /(?:tu\s*)?(\d+(?:[.,]\d+)?)\s*(k|nghin|ngan|ng|tr|trieu|cu|m|d|dong)?\s*(?:den|toi|-|~)\s*(\d+(?:[.,]\d+)?)\s*(k|nghin|ngan|ng|tr|trieu|cu|m|d|dong)?/;
  const rangeMatch = normText.match(rangeRe);
  if (rangeMatch) {
    const unit2 = rangeMatch[4] || '';
    const unit1 = rangeMatch[2] || unit2;
    const p1 = parseMoneyToken(rangeMatch[1], unit1);
    const p2 = parseMoneyToken(rangeMatch[3], unit2);
    if (p1 && p2) {
      return {
        minPrice: Math.min(p1, p2),
        maxPrice: Math.max(p1, p2),
        touched: true,
      };
    }
  }

  // Dạng "dưới X" / "trên X" / "khoảng X"
  const singleRe = /(duoi|toi da|khong qua|tren|hon|tu|khoang|tam)?\s*(\d+(?:[.,]\d+)?)\s*(k|nghin|ngan|ng|tr|trieu|cu|m|d|dong)\b/;
  const singleMatch = normText.match(singleRe);
  if (singleMatch) {
    const val = parseMoneyToken(singleMatch[2], singleMatch[3]);
    if (val) {
      const mod = singleMatch[1] || '';
      if (['duoi', 'toi da', 'khong qua'].includes(mod)) {
        maxPrice = val;
      } else if (['tren', 'hon', 'tu'].includes(mod)) {
        minPrice = val;
      } else {
        minPrice = Math.round(val * 0.72);
        maxPrice = Math.round(val * 1.28);
      }
      return { minPrice, maxPrice, touched: true };
    }
  }

  // So sánh tương đối theo ngữ cảnh giá trước đó
  const prevPrices = Array.isArray(context?.lastShownPrices)
    ? context.lastShownPrices.filter((n) => n > 0)
    : [];
  if (/\b(re hon|thap hon|it tien hon|nho tien|tiet kiem|re nhat|re xi)\b/.test(normText)) {
    const refMax = prevPrices.length > 0 ? Math.max(...prevPrices) : 700000;
    return { minPrice: null, maxPrice: Math.max(250000, refMax - 10000), touched: true, sortHint: 'price-asc' };
  }
  if (/\b(dat hon|cao cap hon|sang hon|xin hon|lon hon|cao nhat|dat nhat)\b/.test(normText)) {
    const refMin = prevPrices.length > 0 ? Math.min(...prevPrices) : 800000;
    return { minPrice: refMin + 10000, maxPrice: null, touched: true, sortHint: 'price-desc' };
  }

  return { minPrice: null, maxPrice: null, touched: false };
}

function buildIdfMap(products) {
  const docFreq = new Map();
  const totalDocs = Math.max(1, products.length);

  products.forEach((p) => {
    const docTokens = new Set(
      tokenize(`${p.tenSanPham || ''} ${p.loaiHoa || ''} ${p.tenDanhMuc || ''} ${p.tongMauSac || ''} ${p.moTa || ''}`)
    );
    docTokens.forEach((tok) => {
      docFreq.set(tok, (docFreq.get(tok) || 0) + 1);
    });
  });

  const idf = new Map();
  docFreq.forEach((df, tok) => {
    idf.set(tok, Math.log((totalDocs + 1) / (df + 1)) + 1);
  });
  return idf;
}

function computeCosineTfIdf(queryTokens, docTokens, idfMap) {
  if (queryTokens.length === 0 || docTokens.length === 0) return 0;

  const qFreq = new Map();
  queryTokens.forEach((t) => qFreq.set(t, (qFreq.get(t) || 0) + 1));
  const dFreq = new Map();
  docTokens.forEach((t) => dFreq.set(t, (dFreq.get(t) || 0) + 1));

  let dot = 0;
  let qNorm = 0;
  let dNorm = 0;

  qFreq.forEach((cnt, t) => {
    const w = cnt * (idfMap.get(t) || 1.2);
    qNorm += w * w;
    if (dFreq.has(t)) {
      const dw = dFreq.get(t) * (idfMap.get(t) || 1.2);
      dot += w * dw;
    }
  });
  dFreq.forEach((cnt, t) => {
    const w = cnt * (idfMap.get(t) || 1.2);
    dNorm += w * w;
  });

  if (qNorm === 0 || dNorm === 0) return 0;
  return dot / (Math.sqrt(qNorm) * Math.sqrt(dNorm));
}

function hasAnyTerm(normText, terms) {
  return terms.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`).test(normText);
  });
}

function extractContextUpdates(normText, prevContext) {
  const next = { ...prevContext };
  let foundNewSignal = false;

  const occ = OCCASION_RULES.find((r) => hasAnyTerm(normText, r.terms));
  if (occ) {
    next.occasionId = occ.id;
    foundNewSignal = true;
    if (occ.id === 'tang-le') {
      next.recipientId = 'condolence';
      next.categoryId = 6;
    } else if (prevContext.occasionId === 'tang-le' && occ.id !== 'tang-le') {
      next.recipientId = prevContext.recipientId === 'condolence' ? '' : prevContext.recipientId;
      next.categoryId = prevContext.categoryId === 6 ? null : prevContext.categoryId;
    }
  }

  const rec = RECIPIENT_RULES.find((r) => hasAnyTerm(normText, r.terms));
  if (rec) {
    next.recipientId = rec.id;
    foundNewSignal = true;
    if (rec.id === 'condolence') {
      next.occasionId = 'tang-le';
    }
  }

  const col = COLOR_RULES.find((r) => hasAnyTerm(normText, r.terms));
  if (col) {
    next.tone = col.tone;
    foundNewSignal = true;
  } else if (/moi mau|mau gi cung duoc|bo mau|tat ca mau/.test(normText)) {
    next.tone = '';
    foundNewSignal = true;
  }

  const style = STYLE_RULES.find((r) => hasAnyTerm(normText, r.terms));
  if (style) {
    next.categoryId = style.id;
    foundNewSignal = true;
    if (style.id === 6) next.occasionId = 'tang-le';
  }

  const species = SPECIES_TERMS.find((sp) => hasAnyTerm(normText, [sp]));
  if (species) {
    next.species = species;
    foundNewSignal = true;
  }

  const priceInfo = extractPriceFilter(normText, prevContext);
  if (priceInfo.touched) {
    next.minPrice = priceInfo.minPrice;
    next.maxPrice = priceInfo.maxPrice;
    foundNewSignal = true;
  }

  return { nextContext: next, foundNewSignal, sortHint: priceInfo.sortHint || '' };
}

function buildContextSummaryChips(ctx) {
  const chips = [];
  const occ = OCCASION_RULES.find((o) => o.id === ctx.occasionId);
  if (occ) chips.push(occ.label);
  const rec = RECIPIENT_RULES.find((r) => r.id === ctx.recipientId);
  if (rec && rec.id !== 'condolence') chips.push(rec.label);
  if (ctx.tone) chips.push(`Tông ${ctx.tone}`);
  if (ctx.species) chips.push(`Hoa ${ctx.species}`);
  if (ctx.minPrice && ctx.maxPrice) {
    chips.push(`${Math.round(ctx.minPrice / 1000)}k–${Math.round(ctx.maxPrice / 1000)}k`);
  } else if (ctx.maxPrice) {
    chips.push(`≤ ${Math.round(ctx.maxPrice / 1000)}k`);
  } else if (ctx.minPrice) {
    chips.push(`≥ ${Math.round(ctx.minPrice / 1000)}k`);
  }
  return chips;
}

export function generateFloralAiReply({
  rawText,
  products = [],
  context = INITIAL_AI_CONTEXT,
  hotline = '0905 123 456',
}) {
  const text = String(rawText || '').trim();
  const norm = normalizeVi(text);
  const displayPhone = formatVietnamPhone(hotline);

  // 1. Reset ngữ cảnh
  if (/^(reset|lam moi|xoa ngu canh|bat dau lai|tu van lai)$/.test(norm)) {
    return {
      text: 'Mình đã làm mới bộ nhớ tư vấn rồi nhé! Bạn muốn tìm hoa cho dịp nào, tông màu gì hoặc ngân sách khoảng bao nhiêu ạ?',
      nextContext: { ...INITIAL_AI_CONTEXT },
      products: [],
      followUps: ['Hoa sinh nhật tặng mẹ dưới 700k', 'Kệ hoa khai trương màu vàng', 'Hoa tang lễ trang nghiêm'],
    };
  }

  // 2. Chào hỏi thuần
  if (/^(xin chao|chao|chao shop|chao ban|hello|hi|alo|hey)\b/.test(norm) && norm.split(' ').length <= 4) {
    return {
      text: 'Xin chào bạn! Mình là Trợ lý AI của Tiệm Hoa Xinh. Bạn cứ nhắn tự nhiên (kể cả không dấu/viết tắt), ví dụ: "sn me duoi 600k", "ship 5km bao nhieu", hoặc "viet loi chuc khai truong" — mình sẽ nhớ ngữ cảnh và gợi ý ngay nhé!',
      nextContext: context,
      products: [],
      followUps: ['Hoa sinh nhật pastel dưới 600k', 'Gợi ý lời chúc sinh nhật', 'Phí ship 4km bao nhiêu?'],
    };
  }

  // 3. Chuyển sang Admin thật
  if (/(gap admin|nhan vien|nguoi that|tu van vien|chat admin|ho tro truc tiep)/.test(norm)) {
    return {
      text: 'Được ạ! Bạn bấm nút bên dưới để chuyển thẳng sang hộp chat trực tiếp với nhân viên Admin (hoặc gọi Hotline) nhé.',
      nextContext: context,
      products: [],
      action: { type: 'switch_admin', label: 'Chuyển sang Chat Admin' },
      followUps: ['Gọi hotline ngay', 'Xem mã giảm giá'],
    };
  }

  // 4. Tính phí ship theo km
  if (/(ship|giao hang|van chuyen|phi giao|giao nhanh|2h|hoa toc)/.test(norm)) {
    const kmMatch = norm.match(/(\d+(?:[.,]\d+)?)\s*km/);
    if (kmMatch) {
      const km = Math.max(1, parseFloat(kmMatch[1].replace(',', '.')));
      const fee = Math.round(km * STORE_INFO.shippingRatePerKm);
      return {
        text: `Phí giao hoa khoảng **${km} km** tại Đà Nẵng là **${formatVND(fee)}** (${formatVND(STORE_INFO.shippingRatePerKm)}/km).\n• Nhận trực tiếp tại quầy **${STORE_INFO.address}**: **0đ**\n• Nhớ áp mã **FREESHIP** ở giỏ hàng để tiết kiệm thêm nhé!`,
        nextContext: context,
        products: [],
        followUps: ['Xem các mã giảm giá', 'Hoa sinh nhật dưới 500k', 'Chuyển sang Chat Admin'],
      };
    }
    return {
      text: `Tiệm Hoa Xinh **giao hỏa tốc trong 2H** nội thành Đà Nẵng:\n• Phí ship: **${formatVND(STORE_INFO.shippingRatePerKm)}/km**\n• Nhận tại cửa hàng (${STORE_INFO.address}): **Miễn phí 0đ**\n\nBạn gõ thử **"ship 5km"** mình tính chính xác ngay cho nhé!`,
      nextContext: context,
      products: [],
      followUps: ['Ship 4km bao nhiêu?', 'Có mã giảm giá nào không?', 'Xem giỏ hàng'],
      action: { type: 'navigate', to: '/cart', label: 'Mở Giỏ hàng & tính ship' },
    };
  }

  // 5. Mã giảm giá / Voucher
  if (/(voucher|ma giam|giam gia|khuyen mai|uu dai|freeship|giam25|giam50|giam10)/.test(norm)) {
    const lines = VOUCHERS_INFO.map((v) => `• **${v.code}**: ${v.desc}`).join('\n');
    return {
      text: `Hiện tiệm đang mở **4 mã ưu đãi** áp dụng ngay trong Giỏ hàng:\n${lines}\n\nBạn có thể mua thêm để mở khóa mã giảm cao nhất nhé!`,
      nextContext: context,
      products: [],
      action: { type: 'navigate', to: '/cart', label: 'Áp mã tại Giỏ hàng' },
      followUps: ['Hoa dưới 400k', 'Hoa từ 400k đến 700k', 'Phí ship thế nào?'],
    };
  }

  // 6. Tra cứu đơn hàng
  if (/(don hang|kiem tra don|trang thai don|tra cuu don|huy don|my order)/.test(norm)) {
    return {
      text: 'Bạn có thể theo dõi tiến trình **4 bước** (*Chờ xác nhận → Đang cắm hoa → Đang giao/Sẵn sàng → Hoàn tất*) hoặc hủy đơn khi chưa giao tại mục **Đơn hàng của tôi**.',
      nextContext: context,
      products: [],
      action: { type: 'navigate', to: '/my-orders', label: 'Mở Đơn hàng của tôi' },
      followUps: ['Cách thanh toán VietQR', 'Chuyển sang Chat Admin'],
    };
  }

  // 7. Thanh toán VietQR / COD
  if (/(thanh toan|vietqr|qr|chuyen khoan|cod|tien mat|ngan hang|stk)/.test(norm)) {
    return {
      text: 'Tiệm hỗ trợ **2 hình thức thanh toán**:\n• **VietQR Online (VietinBank):** Quét mã kèm nút sao chép nhanh số tài khoản, số tiền & nội dung `TIEMHOAXINH DH<mã đơn>`.\n• **Tiền mặt (COD):** Thanh toán khi nhận hoa hoặc tại quầy.',
      nextContext: context,
      products: [],
      followUps: ['Có mã giảm giá không?', 'Phí ship 3km bao nhiêu?'],
    };
  }

  // 8. Địa chỉ / Giờ mở cửa / Hotline
  if (/(dia chi|o dau|gio mo cua|may gio|lien he|so dien thoai|hotline|cua hang)/.test(norm)) {
    return {
      text: `Thông tin **${STORE_INFO.name}**:\n• Địa chỉ: **${STORE_INFO.address}**\n• Giờ mở cửa: **${STORE_INFO.openHours}**\n• Hotline: **${displayPhone}**\n• Giao hàng: ${STORE_INFO.deliveryTime}`,
      nextContext: context,
      products: [],
      followUps: ['Phí ship thế nào?', 'Hoa bán chạy hôm nay', 'Chuyển sang Chat Admin'],
    };
  }

  // 9. Kiến thức chuyên sâu về hoa (ý nghĩa loài/màu, so sánh 2 loài, chăm sóc riêng, tháng sinh, lễ, kịch bản, dị ứng/thú cưng)
  const knowledgeReply = tryAnswerFloralKnowledge({ norm, products, context });
  if (knowledgeReply) {
    return knowledgeReply;
  }

  // 9b. Mẹo chăm sóc hoa tươi chung
  if (/(cham soc|giu hoa tuoi|bao quan|tuoi lau|may ngay)/.test(norm)) {
    return {
      text: 'Mẹo giúp hoa tươi lâu **3–5 ngày** (riêng Lan Hồ Điệp bền **4–6 tuần**):\n• Cắt vát gốc 45° mỗi 2 ngày và thay nước mát sạch.\n• Hòa gói dưỡng hoa tiệm tặng kèm.\n• Đặt nơi thoáng mát, tránh nắng gắt và luồng gió điều hòa trực tiếp.',
      nextContext: context,
      products: [],
      followUps: ['Xem các mẫu Lan Hồ Điệp', 'Hoa sinh nhật dưới 600k'],
    };
  }

  // 10. Gợi ý lời chúc thiệp / dải băng chia buồn
  const { nextContext, foundNewSignal, sortHint } = extractContextUpdates(norm, context);
  if (/(loi chuc|viet thiep|ghi thiep|noi dung bang|dai bang|stt)/.test(norm)) {
    const wishKey =
      nextContext.occasionId && CARD_WISHES[nextContext.occasionId]
        ? nextContext.occasionId
        : 'sinh-nhat';
    const wishes = CARD_WISHES[wishKey];
    const occLabel = OCCASION_RULES.find((o) => o.id === wishKey)?.label || 'Sinh nhật';
    return {
      text: `Mình gợi ý sẵn **3 mẫu ${wishKey === 'tang-le' ? 'nội dung dải băng chia buồn' : `lời chúc ${occLabel}`}** để bạn bấm sao chép dán thẳng vào thiệp khi đặt hoa:`,
      nextContext,
      wishes,
      products: [],
      followUps: [
        wishKey === 'tang-le' ? 'Gợi ý kệ hoa tang lễ' : `Gợi ý mẫu hoa ${occLabel}`,
        'Đổi sang lời chúc khác dịp',
      ],
    };
  }

  // 11. Yêu cầu xem mẫu khác / đổi mẫu / bán chạy
  const wantsMore = /(mau khac|xem them|con nao|doi mau|khac di|tiep theo|bo khac)/.test(norm);
  const wantsBest = /(ban chay|noi bat|hot nhat|duoc mua|goi y nhanh)/.test(norm);
  const isPureProductQuery =
    foundNewSignal ||
    wantsMore ||
    wantsBest ||
    /(hoa|bo|gio|ke|hop|lang|vong|chao|re|dat|sang|mau|gia|tang|mua|chon)/.test(norm);

  if (!isPureProductQuery && norm.split(' ').length >= 2) {
    return {
      text: 'Mình chưa chắc ý bạn lắm — bạn thử hỏi cụ thể hơn như *"sinh nhật mẹ dưới 700k"*, *"màu hồng pastel"*, *"ship 4km"*, *"mã giảm giá"*, hoặc bấm nút dưới để gặp nhân viên Admin nhé!',
      nextContext: context,
      products: [],
      action: { type: 'switch_admin', label: 'Chuyển sang Chat Admin' },
      followUps: ['Hoa sinh nhật dưới 600k', 'Hoa tang lễ trang nghiêm', 'Mã giảm giá hiện có'],
    };
  }

  // 12. Chấm điểm sản phẩm bằng TF-IDF Cosine + Slot & Context Memory
  const activePool = (Array.isArray(products) ? products : []).filter(
    (p) => Number(p.soLuongTon ?? 15) > 0
  );

  if (activePool.length === 0) {
    return {
      text: 'Hiện kho hoa đang đồng bộ lại dữ liệu, bạn chờ vài giây hoặc bấm nút bên dưới để chat trực tiếp với Admin nhé.',
      nextContext,
      products: [],
      action: { type: 'switch_admin', label: 'Nhắn trực tiếp Admin' },
      followUps: ['Thử lại'],
    };
  }

  const isFuneralCtx = nextContext.occasionId === 'tang-le' || nextContext.categoryId === 6;
  const funeralPool = activePool.filter(isCondolenceProduct);
  const scopedPool = isFuneralCtx
    ? funeralPool.length > 0
      ? funeralPool
      : activePool
    : activePool.filter((p) => !isCondolenceProduct(p));

  const idfMap = buildIdfMap(scopedPool);
  const qTokens = tokenize(
    `${text} ${nextContext.species || ''} ${nextContext.tone || ''}`
  );
  const excludedIds = wantsMore ? new Set(context.shownIds || []) : new Set();

  const occObj = OCCASION_RULES.find((o) => o.id === nextContext.occasionId);
  const recObj = RECIPIENT_RULES.find((r) => r.id === nextContext.recipientId);

  const scored = scopedPool.map((p) => {
    const docText = `${p.tenSanPham || ''} ${p.loaiHoa || ''} ${p.tenDanhMuc || ''} ${p.tongMauSac || ''} ${p.moTa || ''}`;
    const normDoc = normalizeVi(docText);
    const docTokens = tokenize(docText);
    const cosine = computeCosineTfIdf(qTokens, docTokens, idfMap);
    const normTone = normalizeColorGroup(p.tongMauSac);
    const price = Number(p.giaBan || 0);
    const catId = Number(p.maDanhMuc || 1);
    const tags = Array.isArray(p.danhMucTrangChu) ? p.danhMucTrangChu : [];

    let score = 0.42 + cosine * 0.42;
    const reasons = [];

    if (nextContext.occasionId) {
      const occMatch =
        tags.includes(nextContext.occasionId) ||
        (occObj && hasAnyTerm(normDoc, occObj.terms));
      if (occMatch) {
        score += 0.2;
        reasons.push(`Hợp dịp ${occObj?.label || nextContext.occasionId}`);
      } else if (nextContext.occasionId === 'lan-ho-diep' && normDoc.includes('lan ho diep')) {
        score += 0.22;
      } else {
        score -= 0.08;
      }
    }

    if (nextContext.species && normDoc.includes(nextContext.species)) {
      score += 0.26;
      reasons.push(`Đúng loài ${nextContext.species}`);
    }

    if (nextContext.tone) {
      if (normTone === nextContext.tone) {
        score += 0.22;
        reasons.push(`Tông ${nextContext.tone}`);
      } else {
        score -= 0.12;
      }
    }

    if (nextContext.categoryId && catId === Number(nextContext.categoryId)) {
      score += 0.16;
      const stLabel = STYLE_RULES.find((s) => s.id === Number(nextContext.categoryId))?.label;
      if (stLabel) reasons.push(stLabel);
    }

    if (recObj) {
      if (recObj.preferredCats.includes(catId)) score += 0.08;
      if (recObj.preferredTones.includes(normTone)) score += 0.06;
    }

    let priceMatch = true;
    if (nextContext.minPrice != null && price < nextContext.minPrice) {
      score -= 0.3;
      priceMatch = false;
    }
    if (nextContext.maxPrice != null && price > nextContext.maxPrice) {
      score -= 0.3;
      priceMatch = false;
    }
    if (priceMatch && (nextContext.minPrice != null || nextContext.maxPrice != null)) {
      score += 0.18;
      reasons.push('Khớp ngân sách');
    }

    if (wantsBest && Number(p.soLuongTon ?? 15) <= 12) {
      score += 0.12;
      reasons.push('Bán chạy');
    }

    if (excludedIds.has(Number(p.maSanPham))) {
      score -= 0.65;
    }

    const finalScore = Math.min(0.99, Math.max(0.45, Number(score.toFixed(2))));
    return {
      product: p,
      score: finalScore,
      priceMatch,
      reason: reasons.slice(0, 2).join(' • ') || `Tông ${normTone} thanh lịch`,
    };
  });

  scored.sort((a, b) => {
    if (sortHint === 'price-asc') {
      if (a.priceMatch !== b.priceMatch) return a.priceMatch ? -1 : 1;
      return Number(a.product.giaBan || 0) - Number(b.product.giaBan || 0);
    }
    if (sortHint === 'price-desc') {
      if (a.priceMatch !== b.priceMatch) return a.priceMatch ? -1 : 1;
      return Number(b.product.giaBan || 0) - Number(a.product.giaBan || 0);
    }
    return b.score - a.score || (b.product.maSanPham || 0) - (a.product.maSanPham || 0);
  });

  const strictPool = scored.filter((x) => !excludedIds.has(Number(x.product.maSanPham)));
  const picks = (strictPool.length >= 2 ? strictPool : scored).slice(0, 3);

  const pickedIds = picks.map((x) => Number(x.product.maSanPham));
  const mergedShownIds = wantsMore
    ? Array.from(new Set([...(context.shownIds || []), ...pickedIds])).slice(-15)
    : pickedIds;

  const updatedContext = {
    ...nextContext,
    shownIds: mergedShownIds,
    lastShownPrices: picks.map((x) => Number(x.product.giaBan || 0)),
  };

  const chips = buildContextSummaryChips(updatedContext);
  const priceMismatchNote =
    (updatedContext.minPrice != null || updatedContext.maxPrice != null) &&
    picks.every((x) => !x.priceMatch)
      ? '\n*(Hiện chưa có mẫu nằm sát mức giá này — mình chọn mẫu gần giá nhất để bạn tham khảo.)*'
      : '';

  const intro = wantsMore
    ? 'Mình đổi sang **3 mẫu khác** để bạn chọn thêm nhé:'
    : chips.length > 0
    ? `Theo yêu cầu **${chips.join(' • ')}**, mình đề xuất **3 mẫu hợp nhất**:`
    : 'Dựa trên kho hoa tươi hiện có, mình gợi ý **3 thiết kế nổi bật nhất**:';

  const followUps = isFuneralCtx
    ? ['Gợi ý lời chia buồn', 'Mẫu khác', 'Phí ship 4km bao nhiêu?']
    : ['Rẻ hơn xíu', 'Mẫu khác', `Viết lời chúc ${occObj?.label || ''}`.trim()];

  return {
    text: `${intro}${priceMismatchNote}`,
    nextContext: updatedContext,
    products: picks,
    followUps,
  };
}
