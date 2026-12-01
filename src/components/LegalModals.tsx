import React from 'react';
import { X } from 'lucide-react';

interface LegalModalProps {
  type: 'termos' | 'privacidade' | null;
  onClose: () => void;
}

export const LegalModals: React.FC<LegalModalProps> = ({ type, onClose }) => {
  if (!type) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white max-w-2xl w-full rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-brand-900 text-white">
          <h3 className="font-semibold text-lg">
            {type === 'termos' ? 'Termos de Uso da Plataforma' : 'Política de Privacidade e LGPD'}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4 text-sm text-stone-700 leading-relaxed">
          {type === 'termos' ? (
            <>
              <p>
                <strong>1. Objeto:</strong> Esta plataforma disponibiliza agendamento online de serviços
                e loja virtual integrada para clientes cadastrados.
              </p>
              <p>
                <strong>2. Cadastro e Responsabilidade:</strong> O usuário compromete-se a fornecer dados
                verídicos (nome, e-mail e WhatsApp) para confirmação de horários e entrega de pedidos.
              </p>
              <p>
                <strong>3. Agendamentos e Cancelamentos:</strong> Horários reservados são bloqueados
                exclusivamente para o cliente. Alterações ou cancelamentos devem ser realizados pelo
                portal do cliente com antecedência.
              </p>
            </>
          ) : (
            <>
              <p>
                <strong>1. Controlador e Finalidade (Lei nº 13.709/2018 - LGPD):</strong> Coletamos nome
                completo, e-mail, telefone WhatsApp e data de nascimento (opcional) exclusivamente para
                identificação, execução de agendamentos, processamento de pedidos e segurança de acesso.
              </p>
              <p>
                <strong>2. Comunicações via WhatsApp:</strong> O envio de notificações promocionais ou
                informativas depende do consentimento específico marcado no cadastro, podendo ser
                revogado a qualquer momento no Painel do Cliente.
              </p>
              <p>
                <strong>3. Segurança e Direitos do Titular:</strong> Os dados são armazenados no Google
                Firebase com criptografia e controle de acesso restrito. Você pode editar seus dados
                ou solicitar a exclusão definitiva da conta diretamente na aba "Meus Dados & LGPD".
              </p>
            </>
          )}
        </div>
        <div className="px-6 py-3 bg-stone-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-brand-700 text-white rounded-lg text-sm font-medium hover:bg-brand-900"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
};