import { useMemo, useState } from 'react';
import { Calendar, Plus, Trash2, X } from 'lucide-react';
import {
  APPOINTMENT_STATUSES,
  APPOINTMENT_TYPES,
  type Appointment,
  type AppointmentStatus,
  type AppointmentType,
  type Lead,
  type Seller,
} from '../types/crm';
import { formatDateShort, getOffsetIso, getTodayIso } from '../lib/format';

interface AppointmentsViewProps {
  appointments: Appointment[];
  leads: Lead[];
  sellers: Seller[];
  onCreateAppointment: (data: {
    leadId: string;
    leadName: string;
    sellerId?: string;
    sellerName?: string;
    type: AppointmentType;
    date: string;
    time: string;
    notes: string;
  }) => Promise<void>;
  onUpdateStatus: (appointmentId: string, status: AppointmentStatus) => Promise<void>;
  onDelete: (appointmentId: string) => Promise<void>;
  onOpenLead: (leadId: string) => void;
}

export function AppointmentsView({
  appointments,
  leads,
  sellers,
  onCreateAppointment,
  onUpdateStatus,
  onDelete,
  onOpenLead,
}: AppointmentsViewProps) {
  const [sellerFilter, setSellerFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [showModal, setShowModal] = useState(false);

  const [leadId, setLeadId] = useState('');
  const [sellerId, setSellerId] = useState('');
  const [type, setType] = useState<AppointmentType>('visita');
  const [date, setDate] = useState(getOffsetIso(1));
  const [time, setTime] = useState('10:00');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const today = getTodayIso();

  const filtered = useMemo(() => {
    return appointments
      .filter((a) => {
        if (sellerFilter !== 'all' && (a.sellerId || '') !== sellerFilter) return false;
        if (statusFilter !== 'all' && a.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  }, [appointments, sellerFilter, statusFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) return;
    setSaving(true);
    try {
      const seller = sellers.find((s) => s.id === sellerId);
      await onCreateAppointment({
        leadId: lead.id,
        leadName: lead.name,
        sellerId: seller?.id || '',
        sellerName: seller?.name || '',
        type,
        date,
        time,
        notes: notes.trim().slice(0, 500),
      });
      setNotes('');
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={sellerFilter}
            onChange={(e) => setSellerFilter(e.target.value)}
            aria-label="Filtrar agenda por vendedor"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="all">Todos os vendedores</option>
            {sellers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | AppointmentStatus)}
            aria-label="Filtrar agenda por status"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="all">Todos os status</option>
            {Object.entries(APPOINTMENT_STATUSES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setLeadId(leads[0]?.id || '');
            setSellerId(leads[0]?.sellerId || sellers[0]?.id || '');
            setShowModal(true);
          }}
          disabled={leads.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Agendar visita
        </button>
      </div>

      {/* Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <Calendar className="w-7 h-7 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">Nenhum agendamento encontrado</p>
            <p className="text-xs text-slate-500 mt-1">
              Visitas marcadas manualmente ou pelo SDR de IA aparecem aqui.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-6">Data e Hora</th>
                  <th className="py-2.5 px-4">Cliente</th>
                  <th className="py-2.5 px-4">Tipo</th>
                  <th className="py-2.5 px-4">Vendedor</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-6 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((appt) => (
                  <tr key={appt.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-6 font-mono text-xs text-slate-900 tabular-nums whitespace-nowrap">
                      <div className="font-semibold">
                        {appt.date === today ? 'Hoje' : formatDateShort(appt.date)}
                      </div>
                      <div className="text-slate-500 mt-0.5">{appt.time}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => onOpenLead(appt.leadId)}
                        className="font-medium text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                      >
                        {appt.leadName}
                      </button>
                      {appt.notes && (
                        <p className="text-xs text-slate-500 mt-0.5 truncate max-w-xs">
                          {appt.notes}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      {APPOINTMENT_TYPES[appt.type]}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      {appt.sellerName || 'A definir'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <select
                        value={appt.status}
                        onChange={(e) =>
                          void onUpdateStatus(appt.id, e.target.value as AppointmentStatus)
                        }
                        aria-label={`Status de visita de ${appt.leadName}`}
                        className="text-xs font-medium px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700 cursor-pointer"
                      >
                        {Object.entries(APPOINTMENT_STATUSES).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => void onDelete(appt.id)}
                        title="Remover agendamento"
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Agendar visita ou reunião</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Lead *</label>
                <select
                  required
                  value={leadId}
                  onChange={(e) => {
                    setLeadId(e.target.value);
                    const found = leads.find((l) => l.id === e.target.value);
                    if (found?.sellerId) setSellerId(found.sellerId);
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tipo</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as AppointmentType)}
                    className="w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {Object.entries(APPOINTMENT_TYPES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Vendedor</label>
                  <select
                    value={sellerId}
                    onChange={(e) => setSellerId(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="">A definir</option>
                    {sellers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Data *</label>
                  <input
                    required
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Horário *</label>
                  <input
                    required
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Observações</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Modelo, carro na troca, detalhes..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Agendando...' : 'Confirmar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
