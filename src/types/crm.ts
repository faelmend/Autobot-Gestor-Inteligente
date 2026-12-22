import { Timestamp } from 'firebase/firestore';

export const MASTER_ADMIN_EMAIL = 'rafaelmendoncaal@gmail.com';

export type FunnelStage =
  | 'novo'
  | 'atendimento_ia'
  | 'qualificado'
  | 'visita_agendada'
  | 'negociacao'
  | 'vendido'
  | 'perdido';

export type VehicleCondition = 'novo' | 'seminovo';
export type VehicleStatus = 'disponivel' | 'reservado' | 'vendido';
export type SellerSpecialty = 'novo' | 'seminovo' | 'ambos';
export type MemberRole = 'gerente' | 'vendedor';
export type WhatsAppProvider = 'meta' | 'zapi' | 'evolution';
export type ChannelDepartment = 'geral' | 'novo' | 'seminovo';
export type ConnectionState = 'nao_configurado' | 'aguardando_token' | 'ativo';
export type AppointmentType = 'visita' | 'test_drive' | 'reuniao' | 'avaliacao_usado';
export type AppointmentStatus = 'agendada' | 'confirmada' | 'realizada' | 'cancelada' | 'no_show';
export type AiTone = 'consultivo' | 'direto' | 'cordial';
export type MessageSender = 'customer' | 'ai' | 'seller';
export type NavSection = 'overview' | 'pipeline' | 'inbox' | 'inventory' | 'appointments';
export type AdminTab = 'dealerships' | 'team' | 'whatsapp' | 'ai_training' | 'whitelabel';

