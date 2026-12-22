import { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, MessageSquare, Search, Send, UserCheck } from 'lucide-react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  FUNNEL_STAGES,
  type Lead,
  type LeadMessage,
  type SdrApiResponse,
  type Seller,
  type StoreSettings,
  type Vehicle,
} from '../types/crm';
import { formatCurrency, formatTimestampTime, getTodayIso } from '../lib/format';

interface InboxViewProps {
  uid: string;
  leads: Lead[];
  selectedLeadId: string | null;
  onSelectLead: (leadId: string) => void;
  vehicles: Vehicle[];
  sellers: Seller[];
  settings: StoreSettings;
  aiFaq?: string;
  brandColor?: string;
  onSendMessage: (leadId: string, sender: 'customer' | 'ai' | 'seller', text: string, authorName: string) => Promise<void>;
  onApplySdrResult: (lead: Lead, result: SdrApiResponse) => Promise<void>;
  onToggleAi: (lead: Lead, active: boolean) => Promise<void>;
  onOpenLeadDrawer: (lead: Lead) => void;
}

export function InboxView({
  uid,
  leads,
  selectedLeadId,
  onSelectLead,
  vehicles,
  sellers,
  settings,
  aiFaq,
  brandColor = '#1D4ED8',
  onSendMessage,
  onApplySdrResult,
  onToggleAi,
  onOpenLeadDrawer,
}: InboxViewProps) {
  const [filter, setFilter] = useState<'all' | 'ai' | 'human'>('all');
  const [search, setSearch] = useState('');
  const [messages, setMessages] = useState<LeadMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [composeMode, setComposeMode] = useState<'customer' | 'seller'>('customer');
  const [runningAi, setRunningAi] = useState(false);
  const [sending, setSending] = useState(false);
  const [aiError, setAiError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (filter === 'ai' && !l.aiActive) return false;
      if (filter === 'human' && l.aiActive) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        (l.vehicleModel || '').toLowerCase().includes(q)
      );
    });
  }, [leads, filter, search]);

  const activeLead = useMemo(() => {
    if (selectedLeadId) {
      const found = leads.find((l) => l.id === selectedLeadId);
      if (found) return found;
    }
    return filteredLeads[0] || leads[0] || null;
  }, [leads, filteredLeads, selectedLeadId]);

  // Listen to messages subcollection of active lead (bounded with limit)
  useEffect(() => {
    if (!uid || !activeLead) {
      setMessages([]);
      return;
    }
    const leadId = activeLead.id;
    const path = `leads/${leadId}/messages`;
    const q = query(
      collection(db, 'leads', leadId, 'messages'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'asc'),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LeadMessage, 'id'>),
        }));
        setMessages(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [uid, activeLead?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, runningAi]);

  const triggerSdrReply = async (lead: Lead, conversationMessages: Array<{ sender: 'customer' | 'ai' | 'seller'; text: string }>) => {
    setRunningAi(true);
    setAiError('');
    try {
      const resp = await fetch('/api/ai/sdr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store: {
            dealershipName: settings.dealershipName,
            address: settings.address || '',
            businessHours: settings.businessHours || '',
            aiName: settings.aiName,
            aiTone: settings.aiTone,
            aiRules: settings.aiRules || '',
            aiFaq: aiFaq || '',
            qualificationQuestions: settings.qualificationQuestions || '',
          },
          lead: {
            name: lead.name,
            phone: lead.phone,
            stage: lead.stage,
            interestType: lead.interestType,
            vehicleModel: lead.vehicleModel || '',
            budget: lead.budget || 0,
            paymentMethod: lead.paymentMethod || '',
            tradeIn: lead.tradeIn || '',
          },
          messages: conversationMessages.slice(-20),
          inventory: vehicles.slice(0, 50).map((v) => ({
            id: v.id,
            title: v.title,
            brand: v.brand,
            model: v.model,
            year: v.year,
            condition: v.condition,
            mileage: v.mileage,
            price: v.price,
            color: v.color || '',
            transmission: v.transmission || '',
            status: v.status,
          })),
          sellers: sellers
            .filter((s) => s.active)
            .slice(0, 20)
            .map((s) => ({
              id: s.id,
              name: s.name,
              specialty: s.specialty,
              workHours: s.workHours || '',
            })),
          todayIso: getTodayIso(),
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        setAiError(data?.error || 'Não foi possível acionar o SDR de IA.');
        return;
      }

      const result = data as SdrApiResponse;
      await onApplySdrResult(lead, result);
    } catch {
      setAiError('Erro de conexão com o servidor do SDR de IA.');
    } finally {
      setRunningAi(false);
    }
  };

  const handleSend = async () => {
    if (!activeLead || !draft.trim()) return;
    const text = draft.trim();
    setDraft('');
    setSending(true);
    setAiError('');
    try {
      const author =
        composeMode === 'customer'
          ? activeLead.name
          : activeLead.sellerName || 'Vendedor';
      await onSendMessage(activeLead.id, composeMode, text, author);

      if (composeMode === 'seller' && activeLead.aiActive) {
        // Sending as salesperson automatically pauses AI to avoid talking over the human
        await onToggleAi(activeLead, false);
      }

      if (composeMode === 'customer' && activeLead.aiActive) {
        const nextHistory = [
          ...messages.map((m) => ({ sender: m.sender, text: m.text })),
          { sender: 'customer' as const, text },
        ];
        await triggerSdrReply(activeLead, nextHistory);
      }
    } finally {
      setSending(false);
    }
  };

  const stageLabel = activeLead
    ? FUNNEL_STAGES.find((s) => s.id === activeLead.stage)?.label || activeLead.stage
    : '';

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
      {/* Conversations list */}
      <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
        <div className="p-3.5 border-b border-slate-200 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar conversa"
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
            {([
              ['all', 'Todas'],
              ['ai', 'IA ativa'],
              ['human', 'Humano'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilter(val)}
                className={`flex-1 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filter === val ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[560px]">
          {filteredLeads.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Nenhuma conversa encontrada.
            </div>
          ) : (
            filteredLeads.map((lead) => {
              const isSelected = activeLead?.id === lead.id;
              return (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => onSelectLead(lead.id)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900 truncate">{lead.name}</span>
                    <span
                      className={`text-[11px] font-medium shrink-0 ${
                        lead.aiActive ? 'text-blue-700' : 'text-slate-500'
                      }`}
                    >
                      {lead.aiActive ? 'IA' : 'Vendedor'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {lead.lastMessagePreview || lead.vehicleModel || 'Sem mensagens ainda'}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Center chat pane */}
      <div className="lg:col-span-6 flex flex-col bg-slate-50/50">
        {!activeLead ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <MessageSquare className="w-8 h-8 text-slate-300 mb-3" />
            <p className="text-sm font-medium text-slate-700">Selecione um lead para conversar</p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              Aqui você testa o robô SDR de IA como cliente ou assume o atendimento como vendedor.
            </p>
          </div>
        ) : (
          <>
            {/* Chat header */}
            <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 truncate">{activeLead.name}</h3>
                <p className="text-xs text-slate-500 font-mono tabular-nums truncate">
                  {activeLead.phone} · {stageLabel}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void onToggleAi(activeLead, !activeLead.aiActive)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeLead.aiActive
                      ? 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {activeLead.aiActive ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      Assumir conversa
                    </>
                  ) : (
                    <>
                      <Bot className="w-3.5 h-3.5" />
                      Ativar SDR IA
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Messages list */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3 max-h-[420px]">
              {messages.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-xs text-slate-500">
                    Envie uma mensagem simulando o cliente abaixo para ver o SDR IA responder com base no seu estoque.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isCustomer = msg.sender === 'customer';
                  const isAi = msg.sender === 'ai';
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isCustomer ? 'justify-start' : 'justify-end'}`}
                    >
                      <div
                        style={
                          isAi
                            ? { backgroundColor: brandColor, borderColor: brandColor }
                            : undefined
                        }
                        className={`max-w-[82%] rounded-xl px-4 py-2.5 text-sm leading-relaxed border ${
                          isCustomer
                            ? 'bg-white border-slate-200 text-slate-900'
                            : isAi
                            ? 'text-white'
                            : 'bg-slate-900 border-slate-900 text-white'
                        }`}
                      >
                        <div
                          className={`text-[11px] font-medium mb-1 ${
                            isCustomer ? 'text-slate-500' : 'text-white/75'
                          }`}
                        >
                          {isCustomer
                            ? activeLead.name
                            : isAi
                            ? `${settings.aiName} (SDR IA)`
                            : msg.authorName || 'Vendedor'}
                          {msg.createdAt ? ` · ${formatTimestampTime(msg.createdAt)}` : ''}
                        </div>
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      </div>
                    </div>
                  );
                })
              )}

              {runningAi && (
                <div className="flex justify-end">
                  <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-xl px-4 py-2 text-xs font-medium">
                    {settings.aiName} (SDR IA) está consultando o estoque e respondendo...
                  </div>
                </div>
              )}

              {aiError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {aiError}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <div className="bg-white border-t border-slate-200 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setComposeMode('customer')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      composeMode === 'customer'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Simular cliente
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposeMode('seller')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      composeMode === 'seller'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Enviar como vendedor
                  </button>
                </div>

                {messages.length > 0 && (
                  <button
                    type="button"
                    disabled={runningAi}
                    onClick={() =>
                      void triggerSdrReply(
                        activeLead,
                        messages.map((m) => ({ sender: m.sender, text: m.text }))
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    Acionar SDR IA agora
                  </button>
                )}
              </div>

              <div className="flex items-end gap-2">
                <textarea
                  rows={2}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSend();
                    }
                  }}
                  placeholder={
                    composeMode === 'customer'
                      ? 'Ex.: Olá, quero um SUV seminovo até R$ 130 mil e tenho um Onix na troca...'
                      : 'Escreva uma mensagem como vendedor (pausa a IA automaticamente)...'
                  }
                  className="flex-1 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
                <button
                  type="button"
                  disabled={!draft.trim() || sending || runningAi}
                  onClick={() => void handleSend()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Enviar
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Right context panel */}
      <aside className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-slate-200 p-5 space-y-5 bg-white">
        {!activeLead ? (
          <p className="text-xs text-slate-500">Sem lead selecionado.</p>
        ) : (
          <>
            <div>
              <h4 className="text-xs font-semibold text-slate-900 mb-3">Qualificação automática</h4>
              <dl className="space-y-2.5 text-xs">
                <div>
                  <dt className="text-slate-500">Etapa no funil</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">{stageLabel}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Tipo de interesse</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {activeLead.interestType === 'novo'
                      ? 'Novo (0 km)'
                      : activeLead.interestType === 'seminovo'
                      ? 'Seminovo'
                      : 'Indefinido'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Veículo</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {activeLead.vehicleModel || 'A definir'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Orçamento</dt>
                  <dd className="font-mono font-medium text-slate-900 mt-0.5 tabular-nums">
                    {formatCurrency(activeLead.budget)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Forma de pagamento</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {activeLead.paymentMethod || 'Não informado'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Carro na troca</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {activeLead.tradeIn || 'Não informado'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Vendedor atribuído</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {activeLead.sellerName || 'Na fila de distribuição'}
                  </dd>
                </div>
              </dl>
            </div>

            {activeLead.aiSummary && (
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-900 mb-1.5">Resumo do robô</p>
                <p className="text-xs text-slate-600 leading-relaxed">{activeLead.aiSummary}</p>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onOpenLeadDrawer(activeLead)}
                className="w-full px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Editar ficha e agendar visita
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
