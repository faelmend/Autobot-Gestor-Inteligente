import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bot,
  Building2,
  Check,
  Copy,
  LogOut,
  Palette,
  Phone,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  BRAND_COLOR_PRESETS,
  CONNECTION_LABELS,
  DEPARTMENT_LABELS,
  FIELD_LIMITS,
  PROVIDER_LABELS,
  type AdminTab,
  type AiTone,
  type ChannelDepartment,
  type ConnectionState,
  type Dealership,
  type Lead,
  type MemberRole,
  type Seller,
  type SellerSpecialty,
  type Vehicle,
  type WhatsAppChannel,
  type WhatsAppProvider,
} from '../types/crm';
import { getTodayIso, sanitizeImageUrl } from '../lib/format';
import { BrandMark } from './BrandMark';

interface AdminPortalViewProps {
  userEmail: string;
  dealerships: Dealership[];
  sellers: Seller[];
  vehicles: Vehicle[];
  leads: Lead[];
  channels: WhatsAppChannel[];
  onSignOut: () => Promise<void>;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
  onEnterDealershipCrm: (dealershipId: string) => void;
  onCreateDealership: (data: {
    name: string;
    brandColor: string;
    logoUrl: string;
    address: string;
    businessHours: string;
    phone: string;
  }) => Promise<void>;
  onUpdateDealership: (id: string, patch: Partial<Dealership>) => Promise<void>;
  onDeleteDealership: (id: string) => Promise<void>;
  onAddSeller: (data: {
    dealershipId: string;
    name: string;
    email: string;
    memberRole: MemberRole;
    phone: string;
    specialty: SellerSpecialty;
    workHours: string;
  }) => Promise<void>;
  onToggleSeller: (sellerId: string, active: boolean) => Promise<void>;
  onDeleteSeller: (sellerId: string) => Promise<void>;
  onAddChannel: (data: {
    dealershipId: string;
    label: string;
    phoneNumber: string;
    provider: WhatsAppProvider;
    department: ChannelDepartment;
    connectionState: ConnectionState;
    aiEnabled: boolean;
    notes: string;
  }) => Promise<void>;
  onUpdateChannelState: (channelId: string, connectionState: ConnectionState) => Promise<void>;
  onToggleChannelAi: (channelId: string, aiEnabled: boolean) => Promise<void>;
  onDeleteChannel: (channelId: string) => Promise<void>;
}

interface WebhookStatus {
  webhookPath: string;
  metaConfigured: boolean;
  verifyTokenSet: boolean;
  appSecretSet: boolean;
  zapiConfigured: boolean;
  geminiReady: boolean;
}

const ADMIN_TABS: { id: AdminTab; label: string; icon: typeof Building2 }[] = [
  { id: 'dealerships', label: 'Concessionárias', icon: Building2 },
  { id: 'team', label: 'Gerentes e vendedores', icon: Users },
  { id: 'whatsapp', label: 'Telefones e APIs', icon: Phone },
  { id: 'ai_training', label: 'Treinamento da IA', icon: Bot },
  { id: 'whitelabel', label: 'White-label', icon: Palette },
];

