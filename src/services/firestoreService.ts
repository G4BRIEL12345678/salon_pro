import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
  query,
  where,
  orderBy,
  runTransaction,
  serverTimestamp
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../config/firebase';
import {
  Appointment,
  AppointmentStatus,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Promotion,
  Review,
  SalonService,
  StaffMember,
  WhatsAppSettings
} from '../types';

function requireDb() {
  if (!db) throw new Error('Firebase não configurado. Preencha o arquivo .env.');
  return db;
}

// --- AGENDAMENTOS COM TRAVA CONTRA DUPLICIDADE ---
export async function createAppointmentSafe(
  data: Omit<Appointment, 'id' | 'slotKey' | 'criadoEm' | 'status'>
): Promise<string> {
  const firestore = requireDb();
  const slotKey = `${data.employeeId}_${data.data}_${data.horario}`;
  const lockRef = doc(firestore, 'appointment_locks', slotKey);
  const apptRef = doc(collection(firestore, 'appointments'));
  const notifRef = doc(collection(firestore, 'notifications'));

  await runTransaction(firestore, async (tx) => {
    const lockSnap = await tx.get(lockRef);
    if (lockSnap.exists() && lockSnap.data().ativo === true) {
      throw new Error('Este horário já está reservado para este profissional. Escolha outro horário.');
    }

    const criadoEm = new Date().toISOString();

    tx.set(lockRef, {
      ativo: true,
      appointmentId: apptRef.id,
      employeeId: data.employeeId,
      data: data.data,
      horario: data.horario
    });

    tx.set(apptRef, {
      ...data,
      id: apptRef.id,
      slotKey,
      status: 'Pendente' as AppointmentStatus,
      criadoEm
    });

    tx.set(notifRef, {
      id: notifRef.id,
      tipo: 'agendamento',
      titulo: 'Novo agendamento recebido',
      mensagem: `${data.clientNome} agendou ${data.serviceNome} com ${data.employeeNome} em ${data.data} às ${data.horario}.`,
      lida: false,
      criadoEm
    });
  });

  return apptRef.id;
}

export async function updateAppointmentStatus(
  appointment: Appointment,
  newStatus: AppointmentStatus,
  novaData?: string,
  novoHorario?: string
): Promise<void> {
  const firestore = requireDb();
  const apptRef = doc(firestore, 'appointments', appointment.id);
  const oldLockRef = doc(firestore, 'appointment_locks', appointment.slotKey);

  if (newStatus === 'Cancelado') {
    await updateDoc(apptRef, { status: 'Cancelado' });
    await deleteDoc(oldLockRef).catch(() => {});
    return;
  }

  if (novaData && novoHorario && (novaData !== appointment.data || novoHorario !== appointment.horario)) {
    const newSlotKey = `${appointment.employeeId}_${novaData}_${novoHorario}`;
    const newLockRef = doc(firestore, 'appointment_locks', newSlotKey);

    await runTransaction(firestore, async (tx) => {
      const newLockSnap = await tx.get(newLockRef);
      if (newLockSnap.exists() && newLockSnap.data().ativo === true) {
        throw new Error('O novo horário selecionado já está ocupado.');
      }
      tx.delete(oldLockRef);
      tx.set(newLockRef, {
        ativo: true,
        appointmentId: appointment.id,
        employeeId: appointment.employeeId,
        data: novaData,
        horario: novoHorario
      });
      tx.update(apptRef, {
        data: novaData,
        horario: novoHorario,
        slotKey: newSlotKey,
        status: newStatus
      });
    });
    return;
  }

  await updateDoc(apptRef, { status: newStatus });
}

// --- PEDIDOS E BAIXA AUTOMÁTICA DE ESTOQUE ---
export async function createStoreOrder(params: {
  clientId: string;
  clientNome: string;
  clientTelefone: string;
  itens: OrderItem[];
  total: number;
  cupomAplicado?: string;
}): Promise<string> {
  const firestore = requireDb();
  const orderRef = doc(collection(firestore, 'orders'));
  const notifRef = doc(collection(firestore, 'notifications'));

  await runTransaction(firestore, async (tx) => {
    for (const item of params.itens) {
      const prodRef = doc(firestore, 'products', item.productId);
      const prodSnap = await tx.get(prodRef);
      if (!prodSnap.exists()) {
        throw new Error(`Produto ${item.nome} não encontrado.`);
      }
      const estoqueAtual = Number(prodSnap.data().estoque || 0);
      if (estoqueAtual < item.quantidade) {
        throw new Error(`Estoque insuficiente para ${item.nome} (disponível: ${estoqueAtual}).`);
      }
      tx.update(prodRef, { estoque: estoqueAtual - item.quantidade });
    }

    const criadoEm = new Date().toISOString();
    tx.set(orderRef, {
      id: orderRef.id,
      ...params,
      status: 'Aguardando Pagamento' as OrderStatus,
      criadoEm
    });

    tx.set(notifRef, {
      id: notifRef.id,
      tipo: 'pedido',
      titulo: 'Novo pedido na loja',
      mensagem: `${params.clientNome} realizou um pedido de R$ ${params.total.toFixed(2)}.`,
      lida: false,
      criadoEm
    });
  });

  return orderRef.id;
}

// --- UPLOAD DE IMAGEM NO FIREBASE STORAGE ---
export async function uploadProductImage(file: File): Promise<string> {
  if (!storage) throw new Error('Firebase Storage não configurado.');
  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storageRef = ref(storage, `products/${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

// --- CONFIGURAÇÕES WHATSAPP ---
export async function getWhatsAppSettings(): Promise<WhatsAppSettings> {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, 'settings', 'whatsapp'));
  if (!snap.exists()) {
    return {
      numeroOficialSalao: '',
      nomeEstabelecimento: 'Meu Salão & Store',
      notificacoesAtivas: false,
      alertarNovoCadastro: true,
      alertarLogin: true,
      alertarAgendamento: true,
      intervaloMinimoMinutos: 5,
      nomeTemplateMeta: 'alerta_acesso_cliente'
    };
  }
  return snap.data() as WhatsAppSettings;
}

export async function saveWhatsAppSettings(settings: WhatsAppSettings): Promise<void> {
  const firestore = requireDb();
  await setDoc(doc(firestore, 'settings', 'whatsapp'), settings, { merge: true });
}