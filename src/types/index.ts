export type UserRole = 'cliente' | 'admin_principal' | 'gerente' | 'funcionario';

export interface ClientProfile {
  uid: string;
  nomeCompleto: string;
  email: string;
  telefoneWhatsapp: string;
  dataNascimento?: string;
  aceiteTermosEm: string;
  consentimentoWhatsapp: boolean;
  preferenciasComunicacao: {
    whatsappAgendamentos: boolean;
    whatsappPromocoes: boolean;
    emailNovidades: boolean;
  };
  solicitacaoExclusao?: {
    solicitado: boolean;
    dataSolicitacao: string;
    motivo?: string;
  };
  criadoEm: string;
  atualizadoEm: string;
}

export interface StaffMember {
  id: string;
  uid?: string;
  nome: string;
  email: string;
  telefone: string;
  especialidades: string[];
  role: Exclude<UserRole, 'cliente'>;
  ativo: boolean;
  criadoEm: string;
}

export interface SalonService {
  id: string;
  nome: string;
  descricao: string;
  duracaoMinutos: number;
  preco: number;
  categoria: string;
  ativo: boolean;
}

export interface Product {
  id: string;
  nome: string;
  descricao: string;
  categoria: string;
  preco: number;
  precoPromocional?: number;
  estoque: number;
  estoqueMinimo: number;
  imagemUrl: string;
  ativo: boolean;
}

export type AppointmentStatus = 'Pendente' | 'Confirmado' | 'Concluido' | 'Cancelado';

export interface Appointment {
  id: string;
  clientId: string;
  clientNome: string;
  clientTelefone: string;
  serviceId: string;
  serviceNome: string;
  employeeId: string;
  employeeNome: string;
  data: string; // YYYY-MM-DD
  horario: string; // HH:mm
  slotKey: string; // employeeId_data_horario
  valor: number;
  status: AppointmentStatus;
  observacoes?: string;
  criadoEm: string;
}

export type OrderStatus =
  | 'Aguardando Pagamento'
  | 'Em Separação'
  | 'Enviado'
  | 'Entregue'
  | 'Cancelado';

export interface OrderItem {
  productId: string;
  nome: string;
  quantidade: number;
  precoUnitario: number;
}

export interface Order {
  id: string;
  clientId: string;
  clientNome: string;
  clientTelefone: string;
  itens: OrderItem[];
  total: number;
  cupomAplicado?: string;
  status: OrderStatus;
  criadoEm: string;
}

export interface Promotion {
  id: string;
  titulo: string;
  codigoCupom: string;
  descontoPercentual: number;
  validade: string;
  ativa: boolean;
}

export interface Review {
  id: string;
  clientNome: string;
  nota: number;
  comentario: string;
  aprovada: boolean;
  criadoEm: string;
}

export interface WhatsAppSettings {
  numeroOficialSalao: string;
  nomeEstabelecimento: string;
  notificacoesAtivas: boolean;
  alertarNovoCadastro: boolean;
  alertarLogin: boolean;
  alertarAgendamento: boolean;
  intervaloMinimoMinutos: number;
  nomeTemplateMeta: string;
}

export interface AdminNotification {
  id: string;
  tipo: 'cadastro' | 'login' | 'agendamento' | 'pedido' | 'exclusao_conta';
  titulo: string;
  mensagem: string;
  lida: boolean;
  criadoEm: string;
}