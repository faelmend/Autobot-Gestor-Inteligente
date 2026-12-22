import { ArrowRight, Calendar, Car, Plus, Sparkles } from 'lucide-react';
import {
  APPOINTMENT_STATUSES,
  APPOINTMENT_TYPES,
  FUNNEL_STAGES,
  type Appointment,
  type Lead,
  type NavSection,
  type Vehicle,
} from '../types/crm';
import { formatCurrency, formatDateShort, getTodayIso } from '../lib/format';

interface OverviewViewProps {
  leads: Lead[];
  vehicles: Vehicle[];
  appointments: Appointment[];
  onNavigate: (section: NavSection) => void;
  onOpenLead: (lead: Lead) => void;
  onNewLead: () => void;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
}

export function OverviewView({
  leads,
  vehicles,
  appointments,
  onNavigate,
  onOpenLead,
  onNewLead,
  onSeedDemo,
  seeding,
}: OverviewViewProps) {
  const today = getTodayIso();

  const activeLeads = leads.filter((l) => l.stage !== 'vendido' && l.stage !== 'perdido');
  const aiLeads = activeLeads.filter((l) => l.aiActive);
  const wonLeads = leads.filter((l) => l.stage === 'vendido');
  const pipelineValue = activeLeads.reduce((acc, l) => acc + (l.budget || 0), 0);
  const availableVehicles = vehicles.filter((v) => v.status === 'disponivel');
  const upcomingAppointments = appointments
    .filter((a) => a.status !== 'cancelada' && a.date >= today)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .slice(0, 5);

  const stageCounts = FUNNEL_STAGES.map((stage) => ({
    ...stage,
    count: leads.filter((l) => l.stage === stage.id).length,
  }));
  const maxCount = Math.max(1, ...stageCounts.map((s) => s.count));

  const recentLeads = [...leads].slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Empty workspace onboarding prompt */}
      {leads.length === 0 && vehicles.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              Seu painel está pronto para começar
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              Carregue dados de exemplo (5 veículos com fotos, 3 vendedores, 5 leads, conversas e visitas) para testar o robô SDR de IA imediatamente, ou cadastre seu primeiro lead manualmente.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onSeedDemo}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {seeding ? 'Carregando...' : 'Carregar dados de exemplo'}
            </button>
            <button
              type="button"
              onClick={onNewLead}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Novo lead
            </button>
          </div>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Leads ativos</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {activeLeads.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {wonLeads.length} fechado{wonLeads.length === 1 ? '' : 's'}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Atendimento IA</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-blue-700 tabular-nums">
            {aiLeads.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">SDR ativo no chat</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Visitas próximas</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {upcomingAppointments.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">A partir de hoje</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Estoque disponível</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {availableVehicles.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {availableVehicles.filter((v) => v.condition === 'novo').length} novos ·{' '}
            {availableVehicles.filter((v) => v.condition === 'seminovo').length} seminovos
          </p>
        </div>
        <div className="p-5 col-span-2 lg:col-span-1">
          <p className="text-xs font-medium text-slate-500">Volume no funil</p>
          <p className="mt-2 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(pipelineValue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Orçamentos informados</p>
        </div>
      </div>

      {/* Main 2-column content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Funnel breakdown */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Distribuição do funil</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Volume de leads em cada etapa comercial
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pipeline')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Abrir funil
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3.5">
            {stageCounts.map((stage) => {
              const pct = Math.round((stage.count / maxCount) * 100);
              return (
                <div key={stage.id} className="grid grid-cols-12 items-center gap-3">
                  <div className="col-span-4 sm:col-span-3 text-sm text-slate-700 truncate">
                    {stage.label}
                  </div>
                  <div className="col-span-6 sm:col-span-7 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        stage.id === 'vendido'
                          ? 'bg-emerald-600'
                          : stage.id === 'perdido'
                          ? 'bg-red-500'
                          : stage.id === 'atendimento_ia'
                          ? 'bg-blue-600'
                          : 'bg-slate-800'
                      }`}
                      style={{ width: `${stage.count === 0 ? 0 : Math.max(8, pct)}%` }}
                    />
                  </div>
                  <div className="col-span-2 text-right font-mono text-sm font-medium text-slate-900 tabular-nums">
                    {stage.count}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Upcoming visits */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Próximas visitas e reuniões</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Agendamentos criados pelo SDR IA ou pela equipe
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('appointments')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ver agenda
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {upcomingAppointments.length === 0 ? (
            <div className="py-8 text-center">
              <Calendar className="w-6 h-6 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-600">Nenhuma visita futura agendada.</p>
              <p className="text-xs text-slate-500 mt-1">
                Teste o chat do SDR IA para agendar uma visita automaticamente.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingAppointments.map((appt) => (
                <div key={appt.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{appt.leadName}</p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {APPOINTMENT_TYPES[appt.type]} · {appt.sellerName || 'A definir'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {APPOINTMENT_STATUSES[appt.status]}
                    </p>
                  </div>
                  <div className="text-right shrink-0 font-mono text-xs text-slate-700 tabular-nums">
                    <div>{appt.date === today ? 'Hoje' : formatDateShort(appt.date)}</div>
                    <div className="text-slate-500 mt-0.5">{appt.time}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Leads Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Leads recentes</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Clique em um contato para abrir histórico e qualificação
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('inbox')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Abrir atendimento IA
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentLeads.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <Car className="w-6 h-6 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-600">Nenhum lead cadastrado ainda.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-6">Cliente</th>
                  <th className="py-2.5 px-4">Interesse</th>
                  <th className="py-2.5 px-4">Etapa</th>
                  <th className="py-2.5 px-4">Atendimento</th>
                  <th className="py-2.5 px-4">Vendedor</th>
                  <th className="py-2.5 px-6 text-right">Orçamento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentLeads.map((lead) => {
                  const stageLabel =
                    FUNNEL_STAGES.find((s) => s.id === lead.stage)?.label || lead.stage;
                  return (
                    <tr
                      key={lead.id}
                      onClick={() => onOpenLead(lead)}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-6">
                        <div className="font-medium text-slate-900">{lead.name}</div>
                        <div className="text-xs font-mono text-slate-500 tabular-nums">
                          {lead.phone}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {lead.vehicleModel || 'A definir'}
                        <span className="text-xs text-slate-500 block">
                          {lead.interestType === 'novo'
                            ? 'Novo (0 km)'
                            : lead.interestType === 'seminovo'
                            ? 'Seminovo'
                            : 'Tipo indefinido'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{stageLabel}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            lead.aiActive ? 'text-blue-700' : 'text-slate-600'
                          }`}
                        >
                          {lead.aiActive ? 'IA ativa' : 'Vendedor'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {lead.sellerName || 'Na fila'}
                      </td>
                      <td className="py-3 px-6 text-right font-mono text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(lead.budget)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
