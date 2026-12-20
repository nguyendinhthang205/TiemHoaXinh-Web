import React, { useState } from 'react';
import { Calendar, Download, Lightbulb, Search, Sparkles } from 'lucide-react';

// Hệ số mùa vụ & nhóm hoa ưu tiên nhập theo từng tháng / dịp lễ Việt Nam
const SEASON_PROFILES = [
  { key: 'base', short: 'AI gốc', label: 'Dữ liệu AI gốc (không nhân mùa vụ)', factor: 1.0, keywords: [], tip: 'Số liệu trực tiếp từ mô hình hồi quy tuyến tính trên lịch sử đơn hàng.' },
  { key: 'm1', short: 'T1', label: 'Tháng 1 — Tết Dương & Giáp Tết', factor: 1.4, keywords: ['lan', 'hồ điệp', 'khai trương', 'kệ', 'đỏ', 'vàng'], tip: 'Ưu tiên nhập Lan Hồ Điệp, kệ khai trương, giỏ hoa đỏ/vàng trưng Tết.' },
  { key: 'm2', short: 'T2 (14/2)', label: 'Tháng 2 — Valentine (14/2)', factor: 1.8, keywords: ['hồng', 'mẫu đơn', 'tulip', 'trái tim', 'tình'], tip: 'Cao điểm tình yêu 14/2: đẩy mạnh hoa hồng đỏ, tulip, mẫu đơn và hộp hoa trái tim.' },
  { key: 'm3', short: 'T3 (8/3)', label: 'Tháng 3 — Quốc tế Phụ nữ (8/3)', factor: 1.9, keywords: ['hồng', 'tulip', 'baby', 'mẫu đơn', 'pastel', 'chúc mừng'], tip: 'Mùa bán mạnh nhất đầu năm (8/3): tăng mạnh hồng pastel, tulip, baby và giỏ chúc mừng.' },
  { key: 'm4', short: 'T4', label: 'Tháng 4 — Mùa thường', factor: 1.0, keywords: ['hướng dương', 'ly', 'cẩm tú cầu'], tip: 'Nhu cầu ổn định theo sinh nhật/kỷ niệm, giữ tồn kho an toàn các mẫu dễ bán.' },
  { key: 'm5', short: 'T5', label: 'Tháng 5 — Ngày của Mẹ', factor: 1.3, keywords: ['cẩm chướng', 'lan', 'hồng', 'cát tường', 'tím'], tip: 'Tăng nhẹ các mẫu tặng mẹ/gia đình: cẩm chướng, lan hồ điệp, cát tường và hồng kem.' },
  { key: 'm6', short: 'T6', label: 'Tháng 6 — Mùa cưới & Kỷ niệm', factor: 1.2, keywords: ['cưới', 'baby', 'tulip', 'trắng'], tip: 'Tập trung hoa cưới cầm tay, baby trắng và tulip trắng.' },
  { key: 'm7', short: 'T7', label: 'Tháng 7 — Mùa thường', factor: 1.0, keywords: ['hướng dương', 'cẩm tú cầu', 'sinh nhật'], tip: 'Nhu cầu đều, nên nhập vừa phải để tránh tồn kho héo hoa cắt cành.' },
  { key: 'm7al', short: 'T7 Âm (Vu Lan)', label: 'Tháng 7 Âm lịch — Vu Lan & Chia buồn', factor: 1.5, keywords: ['ly', 'trắng', 'lan', 'tang', 'chia buồn', 'hồng', 'cát tường'], tip: 'Nhu cầu báo hiếu & lễ cúng tăng cao: ưu tiên hoa ly trắng, lan trắng/tím, hoa chia buồn và hồng cài áo.' },
  { key: 'm8', short: 'T8', label: 'Tháng 8 — Khai trương & Trung thu', factor: 1.15, keywords: ['khai trương', 'kệ', 'hướng dương', 'lan', 'giỏ'], tip: 'Ưu tiên kệ/giỏ hoa khai trương, hướng dương và lan hồ điệp.' },
  { key: 'm9', short: 'T9', label: 'Tháng 9 — Đầu mùa cưới', factor: 1.15, keywords: ['cưới', 'cẩm tú cầu', 'baby', 'pastel'], tip: 'Chuẩn bị dần hoa cưới cầm tay, cẩm tú cầu và bó pastel.' },
  { key: 'm10', short: 'T10 (20/10)', label: 'Tháng 10 — Phụ nữ Việt Nam (20/10)', factor: 1.9, keywords: ['hồng', 'mẫu đơn', 'tulip', 'baby', 'giỏ', 'chúc mừng'], tip: 'Cao điểm 20/10: nhập gấp hồng đỏ/pastel, mẫu đơn, tulip và giỏ hoa chúc mừng.' },
  { key: 'm11', short: 'T11 (20/11)', label: 'Tháng 11 — Nhà giáo Việt Nam (20/11)', factor: 1.7, keywords: ['hướng dương', 'ly', 'cẩm chướng', 'lan', 'giỏ', 'hồng'], tip: 'Cao điểm tri ân 20/11: ưu tiên hướng dương, hoa ly, cẩm chướng và giỏ hoa sang trọng.' },
  { key: 'm12', short: 'T12', label: 'Tháng 12 — Giáng sinh & Cuối năm', factor: 1.45, keywords: ['hồng', 'đỏ', 'lan', 'khai trương', 'kệ', 'tím'], tip: 'Tăng nhập hoa tông đỏ/ấm cho Giáng sinh, sự kiện tổng kết và khai trương cuối năm.' },
];

