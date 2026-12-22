import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Car,
  Columns3,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  X,
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  BRAND_COLOR_PRESETS,
  DEFAULT_AI_FAQ,
  DEFAULT_STORE_SETTINGS,
  FIELD_LIMITS,
  MASTER_ADMIN_EMAIL,
  type Appointment,
  type AppointmentStatus,
  type AppointmentType,
  type ChannelDepartment,
  type ConnectionState,
  type Dealership,
  type FunnelStage,
  type Lead,
  type MemberRole,
  type NavSection,
  type SdrApiResponse,
  type Seller,
  type SellerSpecialty,
  type StoreSettings,
  type Vehicle,
  type VehicleStatus,
  type WhatsAppChannel,
  type WhatsAppProvider,
} from './types/crm';
import { seedDealershipDemoData } from './lib/seedData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrandMark } from './components/BrandMark';
import { LoginView } from './components/LoginView';
import { AdminPortalView } from './components/AdminPortalView';
import { GuideModal } from './components/GuideModal';
import { OverviewView } from './components/OverviewView';
import { PipelineView } from './components/PipelineView';
import { InboxView } from './components/InboxView';
import { InventoryView } from './components/InventoryView';
import { AppointmentsView } from './components/AppointmentsView';
import { LeadDrawer } from './components/LeadDrawer';
import { NewLeadModal } from './components/NewLeadModal';

const NAV_ITEMS: { id: NavSection; label: string; shortLabel: string; subtitle: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Visão geral', shortLabel: 'Início', subtitle: 'Resumo comercial e agenda do dia', icon: LayoutDashboard },
  { id: 'pipeline', label: 'Funil de vendas', shortLabel: 'Funil', subtitle: 'Acompanhe e mova leads entre etapas', icon: Columns3 },
  { id: 'inbox', label: 'Atendimento IA', shortLabel: 'Chat IA', subtitle: 'Conversas WhatsApp e SDR treinado', icon: MessageSquare },
  { id: 'inventory', label: 'Estoque', shortLabel: 'Estoque', subtitle: 'Novos e seminovos consultados pela IA', icon: Car },
  { id: 'appointments', label: 'Agenda', shortLabel: 'Agenda', subtitle: 'Visitas, test-drives e reuniões', icon: Calendar },
];

function CrmWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  // Two-layer mode: Master Admin ('admin') vs Dealership CRM ('crm')
  const [appMode, setAppMode] = useState<'admin' | 'crm'>('admin');
  const [activeDealershipId, setActiveDealershipId] = useState<string>('');
  const [section, setSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const [dealerships, setDealerships] = useState<Dealership[]>([]);
  const [settings, setSettings] = useState<StoreSettings>({
    ownerId: '',
    ...DEFAULT_STORE_SETTINGS,
  });
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [channels, setChannels] = useState<WhatsAppChannel[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const [drawerLeadId, setDrawerLeadId] = useState<string | null>(null);
  const [inboxLeadId, setInboxLeadId] = useState<string | null>(null);
  const [showNewLead, setShowNewLead] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const isMasterAdmin = Boolean(
    user?.emailVerified &&
      user.email?.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()
  );

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3000);
  };

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        const isAdmin =
          Boolean(currentUser.emailVerified) &&
          currentUser.email?.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();
        setAppMode(isAdmin ? 'admin' : 'crm');
      }
    });
    return unsub;
  }, []);

  // Bootstrap user profile and settings
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;

    const ensureBootstrap = async () => {
      try {
        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          await setDoc(userRef, {
            uid,
            displayName: (user.displayName || 'Operador').slice(0, 120),
            role: isMasterAdmin ? 'admin' : 'seller',
            active: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        if (user.email) {
          const privRef = doc(db, 'users', uid, 'private', 'info');
          const privSnap = await getDoc(privRef);
          if (!privSnap.exists()) {
            await setDoc(privRef, {
              uid,
              email: user.email.slice(0, 200),
              updatedAt: serverTimestamp(),
            });
          }
        }
        const settingsRef = doc(db, 'settings', uid);
        const settingsSnap = await getDoc(settingsRef);
        if (!settingsSnap.exists()) {
          await setDoc(settingsRef, {
            ownerId: uid,
            dealershipName: DEFAULT_STORE_SETTINGS.dealershipName,
            address: DEFAULT_STORE_SETTINGS.address,
            businessHours: DEFAULT_STORE_SETTINGS.businessHours,
            aiName: DEFAULT_STORE_SETTINGS.aiName,
            aiTone: DEFAULT_STORE_SETTINGS.aiTone,
            aiRules: DEFAULT_STORE_SETTINGS.aiRules,
            qualificationQuestions: DEFAULT_STORE_SETTINGS.qualificationQuestions,
            roundRobinIndex: 0,
            seeded: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `bootstrap/${uid}`);
      }
    };

    void ensureBootstrap();
  }, [authReady, user?.uid, isMasterAdmin]);

  // Firestore real-time listeners
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;

    const unsubDealerships = onSnapshot(
      query(collection(db, 'dealerships'), where('ownerId', '==', uid), limit(30)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Dealership, 'id'>),
        }));
        setDealerships(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'dealerships')
    );

    const unsubSettings = onSnapshot(
      doc(db, 'settings', uid),
      (snap) => {
        if (snap.exists()) setSettings(snap.data() as StoreSettings);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `settings/${uid}`)
    );

    const unsubSellers = onSnapshot(
      query(collection(db, 'sellers'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setSellers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Seller, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'sellers')
    );

    const unsubVehicles = onSnapshot(
      query(collection(db, 'vehicles'), where('ownerId', '==', uid), limit(80)),
      (snap) => {
        setVehicles(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Vehicle, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'vehicles')
    );

    const unsubChannels = onSnapshot(
      query(collection(db, 'whatsappChannels'), where('ownerId', '==', uid), limit(30)),
      (snap) => {
        setChannels(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WhatsAppChannel, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'whatsappChannels')
    );

    const unsubLeads = onSnapshot(
      query(collection(db, 'leads'), where('ownerId', '==', uid), limit(120)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Lead, 'id'>) }));
        list.sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
        setLeads(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'leads')
    );

    const unsubAppointments = onSnapshot(
      query(collection(db, 'appointments'), where('ownerId', '==', uid), limit(120)),
      (snap) => {
        setAppointments(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Appointment, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'appointments')
    );

    return () => {
      unsubDealerships();
      unsubSettings();
      unsubSellers();
      unsubVehicles();
      unsubChannels();
      unsubLeads();
      unsubAppointments();
    };
  }, [authReady, user?.uid]);

  // Keep activeDealershipId valid
  useEffect(() => {
    if (!activeDealershipId && dealerships.length > 0) {
      setActiveDealershipId(dealerships[0].id);
    }
  }, [dealerships, activeDealershipId]);

  const activeDealership = useMemo(
    () => dealerships.find((d) => d.id === activeDealershipId) || dealerships[0] || null,
    [dealerships, activeDealershipId]
  );

  // Scoped records for the active dealership inside CRM mode
  const scopedSellers = useMemo(() => {
    if (!activeDealership) return sellers;
    return sellers.filter((s) => !s.dealershipId || s.dealershipId === activeDealership.id);
  }, [sellers, activeDealership]);

  const scopedVehicles = useMemo(() => {
    if (!activeDealership) return vehicles;
    return vehicles.filter((v) => !v.dealershipId || v.dealershipId === activeDealership.id);
  }, [vehicles, activeDealership]);

  const scopedChannels = useMemo(() => {
    if (!activeDealership) return channels;
    return channels.filter((c) => !c.dealershipId || c.dealershipId === activeDealership.id);
  }, [channels, activeDealership]);

  const scopedLeads = useMemo(() => {
    if (!activeDealership) return leads;
    return leads.filter((l) => !l.dealershipId || l.dealershipId === activeDealership.id);
  }, [leads, activeDealership]);

  const scopedAppointments = useMemo(() => {
    if (!activeDealership) return appointments;
    return appointments.filter((a) => !a.dealershipId || a.dealershipId === activeDealership.id);
  }, [appointments, activeDealership]);

  // Dynamic white-label store settings merged with active dealership training
  const activeSettings: StoreSettings = useMemo(() => {
    if (!activeDealership) return settings;
    return {
      ...settings,
      dealershipName: activeDealership.name,
      address: activeDealership.address || settings.address,
      businessHours: activeDealership.businessHours || settings.businessHours,
      aiName: activeDealership.aiName || settings.aiName,
      aiTone: activeDealership.aiTone || settings.aiTone,
      aiRules: activeDealership.aiRules || settings.aiRules,
      qualificationQuestions: activeDealership.qualificationQuestions || settings.qualificationQuestions,
      roundRobinIndex: activeDealership.roundRobinIndex ?? settings.roundRobinIndex,
    };
  }, [activeDealership, settings]);

  const brandColor = activeDealership?.brandColor || '#1D4ED8';
  const brandName = activeDealership?.name || settings.dealershipName || 'Veloce CRM';
  const brandLogo = activeDealership?.logoUrl || '';

  const drawerLead = useMemo(
    () => (drawerLeadId ? leads.find((l) => l.id === drawerLeadId) || null : null),
    [leads, drawerLeadId]
  );

  const pickNextSeller = (interestType: 'indefinido' | 'novo' | 'seminovo'): Seller | null => {
    const active = scopedSellers.filter((s) => s.active);
    if (active.length === 0) return null;
    const pool =
      interestType === 'indefinido'
        ? active
        : active.filter((s) => s.specialty === interestType || s.specialty === 'ambos');
    const candidates = pool.length > 0 ? pool : active;
    const idx = (activeSettings.roundRobinIndex || 0) % candidates.length;
    return candidates[idx] || null;
  };

  // Auth handlers
  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthError('Não foi possível entrar com o Google. Tente novamente.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  // Seed demo white-label dealerships
  const handleSeedDemo = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const firstId = await seedDealershipDemoData(user.uid);
      setActiveDealershipId(firstId);
      showToast('Lojas e dados de exemplo carregados.');
    } finally {
      setSeeding(false);
    }
  };

  // Dealership CRUD (Master Admin only)
  const handleCreateDealership = async (data: {
    name: string;
    brandColor: string;
    logoUrl: string;
    address: string;
    businessHours: string;
    phone: string;
  }) => {
    if (!user) return;
    try {
      const ref = await addDoc(collection(db, 'dealerships'), {
        ownerId: user.uid,
        name: data.name,
        brandColor: data.brandColor || BRAND_COLOR_PRESETS[0].hex,
        logoUrl: data.logoUrl,
        address: data.address,
        businessHours: data.businessHours,
        phone: data.phone,
        active: true,
        aiName: 'Lia',
        aiTone: 'consultivo',
        aiRules: DEFAULT_STORE_SETTINGS.aiRules,
        aiFaq: DEFAULT_AI_FAQ,
        qualificationQuestions: DEFAULT_STORE_SETTINGS.qualificationQuestions,
        roundRobinIndex: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setActiveDealershipId(ref.id);
      showToast(`Concessionária ${data.name} criada.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'dealerships');
    }
  };

  const handleUpdateDealership = async (id: string, patch: Partial<Dealership>) => {
    try {
      await updateDoc(doc(db, 'dealerships', id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      showToast('Concessionária atualizada.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `dealerships/${id}`);
    }
  };

  const handleDeleteDealership = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'dealerships', id));
      showToast('Concessionária removida.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `dealerships/${id}`);
    }
  };

  // Team / Sellers
  const handleAddSeller = async (data: {
    dealershipId: string;
    name: string;
    email: string;
    memberRole: MemberRole;
    phone: string;
    specialty: SellerSpecialty;
    workHours: string;
  }) => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'sellers'), {
        ownerId: user.uid,
        dealershipId: data.dealershipId,
        name: data.name,
        email: data.email,
        memberRole: data.memberRole,
        phone: data.phone,
        specialty: data.specialty,
        workHours: data.workHours,
        active: true,
        leadCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`${data.name} cadastrado na equipe.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'sellers');
    }
  };

  const handleToggleSeller = async (sellerId: string, active: boolean) => {
    try {
      await updateDoc(doc(db, 'sellers', sellerId), {
        active,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `sellers/${sellerId}`);
    }
  };

  const handleDeleteSeller = async (sellerId: string) => {
    try {
      await deleteDoc(doc(db, 'sellers', sellerId));
      showToast('Membro removido.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `sellers/${sellerId}`);
    }
  };

  // WhatsApp Channels & APIs
  const handleAddChannel = async (data: {
    dealershipId: string;
    label: string;
    phoneNumber: string;
    provider: WhatsAppProvider;
    department: ChannelDepartment;
    connectionState: ConnectionState;
    aiEnabled: boolean;
    notes: string;
  }) => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'whatsappChannels'), {
        ownerId: user.uid,
        dealershipId: data.dealershipId,
        label: data.label,
        phoneNumber: data.phoneNumber,
        provider: data.provider,
        department: data.department,
        connectionState: data.connectionState,
        aiEnabled: data.aiEnabled,
        active: true,
        notes: data.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Telefone WhatsApp cadastrado.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'whatsappChannels');
    }
  };

  const handleUpdateChannelState = async (channelId: string, connectionState: ConnectionState) => {
    try {
      await updateDoc(doc(db, 'whatsappChannels', channelId), {
        connectionState,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `whatsappChannels/${channelId}`);
    }
  };

  const handleToggleChannelAi = async (channelId: string, aiEnabled: boolean) => {
    try {
      await updateDoc(doc(db, 'whatsappChannels', channelId), {
        aiEnabled,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `whatsappChannels/${channelId}`);
    }
  };

  const handleDeleteChannel = async (channelId: string) => {
    try {
      await deleteDoc(doc(db, 'whatsappChannels', channelId));
      showToast('Número removido.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `whatsappChannels/${channelId}`);
    }
  };

  // Leads
  const handleCreateLead = async (data: {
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
  }) => {
    if (!user) return;
    const uid = user.uid;
    const chosenSeller = data.sellerId
      ? scopedSellers.find((s) => s.id === data.sellerId) || null
      : pickNextSeller(data.interestType);

    try {
      const ref = await addDoc(collection(db, 'leads'), {
        ownerId: uid,
        dealershipId: activeDealership?.id || '',
        name: data.name,
        phone: data.phone,
        source: data.source || 'WhatsApp Direto',
        stage: data.aiActive ? 'atendimento_ia' : 'novo',
        interestType: data.interestType,
        vehicleModel: data.vehicleModel,
        budget: data.budget,
        paymentMethod: '',
        tradeIn: '',
        sellerId: chosenSeller?.id || '',
        sellerName: chosenSeller?.name || '',
        channelId: data.channelId || '',
        aiActive: data.aiActive,
        aiSummary: '',
        lostReason: '',
        notes: '',
        nextFollowUp: '',
        lastMessagePreview: data.firstMessage.slice(0, 240),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (chosenSeller) {
        await updateDoc(doc(db, 'sellers', chosenSeller.id), {
          leadCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        if (activeDealership) {
          await updateDoc(doc(db, 'dealerships', activeDealership.id), {
            roundRobinIndex: increment(1),
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (data.firstMessage) {
        await addDoc(collection(db, 'leads', ref.id, 'messages'), {
          ownerId: uid,
          leadId: ref.id,
          sender: 'customer',
          text: data.firstMessage,
          authorName: data.name,
          createdAt: serverTimestamp(),
        });
      }

      showToast(`Lead ${data.name} criado.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'leads');
    }
  };

  const handleSaveLead = async (leadId: string, patch: Partial<Lead>) => {
    try {
      await updateDoc(doc(db, 'leads', leadId), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      showToast('Ficha atualizada.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `leads/${leadId}`);
    }
  };

  const handleMoveStage = async (leadId: string, newStage: FunnelStage) => {
    try {
      await updateDoc(doc(db, 'leads', leadId), {
        stage: newStage,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `leads/${leadId}`);
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    try {
      await deleteDoc(doc(db, 'leads', leadId));
      showToast('Lead removido.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `leads/${leadId}`);
    }
  };

  const handleSendMessage = async (
    leadId: string,
    sender: 'customer' | 'ai' | 'seller',
    text: string,
    authorName: string
  ) => {
    if (!user) return;
    const cleanText = text.trim().slice(0, FIELD_LIMITS.message);
    if (!cleanText) return;
    try {
      await addDoc(collection(db, 'leads', leadId, 'messages'), {
        ownerId: user.uid,
        leadId,
        sender,
        text: cleanText,
        authorName: authorName.slice(0, 100),
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'leads', leadId), {
        lastMessagePreview: cleanText.slice(0, 240),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `leads/${leadId}/messages`);
    }
  };

  const handleToggleAi = async (lead: Lead, active: boolean) => {
    try {
      await updateDoc(doc(db, 'leads', lead.id), {
        aiActive: active,
        updatedAt: serverTimestamp(),
      });
      showToast(active ? 'Robô SDR IA reativado.' : 'Atendimento assumido por você.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `leads/${lead.id}`);
    }
  };

  const handleApplySdrResult = async (lead: Lead, result: SdrApiResponse) => {
    if (!user) return;
    await handleSendMessage(lead.id, 'ai', result.reply, `${activeSettings.aiName} (SDR IA)`);

    let nextSellerId = lead.sellerId || '';
    let nextSellerName = lead.sellerName || '';
    const shouldPauseAi = result.action === 'handoff_human' || result.action === 'schedule_visit';

    if (!nextSellerId && (shouldPauseAi || result.suggestedStage === 'qualificado')) {
      const picked = pickNextSeller(result.extractedLead.interestType || lead.interestType);
      if (picked) {
        nextSellerId = picked.id;
        nextSellerName = picked.name;
        await updateDoc(doc(db, 'sellers', picked.id), {
          leadCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        if (activeDealership) {
          await updateDoc(doc(db, 'dealerships', activeDealership.id), {
            roundRobinIndex: increment(1),
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    const patch: Record<string, unknown> = {
      stage: result.suggestedStage,
      aiActive: shouldPauseAi ? false : lead.aiActive,
      sellerId: nextSellerId,
      sellerName: nextSellerName,
      lastMessagePreview: result.reply.slice(0, 240),
      updatedAt: serverTimestamp(),
    };
    if (result.extractedLead.interestType !== 'indefinido') {
      patch.interestType = result.extractedLead.interestType;
    }
    if (result.extractedLead.vehicleModel) {
      patch.vehicleModel = result.extractedLead.vehicleModel.slice(0, FIELD_LIMITS.vehicleModel);
    }
    if (result.extractedLead.budget > 0) {
      patch.budget = result.extractedLead.budget;
    }
    if (result.extractedLead.paymentMethod) {
      patch.paymentMethod = result.extractedLead.paymentMethod.slice(0, FIELD_LIMITS.paymentMethod);
    }
    if (result.extractedLead.tradeIn) {
      patch.tradeIn = result.extractedLead.tradeIn.slice(0, FIELD_LIMITS.tradeIn);
    }
    if (result.extractedLead.summary) {
      patch.aiSummary = result.extractedLead.summary.slice(0, 1000);
    }

    try {
      await updateDoc(doc(db, 'leads', lead.id), patch);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `leads/${lead.id}`);
    }

    if (result.appointment?.shouldCreate && result.appointment.date && result.appointment.time) {
      try {
        await addDoc(collection(db, 'appointments'), {
          ownerId: user.uid,
          dealershipId: activeDealership?.id || '',
          leadId: lead.id,
          leadName: lead.name,
          sellerId: nextSellerId,
          sellerName: nextSellerName,
          type: result.appointment.type,
          date: result.appointment.date.slice(0, 20),
          time: result.appointment.time.slice(0, 10),
          notes: (result.appointment.notes || 'Agendado pelo SDR IA').slice(0, 500),
          status: 'agendada',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Visita agendada pela IA para ${result.appointment.date} às ${result.appointment.time}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'appointments');
      }
    }
  };

  // Vehicles
  const handleAddVehicle = async (
    data: Omit<Vehicle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'vehicles'), {
        ...data,
        ownerId: user.uid,
        dealershipId: activeDealership?.id || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Veículo cadastrado.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'vehicles');
    }
  };

  const handleUpdateVehicleStatus = async (vehicleId: string, status: VehicleStatus) => {
    try {
      await updateDoc(doc(db, 'vehicles', vehicleId), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `vehicles/${vehicleId}`);
    }
  };

  const handleDeleteVehicle = async (vehicleId: string) => {
    try {
      await deleteDoc(doc(db, 'vehicles', vehicleId));
      showToast('Veículo removido.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `vehicles/${vehicleId}`);
    }
  };

  // Appointments
  const handleScheduleAppointment = async (data: {
    leadId: string;
    leadName: string;
    sellerId?: string;
    sellerName?: string;
    type: AppointmentType;
    date: string;
    time: string;
    notes: string;
  }) => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'appointments'), {
        ownerId: user.uid,
        dealershipId: activeDealership?.id || '',
        leadId: data.leadId,
        leadName: data.leadName,
        sellerId: data.sellerId || '',
        sellerName: data.sellerName || '',
        type: data.type,
        date: data.date,
        time: data.time,
        notes: data.notes,
        status: 'agendada',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'leads', data.leadId), {
        stage: 'visita_agendada',
        aiActive: false,
        updatedAt: serverTimestamp(),
      });
      showToast('Visita agendada.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'appointments');
    }
  };

  const handleUpdateAppointmentStatus = async (appointmentId: string, status: AppointmentStatus) => {
    try {
      await updateDoc(doc(db, 'appointments', appointmentId), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `appointments/${appointmentId}`);
    }
  };

  const handleDeleteAppointment = async (appointmentId: string) => {
    try {
      await deleteDoc(doc(db, 'appointments', appointmentId));
      showToast('Agendamento removido.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `appointments/${appointmentId}`);
    }
  };

  // Loading gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm text-slate-500">Carregando sistema...</p>
      </div>
    );
  }

  // Home / Login screen
  if (!user) {
    return (
      <LoginView
        brandName="Veloce CRM"
        brandColor="#1D4ED8"
        onSignIn={handleSignIn}
        errorMessage={authError}
      />
    );
  }

  // Layer 1: Master Admin Portal (exclusive to rafaelmendoncaal@gmail.com)
  if (isMasterAdmin && appMode === 'admin') {
    return (
      <>
        <AdminPortalView
          userEmail={user.email || ''}
          dealerships={dealerships}
          sellers={sellers}
          vehicles={vehicles}
          leads={leads}
          channels={channels}
          onSignOut={handleSignOut}
          onSeedDemo={handleSeedDemo}
          seeding={seeding}
          onEnterDealershipCrm={(id) => {
            setActiveDealershipId(id);
            setSection('overview');
            setAppMode('crm');
          }}
          onCreateDealership={handleCreateDealership}
          onUpdateDealership={handleUpdateDealership}
          onDeleteDealership={handleDeleteDealership}
          onAddSeller={handleAddSeller}
          onToggleSeller={handleToggleSeller}
          onDeleteSeller={handleDeleteSeller}
          onAddChannel={handleAddChannel}
          onUpdateChannelState={handleUpdateChannelState}
          onToggleChannelAi={handleToggleChannelAi}
          onDeleteChannel={handleDeleteChannel}
        />
        {toast && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-md"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  // Layer 2: White-Label Dealership CRM (Managers & Salespeople)
  const activeNav = NAV_ITEMS.find((i) => i.id === section) || NAV_ITEMS[0];

  const SidebarContent = (
    <div className="h-full flex flex-col justify-between">
      <div>
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark name={brandName} brandColor={brandColor} logoUrl={brandLogo} size="md" />
            <span className="font-display text-sm font-bold tracking-tight text-slate-900 truncate">
              {brandName}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isMasterAdmin && (
          <div className="px-3 pt-3 pb-1">
            <button
              type="button"
              onClick={() => {
                setAppMode('admin');
                setMobileMenuOpen(false);
              }}
              className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Portal de Gestão
            </button>
          </div>
        )}

        <nav className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileMenuOpen(false);
                }}
                style={active ? { backgroundColor: brandColor } : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-200 space-y-3">
        <button
          type="button"
          onClick={() => {
            setShowGuide(true);
            setMobileMenuOpen(false);
          }}
          className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
          Guia rápido de uso
        </button>

        <div>
          <div className="text-xs font-medium text-slate-900 truncate">
            {user.displayName || 'Operador'}
          </div>
          <div className="text-xs text-slate-500 truncate mt-0.5">{user.email}</div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair da conta
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile slide-over menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/35" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-white h-full border-r border-slate-200">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main workspace */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 lg:pb-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu"
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
                {activeNav.label}
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block truncate">
                {brandName} · {activeNav.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Ajuda
            </button>
            <button
              type="button"
              onClick={() => setShowNewLead(true)}
              style={{ backgroundColor: brandColor }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white rounded-lg hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Novo lead
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {section === 'overview' && (
            <OverviewView
              leads={scopedLeads}
              vehicles={scopedVehicles}
              appointments={scopedAppointments}
              onNavigate={setSection}
              onOpenLead={(l) => setDrawerLeadId(l.id)}
              onNewLead={() => setShowNewLead(true)}
              onSeedDemo={handleSeedDemo}
              seeding={seeding}
            />
          )}

          {section === 'pipeline' && (
            <PipelineView
              leads={scopedLeads}
              sellers={scopedSellers}
              onMoveStage={handleMoveStage}
              onOpenLead={(l) => setDrawerLeadId(l.id)}
              onOpenInbox={(l) => {
                setInboxLeadId(l.id);
                setSection('inbox');
              }}
              onNewLead={() => setShowNewLead(true)}
            />
          )}

          {section === 'inbox' && (
            <InboxView
              uid={user.uid}
              leads={scopedLeads}
              selectedLeadId={inboxLeadId}
              onSelectLead={setInboxLeadId}
              vehicles={scopedVehicles}
              sellers={scopedSellers}
              settings={activeSettings}
              aiFaq={activeDealership?.aiFaq || DEFAULT_AI_FAQ}
              brandColor={brandColor}
              onSendMessage={handleSendMessage}
              onApplySdrResult={handleApplySdrResult}
              onToggleAi={handleToggleAi}
              onOpenLeadDrawer={(l) => setDrawerLeadId(l.id)}
            />
          )}

          {section === 'inventory' && (
            <InventoryView
              vehicles={scopedVehicles}
              onAddVehicle={handleAddVehicle}
              onUpdateStatus={handleUpdateVehicleStatus}
              onDeleteVehicle={handleDeleteVehicle}
            />
          )}

          {section === 'appointments' && (
            <AppointmentsView
              appointments={scopedAppointments}
              leads={scopedLeads}
              sellers={scopedSellers}
              onCreateAppointment={handleScheduleAppointment}
              onUpdateStatus={handleUpdateAppointmentStatus}
              onDelete={handleDeleteAppointment}
              onOpenLead={(id) => setDrawerLeadId(id)}
            />
          )}
        </main>
      </div>

      {/* Mobile bottom navigation bar (<= 15% viewport height, thumb-friendly) */}
      <nav
        aria-label="Navegação principal"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 grid grid-cols-5 h-16"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              style={active ? { color: brandColor } : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                active ? 'font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Drawers */}
      <LeadDrawer
        lead={drawerLead}
        sellers={scopedSellers}
        onClose={() => setDrawerLeadId(null)}
        onSave={handleSaveLead}
        onDelete={handleDeleteLead}
        onOpenInbox={(l) => {
          setDrawerLeadId(null);
          setInboxLeadId(l.id);
          setSection('inbox');
        }}
        onScheduleAppointment={handleScheduleAppointment}
      />

      <NewLeadModal
        open={showNewLead}
        sellers={scopedSellers}
        channels={scopedChannels}
        onClose={() => setShowNewLead(false)}
        onCreate={handleCreateLead}
      />

      <GuideModal
        open={showGuide}
        dealershipName={brandName}
        aiName={activeSettings.aiName}
        onClose={() => setShowGuide(false)}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CrmWorkspace />
    </ErrorBoundary>
  );
}
