import React, { useEffect, useState } from 'react';
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc
} from 'firebase/firestore';
import {
  LayoutDashboard,
  Users,
  Calendar,
  Scissors,
  UserCog,
  Package,
  Boxes,
  ShoppingBag,
  Tag,
  DollarSign,
  BarChart3,
  Settings,
  MessageSquare,
  Bell
} from 'lucide-react';
import { db } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  getWhatsAppSettings,
  saveWhatsAppSettings,
  updateAppointmentStatus,
  uploadProductImage
} from '../services/firestoreService';
import {
  AdminNotification,
  Appointment,
  AppointmentStatus,
  ClientProfile,
  Order,
  OrderStatus,
  Product,
  Promotion,
  Review,
  SalonService,
  StaffMember,
  WhatsAppSettings
} from '../types';

type MenuSection =
  | 'dashboard'
  | 'clientes'
  | 'agendamentos'
  | 'servicos'
  | 'profissionais'
  | 'produtos'
  | 'estoque'
  | 'pedidos'
  | 'promocoes'
  | 'financeiro'
  | 'relatorios'
  | 'configuracoes';

export const AdminDashboardPage: React.FC = () => {
  const { role } = useAuth();
  const [section, setSection] = useState<MenuSection>('dashboard');

  // Dados reais do Firestore
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<SalonService[]>([]);
  const [employees, setEmployees] = useState<StaffMember[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);

  // Configurações WhatsApp
  const [wppConfig, setWppConfig] = useState<WhatsAppSettings>({
    numeroOficialSalao: '',
    nomeEstabelecimento: '',
    notificacoesAtivas: false,
    alertarNovoCadastro: true,
    alertarLogin: true,
    alertarAgendamento: true,
    intervaloMinimoMinutos: 5,
    nomeTemplateMeta: 'alerta_acesso_cliente'
  });

  // Formulários de cadastro rápido
  const [newService, setNewService] = useState({
    nome: '',
    descricao: '',
    categoria: 'Cabelo',
    duracaoMinutos: 60,
    preco: 0
  });
  const [newEmployee, setNewEmployee] = useState({
    nome: '',
    email: '',
    telefone: '',
    role: 'funcionario' as 'admin_principal' | 'gerente' | 'funcionario'
  });
  const [newProduct, setNewProduct] = useState({
    nome: '',
    descricao: '',
    categoria: 'Finalizadores',
    preco: 0,
    precoPromocional: 0,
    estoque: 10,
    estoqueMinimo: 3,
    imagemUrl: ''
  });
  const [productFile, setProductFile] = useState<File | null>(null);
  const [newPromo, setNewPromo] = useState({
    titulo: '',
    codigoCupom: '',
    descontoPercentual: 10,
    validade: ''
  });
  const [statusBanner, setStatusBanner] = useState('');

  // Permissões por nível
  const canManageFinanceAndConfig = role === 'admin_principal';
  const canManageCatalogAndTeam = role === 'admin_principal' || role === 'gerente';

  async function loadAllAdminData() {
    if (!db) return;
    const [cliS, appS, srvS, empS, prdS, ordS, prmS, revS, notS, wpp] = await Promise.all([
      getDocs(collection(db, 'clients')),
      getDocs(collection(db, 'appointments')),
      getDocs(collection(db, 'services')),
      getDocs(collection(db, 'employees')),
      getDocs(collection(db, 'products')),
      getDocs(collection(db, 'orders')),
      getDocs(collection(db, 'promotions')),
      getDocs(collection(db, 'reviews')),
      getDocs(collection(db, 'notifications')),
      getWhatsAppSettings()
    ]);

    setClients(cliS.docs.map((d) => d.data() as ClientProfile));
    setAppointments(appS.docs.map((d) => ({ id: d.id, ...d.data() } as Appointment)));
    setServices(srvS.docs.map((d) => ({ id: d.id, ...d.data() } as SalonService)));
    setEmployees(empS.docs.map((d) => ({ id: d.id, ...d.data() } as StaffMember)));
    setProducts(prdS.docs.map((d) => ({ id: d.id, ...d.data() } as Product)));
    setOrders(ordS.docs.map((d) => ({ id: d.id, ...d.data() } as Order)));
    setPromotions(prmS.docs.map((d) => ({ id: d.id, ...d.data() } as Promotion)));
    setReviews(revS.docs.map((d) => ({ id: d.id, ...d.data() } as Review)));
    setNotifications(notS.docs.map((d) => ({ id: d.id, ...d.data() } as AdminNotification)));
    setWppConfig(wpp);
  }

  useEffect(() => {
    loadAllAdminData();
  }, []);

  // Métricas reais do Dashboard
  const todayStr = new Date().toISOString().split('T')[0];
  const todayAppointments = appointments.filter((a) => a.data === todayStr);
  const upcomingAppointments = appointments.filter(
    (a) => a.data >= todayStr && a.status !== 'Cancelado'
  );
  const lowStockProducts = products.filter((p) => p.estoque <= p.estoqueMinimo);
  const faturamentoPedidos = orders
    .filter((o) => o.status !== 'Cancelado')
    .reduce((sum, o) => sum + o.total, 0);
  const faturamentoServicos = appointments
    .filter((a) => a.status === 'Concluido')
    .reduce((sum, a) => sum + a.valor, 0);
  const faturamentoTotal = faturamentoPedidos + faturamentoServicos;

  const menuItems: { id: MenuSection; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'clientes', label: 'Clientes', icon: <Users className="w-4 h-4" /> },
    { id: 'agendamentos', label: 'Agendamentos', icon: <Calendar className="w-4 h-4" /> },
    { id: 'servicos', label: 'Serviços', icon: <Scissors className="w-4 h-4" /> },
    { id: 'profissionais', label: 'Profissionais', icon: <UserCog className="w-4 h-4" /> },
    { id: 'produtos', label: 'Produtos', icon: <Package className="w-4 h-4" /> },
    { id: 'estoque', label: 'Estoque', icon: <Boxes className="w-4 h-4" /> },
    { id: 'pedidos', label: 'Pedidos', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'promocoes', label: 'Promoções', icon: <Tag className="w-4 h-4" /> },
    { id: 'financeiro', label: 'Financeiro', icon: <DollarSign className="w-4 h-4" /> },
    { id: 'relatorios', label: 'Relatórios', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'configuracoes', label: 'Configurações', icon: <Settings className="w-4 h-4" /> }
  ];

  // Handlers CRUD
  async function handleAddService(e: React.FormEvent) {
    e.preventDefault();
    if (!db || !canManageCatalogAndTeam) return;
    await addDoc(collection(db, 'services'), { ...newService, ativo: true });
    setNewService({ nome: '', descricao: '', categoria: 'Cabelo', duracaoMinutos: 60, preco: 0 });
    setStatusBanner('Serviço cadastrado com sucesso!');
    loadAllAdminData();
  }

  async function handleAddEmployee(e: React.FormEvent) {
    e.preventDefault();
    if (!db || !canManageCatalogAndTeam) return;
    await addDoc(collection(db, 'employees'), {
      ...newEmployee,
      especialidades: [],
      ativo: true,
      criadoEm: new Date().toISOString()
    });
    setNewEmployee({ nome: '', email: '', telefone: '', role: 'funcionario' });
    setStatusBanner('Profissional cadastrado!');
    loadAllAdminData();
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!db || !canManageCatalogAndTeam) return;
    let finalImageUrl = newProduct.imagemUrl;
    if (productFile) {
      finalImageUrl = await uploadProductImage(productFile);
    }
    await addDoc(collection(db, 'products'), {
      ...newProduct,
      imagemUrl: finalImageUrl,
      ativo: true
    });
    setNewProduct({
      nome: '',
      descricao: '',
      categoria: 'Finalizadores',
      preco: 0,
      precoPromocional: 0,
      estoque: 10,
      estoqueMinimo: 3,
      imagemUrl: ''
    });
    setProductFile(null);
    setStatusBanner('Produto adicionado à loja!');
    loadAllAdminData();
  }

  async function handleAddPromotion(e: React.FormEvent) {
    e.preventDefault();
    if (!db || !canManageCatalogAndTeam) return;
    await addDoc(collection(db, 'promotions'), { ...newPromo, ativa: true });
    setNewPromo({ titulo: '', codigoCupom: '', descontoPercentual: 10, validade: '' });
    setStatusBanner('Promoção criada!');
    loadAllAdminData();
  }

  async function handleSaveWhatsApp(e: React.FormEvent) {
    e.preventDefault();
    if (!canManageFinanceAndConfig) return;
    await saveWhatsAppSettings(wppConfig);
    setStatusBanner('Configurações da WhatsApp Business Cloud API salvas no Firestore!');
  }

  return (
    <div className="min-h-screen flex bg-stone-100">
      {/* MENU LATERAL */}
      <aside className="w-64 bg-brand-900 text-stone-200 flex flex-col shrink-0">
        <div className="p-5 border-b border-brand-700">
          <p className="text-xs uppercase tracking-wider text-brand-100 font-semibold">
            Painel Administrativo
          </p>
          <p className="text-xs text-stone-400 mt-1">
            Nível: <span className="text-emerald-400 font-semibold">{role}</span>
          </p>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setSection(item.id);
                setStatusBanner('');
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                section === item.id
                  ? 'bg-brand-500 text-white'
                  : 'hover:bg-white/10 text-stone-300'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      {/* CONTEÚDO PRINCIPAL */}
      <main className="flex-1 p-6 sm:p-8 overflow-y-auto space-y-6">
        {statusBanner && (
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-xl text-sm font-medium">
            {statusBanner}
          </div>
        )}

        {/* 1. DASHBOARD */}
        {section === 'dashboard' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold text-stone-900">Visão Geral do Negócio</h1>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-stone-200">
                <p className="text-xs text-stone-500">Total de Clientes</p>
                <p className="text-2xl font-bold text-brand-900 mt-1">{clients.length}</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-stone-200">
                <p className="text-xs text-stone-500">Agendamentos Hoje / Próximos</p>
                <p className="text-2xl font-bold text-brand-900 mt-1">
                  {todayAppointments.length} / {upcomingAppointments.length}
                </p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-stone-200">
                <p className="text-xs text-stone-500">Faturamento Registrado</p>
                <p className="text-2xl font-bold text-emerald-700 mt-1">
                  R$ {faturamentoTotal.toFixed(2)}
                </p>
                <p className="text-[11px] text-stone-400">
                  {orders.length} vendas na loja + serviços concluídos
                </p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-stone-200">
                <p className="text-xs text-stone-500">Produtos com Estoque Baixo</p>
                <p className="text-2xl font-bold text-amber-600 mt-1">{lowStockProducts.length}</p>
              </div>
            </div>

            {/* GRÁFICOS VISUAIS E ATIVIDADES */}
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-4">
                <h2 className="font-bold text-base">Distribuição de Receita & Serviços Procurados</h2>
                <div className="space-y-3 text-xs">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Loja Virtual ({orders.length} pedidos)</span>
                      <span className="font-bold">R$ {faturamentoPedidos.toFixed(2)}</span>
                    </div>
                    <div className="w-full bg-stone-100 h-3 rounded-full overflow-hidden">
                      <div
                        className="bg-brand-700 h-full"
                        style={{
                          width: `${
                            faturamentoTotal > 0 ? (faturamentoPedidos / faturamentoTotal) * 100 : 0
                          }%`
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Serviços Concluídos</span>
                      <span className="font-bold">R$ {faturamentoServicos.toFixed(2)}</span>
                    </div>
                    <div className="w-full bg-stone-100 h-3 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-600 h-full"
                        style={{
                          width: `${
                            faturamentoTotal > 0 ? (faturamentoServicos / faturamentoTotal) * 100 : 0
                          }%`
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-3">
                <h2 className="font-bold text-base flex items-center gap-2">
                  <Bell className="w-4 h-4 text-brand-700" />
                  Últimas Atividades e Notificações
                </h2>
                {notifications.length === 0 ? (
                  <p className="text-xs text-stone-500">Nenhuma atividade registrada ainda.</p>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto">
                    {notifications.slice(0, 8).map((n) => (
                      <div key={n.id} className="p-2.5 bg-stone-50 rounded-lg text-xs">
                        <p className="font-semibold text-stone-900">{n.titulo}</p>
                        <p className="text-stone-600">{n.mensagem}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. CLIENTES */}
        {section === 'clientes' && (
          <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-4">
            <h1 className="text-xl font-bold">Clientes Cadastrados ({clients.length})</h1>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-100 text-stone-600 uppercase">
                  <tr>
                    <th className="p-3">Nome</th>
                    <th className="p-3">WhatsApp</th>
                    <th className="p-3">E-mail</th>
                    <th className="p-3">Consent. WhatsApp</th>
                    <th className="p-3">LGPD Exclusão</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {clients.map((c) => (
                    <tr key={c.uid}>
                      <td className="p-3 font-semibold">{c.nomeCompleto}</td>
                      <td className="p-3">{c.telefoneWhatsapp}</td>
                      <td className="p-3">{c.email}</td>
                      <td className="p-3">{c.consentimentoWhatsapp ? 'Autorizado' : 'Não'}</td>
                      <td className="p-3">
                        {c.solicitacaoExclusao?.solicitado ? (
                          <span className="text-red-600 font-bold">Solicitada</span>
                        ) : (
                          'Ativo'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. AGENDAMENTOS */}
        {section === 'agendamentos' && (
          <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-4">
            <h1 className="text-xl font-bold">Gerenciamento de Agendamentos</h1>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-100 text-stone-600 uppercase">
                  <tr>
                    <th className="p-3">Cliente</th>
                    <th className="p-3">Serviço</th>
                    <th className="p-3">Profissional</th>
                    <th className="p-3">Data / Hora</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {appointments.map((appt) => (
                    <tr key={appt.id}>
                      <td className="p-3 font-semibold">
                        {appt.clientNome}
                        <span className="block text-stone-400 font-normal">{appt.clientTelefone}</span>
                      </td>
                      <td className="p-3">{appt.serviceNome}</td>
                      <td className="p-3">{appt.employeeNome}</td>
                      <td className="p-3">
                        {appt.data} às {appt.horario}
                      </td>
                      <td className="p-3">
                        <select
                          value={appt.status}
                          onChange={async (e) => {
                            await updateAppointmentStatus(
                              appt,
                              e.target.value as AppointmentStatus
                            );
                            loadAllAdminData();
                          }}
                          className="border border-stone-300 rounded px-2 py-1"
                        >
                          {(['Pendente', 'Confirmado', 'Concluido', 'Cancelado'] as AppointmentStatus[]).map(
                            (st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            )
                          )}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. SERVIÇOS */}
        {section === 'servicos' && (
          <div className="space-y-6">
            {canManageCatalogAndTeam && (
              <form
                onSubmit={handleAddService}
                className="bg-white p-6 rounded-2xl border border-stone-200 grid sm:grid-cols-5 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs font-semibold mb-1">Nome do Serviço</label>
                  <input
                    required
                    value={newService.nome}
                    onChange={(e) => setNewService({ ...newService, nome: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Categoria</label>
                  <input
                    value={newService.categoria}
                    onChange={(e) => setNewService({ ...newService, categoria: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Duração (min)</label>
                  <input
                    type="number"
                    value={newService.duracaoMinutos}
                    onChange={(e) =>
                      setNewService({ ...newService, duracaoMinutos: Number(e.target.value) })
                    }
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Preço (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newService.preco}
                    onChange={(e) => setNewService({ ...newService, preco: Number(e.target.value) })}
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="bg-brand-700 text-white py-2 px-4 rounded-lg text-xs font-semibold"
                >
                  Adicionar Serviço
                </button>
              </form>
            )}

            <div className="bg-white p-6 rounded-2xl border border-stone-200">
              <h2 className="font-bold text-base mb-4">Serviços Cadastrados</h2>
              <div className="divide-y text-xs">
                {services.map((s) => (
                  <div key={s.id} className="py-3 flex justify-between items-center">
                    <div>
                      <p className="font-bold">{s.nome}</p>
                      <p className="text-stone-500">
                        {s.categoria} • {s.duracaoMinutos} min • R$ {s.preco.toFixed(2)}
                      </p>
                    </div>
                    {canManageCatalogAndTeam && (
                      <button
                        onClick={async () => {
                          if (!db) return;
                          await deleteDoc(doc(db, 'services', s.id));
                          loadAllAdminData();
                        }}
                        className="text-red-600 hover:underline"
                      >
                        Excluir
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 5. PROFISSIONAIS */}
        {section === 'profissionais' && (
          <div className="space-y-6">
            {canManageCatalogAndTeam && (
              <form
                onSubmit={handleAddEmployee}
                className="bg-white p-6 rounded-2xl border border-stone-200 grid sm:grid-cols-5 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs font-semibold mb-1">Nome</label>
                  <input
                    required
                    value={newEmployee.nome}
                    onChange={(e) => setNewEmployee({ ...newEmployee, nome: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">E-mail</label>
                  <input
                    type="email"
                    required
                    value={newEmployee.email}
                    onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Telefone</label>
                  <input
                    required
                    value={newEmployee.telefone}
                    onChange={(e) => setNewEmployee({ ...newEmployee, telefone: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Nível de Acesso</label>
                  <select
                    value={newEmployee.role}
                    onChange={(e) =>
                      setNewEmployee({ ...newEmployee, role: e.target.value as any })
                    }
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  >
                    <option value="funcionario">Funcionário</option>
                    <option value="gerente">Gerente</option>
                    {role === 'admin_principal' && (
                      <option value="admin_principal">Administrador Principal</option>
                    )}
                  </select>
                </div>
                <button
                  type="submit"
                  className="bg-brand-700 text-white py-2 px-4 rounded-lg text-xs font-semibold"
                >
                  Cadastrar Equipe
                </button>
              </form>
            )}

            <div className="bg-white p-6 rounded-2xl border border-stone-200">
              <h2 className="font-bold text-base mb-4">Equipe & Permissões</h2>
              <div className="divide-y text-xs">
                {employees.map((emp) => (
                  <div key={emp.id} className="py-3 flex justify-between items-center">
                    <div>
                      <p className="font-bold">{emp.nome}</p>
                      <p className="text-stone-500">
                        {emp.email} • Cargo: {emp.role}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 6. PRODUTOS */}
        {section === 'produtos' && (
          <div className="space-y-6">
            {canManageCatalogAndTeam && (
              <form
                onSubmit={handleAddProduct}
                className="bg-white p-6 rounded-2xl border border-stone-200 grid sm:grid-cols-3 gap-4"
              >
                <div>
                  <label className="block text-xs font-semibold mb-1">Nome do Produto</label>
                  <input
                    required
                    value={newProduct.nome}
                    onChange={(e) => setNewProduct({ ...newProduct, nome: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Preço Normal (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newProduct.preco}
                    onChange={(e) => setNewProduct({ ...newProduct, preco: Number(e.target.value) })}
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Preço com Desconto (opcional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={newProduct.precoPromocional}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, precoPromocional: Number(e.target.value) })
                    }
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Estoque Inicial</label>
                  <input
                    type="number"
                    required
                    value={newProduct.estoque}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, estoque: Number(e.target.value) })
                    }
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Upload Imagem (Firebase Storage)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setProductFile(e.target.files?.[0] || null)}
                    className="w-full text-xs"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full bg-brand-700 text-white py-2.5 rounded-lg text-xs font-semibold"
                  >
                    Salvar Produto
                  </button>
                </div>
              </form>
            )}

            <div className="bg-white p-6 rounded-2xl border border-stone-200">
              <h2 className="font-bold text-base mb-4">Catálogo da Loja</h2>
              <div className="divide-y text-xs">
                {products.map((p) => (
                  <div key={p.id} className="py-3 flex justify-between items-center">
                    <div>
                      <p className="font-bold">{p.nome}</p>
                      <p className="text-stone-500">
                        Preço: R$ {p.preco.toFixed(2)} • Estoque: {p.estoque} un.
                      </p>
                    </div>
                    {canManageCatalogAndTeam && (
                      <button
                        onClick={async () => {
                          if (!db) return;
                          await deleteDoc(doc(db, 'products', p.id));
                          loadAllAdminData();
                        }}
                        className="text-red-600 hover:underline"
                      >
                        Excluir
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 7. ESTOQUE */}
        {section === 'estoque' && (
          <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-4">
            <h1 className="text-xl font-bold">Controle de Estoque</h1>
            <div className="divide-y text-xs">
              {products.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="font-bold">{p.nome}</p>
                    <p className="text-stone-500">Mínimo recomendado: {p.estoqueMinimo} un.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-bold px-2.5 py-1 rounded ${
                        p.estoque <= p.estoqueMinimo
                          ? 'bg-red-100 text-red-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {p.estoque} un.
                    </span>
                    {canManageCatalogAndTeam && (
                      <button
                        onClick={async () => {
                          if (!db) return;
                          await updateDoc(doc(db, 'products', p.id), { estoque: p.estoque + 5 });
                          loadAllAdminData();
                        }}
                        className="px-2.5 py-1 bg-stone-200 rounded font-semibold"
                      >
                        +5 Repor
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 8. PEDIDOS */}
        {section === 'pedidos' && (
          <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-4">
            <h1 className="text-xl font-bold">Pedidos da Loja Virtual</h1>
            <div className="divide-y text-xs">
              {orders.map((ord) => (
                <div key={ord.id} className="py-3 flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <p className="font-bold">
                      #{ord.id.slice(0, 8)} — {ord.clientNome} ({ord.clientTelefone})
                    </p>
                    <p className="text-stone-500">Total: R$ {ord.total.toFixed(2)}</p>
                  </div>
                  <select
                    value={ord.status}
                    onChange={async (e) => {
                      if (!db) return;
                      await updateDoc(doc(db, 'orders', ord.id), {
                        status: e.target.value as OrderStatus
                      });
                      loadAllAdminData();
                    }}
                    className="border rounded px-2.5 py-1.5"
                  >
                    {(
                      [
                        'Aguardando Pagamento',
                        'Em Separação',
                        'Enviado',
                        'Entregue',
                        'Cancelado'
                      ] as OrderStatus[]
                    ).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 9. PROMOÇÕES */}
        {section === 'promocoes' && (
          <div className="space-y-6">
            {canManageCatalogAndTeam && (
              <form
                onSubmit={handleAddPromotion}
                className="bg-white p-6 rounded-2xl border border-stone-200 grid sm:grid-cols-5 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs font-semibold mb-1">Título</label>
                  <input
                    required
                    value={newPromo.titulo}
                    onChange={(e) => setNewPromo({ ...newPromo, titulo: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Cupom</label>
                  <input
                    required
                    value={newPromo.codigoCupom}
                    onChange={(e) =>
                      setNewPromo({ ...newPromo, codigoCupom: e.target.value.toUpperCase() })
                    }
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Desconto (%)</label>
                  <input
                    type="number"
                    required
                    value={newPromo.descontoPercentual}
                    onChange={(e) =>
                      setNewPromo({ ...newPromo, descontoPercentual: Number(e.target.value) })
                    }
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Validade</label>
                  <input
                    type="date"
                    required
                    value={newPromo.validade}
                    onChange={(e) => setNewPromo({ ...newPromo, validade: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="bg-brand-700 text-white py-2 px-4 rounded-lg text-xs font-semibold"
                >
                  Criar Promoção
                </button>
              </form>
            )}
            <div className="bg-white p-6 rounded-2xl border border-stone-200 text-xs divide-y">
              {promotions.map((p) => (
                <div key={p.id} className="py-3 flex justify-between">
                  <span>
                    <strong>{p.titulo}</strong> — Cupom: <code>{p.codigoCupom}</code> (
                    {p.descontoPercentual}% OFF até {p.validade})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 10. FINANCEIRO */}
        {section === 'financeiro' && (
          <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-4">
            <h1 className="text-xl font-bold">Resumo Financeiro</h1>
            {!canManageFinanceAndConfig ? (
              <p className="text-sm text-red-600">
                Apenas o Administrador Principal possui acesso aos dados financeiros consolidados.
              </p>
            ) : (
              <div className="grid sm:grid-cols-3 gap-4 text-sm">
                <div className="p-4 bg-stone-50 rounded-xl">
                  <p className="text-xs text-stone-500">Receita Loja Virtual</p>
                  <p className="text-xl font-bold">R$ {faturamentoPedidos.toFixed(2)}</p>
                </div>
                <div className="p-4 bg-stone-50 rounded-xl">
                  <p className="text-xs text-stone-500">Receita Serviços Concluídos</p>
                  <p className="text-xl font-bold">R$ {faturamentoServicos.toFixed(2)}</p>
                </div>
                <div className="p-4 bg-emerald-50 rounded-xl">
                  <p className="text-xs text-emerald-700">Faturamento Total Consolidado</p>
                  <p className="text-xl font-bold text-emerald-900">
                    R$ {faturamentoTotal.toFixed(2)}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 11. RELATÓRIOS & AVALIAÇÕES */}
        {section === 'relatorios' && (
          <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-4">
            <h1 className="text-xl font-bold">Relatórios Operacionais & Moderação de Avaliações</h1>
            <p className="text-xs text-stone-600">
              Clientes com consentimento ativo para WhatsApp:{' '}
              <strong>{clients.filter((c) => c.consentimentoWhatsapp).length}</strong> de{' '}
              {clients.length}.
            </p>
            <div className="divide-y text-xs">
              {reviews.map((r) => (
                <div key={r.id} className="py-3 flex justify-between items-center">
                  <div>
                    <p className="font-bold">
                      {r.clientNome} ({r.nota}/5)
                    </p>
                    <p className="text-stone-600">{r.comentario}</p>
                  </div>
                  <button
                    onClick={async () => {
                      if (!db) return;
                      await updateDoc(doc(db, 'reviews', r.id), { aprovada: !r.aprovada });
                      loadAllAdminData();
                    }}
                    className="px-3 py-1 rounded bg-stone-200 font-semibold"
                  >
                    {r.aprovada ? 'Ocultar' : 'Aprovar'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 12. CONFIGURAÇÕES DO WHATSAPP & SALÃO */}
        {section === 'configuracoes' && (
          <div className="bg-white p-6 rounded-2xl border border-stone-200 max-w-2xl space-y-5">
            <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
              <MessageSquare className="w-5 h-5 text-emerald-600" />
              <div>
                <h1 className="text-lg font-bold">
                  CONFIGURAÇÕES DO WHATSAPP (Business Cloud API)
                </h1>
                <p className="text-xs text-stone-500">
                  Tokens da Meta permanecem protegidos exclusivamente nas Secrets do Cloudflare
                  Worker.
                </p>
              </div>
            </div>

            {!canManageFinanceAndConfig ? (
              <p className="text-sm text-red-600">
                Somente o Administrador Principal pode alterar as configurações oficiais do WhatsApp.
              </p>
            ) : (
              <form onSubmit={handleSaveWhatsApp} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1">
                    Número Oficial do WhatsApp do Salão (com DDI + DDD, ex.: 5532999999999)
                  </label>
                  <input
                    type="text"
                    required
                    value={wppConfig.numeroOficialSalao}
                    onChange={(e) =>
                      setWppConfig({ ...wppConfig, numeroOficialSalao: e.target.value })
                    }
                    placeholder="5532999999999"
                    className="w-full border border-stone-300 rounded-lg px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Nome do Estabelecimento</label>
                  <input
                    type="text"
                    required
                    value={wppConfig.nomeEstabelecimento}
                    onChange={(e) =>
                      setWppConfig({ ...wppConfig, nomeEstabelecimento: e.target.value })
                    }
                    className="w-full border border-stone-300 rounded-lg px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">
                    Nome do Modelo (Template) Aprovado na Meta Business
                  </label>
                  <input
                    type="text"
                    required
                    value={wppConfig.nomeTemplateMeta}
                    onChange={(e) =>
                      setWppConfig({ ...wppConfig, nomeTemplateMeta: e.target.value })
                    }
                    className="w-full border border-stone-300 rounded-lg px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">
                    Proteção contra repetição: intervalo mínimo entre alertas do mesmo cliente (min)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    value={wppConfig.intervaloMinimoMinutos}
                    onChange={(e) =>
                      setWppConfig({
                        ...wppConfig,
                        intervaloMinimoMinutos: Number(e.target.value)
                      })
                    }
                    className="w-full border border-stone-300 rounded-lg px-3 py-2"
                  />
                </div>

                <div className="space-y-2 pt-2 border-t border-stone-100">
                  <label className="flex items-center gap-2 font-semibold text-stone-900">
                    <input
                      type="checkbox"
                      checked={wppConfig.notificacoesAtivas}
                      onChange={(e) =>
                        setWppConfig({ ...wppConfig, notificacoesAtivas: e.target.checked })
                      }
                    />
                    <span>Ativar notificações automáticas via WhatsApp Business Cloud API</span>
                  </label>

                  <label className="flex items-center gap-2 pl-5">
                    <input
                      type="checkbox"
                      checked={wppConfig.alertarNovoCadastro}
                      onChange={(e) =>
                        setWppConfig({ ...wppConfig, alertarNovoCadastro: e.target.checked })
                      }
                    />
                    <span>Notificar quando um novo cliente criar conta</span>
                  </label>

                  <label className="flex items-center gap-2 pl-5">
                    <input
                      type="checkbox"
                      checked={wppConfig.alertarLogin}
                      onChange={(e) =>
                        setWppConfig({ ...wppConfig, alertarLogin: e.target.checked })
                      }
                    />
                    <span>Notificar quando um cliente realizar login</span>
                  </label>

                  <label className="flex items-center gap-2 pl-5">
                    <input
                      type="checkbox"
                      checked={wppConfig.alertarAgendamento}
                      onChange={(e) =>
                        setWppConfig({ ...wppConfig, alertarAgendamento: e.target.checked })
                      }
                    />
                    <span>Notificar novos agendamentos</span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-2.5 rounded-xl font-semibold"
                >
                  Salvar Configurações do WhatsApp
                </button>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  );
};