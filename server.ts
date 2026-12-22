import express, { type Request, type Response } from 'express';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini client (server-only)
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Bounded in-memory deduplication cache for incoming WhatsApp message IDs
const seenWebhookMessageIds = new Map<string, number>();
const MAX_SEEN_IDS = 1000;
function markMessageSeen(id: string): boolean {
  const now = Date.now();
  // Clean expired entries older than 1 hour
  if (seenWebhookMessageIds.size > MAX_SEEN_IDS) {
    for (const [k, ts] of seenWebhookMessageIds.entries()) {
      if (now - ts > 60 * 60 * 1000) {
        seenWebhookMessageIds.delete(k);
      }
    }
  }
  if (seenWebhookMessageIds.has(id)) {
    return false;
  }
  seenWebhookMessageIds.set(id, now);
  return true;
}

// Timing-safe string equality
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// Zod schema for AI SDR request validation
const sdrRequestSchema = z.object({
  store: z.object({
    dealershipName: z.string().min(1).max(120),
    address: z.string().max(240).optional().default(''),
    businessHours: z.string().max(160).optional().default(''),
    aiName: z.string().min(1).max(60),
    aiTone: z.enum(['consultivo', 'direto', 'cordial']),
    aiRules: z.string().max(2000).optional().default(''),
    aiFaq: z.string().max(2000).optional().default(''),
    qualificationQuestions: z.string().max(1000).optional().default(''),
  }),
  lead: z.object({
    name: z.string().min(1).max(120),
    phone: z.string().min(4).max(30),
    stage: z.enum([
      'novo',
      'atendimento_ia',
      'qualificado',
      'visita_agendada',
      'negociacao',
      'vendido',
      'perdido',
    ]),
    interestType: z.enum(['indefinido', 'novo', 'seminovo']),
    vehicleModel: z.string().max(120).optional().default(''),
    budget: z.number().min(0).max(50000000).optional().default(0),
    paymentMethod: z.string().max(80).optional().default(''),
    tradeIn: z.string().max(160).optional().default(''),
  }),
  messages: z
    .array(
      z.object({
        sender: z.enum(['customer', 'ai', 'seller']),
        text: z.string().min(1).max(2000),
      })
    )
    .min(1)
    .max(30),
  inventory: z
    .array(
      z.object({
        id: z.string().max(128),
        title: z.string().max(140),
        brand: z.string().max(60),
        model: z.string().max(80),
        year: z.number(),
        condition: z.enum(['novo', 'seminovo']),
        mileage: z.number(),
        price: z.number(),
        color: z.string().max(40).optional().default(''),
        transmission: z.string().max(40).optional().default(''),
        status: z.enum(['disponivel', 'reservado', 'vendido']),
      })
    )
    .max(60)
    .optional()
    .default([]),
  sellers: z
    .array(
      z.object({
        id: z.string().max(128),
        name: z.string().max(100),
        specialty: z.enum(['novo', 'seminovo', 'ambos']),
        workHours: z.string().max(100).optional().default(''),
      })
    )
    .max(30)
    .optional()
    .default([]),
  todayIso: z.string().max(30).optional(),
});

