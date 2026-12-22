import { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Car,
  MessageSquare,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { SHOWROOM_IMAGE } from '../lib/seedData';
import { BrandMark } from './BrandMark';

interface LoginViewProps {
  brandName?: string;
  brandColor?: string;
  logoUrl?: string;
  onSignIn: () => Promise<void>;
  errorMessage?: string;
}

export function LoginView({
  brandName = 'Veloce CRM',
  brandColor = '#1D4ED8',
  logoUrl,
  onSignIn,
  errorMessage,
}: LoginViewProps) {
  const [submitting, setSubmitting] = useState(false);

  const handleClick = async () => {
    setSubmitting(true);
    try {
      await onSignIn();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:grid lg:grid-cols-12 items-stretch">
      {/* Left login & value proposition */}
      <div className="lg:col-span-5 xl:col-span-5 bg-white flex flex-col justify-between px-6 py-7 sm:px-10 md:px-14 lg:px-12 xl:px-16 border-b lg:border-b-0 lg:border-r border-slate-200">
        {/* Top brand lockup */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark name={brandName} brandColor={brandColor} logoUrl={logoUrl} size="md" />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 truncate whitespace-nowrap">
              {brandName}
            </span>
          </div>
          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
            Acesso comercial
          </span>
        </header>

        {/* Main login area */}
        <div className="w-full max-w-md mx-auto lg:mx-0 my-10 lg:my-8">
          <p className="text-xs font-medium text-slate-500 mb-3">
            Concessionárias de novos e seminovos
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
            Receba o cliente pronto para fechar na loja
          </h1>
          <p className="mt-4 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
            O robô de IA atende no WhatsApp em segundos, consulta seu estoque real, qualifica a troca e entrega a visita agendada direto na sua agenda.
          </p>

          {/* Primary Google sign-in action */}
          <div className="mt-8 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Entrar na plataforma</h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Use sua conta Google cadastrada para acessar o painel da sua concessionária ou a gestão geral.
              </p>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700 leading-relaxed">
                {errorMessage}
              </div>
            )}

            <button
              type="button"
              onClick={handleClick}
              disabled={submitting}
              style={{ backgroundColor: brandColor }}
              className="w-full flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white rounded-lg hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer whitespace-nowrap"
            >
              <span>{submitting ? 'Validando acesso...' : 'Entrar com conta Google'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <div className="flex items-start gap-2 text-xs text-slate-500 pt-1">
              <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                Ambiente seguro com acesso separado para administração geral, gerentes e vendedores.
              </span>
            </div>
          </div>

          {/* Intuitive capability highlights for salespeople */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-4 pt-6 border-t border-slate-100">
            <div className="flex items-start gap-2.5">
              <MessageSquare className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-900">Atendimento IA</p>
                <p className="text-xs text-slate-500 mt-0.5">Já treinada pelo gestor</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-900">Visitas prontas</p>
                <p className="text-xs text-slate-500 mt-0.5">Na fila da equipe</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Smartphone className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-900">Celular e PC</p>
                <p className="text-xs text-slate-500 mt-0.5">Rápido no showroom</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer metadata */}
        <footer className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span>Funil Kanban</span>
          <span aria-hidden="true">·</span>
          <span>Estoque Novos e Seminovos</span>
          <span aria-hidden="true">·</span>
          <span>Multi-concessionárias</span>
        </footer>
      </div>

      {/* Right showroom showcase (desktop & tablet visual anchor) */}
      <div className="lg:col-span-7 xl:col-span-7 relative min-h-[360px] lg:min-h-screen bg-slate-900 overflow-hidden flex flex-col justify-end">
        <img
          src={SHOWROOM_IMAGE}
          alt="Showroom moderno de concessionária com veículos novos e seminovos"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/10" />

        <div className="relative z-10 p-6 sm:p-10 lg:p-12 xl:p-14 space-y-6 max-w-2xl">
          {/* Compact real-world workflow preview */}
          <div className="bg-white/95 backdrop-blur-sm border border-white/40 rounded-xl p-4 sm:p-5 text-slate-900 max-w-md shadow-sm">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
              <div className="flex items-center gap-2">
                <Car className="w-4 h-4 text-slate-700" />
                <span className="text-xs font-semibold text-slate-900">Fluxo no WhatsApp</span>
              </div>
              <span className="text-[11px] text-slate-500">Exemplo real</span>
            </div>
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="bg-slate-100 text-slate-800 rounded-lg px-3 py-2 max-w-[88%]">
                Tem SUV automático até R$ 190 mil? Tenho um HB20 2020 na troca.
              </div>
              <div
                style={{ backgroundColor: brandColor }}
                className="ml-auto text-white rounded-lg px-3 py-2 max-w-[90%]"
              >
                Temos o Corolla Cross XRE 0 km pronta entrega por R$ 184.900. Quer agendar visita para avaliarmos seu HB20?
              </div>
              <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                <span>Card movido para Qualificado</span>
                <span>Roleta · Vendedor</span>
              </div>
            </div>
          </div>

          <div className="text-white">
            <p className="font-display text-xl sm:text-2xl lg:text-3xl font-semibold leading-snug [text-wrap:balance]">
              Uma única ferramenta para o vendedor acompanhar leads, responder clientes e fechar mais carros todos os dias.
            </p>
            <p className="mt-2.5 text-xs sm:text-sm text-slate-200">
              Marca, cores e treinamento da inteligência configurados centralmente no Portal de Gestão.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
