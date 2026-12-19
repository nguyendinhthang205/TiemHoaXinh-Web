import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  PhoneCall,
  MessageCircle,
  X,
  Send,
  Sparkles,
  ShoppingCart,
  Copy,
  Check,
  RotateCcw,
  ArrowRight,
  Bot,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import api, {
  getHotlineNumber,
  getFlowerImage,
  formatVND,
  getOfflineFallbackProducts,
} from '../services/api';
import {
  ensureCustomerConversation,
  sendCustomerMessage,
  markConversationReadByCustomer,
  syncChatsFromCloud,
} from '../services/chatService';
import { formatVietnamPhone, isAdminAccount } from '../utils/storeUtils';
import {
  INITIAL_AI_CONTEXT,
  generateFloralAiReply,
} from '../utils/floralAiEngine';

const ADMIN_QUICK_PROMPTS = [
  'Tư vấn mẫu hoa sinh nhật đẹp',
  'Tư vấn kệ hoa chia buồn giao nhanh',
  'Hỏi phí ship & giao nhanh 2H',
  'Kiểm tra trạng thái đơn hàng',
];

const INITIAL_AI_FOLLOWUPS = [
  'sn mẹ dưới 700k',
  'Kệ hoa khai trương vàng',
  'Hoa tang lễ trang nghiêm',
  'Ship 4km bao nhiêu?',
];

function createWelcomeAiMsg() {
  return {
    id: 'ai_welcome',
    sender: 'ai',
    text: 'Xin chào! Mình là **Trợ lý AI Tiệm Hoa Xinh**. Mình hiểu tiếng Việt không dấu/viết tắt, nhớ ngữ cảnh nhiều câu, tự tính ship theo km và gợi ý lời chúc thiệp.\nBạn thử gõ: *"sn me duoi 600k"* hoặc *"hoa tang le trang"* nhé!',
    products: [],
    wishes: [],
    action: null,
  };
}

function renderFormattedText(text) {
  const lines = String(text || '').split('\n');
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
    return (
      <React.Fragment key={lineIdx}>
        {lineIdx > 0 && <br />}
        {parts.map((part, idx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={idx}>{part.slice(2, -2)}</strong>;
          }
          if (part.startsWith('*') && part.endsWith('*')) {
            return <em key={idx}>{part.slice(1, -1)}</em>;
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code
                key={idx}
                style={{
                  background: '#ffe4e6',
                  color: '#9f1239',
                  padding: '0 4px',
                  borderRadius: 4,
                  fontSize: '0.78rem',
                }}
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        })}
      </React.Fragment>
    );
  });
}