function isSeasonalMatch(name, season) {
  if (!season || season.keywords.length === 0) return false;
  const low = String(name || '').toLowerCase();
  return season.keywords.some((kw) => low.includes(kw));
}

export default function AdminForecastTab({
  forecasts,
  topForecastItem,
  topForecastImport,
  modelName,
  onExportForecastCSV,
}) {
  const [search, setSearch] = useState('');
  const [onlyUrgent, setOnlyUrgent] = useState(false);
  const [seasonKey, setSeasonKey] = useState('base');

  const season = SEASON_PROFILES.find((s) => s.key === seasonKey) || SEASON_PROFILES[0];

  const enrichedForecasts = forecasts
    .map((item) => {
      const stock = Number(item.soLuongTon ?? 0);
      const basePredicted = Number(
        item.duBaoThangToi ?? item.soLuongDuBao ?? item.predictedSales ?? 0
      );
      const matched = isSeasonalMatch(item.tenSanPham, season);
      const multiplier = season.key === 'base' ? 1 : season.factor * (matched ? 1.2 : 1);
      const predicted = Math.max(0, Math.round(basePredicted * multiplier));
      const importQty = Math.max(0, Math.round(predicted - stock + 10));
      return { ...item, _stock: stock, _predicted: predicted, _importQty: importQty, _matched: matched };
    })
    .sort((a, b) => b._importQty - a._importQty);

  const visibleForecasts = enrichedForecasts.filter((item) => {
    if (onlyUrgent && item._importQty <= 15) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        String(item.tenSanPham || '').toLowerCase().includes(q) ||
        String(item.maSanPham || '').includes(q)
      );
    }
    return true;
  });

  const urgentCount = enrichedForecasts.filter((item) => item._importQty > 15).length;
  const activeTopItem = enrichedForecasts[0] || topForecastItem;
  const activeTopImport = activeTopItem
    ? activeTopItem._importQty ?? Math.round(topForecastImport || 0)
    : 0;

  return (
    <div className="panel" style={{ padding: 24 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.35rem', margin: 0 }}>
            Bảng Khuyến Nghị Nhập Hàng Tháng Tới (AI {modelName})
          </h2>
          <p style={{ fontSize: '0.86rem', color: '#6b7280', marginTop: 4 }}>
            Phân tích dữ liệu tiêu thụ chuỗi thời gian kết hợp tồn kho thực tế để đề xuất số lượng nhập tối ưu (kèm đệm an toàn +10 bó).
          </p>
        </div>

        <button
          type="button"
          onClick={onExportForecastCSV}
          className="btn btn-outline btn-sm"
          style={{ borderColor: '#fecdd3', color: '#be123c' }}
        >
          <Download size={15} />
          <span>Xuất phiếu nhập hàng (.CSV)</span>
        </button>
      </div>

      {/* Chọn tháng / mùa vụ dự báo */}
      <div
        style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 14,
          padding: '12px 14px',
          marginBottom: 14,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.83rem',
            fontWeight: 700,
            color: '#0f172a',
            marginBottom: 8,
          }}
        >
          <Calendar size={15} color="#0284c7" />
          <span>Dự báo theo tháng &amp; mùa lễ Việt Nam:</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          {SEASON_PROFILES.map((s) => {
            const active = s.key === seasonKey;
            const isPeak = s.factor >= 1.5;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => setSeasonKey(s.key)}
                style={{
                  padding: '5px 10px',
                  borderRadius: 999,
                  border: active ? '1px solid #0284c7' : isPeak ? '1px solid #fecdd3' : '1px solid #e2e8f0',
                  background: active ? '#0284c7' : isPeak ? '#fff1f2' : '#ffffff',
                  color: active ? '#ffffff' : isPeak ? '#be123c' : '#334155',
                  fontSize: '0.78rem',
                  fontWeight: active || isPeak ? 700 : 500,
                  cursor: 'pointer',
                }}
              >
                {s.short}
              </button>
            );
          })}
        </div>
        <div style={{ fontSize: '0.83rem', color: '#334155', lineHeight: 1.45 }}>
          <b style={{ color: '#0369a1' }}>{season.label}</b>{' '}
          {season.key !== 'base' && (
            <span
              style={{
                display: 'inline-block',
                marginLeft: 4,
                marginRight: 6,
                padding: '1px 7px',
                borderRadius: 999,
                background: '#e0f2fe',
                color: '#0369a1',
                fontSize: '0.75rem',
                fontWeight: 700,
              }}
            >
              ×{season.factor} nhu cầu (ưu tiên ×1.2)
            </span>
          )}
          — {season.tip}
        </div>
      </div>

      {activeTopItem && (
        <div
          style={{
            background: '#fffafb',
            border: '1px solid #fecdd3',
            borderRadius: 14,
            padding: '13px 16px',
            marginBottom: 18,
            fontSize: '0.88rem',
            color: '#881337',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Lightbulb size={18} color="#e11d48" style={{ flexShrink: 0 }} />
          <span>
            <b>Khuyến nghị ưu tiên từ AI ({season.short}):</b> Nên nhập thêm khoảng{' '}
            <b>+{Math.round(activeTopImport)} bó {activeTopItem.tenSanPham}</b> để đáp ứng nhu cầu tăng cao.
          </span>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 14,
        }}
      >
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={() => setOnlyUrgent(false)}
            className={!onlyUrgent ? 'btn btn-dark btn-sm' : 'btn btn-outline btn-sm'}
          >
            Tất cả ({forecasts.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyUrgent(true)}
            className={onlyUrgent ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}
          >
            Cần nhập gấp ({urgentCount})
          </button>
        </div>

        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <Search
            size={15}
            color="#9ca3af"
            style={{ position: 'absolute', left: 11, top: 11 }}
          />
          <input
            type="text"
            className="form-control thx-admin-filter-input"
            placeholder="Tìm mẫu hoa cần dự báo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 34, height: 36, fontSize: '0.85rem' }}
          />
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead>
            <tr
              style={{
                borderBottom: '2px solid #f3f4f6',
                textAlign: 'left',
                color: '#6b7280',
                fontSize: '0.82rem',
              }}
            >
              <th className="thx-nowrap" style={{ padding: '12px 10px' }}>Mã Hoa</th>
              <th style={{ padding: '12px 10px' }}>Tên Bó Hoa</th>
              <th className="thx-nowrap" style={{ padding: '12px 10px' }}>Tồn hiện tại</th>
              <th className="thx-nowrap" style={{ padding: '12px 10px' }}>AI dự báo nhu cầu</th>
              <th className="thx-nowrap" style={{ padding: '12px 10px' }}>Đề xuất nhập thêm</th>
              <th className="thx-nowrap" style={{ padding: '12px 10px' }}>Trạng thái kho</th>
            </tr>
          </thead>
          <tbody>
            {visibleForecasts.map((item, idx) => {
              const stock = item._stock;
              const predicted = item._predicted;
              const importQty = item._importQty;
              const urgent = importQty > 15;
              const moderate = importQty > 0 && importQty <= 15;

              return (
                <tr
                  key={item.maSanPham ?? idx}
                  style={{ borderBottom: '1px solid #f3f4f6' }}
                >
                  <td className="thx-nowrap tabular-nums" style={{ padding: '12px 10px', fontWeight: 600 }}>
                    #{item.maSanPham ?? idx + 1}
                  </td>
                  <td style={{ padding: '12px 10px', fontWeight: 600 }}>
                    <span>{item.tenSanPham}</span>
                    {item._matched && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                          marginLeft: 8,
                          padding: '2px 7px',
                          borderRadius: 999,
                          background: '#e0f2fe',
                          color: '#0369a1',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          verticalAlign: 'middle',
                        }}
                      >
                        <Sparkles size={10} />
                        Ưu tiên mùa
                      </span>
                    )}
                  </td>
                  <td className="thx-nowrap tabular-nums" style={{ padding: '12px 10px' }}>
                    {stock} bó
                  </td>
                  <td
                    className="thx-nowrap tabular-nums"
                    style={{ padding: '12px 10px', fontWeight: 700, color: '#2563eb' }}
                  >
                    {Math.round(predicted)} bó
                  </td>
                  <td
                    className="thx-nowrap tabular-nums"
                    style={{ padding: '12px 10px', fontWeight: 800, color: '#e11d48' }}
                  >
                    +{Math.round(importQty)} bó
                  </td>
                  <td className="thx-nowrap" style={{ padding: '12px 10px' }}>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        background: urgent ? '#fee2e2' : moderate ? '#fef3c7' : '#dcfce7',
                        color: urgent ? '#b91c1c' : moderate ? '#92400e' : '#166534',
                      }}
                    >
                      {urgent
                        ? 'Cần nhập gấp'
                        : moderate
                        ? 'Bổ sung nhẹ'
                        : 'Tồn kho an toàn'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