export interface Dealership {
  id: string;
  ownerId: string;
  name: string;
  brandColor: string;
  logoUrl?: string;
  address?: string;
  businessHours?: string;
  phone?: string;
  active: boolean;
  aiName: string;
  aiTone: AiTone;
  aiRules?: string;
  aiFaq?: string;
  qualificationQuestions?: string;
  roundRobinIndex: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StoreSettings {
  ownerId: string;
  dealershipName: string;
  address?: string;
  businessHours?: string;
  aiName: string;
  aiTone: AiTone;
  aiRules?: string;
  qualificationQuestions?: string;
  roundRobinIndex: number;
  seeded: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Seller {
  id: string;
  ownerId: string;
  dealershipId?: string;
  name: string;
  email?: string;
  memberRole?: MemberRole;
  phone?: string;
  specialty: SellerSpecialty;
  workHours?: string;
  active: boolean;
  leadCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Vehicle {
  id: string;
  ownerId: string;
  dealershipId?: string;
  title: string;
  brand: string;
  model: string;
  year: number;
  condition: VehicleCondition;
  mileage: number;
  price: number;
  color?: string;
  transmission?: string;
  fuel?: string;
  status: VehicleStatus;
  imageUrl?: string;
  notes?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface WhatsAppChannel {
  id: string;
  ownerId: string;
  dealershipId?: string;
  label: string;
  phoneNumber: string;
  provider: WhatsAppProvider;
  department: ChannelDepartment;
  connectionState?: ConnectionState;
  aiEnabled: boolean;
  active: boolean;
  notes?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Lead {
  id: string;
  ownerId: string;
  dealershipId?: string;
  name: string;
  phone: string;
  source?: string;
  stage: FunnelStage;
  interestType: 'indefinido' | 'novo' | 'seminovo';
  vehicleModel?: string;
  vehicleId?: string;
  budget?: number;
  paymentMethod?: string;
  tradeIn?: string;
  sellerId?: string;
  sellerName?: string;
  channelId?: string;
  aiActive: boolean;
  aiSummary?: string;
  lostReason?: string;
  notes?: string;
  nextFollowUp?: string;
  lastMessagePreview?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LeadMessage {
  id: string;
  ownerId: string;
  leadId: string;
  sender: MessageSender;
  text: string;
  authorName?: string;
  createdAt?: Timestamp;
}

export interface Appointment {
  id: string;
  ownerId: string;
  dealershipId?: string;
  leadId: string;
  leadName: string;
  sellerId?: string;
  sellerName?: string;
  type: AppointmentType;
  date: string;
  time: string;
  notes?: string;
  status: AppointmentStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SdrApiResponse {
  reply: string;
  action: 'continue' | 'schedule_visit' | 'handoff_human';
  suggestedStage: 'atendimento_ia' | 'qualificado' | 'visita_agendada' | 'negociacao';
  extractedLead: {
    interestType: 'indefinido' | 'novo' | 'seminovo';
    vehicleModel: string;
    budget: number;
    paymentMethod: string;
    tradeIn: string;
    summary: string;
  };
  appointment: {
    shouldCreate: boolean;
    type: AppointmentType;
    date: string;
    time: string;
    notes: string;
  };
}

export const BRAND_COLOR_PRESETS: { name: string; hex: string }[] = [
  { name: 'Azul Royal', hex: '#1D4ED8' },
  { name: 'Grafite', hex: '#0F172A' },
  { name: 'Verde Esmeralda', hex: '#047857' },
  { name: 'Azul Petróleo', hex: '#0E7490' },
  { name: 'Bordô', hex: '#9F1239' },
  { name: 'Âmbar Escuro', hex: '#B45309' },
];

export const FUNNEL_STAGES: { id: FunnelStage; label: string; shortLabel: string; hint: string }[] = [
  { id: 'novo', label: 'Novo Lead', shortLabel: 'Novo', hint: 'Entrada recente' },
  { id: 'atendimento_ia', label: 'Atendimento IA', shortLabel: 'IA', hint: 'SDR qualificando' },
  { id: 'qualificado', label: 'Qualificado', shortLabel: 'Qualif.', hint: 'Pronto para agenda' },
  { id: 'visita_agendada', label: 'Visita Agendada', shortLabel: 'Visita', hint: 'Showroom ou test-drive' },
  { id: 'negociacao', label: 'Em Negociação', shortLabel: 'Negoc.', hint: 'Proposta enviada' },
  { id: 'vendido', label: 'Vendido', shortLabel: 'Vendido', hint: 'Fechado' },
  { id: 'perdido', label: 'Perdido', shortLabel: 'Perdido', hint: 'Encerrado' },
];

export const APPOINTMENT_TYPES: Record<AppointmentType, string> = {
  visita: 'Visita à loja',
  test_drive: 'Test-drive',
  reuniao: 'Reunião comercial',
  avaliacao_usado: 'Avaliação de troca',
};

export const APPOINTMENT_STATUSES: Record<AppointmentStatus, string> = {
  agendada: 'Agendada',
  confirmada: 'Confirmada',
  realizada: 'Realizada',
  cancelada: 'Cancelada',
  no_show: 'Não compareceu',
};

export const PROVIDER_LABELS: Record<WhatsAppProvider, string> = {
  meta: 'Meta Cloud API (Oficial)',
  zapi: 'Z-API (QR Code)',
  evolution: 'Evolution API',
};

export const DEPARTMENT_LABELS: Record<ChannelDepartment, string> = {
  geral: 'Central Geral',
  novo: 'Setor Novos',
  seminovo: 'Setor Seminovos',
};

export const CONNECTION_LABELS: Record<ConnectionState, string> = {
  nao_configurado: 'Não configurado',
  aguardando_token: 'Aguardando API / Token',
  ativo: 'Ativo e recebendo',
};

export const DEFAULT_STORE_SETTINGS: Omit<StoreSettings, 'ownerId' | 'createdAt' | 'updatedAt'> = {
  dealershipName: 'Veloce CRM',
  address: 'Av. Paulista, 1840 — Jardins, São Paulo - SP',
  businessHours: 'Seg–Sex 8h30–19h · Sáb 9h–16h',
  aiName: 'Lia',
  aiTone: 'consultivo',
  aiRules:
    'Não ofereça descontos nem aprove crédito. Caso o cliente tenha veículo na troca, anote modelo, ano e km para avaliação presencial com o consultor.',
  qualificationQuestions:
    '1. Procura veículo novo (0 km) ou seminovo?\n2. Tem algum modelo ou faixa de valor em mente?\n3. Pretende financiar, pagar à vista ou dar carro na troca?\n4. Qual o melhor dia e horário para uma visita ou test-drive?',
  roundRobinIndex: 0,
  seeded: false,
};

export const DEFAULT_AI_FAQ =
  '• Aceita carro na troca? Sim, fazemos avaliação presencial ou pré-avaliação com o consultor.\n• Financiamento? Trabalhamos com os principais bancos; o vendedor faz a simulação oficial na loja.\n• Garantia seminovos? Todos os seminovos saem revisados e com laudo cautelar aprovado.';

export const FIELD_LIMITS = {
  name: 120,
  phone: 30,
  vehicleModel: 120,
  vehicleTitle: 140,
  notes: 1500,
  message: 2000,
  tradeIn: 160,
  paymentMethod: 80,
  aiRules: 2000,
  aiFaq: 2000,
  qualificationQuestions: 1000,
} as const;