export default function CustomerChatWidget() {
  const location = useLocation();
  const navigate = useNavigate();
  const appCtx = useApp() || {};
  const { user, addToCart, showToast } = appCtx;

  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState('ai'); // 'ai' | 'admin'
  const [hotline, setHotline] = useState(() => getHotlineNumber());
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [sending, setSending] = useState(false);

  // State riêng cho Trợ lý AI nội bộ (không đẩy rác lên cloud inbox của Admin)
  const [aiMessages, setAiMessages] = useState(() => [createWelcomeAiMsg()]);
  const [aiContext, setAiContext] = useState(INITIAL_AI_CONTEXT);
  const [aiFollowUps, setAiFollowUps] = useState(INITIAL_AI_FOLLOWUPS);
  const [aiThinking, setAiThinking] = useState(false);
  const [catalog, setCatalog] = useState(() => getOfflineFallbackProducts());
  const [copiedWishKey, setCopiedWishKey] = useState('');

  const messagesEndRef = useRef(null);

  const isAdminPage = location.pathname.startsWith('/admin');
  const isHidden = isAdminPage || isAdminAccount(user);

  const loadConversationMessages = useCallback(() => {
    if (isHidden) return;
    try {
      const conv = ensureCustomerConversation(user);
      setMessages(Array.isArray(conv?.messages) ? conv.messages : []);
      setUnreadCount(Number(conv?.unreadByCustomer || 0));
    } catch {
      setMessages([]);
      setUnreadCount(0);
    }
  }, [user, isHidden]);

  const loadCatalogForAi = useCallback(async () => {
    try {
      const res = await api.get('/SanPham', { timeout: 6000 });
      const raw = Array.isArray(res.data) ? res.data : res.data?.items || [];
      if (raw.length > 0) setCatalog(raw);
    } catch {
      setCatalog(getOfflineFallbackProducts());
    }
  }, []);

  useEffect(() => {
    if (isHidden) return undefined;

    loadConversationMessages();
    syncChatsFromCloud().then(() => loadConversationMessages());
    loadCatalogForAi();

    const handleOpenChat = (ev) => {
      setIsOpen(true);
      if (ev?.detail?.mode === 'admin') {
        setMode('admin');
        loadConversationMessages();
        syncChatsFromCloud().then(() => {
          loadConversationMessages();
          markConversationReadByCustomer(user);
        });
      }
    };
    const handleSyncChat = () => loadConversationMessages();
    const handleSyncHotline = () => setHotline(getHotlineNumber());
    const handleProductSync = () => loadCatalogForAi();

    window.addEventListener('thx_open_customer_chat', handleOpenChat);
    window.addEventListener('thx_chat_updated', handleSyncChat);
    window.addEventListener('storage', handleSyncChat);
    window.addEventListener('thx_hotline_updated', handleSyncHotline);
    window.addEventListener('storage', handleSyncHotline);
    window.addEventListener('thx_products_updated', handleProductSync);

    return () => {
      window.removeEventListener('thx_open_customer_chat', handleOpenChat);
      window.removeEventListener('thx_chat_updated', handleSyncChat);
      window.removeEventListener('storage', handleSyncChat);
      window.removeEventListener('thx_hotline_updated', handleSyncHotline);
      window.removeEventListener('storage', handleSyncHotline);
      window.removeEventListener('thx_products_updated', handleProductSync);
    };
  }, [loadConversationMessages, loadCatalogForAi, user, isHidden]);

  useEffect(() => {
    if (!isOpen || isHidden || mode !== 'admin') return undefined;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      syncChatsFromCloud().then(() => {
        loadConversationMessages();
        markConversationReadByCustomer(user);
      });
    }, 4000);
    return () => clearInterval(timer);
  }, [isOpen, isHidden, mode, loadConversationMessages, user]);

  useEffect(() => {
    if (isOpen && !isHidden) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  }, [isOpen, isHidden, mode, messages.length, aiMessages.length, aiThinking]);

  const handleToggleChat = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next && mode === 'admin') {
      loadConversationMessages();
      markConversationReadByCustomer(user);
      setUnreadCount(0);
    }
  };

  const handleSwitchMode = (nextMode) => {
    setMode(nextMode);
    if (nextMode === 'admin') {
      loadConversationMessages();
      markConversationReadByCustomer(user);
      setUnreadCount(0);
    }
  };

  const handleResetAi = () => {
    setAiContext(INITIAL_AI_CONTEXT);
    setAiMessages([createWelcomeAiMsg()]);
    setAiFollowUps(INITIAL_AI_FOLLOWUPS);
    showToast?.('Đã làm mới ngữ cảnh tư vấn AI!');
  };

  const handleCopyWish = async (key, text) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedWishKey(key);
      showToast?.('Đã sao chép lời chúc — dán vào thiệp khi đặt hoa nhé!');
      setTimeout(() => setCopiedWishKey((p) => (p === key ? '' : p)), 2000);
    } catch {
      showToast?.('Không tự sao chép được, bạn chọn chữ để copy thủ công nhé.', 'error');
    }
  };

  const submitAiMessage = (rawText) => {
    const text = String(rawText || '').trim();
    if (!text || aiThinking) return;

    const userMsg = {
      id: `ai_u_${Date.now()}`,
      sender: 'customer',
      text,
    };
    setAiMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setAiThinking(true);

    setTimeout(() => {
      const reply = generateFloralAiReply({
        rawText: text,
        products: catalog,
        context: aiContext,
        hotline,
      });
      setAiContext(reply.nextContext || aiContext);
      setAiMessages((prev) => [
        ...prev,
        {
          id: `ai_b_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          sender: 'ai',
          text: reply.text,
          products: reply.products || [],
          wishes: reply.wishes || [],
          action: reply.action || null,
        },
      ]);
      if (Array.isArray(reply.followUps) && reply.followUps.length > 0) {
        setAiFollowUps(reply.followUps);
      }
      setAiThinking(false);
    }, 300);
  };

  const submitAdminMessage = async (rawText) => {
    const text = String(rawText || '').trim();
    if (!text || sending) return;

    setSending(true);
    setInputText('');
    try {
      const updatedConv = await sendCustomerMessage(user, text);
      if (updatedConv && Array.isArray(updatedConv.messages)) {
        setMessages(updatedConv.messages);
      } else {
        loadConversationMessages();
      }
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async (rawText) => {
    if (mode === 'ai') {
      submitAiMessage(rawText);
    } else {
      await submitAdminMessage(rawText);
    }
  };

  const handleSendForm = async (e) => {
    e?.preventDefault();
    await handleSubmit(inputText);
  };

  const handleAiAction = (action) => {
    if (!action) return;
    if (action.type === 'switch_admin') {
      handleSwitchMode('admin');
      return;
    }
    if (action.type === 'navigate' && action.to) {
      navigate(action.to);
      setIsOpen(false);
    }
  };

  if (isHidden) return null;

  const dialHref = `tel:${String(hotline).replace(/[^0-9+]/g, '')}`;
  const displayPhone = formatVietnamPhone(hotline);
  const activeQuickPrompts = mode === 'ai' ? aiFollowUps : ADMIN_QUICK_PROMPTS;

  return (
    <>
      {isOpen && (
        <div
          className="thx-chat-box"
          role="dialog"
          aria-label="Hộp thoại Trợ lý AI và tư vấn trực tuyến"
          style={{ width: 382 }}
        >
          {/* Header */}
          <div
            style={{
              background: 'linear-gradient(135deg, #e11d48 0%, #881337 100%)',
              color: '#ffffff',
              padding: '12px 14px 10px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {mode === 'ai' ? <Bot size={18} /> : <MessageCircle size={18} />}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                    {mode === 'ai' ? 'Trợ Lý AI Tiệm Hoa Xinh' : 'Tư Vấn Trực Tiếp Admin'}
                  </div>
                  <div style={{ fontSize: '0.72rem', opacity: 0.9 }}>
                    {mode === 'ai'
                      ? `Tư vấn thông minh 24/7 • ${catalog.length} mẫu hoa`
                      : `Trực tuyến • Hotline: ${displayPhone}`}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {mode === 'ai' && (
                  <button
                    type="button"
                    onClick={handleResetAi}
                    title="Làm mới ngữ cảnh tư vấn AI"
                    aria-label="Làm mới ngữ cảnh AI"
                    style={{
                      background: 'rgba(255, 255, 255, 0.18)',
                      color: '#ffffff',
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <RotateCcw size={13} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Đóng hộp thoại"
                  style={{
                    background: 'rgba(255, 255, 255, 0.2)',
                    color: '#ffffff',
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Dual mode tabs: AI vs Admin */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 6,
                background: 'rgba(0, 0, 0, 0.18)',
                padding: 3,
                borderRadius: 10,
              }}
            >
              <button
                type="button"
                onClick={() => handleSwitchMode('ai')}
                style={{
                  padding: '6px 8px',
                  borderRadius: 8,
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                  background: mode === 'ai' ? '#ffffff' : 'transparent',
                  color: mode === 'ai' ? '#9f1239' : 'rgba(255,255,255,0.9)',
                }}
              >
                <Sparkles size={13} />
                <span>Trợ lý AI</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('admin')}
                style={{
                  padding: '6px 8px',
                  borderRadius: 8,
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                  position: 'relative',
                  background: mode === 'admin' ? '#ffffff' : 'transparent',
                  color: mode === 'admin' ? '#9f1239' : 'rgba(255,255,255,0.9)',
                }}
              >
                <MessageCircle size={13} />
                <span>Chat Admin</span>
                {unreadCount > 0 && mode !== 'admin' && (
                  <span
                    style={{
                      background: '#fde047',
                      color: '#881337',
                      fontSize: '0.64rem',
                      fontWeight: 800,
                      borderRadius: 999,
                      padding: '0 5px',
                      lineHeight: 1.4,
                    }}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Messages area */}
          <div
            style={{
              height: 310,
              overflowY: 'auto',
              padding: 12,
              background: '#fffafb',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {mode === 'ai' ? (
              <>
                {aiMessages.map((m) => {
                  const isCustomer = m.sender === 'customer';
                  return (
                    <div
                      key={m.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isCustomer ? 'flex-end' : 'flex-start',
                        gap: 6,
                      }}
                    >
                      <div
                        style={{
                          background: isCustomer
                            ? 'linear-gradient(135deg, #f43f5e, #e11d48)'
                            : '#ffffff',
                          color: isCustomer ? '#ffffff' : '#1f2937',
                          border: isCustomer ? 'none' : '1px solid #f1e6ea',
                          padding: '9px 12px',
                          borderRadius: isCustomer
                            ? '14px 14px 4px 14px'
                            : '14px 14px 14px 4px',
                          fontSize: '0.82rem',
                          maxWidth: '90%',
                          lineHeight: 1.5,
                          boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                        }}
                      >
                        {renderFormattedText(m.text)}
                      </div>

                      {/* Thẻ sản phẩm AI đề xuất */}
                      {Array.isArray(m.products) && m.products.length > 0 && (
                        <div style={{ width: '94%', display: 'flex', flexDirection: 'column', gap: 7 }}>
                          {m.products.map(({ product: p, score, reason }) => (
                            <div
                              key={p.maSanPham}
                              style={{
                                display: 'flex',
                                gap: 9,
                                padding: 8,
                                borderRadius: 12,
                                background: '#ffffff',
                                border: '1px solid #fce7f3',
                                boxShadow: '0 3px 10px rgba(159, 18, 57, 0.05)',
                                alignItems: 'center',
                              }}
                            >
                              <Link
                                to={`/product/${p.maSanPham}`}
                                onClick={() => setIsOpen(false)}
                                style={{ flexShrink: 0 }}
                              >
                                <img
                                  src={getFlowerImage(p)}
                                  alt={p.tenSanPham}
                                  style={{
                                    width: 56,
                                    height: 56,
                                    borderRadius: 9,
                                    objectFit: 'cover',
                                    display: 'block',
                                  }}
                                />
                              </Link>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <Link
                                  to={`/product/${p.maSanPham}`}
                                  onClick={() => setIsOpen(false)}
                                  style={{
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    color: '#181316',
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden',
                                    lineHeight: 1.25,
                                  }}
                                >
                                  {p.tenSanPham}
                                </Link>
                                <div
                                  style={{
                                    fontSize: '0.7rem',
                                    color: '#6b7280',
                                    marginTop: 2,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 5,
                                    flexWrap: 'wrap',
                                  }}
                                >
                                  <span
                                    style={{
                                      background: '#fff1f2',
                                      color: '#be123c',
                                      fontWeight: 700,
                                      padding: '1px 5px',
                                      borderRadius: 999,
                                      fontSize: '0.65rem',
                                    }}
                                  >
                                    AI {Math.round(score * 100)}%
                                  </span>
                                  <span>{reason}</span>
                                </div>
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    marginTop: 4,
                                    gap: 6,
                                  }}
                                >
                                  <b
                                    className="tabular-nums"
                                    style={{ fontSize: '0.8rem', color: '#e11d48' }}
                                  >
                                    {formatVND(p.giaBan)}
                                  </b>
                                  <div style={{ display: 'flex', gap: 4 }}>
                                    <Link
                                      to={`/product/${p.maSanPham}`}
                                      onClick={() => setIsOpen(false)}
                                      style={{
                                        fontSize: '0.68rem',
                                        fontWeight: 600,
                                        padding: '3px 7px',
                                        borderRadius: 7,
                                        border: '1px solid #e5e7eb',
                                        color: '#374151',
                                        background: '#ffffff',
                                      }}
                                    >
                                      Xem
                                    </Link>
                                    <button
                                      type="button"
                                      onClick={() => addToCart?.(p.maSanPham, 1)}
                                      style={{
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        padding: '3px 8px',
                                        borderRadius: 7,
                                        background: '#e11d48',
                                        color: '#ffffff',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 3,
                                      }}
                                    >
                                      <ShoppingCart size={10} />
                                      Thêm
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Mẫu lời chúc thiệp có nút sao chép */}
                      {Array.isArray(m.wishes) && m.wishes.length > 0 && (
                        <div style={{ width: '92%', display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {m.wishes.map((wish, wIdx) => {
                            const key = `${m.id}_w_${wIdx}`;
                            const isCopied = copiedWishKey === key;
                            return (
                              <div
                                key={key}
                                style={{
                                  background: '#ffffff',
                                  border: '1px dashed #fda4af',
                                  borderRadius: 10,
                                  padding: '8px 10px',
                                  fontSize: '0.77rem',
                                  color: '#374151',
                                  display: 'flex',
                                  alignItems: 'flex-start',
                                  justifyContent: 'space-between',
                                  gap: 8,
                                }}
                              >
                                <span style={{ fontStyle: 'italic', lineHeight: 1.4 }}>
                                  “{wish}”
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyWish(key, wish)}
                                  title="Sao chép lời chúc"
                                  style={{
                                    flexShrink: 0,
                                    background: isCopied ? '#dcfce7' : '#fff1f2',
                                    color: isCopied ? '#15803d' : '#be123c',
                                    borderRadius: 6,
                                    padding: '4px 6px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 3,
                                    fontSize: '0.67rem',
                                    fontWeight: 700,
                                  }}
                                >
                                  {isCopied ? <Check size={11} /> : <Copy size={11} />}
                                  <span>{isCopied ? 'Xong' : 'Chép'}</span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Nút hành động phụ */}
                      {m.action && (
                        <button
                          type="button"
                          onClick={() => handleAiAction(m.action)}
                          style={{
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            color: '#be123c',
                            background: '#fff1f2',
                            border: '1px solid #fecdd3',
                            borderRadius: 999,
                            padding: '5px 11px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          <span>{m.action.label}</span>
                          <ArrowRight size={12} />
                        </button>
                      )}
                    </div>
                  );
                })}

                {aiThinking && (
                  <div
                    style={{
                      alignSelf: 'flex-start',
                      background: '#ffffff',
                      border: '1px solid #f1e6ea',
                      padding: '8px 12px',
                      borderRadius: '14px 14px 14px 4px',
                      fontSize: '0.79rem',
                      color: '#6b7280',
                      fontStyle: 'italic',
                    }}
                  >
                    AI đang phân tích kho hoa...
                  </div>
                )}
              </>
            ) : (
              messages.map((m) => {
                const isCustomer = m.sender === 'customer';
                return (
                  <div
                    key={m.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: isCustomer ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <div
                      style={{
                        background: isCustomer
                          ? 'linear-gradient(135deg, #f43f5e, #e11d48)'
                          : '#ffffff',
                        color: isCustomer ? '#ffffff' : '#1f2937',
                        border: isCustomer ? 'none' : '1px solid #f1e6ea',
                        padding: '8px 12px',
                        borderRadius: isCustomer
                          ? '14px 14px 4px 14px'
                          : '14px 14px 14px 4px',
                        fontSize: '0.84rem',
                        maxWidth: '85%',
                        lineHeight: 1.48,
                        boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                      }}
                    >
                      {m.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick chips / dynamic follow-ups */}
          <div
            style={{
              padding: '7px 10px',
              background: '#ffffff',
              borderTop: '1px solid #f3f4f6',
              display: 'flex',
              gap: 6,
              overflowX: 'auto',
              scrollbarWidth: 'none',
            }}
          >
            {activeQuickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending || aiThinking}
                onClick={() => handleSubmit(q)}
                style={{
                  whiteSpace: 'nowrap',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  padding: '4px 9px',
                  borderRadius: 999,
                  background: '#fff1f2',
                  color: '#be123c',
                  border: '1px solid #fecdd3',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  flexShrink: 0,
                }}
              >
                <Sparkles size={11} />
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSendForm}
            style={{
              padding: '9px 10px',
              borderTop: '1px solid #f3f4f6',
              display: 'flex',
              gap: 8,
              background: '#ffffff',
            }}
          >
            <input
              id="customer-chat-input"
              name="message"
              type="text"
              className="form-control"
              placeholder={
                mode === 'ai'
                  ? 'Hỏi AI: vd "sn mẹ dưới 600k", "ship 5km"...'
                  : 'Nhập tin nhắn gửi tư vấn viên...'
              }
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              style={{ height: 38, fontSize: '0.84rem' }}
            />
            <button
              type="submit"
              disabled={(mode === 'ai' ? aiThinking : sending) || !inputText.trim()}
              className="btn btn-primary btn-sm"
              style={{ height: 38, padding: '0 14px' }}
              aria-label="Gửi tin nhắn"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}

      {/* Nút mở ChatBox AI / Admin */}
      <button
        type="button"
        onClick={handleToggleChat}
        aria-label="Mở Trợ lý AI và nhắn Admin"
        title="Trợ lý AI & Nhắn Admin"
        className="thx-floating-chat-btn"
      >
        <Sparkles size={17} color="#e11d48" />
        <span className="thx-floating-chat-label">AI / Tư vấn</span>
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: -5,
              right: -5,
              background: '#e11d48',
              color: '#ffffff',
              fontSize: '0.68rem',
              fontWeight: 800,
              minWidth: 19,
              height: 19,
              borderRadius: 999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 5px',
              border: '1.5px solid #ffffff',
            }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {/* Nút gọi nhanh Hotline */}
      <a
        href={dialHref}
        aria-label={`Gọi ngay Hotline ${displayPhone}`}
        title={`Gọi ngay Hotline ${displayPhone}`}
        className="thx-hotline-btn"
      >
        <span className="thx-hotline-icon">
          <PhoneCall size={17} />
        </span>
        <div className="thx-hotline-text" style={{ lineHeight: 1.2 }}>
          <div
            style={{
              fontSize: '0.64rem',
              fontWeight: 700,
              opacity: 0.92,
              letterSpacing: '0.05em',
            }}
          >
            HOTLINE TƯ VẤN
          </div>
          <div className="tabular-nums" style={{ fontSize: '0.92rem', fontWeight: 800 }}>
            {displayPhone}
          </div>
        </div>
      </a>
    </>
  );
}
