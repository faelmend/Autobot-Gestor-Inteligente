import { useEffect, useState } from 'react';
import { Calendar, MessageSquare, Trash2, X } from 'lucide-react';
import {
  APPOINTMENT_TYPES,
  FIELD_LIMITS,
  FUNNEL_STAGES,
  type AppointmentType,
  type FunnelStage,
  type Lead,
  type Seller,
} from '../types/crm';
import { getOffsetIso } from '../lib/format';

interface LeadDrawerProps {
  lead: Lead | null;
  sellers: Seller[];
  onClose: () => void;
  onSave: (leadId: string, patch: Partial<Lead>) => Promise<void>;
  onDelete: (leadId: string) => Promise<void>;
  onOpenInbox: (lead: Lead) => void;
  onScheduleAppointment: (data: {
    leadId: string;
    leadName: string;
    sellerId?: string;
    sellerName?: string;
    type: AppointmentType;
    date: string;
    time: string;
    notes: string;
  }) => Promise<void>;
}

export function LeadDrawer({
  lead,
  sellers,
  onClose,
  onSave,
  onDelete,
  onOpenInbox,
  onScheduleAppointment,
}: LeadDrawerProps) {
  const [stage, setStage] = useState<FunnelStage>('novo');
  const [interestType, setInterestType] = useState<'indefinido' | 'novo' | 'seminovo'>('indefinido');
  const [vehicleModel, setVehicleModel] = useState('');
  const [budget, setBudget] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [tradeIn, setTradeIn] = useState('');
  const [sellerId, setSellerId] = useState('');
  const [aiActive, setAiActive] = useState(true);
  const [nextFollowUp, setNextFollowUp] = useState('');
  const [lostReason, setLostReason] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Quick appointment form state
  const [showApptForm, setShowApptForm] = useState(false);
  const [apptType, setApptType] = useState<AppointmentType>('visita');
  const [apptDate, setApptDate] = useState(getOffsetIso(1));
  const [apptTime, setApptTime] = useState('10:00');
  const [apptNotes, setApptNotes] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!lead) return;
    setStage(lead.stage);
    setInterestType(lead.interestType);
    setVehicleModel(lead.vehicleModel || '');
    setBudget(lead.budget ? String(lead.budget) : '');
    setPaymentMethod(lead.paymentMethod || '');
    setTradeIn(lead.tradeIn || '');
    setSellerId(lead.sellerId || '');
    setAiActive(lead.aiActive);
    setNextFollowUp(lead.nextFollowUp || '');
    setLostReason(lead.lostReason || '');
    setNotes(lead.notes || '');
    setShowApptForm(false);
    setConfirmDelete(false);
  }, [lead]);

  if (!lead) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      const seller = sellers.find((s) => s.id === sellerId);
      const parsedBudget = Number(budget.replace(/[^\d]/g, '')) || 0;
      await onSave(lead.id, {
        stage,
        interestType,
        vehicleModel: vehicleModel.trim().slice(0, FIELD_LIMITS.vehicleModel),
        budget: parsedBudget,
        paymentMethod: paymentMethod.trim().slice(0, FIELD_LIMITS.paymentMethod),
        tradeIn: tradeIn.trim().slice(0, FIELD_LIMITS.tradeIn),
        sellerId: seller ? seller.id : '',
        sellerName: seller ? seller.name : '',
        aiActive,
        nextFollowUp: nextFollowUp.trim(),
        lostReason: lostReason.trim().slice(0, 240),
        notes: notes.trim().slice(0, FIELD_LIMITS.notes),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleSchedule = async () => {
    const seller = sellers.find((s) => s.id === sellerId);
    await onScheduleAppointment({
      leadId: lead.id,
      leadName: lead.name,
      sellerId: seller?.id || '',
      sellerName: seller?.name || '',
      type: apptType,
      date: apptDate,
      time: apptTime,
      notes: apptNotes.trim().slice(0, 500),
    });
    setStage('visita_agendada');
    setAiActive(false);
    setShowApptForm(false);
    setApptNotes('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-lg bg-white h-full border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-slate-900 truncate">{lead.name}</h2>
            <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
              {lead.phone} · {lead.source || 'WhatsApp'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar ficha do lead"
            className="p-1.5 text-slate-400 hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Quick actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenInbox(lead)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Abrir chat WhatsApp
            </button>
            <button
              type="button"
              onClick={() => setShowApptForm((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              Agendar visita
            </button>
            <button
              type="button"
              onClick={() => setAiActive((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
            >
              {aiActive ? 'Pausar IA (assumir)' : 'Reativar robô IA'}
            </button>
          </div>

          {lead.aiSummary && (
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs font-medium text-slate-500 mb-1">Resumo do SDR IA</p>
              <p className="text-sm text-slate-700 leading-relaxed">{lead.aiSummary}</p>
            </div>
          )}

          {showApptForm && (
            <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-200 space-y-3">
              <p className="text-xs font-semibold text-slate-900">Novo agendamento</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Tipo</label>
                  <select
                    value={apptType}
                    onChange={(e) => setApptType(e.target.value as AppointmentType)}
                    className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                  >
                    {Object.entries(APPOINTMENT_TYPES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Horário</label>
                  <input
                    type="time"
                    value={apptTime}
                    onChange={(e) => setApptTime(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Data</label>
                <input
                  type="date"
                  value={apptDate}
                  onChange={(e) => setApptDate(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Observações</label>
                <input
                  type="text"
                  value={apptNotes}
                  onChange={(e) => setApptNotes(e.target.value)}
                  placeholder="Ex.: Test-drive Corolla Cross branco"
                  className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowApptForm(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void handleSchedule()}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
                >
                  Confirmar visita
                </button>
              </div>
            </div>
          )}

          {/* Fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Etapa do funil</label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as FunnelStage)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {FUNNEL_STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Vendedor</label>
              <select
                value={sellerId}
                onChange={(e) => setSellerId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                <option value="">Sem vendedor (fila)</option>
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Tipo de veículo</label>
              <select
                value={interestType}
                onChange={(e) =>
                  setInterestType(e.target.value as 'indefinido' | 'novo' | 'seminovo')
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                <option value="indefinido">Indefinido</option>
                <option value="novo">Novo (0 km)</option>
                <option value="seminovo">Seminovo</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Orçamento (R$)</label>
              <input
                type="text"
                inputMode="numeric"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="Ex.: 180000"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Modelo de interesse</label>
            <input
              type="text"
              value={vehicleModel}
              onChange={(e) => setVehicleModel(e.target.value)}
              placeholder="Ex.: Corolla Cross XRE"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Pagamento</label>
              <input
                type="text"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                placeholder="Ex.: Financiamento 48x"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Próximo retorno</label>
              <input
                type="date"
                value={nextFollowUp}
                onChange={(e) => setNextFollowUp(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Veículo na troca</label>
            <input
              type="text"
              value={tradeIn}
              onChange={(e) => setTradeIn(e.target.value)}
              placeholder="Ex.: HB20 2020 · 42 mil km"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          {stage === 'perdido' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Motivo da perda</label>
              <input
                type="text"
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                placeholder="Ex.: Preço, crédito negado, comprou em outra loja"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Anotações internas</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Histórico da negociação, condições combinadas..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between gap-3">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Excluir lead
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onDelete(lead.id);
                  onClose();
                }}
                className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 cursor-pointer"
              >
                Confirmar exclusão
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              Fechar
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
