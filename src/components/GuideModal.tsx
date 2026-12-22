import { X } from 'lucide-react';

interface GuideModalProps {
  open: boolean;
  dealershipName: string;
  aiName: string;
  onClose: () => void;
}

export function GuideModal({ open, dealershipName, aiName, onClose }: GuideModalProps) {
  if (!open) return null;

  const steps = [
    {
      num: '01',
      title: 'Acompanhe os leads prontos',
      body: `O robô ${aiName} já foi treinado pela administração para fazer o primeiro atendimento, tirar dúvidas do estoque e perguntar sobre troca e pagamento.`,
    },
    {
      num: '02',
      title: 'Assuma a conversa com um clique',
      body: 'No Atendimento IA, clique em "Assumir conversa" ou responda como vendedor para pausar o robô imediatamente e evitar mensagens duplicadas.',
    },
    {
      num: '03',
      title: 'Mova o cliente no funil',
      body: 'Arraste os cards no Funil de Vendas conforme o avanço: Qualificado, Visita Agendada, Em Negociação e Vendido ou Perdido (com motivo).',
    },
    {
      num: '04',
      title: 'Mantenha estoque e agenda em dia',
      body: 'Quando um carro for reservado ou vendido, mude o status no Estoque para que a IA nunca ofereça um veículo indisponível.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Guia rápido de uso</h2>
            <p className="text-xs text-slate-500 mt-0.5">{dealershipName} · Treinamento básico</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar guia"
            className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 divide-y divide-slate-100">
          {steps.map((s) => (
            <div key={s.num} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
              <span className="font-mono text-xs font-semibold text-slate-400 mt-0.5 tabular-nums">
                {s.num}.
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{s.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1">{s.body}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}
