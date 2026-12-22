import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { getOffsetIso, getTodayIso } from './format';
import { DEFAULT_AI_FAQ, DEFAULT_STORE_SETTINGS } from '../types/crm';

export const SHOWROOM_IMAGE = '/src/assets/images/hero_showroom_login_1797880984340.jpg';

export async function seedDealershipDemoData(ownerId: string): Promise<string> {
  const prefix = ownerId.slice(0, 8);
  const dealer1Id = `${prefix}_dlr_horizon`;
  const dealer2Id = `${prefix}_dlr_prime`;

  const batch1 = writeBatch(db);

  // Create 2 white-label dealerships so Master Admin sees multi-tenant management immediately
  batch1.set(doc(db, 'dealerships', dealer1Id), {
    ownerId,
    name: 'Horizonte Motors',
    brandColor: '#1D4ED8',
    logoUrl: '',
    address: 'Av. dos Bandeirantes, 2140 — São Paulo, SP',
    businessHours: 'Seg–Sex 8h30–19h · Sáb 9h–16h',
    phone: '(11) 4002-1020',
    active: true,
    aiName: 'Lia',
    aiTone: 'consultivo',
    aiRules: DEFAULT_STORE_SETTINGS.aiRules,
    aiFaq: DEFAULT_AI_FAQ,
    qualificationQuestions: DEFAULT_STORE_SETTINGS.qualificationQuestions,
    roundRobinIndex: 1,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch1.set(doc(db, 'dealerships', dealer2Id), {
    ownerId,
    name: 'Prime Seminovos',
    brandColor: '#047857',
    logoUrl: '',
    address: 'Rua Augusta, 980 — Consolação, São Paulo, SP',
    businessHours: 'Seg–Sáb 9h–18h',
    phone: '(11) 4002-2030',
    active: true,
    aiName: 'Bia',
    aiTone: 'direto',
    aiRules: 'Foco em seminovos periciados com laudo cautelar. Sempre pergunte se o cliente tem carro para troca.',
    aiFaq: DEFAULT_AI_FAQ,
    qualificationQuestions: DEFAULT_STORE_SETTINGS.qualificationQuestions,
    roundRobinIndex: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const sellers = [
    {
      id: 'seller_marcos',
      dealershipId: dealer1Id,
      name: 'Marcos Oliveira',
      email: 'marcos@horizontemotors.com.br',
      memberRole: 'gerente' as const,
      phone: '(11) 99102-3344',
      specialty: 'novo' as const,
      workHours: 'Seg–Sex 9h–18h · Sáb 9h–14h',
      active: true,
      leadCount: 3,
    },
    {
      id: 'seller_camila',
      dealershipId: dealer1Id,
      name: 'Camila Ferreira',
      email: 'camila@horizontemotors.com.br',
      memberRole: 'vendedor' as const,
      phone: '(11) 98215-7701',
      specialty: 'seminovo' as const,
      workHours: 'Seg–Sex 8h30–17h30',
      active: true,
      leadCount: 2,
    },
    {
      id: 'seller_rodrigo',
      dealershipId: dealer2Id,
      name: 'Rodrigo Santos',
      email: 'rodrigo@primeseminovos.com.br',
      memberRole: 'vendedor' as const,
      phone: '(11) 99640-1122',
      specialty: 'ambos' as const,
      workHours: 'Ter–Sáb 10h–19h',
      active: true,
      leadCount: 2,
    },
  ];

  for (const s of sellers) {
    batch1.set(doc(db, 'sellers', `${prefix}_${s.id}`), {
      ownerId,
      dealershipId: s.dealershipId,
      name: s.name,
      email: s.email,
      memberRole: s.memberRole,
      phone: s.phone,
      specialty: s.specialty,
      workHours: s.workHours,
      active: s.active,
      leadCount: s.leadCount,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const vehicles = [
    {
      id: 'veh_suv_branco',
      dealershipId: dealer1Id,
      title: 'Corolla Cross XRE 2.0 Flex',
      brand: 'Toyota',
      model: 'Corolla Cross XRE',
      year: 2026,
      condition: 'novo' as const,
      mileage: 0,
      price: 184900,
      color: 'Branco Pérola',
      transmission: 'Automático CVT',
      fuel: 'Flex',
      status: 'disponivel' as const,
      imageUrl: '/src/assets/images/car_suv_branco_1797880985623.jpg',
      notes: 'Pronta entrega com garantia de fábrica.',
    },
    {
      id: 'veh_sedan_grafite',
      dealershipId: dealer1Id,
      title: 'Civic Touring 1.5 Turbo',
      brand: 'Honda',
      model: 'Civic Touring',
      year: 2024,
      condition: 'seminovo' as const,
      mileage: 21400,
      price: 172500,
      color: 'Cinza Grafite',
      transmission: 'Automático CVT',
      fuel: 'Gasolina',
      status: 'disponivel' as const,
      imageUrl: '/src/assets/images/car_sedan_grafite_1797880985551.jpg',
      notes: 'Único dono, revisões em concessionária, laudo aprovado.',
    },
    {
      id: 'veh_pickup_prata',
      dealershipId: dealer1Id,
      title: 'Amarok Highline V6 3.0',
      brand: 'Volkswagen',
      model: 'Amarok Highline',
      year: 2026,
      condition: 'novo' as const,
      mileage: 0,
      price: 298000,
      color: 'Prata Metálico',
      transmission: 'Automático 8m',
      fuel: 'Diesel',
      status: 'disponivel' as const,
      imageUrl: '/src/assets/images/car_pickup_prata_1797880985747.jpg',
      notes: 'Tração 4x4 integral, capota marítima incluída.',
    },
    {
      id: 'veh_crossover_azul',
      dealershipId: dealer2Id,
      title: 'Nivus Highline 200 TSI',
      brand: 'Volkswagen',
      model: 'Nivus Highline',
      year: 2023,
      condition: 'seminovo' as const,
      mileage: 34800,
      price: 118900,
      color: 'Azul Atlântico',
      transmission: 'Automático 6m',
      fuel: 'Flex',
      status: 'disponivel' as const,
      imageUrl: '/src/assets/images/car_crossover_azul_1797880988135.jpg',
      notes: 'IPVA pago, pneus novos, painel digital.',
    },
    {
      id: 'veh_suv_preto',
      dealershipId: dealer2Id,
      title: 'Tiguan Allspace R-Line 300 TSI',
      brand: 'Volkswagen',
      model: 'Tiguan Allspace',
      year: 2024,
      condition: 'seminovo' as const,
      mileage: 16200,
      price: 249900,
      color: 'Preto Acetinado',
      transmission: 'Automático DSG',
      fuel: 'Gasolina',
      status: 'reservado' as const,
      imageUrl: '/src/assets/images/car_suv_preto_1797880986275.jpg',
      notes: '7 lugares, teto solar panorâmico.',
    },
  ];

  for (const v of vehicles) {
    batch1.set(doc(db, 'vehicles', `${prefix}_${v.id}`), {
      ownerId,
      dealershipId: v.dealershipId,
      title: v.title,
      brand: v.brand,
      model: v.model,
      year: v.year,
      condition: v.condition,
      mileage: v.mileage,
      price: v.price,
      color: v.color,
      transmission: v.transmission,
      fuel: v.fuel,
      status: v.status,
      imageUrl: v.imageUrl,
      notes: v.notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const channels = [
    {
      id: 'ch_central',
      dealershipId: dealer1Id,
      label: 'Central Vendas Horizonte',
      phoneNumber: '+55 11 94002-1020',
      provider: 'meta' as const,
      department: 'geral' as const,
      connectionState: 'aguardando_token' as const,
      aiEnabled: true,
      active: true,
      notes: 'Número principal dos anúncios Click-to-WhatsApp.',
    },
    {
      id: 'ch_seminovos',
      dealershipId: dealer2Id,
      label: 'Balcão Prime Seminovos',
      phoneNumber: '+55 11 94002-2030',
      provider: 'zapi' as const,
      department: 'seminovo' as const,
      connectionState: 'nao_configurado' as const,
      aiEnabled: true,
      active: true,
      notes: 'Captação OLX e Webmotors com triagem automática.',
    },
  ];

  for (const ch of channels) {
    batch1.set(doc(db, 'whatsappChannels', `${prefix}_${ch.id}`), {
      ownerId,
      dealershipId: ch.dealershipId,
      label: ch.label,
      phoneNumber: ch.phoneNumber,
      provider: ch.provider,
      department: ch.department,
      connectionState: ch.connectionState,
      aiEnabled: ch.aiEnabled,
      active: ch.active,
      notes: ch.notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const leads = [
    {
      id: `${prefix}_lead_1`,
      dealershipId: dealer1Id,
      name: 'Fernanda Albuquerque',
      phone: '(11) 98821-4410',
      source: 'Instagram Ads',
      stage: 'atendimento_ia' as const,
      interestType: 'novo' as const,
      vehicleModel: 'Corolla Cross XRE 2.0 Flex',
      budget: 185000,
      paymentMethod: 'Entrada + Financiamento',
      tradeIn: 'HB20 2020',
      sellerId: `${prefix}_seller_marcos`,
      sellerName: 'Marcos Oliveira',
      channelId: `${prefix}_ch_central`,
      aiActive: true,
      aiSummary: 'Interesse em Corolla Cross XRE 0 km. Quer dar HB20 2020 na troca e financiar o saldo.',
      lastMessagePreview: 'Consigo ir na loja sábado de manhã para ver o carro.',
    },
    {
      id: `${prefix}_lead_2`,
      dealershipId: dealer1Id,
      name: 'Eduardo Mendes',
      phone: '(11) 99155-2008',
      source: 'Webmotors',
      stage: 'visita_agendada' as const,
      interestType: 'seminovo' as const,
      vehicleModel: 'Civic Touring 1.5 Turbo',
      budget: 175000,
      paymentMethod: 'À vista',
      tradeIn: 'Sem troca',
      sellerId: `${prefix}_seller_camila`,
      sellerName: 'Camila Ferreira',
      channelId: `${prefix}_ch_central`,
      aiActive: false,
      aiSummary: 'Cliente pronto para fechar à vista após test-drive e conferir laudo cautelar.',
      nextFollowUp: getTodayIso(),
      lastMessagePreview: 'Perfeito! Test-drive confirmado para hoje às 15h.',
    },
    {
      id: `${prefix}_lead_3`,
      dealershipId: dealer2Id,
      name: 'Juliana Costa',
      phone: '(11) 97412-9901',
      source: 'Site da Loja',
      stage: 'qualificado' as const,
      interestType: 'seminovo' as const,
      vehicleModel: 'Nivus Highline 200 TSI',
      budget: 120000,
      paymentMethod: 'Financiamento 48x',
      tradeIn: 'Onix LT 2019',
      sellerId: `${prefix}_seller_rodrigo`,
      sellerName: 'Rodrigo Santos',
      channelId: `${prefix}_ch_seminovos`,
      aiActive: false,
      aiSummary: 'Qualificada pela IA. Procura Nivus seminovo, troca Onix 2019 (58 mil km).',
      nextFollowUp: getTodayIso(),
      lastMessagePreview: 'Vou encaminhar sua simulação para o Rodrigo.',
    },
    {
      id: `${prefix}_lead_4`,
      dealershipId: dealer1Id,
      name: 'André Nogueira',
      phone: '(11) 98301-5520',
      source: 'WhatsApp Direto',
      stage: 'negociacao' as const,
      interestType: 'novo' as const,
      vehicleModel: 'Amarok Highline V6 3.0',
      budget: 298000,
      paymentMethod: 'Consórcio + Saldo',
      tradeIn: 'S10 LTZ 2021',
      sellerId: `${prefix}_seller_marcos`,
      sellerName: 'Marcos Oliveira',
      channelId: `${prefix}_ch_central`,
      aiActive: false,
      aiSummary: 'Em negociação final de avaliação da S10 2021 como parte de pagamento.',
      nextFollowUp: getOffsetIso(1),
      lastMessagePreview: 'Estou validando o valor da sua S10 com o avaliador.',
    },
    {
      id: `${prefix}_lead_5`,
      dealershipId: dealer1Id,
      name: 'Patrícia Lima',
      phone: '(11) 99780-3119',
      source: 'Instagram Ads',
      stage: 'novo' as const,
      interestType: 'indefinido' as const,
      vehicleModel: '',
      budget: 0,
      paymentMethod: '',
      tradeIn: '',
      sellerId: '',
      sellerName: '',
      channelId: `${prefix}_ch_central`,
      aiActive: true,
      aiSummary: 'Acabou de enviar a primeira mensagem pedindo opções de SUV até R$ 190 mil.',
      lastMessagePreview: 'Oi! Vocês têm algum SUV automático pronta entrega?',
    },
  ];

  for (const l of leads) {
    batch1.set(doc(db, 'leads', l.id), {
      ownerId,
      dealershipId: l.dealershipId,
      name: l.name,
      phone: l.phone,
      source: l.source,
      stage: l.stage,
      interestType: l.interestType,
      vehicleModel: l.vehicleModel,
      budget: l.budget,
      paymentMethod: l.paymentMethod,
      tradeIn: l.tradeIn,
      sellerId: l.sellerId,
      sellerName: l.sellerName,
      channelId: l.channelId,
      aiActive: l.aiActive,
      aiSummary: l.aiSummary,
      nextFollowUp: l.nextFollowUp || '',
      lastMessagePreview: l.lastMessagePreview,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch1.set(
    doc(db, 'settings', ownerId),
    {
      seeded: true,
      roundRobinIndex: 1,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  try {
    await batch1.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch1-seed');
  }

  const batch2 = writeBatch(db);

  const seedMessages = [
    {
      leadId: `${prefix}_lead_1`,
      items: [
        { sender: 'customer' as const, text: 'Olá, vi o Corolla Cross branco no Instagram. Ele ainda está disponível?', authorName: 'Fernanda Albuquerque' },
        { sender: 'ai' as const, text: 'Oi, Fernanda! Sim, temos o Corolla Cross XRE 2.0 Flex 2026 (0 km, Branco Pérola) pronta entrega por R$ 184.900. Você pensa em financiar ou dar algum carro na troca?', authorName: 'Lia (SDR IA)' },
        { sender: 'customer' as const, text: 'Tenho um HB20 2020 e quero financiar o resto. Consigo ir na loja sábado de manhã para ver o carro.', authorName: 'Fernanda Albuquerque' },
      ],
    },
    {
      leadId: `${prefix}_lead_2`,
      items: [
        { sender: 'customer' as const, text: 'Boa tarde! O Civic Touring cinza tem laudo aprovado?', authorName: 'Eduardo Mendes' },
        { sender: 'ai' as const, text: 'Boa tarde, Eduardo! Sim, é único dono, todas as revisões na concessionária e laudo cautelar aprovado (21.400 km, R$ 172.500). Gostaria de agendar um test-drive?', authorName: 'Lia (SDR IA)' },
        { sender: 'customer' as const, text: 'Sim, hoje às 15h consigo passar aí. Pretendo pagar à vista se curtir o carro.', authorName: 'Eduardo Mendes' },
        { sender: 'seller' as const, text: 'Perfeito! Test-drive confirmado para hoje às 15h comigo na loja.', authorName: 'Camila Ferreira' },
      ],
    },
    {
      leadId: `${prefix}_lead_5`,
      items: [
        { sender: 'customer' as const, text: 'Oi! Vocês têm algum SUV automático pronta entrega?', authorName: 'Patrícia Lima' },
      ],
    },
  ];

  for (const group of seedMessages) {
    group.items.forEach((m, idx) => {
      batch2.set(doc(db, 'leads', group.leadId, 'messages', `seed_msg_${idx + 1}`), {
        ownerId,
        leadId: group.leadId,
        sender: m.sender,
        text: m.text,
        authorName: m.authorName,
        createdAt: serverTimestamp(),
      });
    });
  }

  batch2.set(doc(db, 'appointments', `${prefix}_appt_1`), {
    ownerId,
    dealershipId: dealer1Id,
    leadId: `${prefix}_lead_2`,
    leadName: 'Eduardo Mendes',
    sellerId: `${prefix}_seller_camila`,
    sellerName: 'Camila Ferreira',
    type: 'test_drive',
    date: getTodayIso(),
    time: '15:00',
    notes: 'Test-drive Civic Touring 2024 seminovo. Cliente com pagamento à vista.',
    status: 'confirmada',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch2.set(doc(db, 'appointments', `${prefix}_appt_2`), {
    ownerId,
    dealershipId: dealer2Id,
    leadId: `${prefix}_lead_3`,
    leadName: 'Juliana Costa',
    sellerId: `${prefix}_seller_rodrigo`,
    sellerName: 'Rodrigo Santos',
    type: 'avaliacao_usado',
    date: getOffsetIso(1),
    time: '10:30',
    notes: 'Avaliar Onix LT 2019 (58 mil km) para troca no Nivus Highline.',
    status: 'agendada',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch2.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch2-seed');
  }

  return dealer1Id;
}
