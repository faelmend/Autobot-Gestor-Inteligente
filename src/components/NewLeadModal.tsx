import { useState } from 'react';
import { X } from 'lucide-react';
import { FIELD_LIMITS, type Seller, type WhatsAppChannel } from '../types/crm';

interface NewLeadModalProps {
  open: boolean;
  sellers: Seller[];
  channels: WhatsAppChannel[];
  onClose: () => void;
  onCreate: (data: {
    name: string;
    phone: string;
    source: string;
    interestType: 'indefinido' | 'novo' | 'seminovo';
    vehicleModel: string;
    budget: number;
    sellerId: string;
    channelId: string;
    aiActive: boolean;
    firstMessage: string;
  }) => Promise<void>;
}

export function NewLeadModal({
  open,
  sellers,
  channels,
  onClose,
  onCreate,
}: NewLeadModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState('WhatsApp Direto');
  const [interestType, setInterestType] = useState<'indefinido' | 'novo' | 'seminovo'>('indefinido');
  const [vehicleModel, setVehicleModel] = useState('');
  const [budget, setBudget] = useState('');
  const [sellerId, setSellerId] = useState('');
  const [channelId, setChannelId] = useState('');
  const [aiActive, setAiActive] = useState(true);
  const [firstMessage, setFirstMessage] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setSaving(true);
    try {
      await onCreate({
        name: name.trim().slice(0, FIELD_LIMITS.name),
        phone: phone.trim().slice(0, FIELD_LIMITS.phone),
        source: source.trim().slice(0, 60),
        interestType,
        vehicleModel: vehicleModel.trim().slice(0, FIELD_LIMITS.vehicleModel),
        budget: Number(budget.replace(/[^\d]/g, '')) || 0,
        sellerId,
        channelId: channelId || channels[0]?.id || '',
        aiActive,
        firstMessage: firstMessage.trim().slice(0, FIELD_LIMITS.message),
      });
      setName('');
      setPhone('');
      setVehicleModel('');
      setBudget('');
      setFirstMessage('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Novo lead</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Nome *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Rafael Souza"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">WhatsApp *</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 99999-8888"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Origem</label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="WhatsApp Direto">WhatsApp Direto</option>
                <option value="Instagram Ads">Instagram Ads</option>
                <option value="Webmotors">Webmotors</option>
                <option value="OLX">OLX</option>
                <option value="Site da Loja">Site da Loja</option>
                <option value="Showroom">Visita presencial</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Tipo</label>
              <select
                value={interestType}
                onChange={(e) => setInterestType(e.target.value as 'indefinido' | 'novo' | 'seminovo')}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="indefinido">Indefinido</option>
                <option value="novo">Novo (0 km)</option>
                <option value="seminovo">Seminovo</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Modelo de interesse</label>
              <input
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
                placeholder="Ex.: Corolla Cross"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Orçamento (R$)</label>
              <input
                type="text"
                inputMode="numeric"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="Ex.: 150000"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Vendedor</label>
              <select
                value={sellerId}
                onChange={(e) => setSellerId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="">Automático (roleta)</option>
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Número WhatsApp</label>
              <select
                value={channelId}
                onChange={(e) => setChannelId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="">Central padrão</option>
                {channels.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Primeira mensagem (opcional)
            </label>
            <textarea
              rows={2}
              value={firstMessage}
              onChange={(e) => setFirstMessage(e.target.value)}
              placeholder="Ex.: Olá, vi o anúncio do SUV e gostaria de saber o valor."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={aiActive}
              onChange={(e) => setAiActive(e.target.checked)}
              className="rounded border-slate-300"
            />
            Ativar primeiro atendimento automático com SDR de IA
          </label>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Salvando...' : 'Criar lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
