import { useMemo, useState } from 'react';
import { Car, Plus, Search, Trash2, X } from 'lucide-react';
import {
  type Vehicle,
  type VehicleCondition,
  type VehicleStatus,
} from '../types/crm';
import { formatCurrency, formatNumber, sanitizeImageUrl } from '../lib/format';

interface InventoryViewProps {
  vehicles: Vehicle[];
  onAddVehicle: (data: Omit<Vehicle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateStatus: (vehicleId: string, status: VehicleStatus) => Promise<void>;
  onDeleteVehicle: (vehicleId: string) => Promise<void>;
}

const IMAGE_PRESETS = [
  { label: 'SUV Branco', url: '/src/assets/images/car_suv_branco_1797880985623.jpg' },
  { label: 'Sedan Grafite', url: '/src/assets/images/car_sedan_grafite_1797880985551.jpg' },
  { label: 'Picape Prata', url: '/src/assets/images/car_pickup_prata_1797880985747.jpg' },
  { label: 'Crossover Azul', url: '/src/assets/images/car_crossover_azul_1797880988135.jpg' },
  { label: 'SUV Preto', url: '/src/assets/images/car_suv_preto_1797880986275.jpg' },
];

export function InventoryView({
  vehicles,
  onAddVehicle,
  onUpdateStatus,
  onDeleteVehicle,
}: InventoryViewProps) {
  const [search, setSearch] = useState('');
  const [conditionFilter, setConditionFilter] = useState<'all' | VehicleCondition>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | VehicleStatus>('all');
  const [showModal, setShowModal] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Form state
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [condition, setCondition] = useState<VehicleCondition>('novo');
  const [mileage, setMileage] = useState('0');
  const [price, setPrice] = useState('');
  const [color, setColor] = useState('');
  const [transmission, setTransmission] = useState('Automático');
  const [fuel, setFuel] = useState('Flex');
  const [imageUrl, setImageUrl] = useState(IMAGE_PRESETS[0].url);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (conditionFilter !== 'all' && v.condition !== conditionFilter) return false;
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.brand.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q)
      );
    });
  }, [vehicles, search, conditionFilter, statusFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim() || !model.trim()) return;
    setSaving(true);
    try {
      const parsedPrice = Number(price.replace(/[^\d]/g, '')) || 0;
      const parsedMileage = condition === 'novo' ? 0 : Number(mileage.replace(/[^\d]/g, '')) || 0;
      const parsedYear = Number(year) || new Date().getFullYear();
      await onAddVehicle({
        title: `${model.trim()}`.slice(0, 140),
        brand: brand.trim().slice(0, 60),
        model: model.trim().slice(0, 80),
        year: parsedYear,
        condition,
        mileage: parsedMileage,
        price: parsedPrice,
        color: color.trim().slice(0, 40),
        transmission: transmission.trim().slice(0, 40),
        fuel: fuel.trim().slice(0, 40),
        status: 'disponivel',
        imageUrl: sanitizeImageUrl(imageUrl) || '',
        notes: notes.trim().slice(0, 600),
      });
      setBrand('');
      setModel('');
      setPrice('');
      setMileage('0');
      setColor('');
      setNotes('');
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar marca ou modelo"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {([
              ['all', 'Todos'],
              ['novo', 'Novos'],
              ['seminovo', 'Seminovos'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setConditionFilter(val)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  conditionFilter === val
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | VehicleStatus)}
            aria-label="Filtrar por status"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="all">Todos os status</option>
            <option value="disponivel">Disponível</option>
            <option value="reservado">Reservado</option>
            <option value="vendido">Vendido</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Cadastrar veículo
        </button>
      </div>

      <p className="text-xs text-slate-500">
        Apenas veículos com status <span className="font-medium text-slate-700">Disponível</span> são oferecidos automaticamente pelo robô SDR de IA no atendimento.
      </p>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center">
          <Car className="w-7 h-7 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700">Nenhum veículo encontrado</p>
          <p className="text-xs text-slate-500 mt-1">
            Cadastre seus modelos novos e seminovos para alimentar o SDR de IA.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((v) => {
            const safeUrl = sanitizeImageUrl(v.imageUrl);
            const showFallback = !safeUrl || brokenImages[v.id];
            return (
              <article
                key={v.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                  {showFallback ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500 p-4 text-center">
                      <Car className="w-8 h-8 mb-2 text-slate-400" />
                      <span className="text-xs font-medium">{v.brand} {v.model}</span>
                    </div>
                  ) : (
                    <img
                      src={safeUrl}
                      alt={v.title}
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenImages((prev) => ({ ...prev, [v.id]: true }))}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500">
                      {v.brand} · {v.condition === 'novo' ? 'Novo (0 km)' : `Seminovo · ${formatNumber(v.mileage)} km`} · {v.year}
                    </p>
                    <h3 className="text-base font-semibold text-slate-900 mt-1">{v.title}</h3>
                    <p className="font-mono text-lg font-semibold text-slate-900 mt-2 tabular-nums">
                      {formatCurrency(v.price)}
                    </p>
                    <p className="text-xs text-slate-500 mt-1.5">
                      {[v.transmission, v.fuel, v.color].filter(Boolean).join(' · ') || 'Detalhes básicos'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <select
                      value={v.status}
                      onChange={(e) => void onUpdateStatus(v.id, e.target.value as VehicleStatus)}
                      aria-label={`Status de ${v.title}`}
                      className={`text-xs font-medium px-2.5 py-1.5 rounded-lg border bg-white cursor-pointer ${
                        v.status === 'disponivel'
                          ? 'border-emerald-200 text-emerald-700'
                          : v.status === 'reservado'
                          ? 'border-amber-200 text-amber-700'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <option value="disponivel">Disponível</option>
                      <option value="reservado">Reservado</option>
                      <option value="vendido">Vendido</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => void onDeleteVehicle(v.id)}
                      title="Excluir veículo"
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add Vehicle Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Cadastrar veículo</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Marca *</label>
                  <input
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Ex.: Toyota"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Ano *</label>
                  <input
                    required
                    type="number"
                    min={1990}
                    max={2035}
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Modelo e versão *</label>
                <input
                  required
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="Ex.: Corolla Cross XRE 2.0 Flex"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Condição</label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as VehicleCondition)}
                    className="w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="novo">Novo (0 km)</option>
                    <option value="seminovo">Seminovo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Km</label>
                  <input
                    type="number"
                    min={0}
                    disabled={condition === 'novo'}
                    value={condition === 'novo' ? '0' : mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg font-mono disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Preço (R$) *</label>
                  <input
                    required
                    type="text"
                    inputMode="numeric"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="184900"
                    className="w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Cor</label>
                  <input
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="Branco"
                    className="w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Câmbio</label>
                  <input
                    value={transmission}
                    onChange={(e) => setTransmission(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Combustível</label>
                  <input
                    value={fuel}
                    onChange={(e) => setFuel(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Foto de vitrine</label>
                <select
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {IMAGE_PRESETS.map((p) => (
                    <option key={p.url} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Observações</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Único dono, revisões em dia, garantia de fábrica..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Salvando...' : 'Salvar veículo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
