import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updatePassword,
  onAuthStateChanged
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, collection } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../config/firebase';
import { ClientProfile, UserRole } from '../types';
import { notifyAdminWhatsAppAccess } from '../services/whatsappService';

interface RegisterClientInput {
  nomeCompleto: string;
  email: string;
  telefoneWhatsapp: string;
  dataNascimento?: string;
  senha: string;
  aceiteTermos: boolean;
  consentimentoWhatsapp: boolean;
}

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  clientProfile: ClientProfile | null;
  loading: boolean;
  registerClient: (input: RegisterClientInput) => Promise<void>;
  loginClient: (email: string, senha: string) => Promise<void>;
  loginAdmin: (email: string, senha: string) => Promise<void>;
  logout: () => Promise<void>;
  recoverPassword: (email: string) => Promise<void>;
  changeUserPassword: (novaSenha: string) => Promise<void>;
  updateClientProfileData: (dados: Partial<ClientProfile>) => Promise<void>;
  requestAccountDeletion: (motivo: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [clientProfile, setClientProfile] = useState<ClientProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  async function resolveUserRoleAndProfile(firebaseUser: User) {
    if (!db) return;
    // 1. Verifica Custom Claims no Token JWT do Firebase
    const tokenResult = await firebaseUser.getIdTokenResult(true);
    const claimRole = tokenResult.claims.role as UserRole | undefined;

    // 2. Consulta documento users/{uid}
    const userSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
    const dbRole = userSnap.exists() ? (userSnap.data().role as UserRole) : 'cliente';
    const effectiveRole: UserRole = claimRole || dbRole || 'cliente';
    setRole(effectiveRole);

    if (effectiveRole === 'cliente') {
      const clientSnap = await getDoc(doc(db, 'clients', firebaseUser.uid));
      if (clientSnap.exists()) {
        setClientProfile(clientSnap.data() as ClientProfile);
      }
    } else {
      setClientProfile(null);
    }
  }

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await resolveUserRoleAndProfile(currentUser);
      } else {
        setRole(null);
        setClientProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  async function registerClient(input: RegisterClientInput) {
    if (!auth || !db) throw new Error('Firebase não configurado.');
    if (!input.aceiteTermos) {
      throw new Error('É obrigatório aceitar os Termos de Uso e a Política de Privacidade.');
    }

    const cred = await createUserWithEmailAndPassword(auth, input.email, input.senha);
    const uid = cred.user.uid;
    const agora = new Date().toISOString();

    const profile: ClientProfile = {
      uid,
      nomeCompleto: input.nomeCompleto.trim(),
      email: input.email.trim().toLowerCase(),
      telefoneWhatsapp: input.telefoneWhatsapp.trim(),
      dataNascimento: input.dataNascimento || '',
      aceiteTermosEm: agora,
      consentimentoWhatsapp: input.consentimentoWhatsapp,
      preferenciasComunicacao: {
        whatsappAgendamentos: input.consentimentoWhatsapp,
        whatsappPromocoes: input.consentimentoWhatsapp,
        emailNovidades: true
      },
      criadoEm: agora,
      atualizadoEm: agora
    };

    await setDoc(doc(db, 'users', uid), {
      uid,
      nome: profile.nomeCompleto,
      email: profile.email,
      telefone: profile.telefoneWhatsapp,
      role: 'cliente',
      ativo: true,
      criadoEm: agora
    });

    await setDoc(doc(db, 'clients', uid), profile);
    setClientProfile(profile);
    setRole('cliente');

    // Dispara notificação automática segura para o WhatsApp oficial do salão
    await notifyAdminWhatsAppAccess({
      evento: 'Novo cadastro realizado',
      nome: profile.nomeCompleto,
      telefone: profile.telefoneWhatsapp,
      email: profile.email
    });
  }

  async function loginClient(email: string, senha: string) {
    if (!auth || !db) throw new Error('Firebase não configurado.');
    const cred = await signInWithEmailAndPassword(auth, email, senha);
    await resolveUserRoleAndProfile(cred.user);

    const clientSnap = await getDoc(doc(db, 'clients', cred.user.uid));
    if (clientSnap.exists()) {
      const dados = clientSnap.data() as ClientProfile;
      await notifyAdminWhatsAppAccess({
        evento: 'Login realizado',
        nome: dados.nomeCompleto,
        telefone: dados.telefoneWhatsapp,
        email: dados.email
      });
    }
  }

  async function loginAdmin(email: string, senha: string) {
    if (!auth || !db) throw new Error('Firebase não configurado.');
    const cred = await signInWithEmailAndPassword(auth, email, senha);
    const tokenResult = await cred.user.getIdTokenResult(true);
    const claimRole = tokenResult.claims.role as UserRole | undefined;
    const userSnap = await getDoc(doc(db, 'users', cred.user.uid));
    const dbRole = userSnap.exists() ? (userSnap.data().role as UserRole) : null;
    const finalRole = claimRole || dbRole;

    if (!finalRole || finalRole === 'cliente') {
      await signOut(auth);
      throw new Error('Acesso negado. Esta conta não possui permissão administrativa.');
    }

    setRole(finalRole);
  }

  async function logout() {
    if (!auth) return;
    await signOut(auth);
    setUser(null);
    setRole(null);
    setClientProfile(null);
  }

  async function recoverPassword(email: string) {
    if (!auth) throw new Error('Firebase não configurado.');
    await sendPasswordResetEmail(auth, email);
  }

  async function changeUserPassword(novaSenha: string) {
    if (!auth?.currentUser) throw new Error('Usuário não autenticado.');
    await updatePassword(auth.currentUser, novaSenha);
  }

  async function updateClientProfileData(dados: Partial<ClientProfile>) {
    if (!db || !user) throw new Error('Usuário não autenticado.');
    const atualizadoEm = new Date().toISOString();
    await updateDoc(doc(db, 'clients', user.uid), {
      ...dados,
      atualizadoEm
    });
    if (dados.nomeCompleto || dados.telefoneWhatsapp) {
      await updateDoc(doc(db, 'users', user.uid), {
        ...(dados.nomeCompleto ? { nome: dados.nomeCompleto } : {}),
        ...(dados.telefoneWhatsapp ? { telefone: dados.telefoneWhatsapp } : {})
      });
    }
    setClientProfile((prev) => (prev ? { ...prev, ...dados, atualizadoEm } : null));
  }

  async function requestAccountDeletion(motivo: string) {
    if (!db || !user || !clientProfile) throw new Error('Usuário não autenticado.');
    const dataSolicitacao = new Date().toISOString();
    await updateDoc(doc(db, 'clients', user.uid), {
      solicitacaoExclusao: {
        solicitado: true,
        dataSolicitacao,
        motivo
      }
    });
    const notifRef = doc(collection(db, 'notifications'));
    await setDoc(notifRef, {
      id: notifRef.id,
      tipo: 'exclusao_conta',
      titulo: 'Solicitação de exclusão LGPD',
      mensagem: `Cliente ${clientProfile.nomeCompleto} (${clientProfile.email}) solicitou exclusão de dados.`,
      lida: false,
      criadoEm: dataSolicitacao
    });
    setClientProfile((prev) =>
      prev
        ? {
            ...prev,
            solicitacaoExclusao: { solicitado: true, dataSolicitacao, motivo }
          }
        : null
    );
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        clientProfile,
        loading,
        registerClient,
        loginClient,
        loginAdmin,
        logout,
        recoverPassword,
        changeUserPassword,
        updateClientProfileData,
        requestAccountDeletion
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}