const sdrResponseJsonSchema = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'Resposta curta, natural e cordial em português brasileiro para enviar no WhatsApp ao cliente.',
    },
    action: {
      type: 'string',
      enum: ['continue', 'schedule_visit', 'handoff_human'],
      description: 'continue se ainda está qualificando; schedule_visit se o cliente confirmou dia e horário para visita/test-drive/reunião; handoff_human se o cliente pediu vendedor humano, desconto, aprovação de financiamento ou avaliação fechada de troca.',
    },
    suggestedStage: {
      type: 'string',
      enum: ['atendimento_ia', 'qualificado', 'visita_agendada', 'negociacao'],
      description: 'Etapa recomendada do funil de vendas com base na conversa.',
    },
    extractedLead: {
      type: 'object',
      properties: {
        interestType: { type: 'string', enum: ['indefinido', 'novo', 'seminovo'] },
        vehicleModel: { type: 'string' },
        budget: { type: 'number' },
        paymentMethod: { type: 'string' },
        tradeIn: { type: 'string' },
        summary: { type: 'string' },
      },
      required: ['interestType', 'vehicleModel', 'budget', 'paymentMethod', 'tradeIn', 'summary'],
    },
    appointment: {
      type: 'object',
      properties: {
        shouldCreate: { type: 'boolean' },
        type: { type: 'string', enum: ['visita', 'test_drive', 'reuniao', 'avaliacao_usado'] },
        date: { type: 'string', description: 'Data no formato YYYY-MM-DD' },
        time: { type: 'string', description: 'Hora no formato HH:MM' },
        notes: { type: 'string' },
      },
      required: ['shouldCreate', 'type', 'date', 'time', 'notes'],
    },
  },
  required: ['reply', 'action', 'suggestedStage', 'extractedLead', 'appointment'],
};

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Capture raw body for webhook HMAC verification
  app.use(
    express.json({
      limit: '1mb',
      verify: (req: Request & { rawBody?: Buffer }, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );

  // Health & integration readiness status (never returns secret values)
  app.get('/api/whatsapp/status', (_req: Request, res: Response) => {
    res.json({
      webhookPath: '/api/webhooks/whatsapp',
      metaConfigured: Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
      verifyTokenSet: Boolean(process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN),
      appSecretSet: Boolean(process.env.WHATSAPP_APP_SECRET),
      zapiConfigured: Boolean(process.env.ZAPI_INSTANCE_ID && process.env.ZAPI_TOKEN),
      geminiReady: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Server-side SDR/BDR AI qualification endpoint
  app.post('/api/ai/sdr', async (req: Request, res: Response) => {
    const parsed = sdrRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Dados inválidos para atendimento da IA.',
        details: parsed.error.issues.slice(0, 5),
      });
      return;
    }

    const { store, lead, messages, inventory, sellers, todayIso } = parsed.data;
    const referenceDate = todayIso || new Date().toISOString().slice(0, 10);

    const availableCars = inventory.filter((v) => v.status === 'disponivel');
    const stockBlock =
      availableCars.length > 0
        ? availableCars
            .map(
              (v) =>
                `- ${v.title} | ${v.condition === 'novo' ? '0 km (Novo)' : `Seminovo ${v.mileage.toLocaleString('pt-BR')} km`} | Ano ${v.year} | R$ ${v.price.toLocaleString('pt-BR')} | ${v.transmission || 'N/I'} | ${v.color || ''}`
            )
            .join('\n')
        : 'Nenhum veículo disponível cadastrado no momento.';

    const sellersBlock =
      sellers.length > 0
        ? sellers
            .map((s) => `- ${s.name} (${s.specialty}) · Horário: ${s.workHours || 'comercial'}`)
            .join('\n')
        : 'Equipe comercial padrão.';

    const toneGuide: Record<'consultivo' | 'direto' | 'cordial', string> = {
      consultivo: 'consultivo, atencioso e especialista em carros, fazendo perguntas úteis sem pressionar',
      direto: 'direto, ágil e objetivo, mensagens curtas de até 3 linhas',
      cordial: 'cordial, acolhedor e claro, como um bom atendimento de concessionária',
    };

    const systemInstruction = [
      `Você é ${store.aiName}, SDR/BDR de IA da concessionária "${store.dealershipName}".`,
      `Seu tom de voz é: ${toneGuide[store.aiTone]}.`,
      store.address ? `Endereço da loja: ${store.address}.` : '',
      store.businessHours ? `Horário de funcionamento: ${store.businessHours}.` : '',
      `Data de referência de hoje: ${referenceDate}.`,
      '',
      'REGRAS COMERCIAIS OBRIGATÓRIAS:',
      '1. Responda APENAS em português brasileiro natural para WhatsApp (frases curtas, no máximo 3–4 linhas).',
      '2. Consulte SOMENTE os veículos listados no ESTOQUE DISPONÍVEL abaixo. Nunca invente modelo, preço, ano ou disponibilidade.',
      '3. NUNCA prometa desconto, taxa de juros, aprovação de financiamento ou valor fechado de avaliação de carro na troca. Diga que o consultor/vendedor fará a simulação oficial na conversa ou visita.',
      '4. Qualifique aos poucos: interesse (novo ou seminovo / modelo), forma de pagamento ou orçamento, se tem carro na troca e melhor dia/horário para visita ou test-drive.',
      '5. Só defina appointment.shouldCreate = true e action = "schedule_visit" quando o cliente confirmar claramente dia e horário (converta datas relativas como "amanhã" ou "sábado" para YYYY-MM-DD usando a data de referência).',
      '6. Se o cliente pedir para falar com um vendedor humano, pedir desconto ou exigir simulação de crédito/avaliação imediata, defina action = "handoff_human" e avise que um vendedor vai assumir.',
      store.qualificationQuestions ? `Perguntas prioritárias da loja:\n${store.qualificationQuestions}` : '',
      store.aiFaq ? `Respostas treinadas e objeções frequentes:\n${store.aiFaq}` : '',
      store.aiRules ? `Instruções adicionais da concessionária:\n${store.aiRules}` : '',
      '',
      'ESTOQUE DISPONÍVEL:',
      stockBlock,
      '',
      'VENDEDORES ATIVOS:',
      sellersBlock,
      '',
      'DADOS ATUAIS DO LEAD:',
      `Nome: ${lead.name} | Interesse: ${lead.interestType} | Modelo: ${lead.vehicleModel || 'não informado'} | Orçamento: ${lead.budget ? `R$ ${lead.budget.toLocaleString('pt-BR')}` : 'não informado'} | Pagamento: ${lead.paymentMethod || 'não informado'} | Troca: ${lead.tradeIn || 'não informado'}`,
    ]
      .filter(Boolean)
      .join('\n');

    const conversationText = messages
      .map((m) => {
        const label = m.sender === 'customer' ? 'Cliente' : m.sender === 'ai' ? store.aiName : 'Vendedor';
        return `${label}: ${m.text}`;
      })
      .join('\n');

    try {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: `Histórico recente da conversa no WhatsApp:\n${conversationText}\n\nGere a próxima resposta e extraia os dados estruturados do lead.`,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: sdrResponseJsonSchema,
        },
        store: false,
      });

      const rawOutput = interaction.output_text?.trim();
      if (!rawOutput) {
        res.status(502).json({ error: 'A IA não retornou resposta. Tente novamente.' });
        return;
      }

      const result = JSON.parse(rawOutput);
      res.json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          error: 'Chave de IA não configurada no servidor. Verifique Settings > Secrets.',
        });
        return;
      }
      if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
        res.status(502).json({
          error: 'Verifique a chave configurada em Settings > Secrets para ativar o SDR de IA.',
        });
        return;
      }
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Limite temporário de uso da IA atingido. Aguarde alguns segundos e tente novamente.',
        });
        return;
      }
      console.error('Erro no endpoint /api/ai/sdr:', msg);
      res.status(500).json({ error: 'Não foi possível gerar a resposta do SDR agora.' });
    }
  });

  // Meta WhatsApp Cloud API Webhook verification (GET)
  app.get('/api/webhooks/whatsapp', (req: Request, res: Response) => {
    const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
    if (!verifyToken) {
      res.status(503).send('WHATSAPP_WEBHOOK_VERIFY_TOKEN não configurado.');
      return;
    }

    const mode = String(req.query['hub.mode'] ?? '');
    const token = String(req.query['hub.verify_token'] ?? '');
    const challenge = String(req.query['hub.challenge'] ?? '');

    if (mode === 'subscribe' && token && safeEqual(token, verifyToken)) {
      res.status(200).send(challenge);
      return;
    }
    res.sendStatus(403);
  });

  // Inbound WhatsApp webhook receiver (Meta Cloud API & Z-API compatible shape)
  app.post('/api/webhooks/whatsapp', (req: Request & { rawBody?: Buffer }, res: Response) => {
    const appSecret = process.env.WHATSAPP_APP_SECRET;
    if (appSecret) {
      const signature = req.header('x-hub-signature-256') || '';
      const raw = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
      const expected = 'sha256=' + crypto.createHmac('sha256', appSecret).update(raw).digest('hex');
      if (!signature || !safeEqual(signature, expected)) {
        res.sendStatus(403);
        return;
      }
    }

    try {
      const body = req.body as Record<string, unknown>;
      // Extract Meta Cloud API message IDs if present to prevent duplicate processing
      const entries = Array.isArray(body?.entry) ? body.entry : [];
      let accepted = 0;
      let duplicated = 0;

      for (const entry of entries) {
        const changes = Array.isArray((entry as Record<string, unknown>)?.changes)
          ? ((entry as Record<string, unknown>).changes as Array<Record<string, unknown>>)
          : [];
        for (const change of changes) {
          const value = change?.value as Record<string, unknown> | undefined;
          const msgs = Array.isArray(value?.messages) ? (value!.messages as Array<Record<string, unknown>>) : [];
          for (const m of msgs) {
            const msgId = String(m?.id || '');
            if (msgId && !markMessageSeen(msgId)) {
              duplicated += 1;
              continue;
            }
            accepted += 1;
          }
        }
      }

      // Support Z-API messageId deduplication
      if (typeof body?.messageId === 'string' && body.messageId) {
        if (!markMessageSeen(body.messageId)) {
          res.status(200).json({ status: 'duplicate_ignored' });
          return;
        }
        accepted += 1;
      }

      res.status(200).json({ status: 'received', accepted, duplicated });
    } catch (err) {
      console.error('Erro ao processar webhook WhatsApp:', err);
      res.status(400).json({ error: 'Payload inválido.' });
    }
  });

  // Frontend middleware / static serving
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Veloce CRM rodando na porta ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Falha ao iniciar servidor:', err);
  process.exit(1);
});
