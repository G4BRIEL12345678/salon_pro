import { auth } from '../config/firebase';

const WORKER_URL = import.meta.env.VITE_WORKER_API_URL;
const COOLDOWN_MS = 2 * 60 * 1000; // 2 minutos contra disparos duplicados no navegador

export interface AccessNotificationPayload {
  evento: 'Novo cadastro realizado' | 'Login realizado';
  nome: string;
  telefone: string;
  email: string;
}

export async function notifyAdminWhatsAppAccess(payload: AccessNotificationPayload): Promise<void> {
  if (!WORKER_URL || !auth?.currentUser) return;

  const cacheKey = `wpp_notify_${auth.currentUser.uid}_${payload.evento}`;
  const lastSent = sessionStorage.getItem(cacheKey);
  if (lastSent && Date.now() - Number(lastSent) < COOLDOWN_MS) {
    return;
  }

  try {
    const idToken = await auth.currentUser.getIdToken();
    const response = await fetch(`${WORKER_URL}/api/notify-access`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`
      },
      body: JSON.stringify(payload)
    });

    if (response.ok) {
      sessionStorage.setItem(cacheKey, String(Date.now()));
    }
  } catch (error) {
    console.error('Falha ao acionar webhook seguro de WhatsApp:', error);
  }
}