export function AdminPortalView({
  userEmail,
  dealerships,
  sellers,
  vehicles,
  leads,
  channels,
  onSignOut,
  onSeedDemo,
  seeding,
  onEnterDealershipCrm,
  onCreateDealership,
  onUpdateDealership,
  onDeleteDealership,
  onAddSeller,
  onToggleSeller,
  onDeleteSeller,
  onAddChannel,
  onUpdateChannelState,
  onToggleChannelAi,
  onDeleteChannel,
}: AdminPortalViewProps) {
  const [tab, setTab] = useState<AdminTab>('dealerships');
  const [selectedDealerId, setSelectedDealerId] = useState<string>('');
  const [showNewDealerModal, setShowNewDealerModal] = useState(false);

  // New dealership modal
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(BRAND_COLOR_PRESETS[0].hex);
  const [newLogo, setNewLogo] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newHours, setNewHours] = useState('Seg–Sex 8h30–19h · Sáb 9h–16h');
  const [savingNew, setSavingNew] = useState(false);

  // Team form
  const [teamFilterDealer, setTeamFilterDealer] = useState('all');
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<MemberRole>('vendedor');
  const [memberPhone, setMemberPhone] = useState('');
  const [memberSpecialty, setMemberSpecialty] = useState<SellerSpecialty>('ambos');
  const [memberHours, setMemberHours] = useState('Seg–Sex 9h–18h');

  // WhatsApp & APIs form
  const [webhookStatus, setWebhookStatus] = useState<WebhookStatus | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [chLabel, setChLabel] = useState('');
  const [chPhone, setChPhone] = useState('');
  const [chProvider, setChProvider] = useState<WhatsAppProvider>('meta');
  const [chDept, setChDept] = useState<ChannelDepartment>('geral');
  const [chState, setChState] = useState<ConnectionState>('nao_configurado');
  const [chNotes, setChNotes] = useState('');

  // AI training form
  const [aiName, setAiName] = useState('Lia');
  const [aiTone, setAiTone] = useState<AiTone>('consultivo');
  const [aiQuestions, setAiQuestions] = useState('');
  const [aiFaq, setAiFaq] = useState('');
  const [aiRules, setAiRules] = useState('');
  const [savingAi, setSavingAi] = useState(false);
  const [aiSaved, setAiSaved] = useState(false);

  // Mini AI training simulator
  const [testInput, setTestInput] = useState('');
  const [testMessages, setTestMessages] = useState<Array<{ sender: 'customer' | 'ai'; text: string }>>([]);
  const [testingAi, setTestingAi] = useState(false);
  const [testError, setTestError] = useState('');

  // White-label form
  const [wlName, setWlName] = useState('');
  const [wlColor, setWlColor] = useState(BRAND_COLOR_PRESETS[0].hex);
  const [wlLogo, setWlLogo] = useState('');
  const [wlAddress, setWlAddress] = useState('');
  const [wlHours, setWlHours] = useState('');
  const [wlPhone, setWlPhone] = useState('');
  const [savingWl, setSavingWl] = useState(false);
  const [wlSaved, setWlSaved] = useState(false);

  useEffect(() => {
    if (!selectedDealerId && dealerships.length > 0) {
      setSelectedDealerId(dealerships[0].id);
    } else if (selectedDealerId && !dealerships.some((d) => d.id === selectedDealerId)) {
      setSelectedDealerId(dealerships[0]?.id || '');
    }
  }, [dealerships, selectedDealerId]);

  const activeDealer = useMemo(
    () => dealerships.find((d) => d.id === selectedDealerId) || dealerships[0] || null,
    [dealerships, selectedDealerId]
  );

  useEffect(() => {
    if (!activeDealer) return;
    setAiName(activeDealer.aiName || 'Lia');
    setAiTone(activeDealer.aiTone || 'consultivo');
    setAiQuestions(activeDealer.qualificationQuestions || '');
    setAiFaq(activeDealer.aiFaq || '');
    setAiRules(activeDealer.aiRules || '');

    setWlName(activeDealer.name);
    setWlColor(activeDealer.brandColor || '#1D4ED8');
    setWlLogo(activeDealer.logoUrl || '');
    setWlAddress(activeDealer.address || '');
    setWlHours(activeDealer.businessHours || '');
    setWlPhone(activeDealer.phone || '');

    setTestMessages([]);
    setTestError('');
  }, [activeDealer?.id]);

  useEffect(() => {
    let mounted = true;
    fetch('/api/whatsapp/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (mounted && d) setWebhookStatus(d as WebhookStatus);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const webhookUrl = `${window.location.origin}/api/webhooks/whatsapp`;

  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopiedWebhook(true);
      setTimeout(() => setCopiedWebhook(false), 1800);
    } catch {
      // ignore clipboard refusal
    }
  };

  const handleCreateDealerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSavingNew(true);
    try {
      await onCreateDealership({
        name: newName.trim().slice(0, 120),
        brandColor: newColor,
        logoUrl: sanitizeImageUrl(newLogo) || '',
        phone: newPhone.trim().slice(0, 30),
        address: newAddress.trim().slice(0, 240),
        businessHours: newHours.trim().slice(0, 160),
      });
      setNewName('');
      setNewLogo('');
      setNewPhone('');
      setNewAddress('');
      setShowNewDealerModal(false);
    } finally {
      setSavingNew(false);
    }
  };

  const handleSaveAiTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDealer) return;
    setSavingAi(true);
    try {
      await onUpdateDealership(activeDealer.id, {
        aiName: aiName.trim().slice(0, 60) || 'Lia',
        aiTone,
        qualificationQuestions: aiQuestions.trim().slice(0, FIELD_LIMITS.qualificationQuestions),
        aiFaq: aiFaq.trim().slice(0, FIELD_LIMITS.aiFaq),
        aiRules: aiRules.trim().slice(0, FIELD_LIMITS.aiRules),
      });
      setAiSaved(true);
      setTimeout(() => setAiSaved(false), 2000);
    } finally {
      setSavingAi(false);
    }
  };

  const handleTestAi = async () => {
    if (!activeDealer || !testInput.trim()) return;
    const msg = testInput.trim();
    setTestInput('');
    const nextHistory = [...testMessages, { sender: 'customer' as const, text: msg }];
    setTestMessages(nextHistory);
    setTestingAi(true);
    setTestError('');

    const dealerVehicles = vehicles.filter((v) => v.dealershipId === activeDealer.id);
    const dealerSellers = sellers.filter((s) => s.dealershipId === activeDealer.id && s.active);

    try {
      const resp = await fetch('/api/ai/sdr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store: {
            dealershipName: activeDealer.name,
            address: activeDealer.address || '',
            businessHours: activeDealer.businessHours || '',
            aiName: aiName || 'Lia',
            aiTone,
            aiRules,
            aiFaq,
            qualificationQuestions: aiQuestions,
          },
          lead: {
            name: 'Cliente Teste',
            phone: '(11) 99999-0000',
            stage: 'atendimento_ia',
            interestType: 'indefinido',
            vehicleModel: '',
            budget: 0,
            paymentMethod: '',
            tradeIn: '',
          },
          messages: nextHistory,
          inventory: (dealerVehicles.length > 0 ? dealerVehicles : vehicles).slice(0, 30).map((v) => ({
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
          sellers: dealerSellers.map((s) => ({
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
        setTestError(data?.error || 'Não foi possível testar o robô agora.');
        return;
      }
      setTestMessages((prev) => [...prev, { sender: 'ai', text: String(data.reply || '') }]);
    } catch {
      setTestError('Erro de conexão ao testar a IA.');
    } finally {
      setTestingAi(false);
    }
  };

  const handleSaveWhiteLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDealer) return;
    setSavingWl(true);
    try {
      await onUpdateDealership(activeDealer.id, {
        name: wlName.trim().slice(0, 120) || activeDealer.name,
        brandColor: wlColor,
        logoUrl: sanitizeImageUrl(wlLogo) || '',
        address: wlAddress.trim().slice(0, 240),
        businessHours: wlHours.trim().slice(0, 160),
        phone: wlPhone.trim().slice(0, 30),
      });
      setWlSaved(true);
      setTimeout(() => setWlSaved(false), 2000);
    } finally {
      setSavingWl(false);
    }
  };

  const visibleSellers = useMemo(() => {
    if (teamFilterDealer === 'all') return sellers;
    return sellers.filter((s) => s.dealershipId === teamFilterDealer);
  }, [sellers, teamFilterDealer]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top master bar (3-zone contract) */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6 sticky top-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandMark name="Portal de Gestão" brandColor="#0F172A" size="sm" />
          <span className="font-display text-base font-bold text-slate-900 whitespace-nowrap shrink-0">
            Portal de Gestão
          </span>
        </div>

        <nav className="hidden lg:flex items-center gap-5 text-sm font-medium">
          {ADMIN_TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-slate-900 border-b-2 border-slate-900'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowNewDealerModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Nova concessionária</span>
            <span className="sm:hidden">Nova loja</span>
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            title={`Sair (${userEmail})`}
            aria-label="Sair da conta"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg border border-slate-200 bg-white cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile / Tablet horizontal tab strip */}
      <div className="lg:hidden bg-white border-b border-slate-200 overflow-x-auto kanban-scroll">
        <div className="flex items-center gap-1 px-4 py-2 min-w-max">
          {ADMIN_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main container */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Global KPI strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Concessionárias</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {dealerships.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {dealerships.filter((d) => d.active).length} ativas
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Gerentes e vendedores</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {sellers.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {sellers.filter((s) => s.active).length} ativos na fila
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Números WhatsApp</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {channels.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {channels.filter((c) => c.aiEnabled).length} com SDR IA
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Leads totais</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {leads.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {vehicles.length} veículos em estoque
            </p>
          </div>
        </div>

        {/* Empty state CTA */}
        {dealerships.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Bem-vindo ao seu Portal de Gestão, Rafael
              </h2>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                Cadastre sua primeira concessionária ou carregue 2 concessionárias de exemplo (com identidade visual, vendedores, estoque, leads e IA treinada) para navegar pelo fluxo completo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onSeedDemo()}
              disabled={seeding}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {seeding ? 'Carregando...' : 'Carregar lojas de exemplo'}
            </button>
          </div>
        )}

        {/* TAB 1: CONCESSIONÁRIAS */}
        {tab === 'dealerships' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {dealerships.map((d) => {
              const dSellers = sellers.filter((s) => s.dealershipId === d.id).length;
              const dVehicles = vehicles.filter((v) => v.dealershipId === d.id).length;
              const dLeads = leads.filter((l) => l.dealershipId === d.id).length;
              const dChannels = channels.filter((c) => c.dealershipId === d.id).length;

              return (
                <article
                  key={d.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <BrandMark name={d.name} brandColor={d.brandColor} logoUrl={d.logoUrl} size="lg" />
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold text-slate-900 truncate">
                            {d.name}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {d.active ? 'Ativa' : 'Pausada'} · IA {d.aiName}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void onDeleteDealership(d.id)}
                        title="Excluir concessionária"
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="mt-4 text-xs text-slate-500 line-clamp-2">
                      {d.address || 'Endereço não cadastrado'}
                    </p>

                    <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-4 gap-2 text-center">
                      <div>
                        <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">{dLeads}</div>
                        <div className="text-[11px] text-slate-500">Leads</div>
                      </div>
                      <div>
                        <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">{dVehicles}</div>
                        <div className="text-[11px] text-slate-500">Carros</div>
                      </div>
                      <div>
                        <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">{dSellers}</div>
                        <div className="text-[11px] text-slate-500">Equipe</div>
                      </div>
                      <div>
                        <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">{dChannels}</div>
                        <div className="text-[11px] text-slate-500">WhatsApp</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onEnterDealershipCrm(d.id)}
                      style={{ backgroundColor: d.brandColor || '#1D4ED8' }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-95 whitespace-nowrap cursor-pointer"
                    >
                      Acessar CRM
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDealerId(d.id);
                        setTab('whitelabel');
                      }}
                      className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 whitespace-nowrap cursor-pointer"
                    >
                      Marca
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDealerId(d.id);
                        setTab('ai_training');
                      }}
                      className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 whitespace-nowrap cursor-pointer"
                    >
                      Treinar IA
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* TAB 2: GERENTES E VENDEDORES */}
        {tab === 'team' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Equipe cadastrada</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Gerentes e vendedores já recebem o CRM configurado e a IA treinada
                  </p>
                </div>
                <select
                  value={teamFilterDealer}
                  onChange={(e) => setTeamFilterDealer(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
                >
                  <option value="all">Todas as lojas</option>
                  {dealerships.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {visibleSellers.length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-500">
                  Nenhum membro cadastrado para este filtro.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {visibleSellers.map((s) => {
                    const dealer = dealerships.find((d) => d.id === s.dealershipId);
                    return (
                      <div key={s.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900">{s.name}</div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {s.memberRole === 'gerente' ? 'Gerente' : 'Vendedor'} · {dealer?.name || 'Sem loja vinculada'} ·{' '}
                            {s.specialty === 'novo'
                              ? 'Novos'
                              : s.specialty === 'seminovo'
                              ? 'Seminovos'
                              : 'Novos e Seminovos'}
                          </div>
                          <div className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                            {s.email || 'Sem e-mail'} · {s.phone || 'Sem WhatsApp'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void onToggleSeller(s.id, !s.active)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                              s.active
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            {s.active ? 'Ativo na fila' : 'Pausado'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteSeller(s.id)}
                            title="Remover usuário"
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!memberName.trim()) return;
                await onAddSeller({
                  dealershipId: selectedDealerId || dealerships[0]?.id || '',
                  name: memberName.trim().slice(0, 100),
                  email: memberEmail.trim().slice(0, 200),
                  memberRole,
                  phone: memberPhone.trim().slice(0, 30),
                  specialty: memberSpecialty,
                  workHours: memberHours.trim().slice(0, 100),
                });
                setMemberName('');
                setMemberEmail('');
                setMemberPhone('');
              }}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h3 className="text-sm font-semibold text-slate-900">Cadastrar gerente ou vendedor</h3>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Concessionária</label>
                <select
                  value={selectedDealerId}
                  onChange={(e) => setSelectedDealerId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {dealerships.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nome *</label>
                  <input
                    required
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="Ex.: Ana Paula"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Perfil</label>
                  <select
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value as MemberRole)}
                    className="w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="vendedor">Vendedor</option>
                    <option value="gerente">Gerente</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">E-mail de acesso (Google)</label>
                <input
                  type="email"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="vendedor@concessionaria.com.br"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">WhatsApp</label>
                  <input
                    value={memberPhone}
                    onChange={(e) => setMemberPhone(e.target.value)}
                    placeholder="(11) 99999-0000"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Foco</label>
                  <select
                    value={memberSpecialty}
                    onChange={(e) => setMemberSpecialty(e.target.value as SellerSpecialty)}
                    className="w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="ambos">Novos e Seminovos</option>
                    <option value="novo">Somente Novos</option>
                    <option value="seminovo">Somente Seminovos</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Horário</label>
                <input
                  value={memberHours}
                  onChange={(e) => setMemberHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={dealerships.length === 0}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Cadastrar na equipe
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: TELEFONES E APIS */}
        {tab === 'whatsapp' && (
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Endereço de integração (Webhook central)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure depois, quando for ativar os números reais na Meta Cloud API, Z-API ou Evolution API. As chaves privadas ficam guardadas apenas no servidor.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <code className="flex-1 px-3 py-2.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-800 overflow-x-auto">
                  {webhookUrl}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopyWebhook()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedWebhook ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedWebhook ? 'Copiado' : 'Copiar URL'}
                </button>
              </div>
              {webhookStatus && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">Meta Cloud API</div>
                    <div className="font-medium text-slate-900 mt-0.5">
                      {webhookStatus.metaConfigured ? 'Ativo no servidor' : 'Aguardando configuração'}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">Z-API (QR Code)</div>
                    <div className="font-medium text-slate-900 mt-0.5">
                      {webhookStatus.zapiConfigured ? 'Ativo no servidor' : 'Aguardando configuração'}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">Token de webhook</div>
                    <div className="font-medium text-slate-900 mt-0.5">
                      {webhookStatus.verifyTokenSet ? 'Configurado' : 'Pendente'}
                    </div>
                  </div>
                </div>
              )}
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h3 className="text-sm font-semibold text-slate-900">Números de WhatsApp cadastrados</h3>
                </div>
                {channels.length === 0 ? (
                  <p className="p-8 text-center text-xs text-slate-500">
                    Nenhum número cadastrado ainda.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {channels.map((ch) => {
                      const dealer = dealerships.find((d) => d.id === ch.dealershipId);
                      return (
                        <div key={ch.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900">{ch.label}</div>
                            <div className="font-mono text-xs text-slate-600 mt-0.5 tabular-nums">
                              {ch.phoneNumber}
                            </div>
                            <div className="text-xs text-slate-500 mt-1">
                              {dealer?.name || 'Geral'} · {PROVIDER_LABELS[ch.provider]} · {DEPARTMENT_LABELS[ch.department]}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <select
                              value={ch.connectionState || 'nao_configurado'}
                              onChange={(e) =>
                                void onUpdateChannelState(ch.id, e.target.value as ConnectionState)
                              }
                              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
                            >
                              {Object.entries(CONNECTION_LABELS).map(([k, v]) => (
                                <option key={k} value={k}>
                                  {v}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => void onToggleChannelAi(ch.id, !ch.aiEnabled)}
                              className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                                ch.aiEnabled
                                  ? 'border-blue-200 bg-blue-50 text-blue-800'
                                  : 'border-slate-200 bg-white text-slate-600'
                              }`}
                            >
                              {ch.aiEnabled ? 'IA ativa' : 'IA pausada'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteChannel(ch.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!chLabel.trim() || !chPhone.trim()) return;
                  await onAddChannel({
                    dealershipId: selectedDealerId || dealerships[0]?.id || '',
                    label: chLabel.trim().slice(0, 80),
                    phoneNumber: chPhone.trim().slice(0, 30),
                    provider: chProvider,
                    department: chDept,
                    connectionState: chState,
                    aiEnabled: true,
                    notes: chNotes.trim().slice(0, 300),
                  });
                  setChLabel('');
                  setChPhone('');
                  setChNotes('');
                }}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <h3 className="text-sm font-semibold text-slate-900">Cadastrar telefone e API</h3>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Concessionária</label>
                  <select
                    value={selectedDealerId}
                    onChange={(e) => setSelectedDealerId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {dealerships.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nome do canal *</label>
                  <input
                    required
                    value={chLabel}
                    onChange={(e) => setChLabel(e.target.value)}
                    placeholder="Ex.: Central WhatsApp Novos"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Telefone WhatsApp *</label>
                  <input
                    required
                    value={chPhone}
                    onChange={(e) => setChPhone(e.target.value)}
                    placeholder="+55 11 99999-0000"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">API / Provedor</label>
                    <select
                      value={chProvider}
                      onChange={(e) => setChProvider(e.target.value as WhatsAppProvider)}
                      className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                    >
                      {Object.entries(PROVIDER_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Setor</label>
                    <select
                      value={chDept}
                      onChange={(e) => setChDept(e.target.value as ChannelDepartment)}
                      className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                    >
                      {Object.entries(DEPARTMENT_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Etapa da ativação</label>
                  <select
                    value={chState}
                    onChange={(e) => setChState(e.target.value as ConnectionState)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    {Object.entries(CONNECTION_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Observações</label>
                  <input
                    value={chNotes}
                    onChange={(e) => setChNotes(e.target.value)}
                    placeholder="Origem dos anúncios ou uso do número"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  disabled={dealerships.length === 0}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Salvar número
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 4: TREINAMENTO CENTRAL DA IA */}
        {tab === 'ai_training' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Treinamento da IA SDR por loja</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Defina como o robô atende antes de liberar o painel para os gerentes e vendedores.
                </p>
              </div>
              <select
                value={selectedDealerId}
                onChange={(e) => setSelectedDealerId(e.target.value)}
                className="px-3 py-2 text-sm font-medium bg-white border border-slate-200 rounded-lg text-slate-900"
              >
                {dealerships.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            {!activeDealer ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                Cadastre uma concessionária primeiro para treinar o robô de atendimento.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={(e) => void handleSaveAiTraining(e)}
                  className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Nome do robô SDR</label>
                      <input
                        required
                        value={aiName}
                        onChange={(e) => setAiName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Tom de voz</label>
                      <select
                        value={aiTone}
                        onChange={(e) => setAiTone(e.target.value as AiTone)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="consultivo">Consultivo (recomendado)</option>
                        <option value="cordial">Cordial e acolhedor</option>
                        <option value="direto">Direto e rápido</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Perguntas de qualificação
                    </label>
                    <textarea
                      rows={4}
                      value={aiQuestions}
                      onChange={(e) => setAiQuestions(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Perguntas frequentes e objeções treinadas (FAQ)
                    </label>
                    <textarea
                      rows={4}
                      value={aiFaq}
                      onChange={(e) => setAiFaq(e.target.value)}
                      placeholder="Ex.: Aceita troca? Como funciona garantia dos seminovos? Quais bancos financiam?"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Regras comerciais e limites (o que a IA nunca deve fazer)
                    </label>
                    <textarea
                      rows={3}
                      value={aiRules}
                      onChange={(e) => setAiRules(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-3">
                    {aiSaved && (
                      <span className="text-xs font-medium text-emerald-700">Treinamento salvo</span>
                    )}
                    <button
                      type="submit"
                      disabled={savingAi}
                      className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                    >
                      {savingAi ? 'Salvando...' : 'Salvar treinamento'}
                    </button>
                  </div>
                </form>

                {/* Live preview simulator */}
                <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden min-h-[460px]">
                  <div className="px-5 py-3.5 border-b border-slate-200">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Testar {aiName || 'IA'} — {activeDealer.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Simule uma pergunta de cliente para validar o treinamento
                    </p>
                  </div>
                  <div className="flex-1 p-4 space-y-2.5 overflow-y-auto bg-slate-50/70 max-h-[340px]">
                    {testMessages.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-8">
                        Experimente perguntar: &ldquo;Vocês aceitam carro na troca?&rdquo; ou &ldquo;Tem SUV disponível?&rdquo;
                      </p>
                    ) : (
                      testMessages.map((m, i) => (
                        <div
                          key={i}
                          className={`flex ${m.sender === 'customer' ? 'justify-start' : 'justify-end'}`}
                        >
                          <div
                            style={
                              m.sender === 'ai'
                                ? { backgroundColor: activeDealer.brandColor || '#1D4ED8' }
                                : undefined
                            }
                            className={`max-w-[88%] rounded-xl px-3.5 py-2 text-xs leading-relaxed ${
                              m.sender === 'customer'
                                ? 'bg-white border border-slate-200 text-slate-800'
                                : 'text-white'
                            }`}
                          >
                            {m.text}
                          </div>
                        </div>
                      ))
                    )}
                    {testingAi && (
                      <p className="text-xs text-slate-500 text-right">{aiName} respondendo...</p>
                    )}
                    {testError && (
                      <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                        {testError}
                      </p>
                    )}
                  </div>
                  <div className="p-3 border-t border-slate-200 flex items-center gap-2 bg-white">
                    <input
                      value={testInput}
                      onChange={(e) => setTestInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleTestAi();
                        }
                      }}
                      placeholder="Digite uma mensagem de teste..."
                      className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                    />
                    <button
                      type="button"
                      disabled={!testInput.trim() || testingAi}
                      onClick={() => void handleTestAi()}
                      className="p-2 text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                      aria-label="Enviar teste"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </section>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: WHITE-LABEL EDITOR & LIVE PREVIEW */}
        {tab === 'whitelabel' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Identidade white-label</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Personalize nome, cor principal e logomarca exibidos para cada concessionária.
                </p>
              </div>
              <select
                value={selectedDealerId}
                onChange={(e) => setSelectedDealerId(e.target.value)}
                className="px-3 py-2 text-sm font-medium bg-white border border-slate-200 rounded-lg text-slate-900"
              >
                {dealerships.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            {!activeDealer ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                Cadastre uma concessionária para personalizar a identidade visual.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={(e) => void handleSaveWhiteLabel(e)}
                  className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
                >
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Nome da marca / loja</label>
                    <input
                      required
                      value={wlName}
                      onChange={(e) => setWlName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-2">Cor principal</label>
                    <div className="flex flex-wrap items-center gap-2">
                      {BRAND_COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => setWlColor(preset.hex)}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer ${
                            wlColor.toLowerCase() === preset.hex.toLowerCase()
                              ? 'border-slate-900 bg-slate-50 font-semibold text-slate-900'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0"
                            style={{ backgroundColor: preset.hex }}
                          />
                          {preset.name}
                        </button>
                      ))}
                      <input
                        type="color"
                        value={wlColor}
                        onChange={(e) => setWlColor(e.target.value)}
                        aria-label="Cor personalizada"
                        className="w-9 h-8 rounded border border-slate-200 bg-white cursor-pointer"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      URL da logomarca (opcional)
                    </label>
                    <input
                      value={wlLogo}
                      onChange={(e) => setWlLogo(e.target.value)}
                      placeholder="https://.../logo.png (deixe em branco para usar iniciais)"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Telefone</label>
                      <input
                        value={wlPhone}
                        onChange={(e) => setWlPhone(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Horário</label>
                      <input
                        value={wlHours}
                        onChange={(e) => setWlHours(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Endereço</label>
                    <input
                      value={wlAddress}
                      onChange={(e) => setWlAddress(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    {wlSaved && (
                      <span className="text-xs font-medium text-emerald-700">Marca atualizada</span>
                    )}
                    <button
                      type="submit"
                      disabled={savingWl}
                      className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                    >
                      {savingWl ? 'Salvando...' : 'Aplicar identidade'}
                    </button>
                  </div>
                </form>

                {/* Live white-label preview */}
                <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Prévia ao vivo no sistema</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      É assim que gerentes e vendedores verão o painel em desktop e celular.
                    </p>
                  </div>

                  {/* Simulated desktop header */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 text-[11px] text-slate-500">
                      Desktop — Barra lateral e ação principal
                    </div>
                    <div className="p-4 flex items-center justify-between gap-4 bg-white">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BrandMark name={wlName || 'Loja'} brandColor={wlColor} logoUrl={wlLogo} size="md" />
                        <span className="font-display text-sm font-bold text-slate-900 truncate">
                          {wlName || 'Nome da Loja'}
                        </span>
                      </div>
                      <span
                        style={{ backgroundColor: wlColor }}
                        className="px-3 py-1.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap shrink-0"
                      >
                        + Novo lead
                      </span>
                    </div>
                  </div>

                  {/* Simulated mobile bottom bar */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden max-w-xs">
                    <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 text-[11px] text-slate-500">
                      Celular — Navegação inferior
                    </div>
                    <div className="grid grid-cols-4 py-2.5 px-2 bg-white text-center text-[11px] font-medium">
                      <span style={{ color: wlColor }}>Início</span>
                      <span className="text-slate-500">Funil</span>
                      <span className="text-slate-500">Chat IA</span>
                      <span className="text-slate-500">Estoque</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEnterDealershipCrm(activeDealer.id)}
                    style={{ backgroundColor: wlColor }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-95 cursor-pointer"
                  >
                    Abrir CRM com esta marca
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </section>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Create Dealership Modal */}
      {showNewDealerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Nova concessionária</h2>
              <button
                type="button"
                onClick={() => setShowNewDealerModal(false)}
                className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreateDealerSubmit(e)} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nome da concessionária *</label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex.: Horizonte Motors"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-2">Cor da marca</label>
                <div className="flex flex-wrap items-center gap-2">
                  {BRAND_COLOR_PRESETS.map((p) => (
                    <button
                      key={p.hex}
                      type="button"
                      onClick={() => setNewColor(p.hex)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border cursor-pointer ${
                        newColor === p.hex ? 'border-slate-900 font-semibold' : 'border-slate-200'
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: p.hex }} />
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">URL da logo (opcional)</label>
                <input
                  value={newLogo}
                  onChange={(e) => setNewLogo(e.target.value)}
                  placeholder="https://.../logo.png"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Telefone</label>
                  <input
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="(11) 4000-0000"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Horário</label>
                  <input
                    value={newHours}
                    onChange={(e) => setNewHours(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Endereço</label>
                <input
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="Av. Principal, 1000 — Cidade / UF"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewDealerModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingNew}
                  className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  {savingNew ? 'Criando...' : 'Criar concessionária'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
