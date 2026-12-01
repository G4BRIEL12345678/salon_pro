import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { updateAppointmentStatus } from '../services/firestoreService';
import { Appointment, Order } from '../types';

export const ClientPortalPage: React.FC = () => {
  const {
    user,
    clientProfile,
    updateClientProfileData,
    changeUserPassword,
    requestAccountDeletion
  } = useAuth();

  const [tab, setTab] = useState<'agendamentos' | 'pedidos' | 'dados' | 'seguranca'>('agendamentos');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  // Edição de dados
  const [nome, setNome] = useState(clientProfile?.nomeCompleto || '');
  const [telefone, setTelefone] = useState(clientProfile?.telefoneWhatsapp || '');
  const [dataNascimento, setDataNascimento] = useState(clientProfile?.dataNascimento || '');
  const [wppAgendamentos, setWppAgendamentos] = useState(
    clientProfile?.preferenciasComunicacao?.whatsappAgendamentos ?? false
  );
  const [wppPromocoes, setWppPromocoes] = useState(
    clientProfile?.preferenciasComunicacao?.whatsappPromocoes ?? false
  );
  const [emailNovidades, setEmailNovidades] = useState(
    clientProfile?.preferenciasComunicacao?.emailNovidades ?? true
  );

  // Senha e exclusão
  const [novaSenha, setNovaSenha] = useState('');
  const [motivoExclusao, setMotivoExclusao] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (clientProfile) {
      setNome(clientProfile.nomeCompleto);
      setTelefone(clientProfile.telefoneWhatsapp);
      setDataNascimento(clientProfile.dataNascimento || '');
      setWppAgendamentos(clientProfile.preferenciasComunicacao?.whatsappAgendamentos ?? false);
      setWppPromocoes(clientProfile.preferenciasComunicacao?.whatsappPromocoes ?? false);
      setEmailNovidades(clientProfile.preferenciasComunicacao?.emailNovidades ?? true);
    }
  }, [clientProfile]);

  async function loadClientRecords() {
    if (!db || !user) return;
    const [apptSnap, ordSnap] = await Promise.all([
      getDocs(query(collection(db, 'appointments'), where('clientId', '==', user.uid))),
      getDocs(query(collection(db, 'orders'), where('clientId', '==', user.uid)))
    ]);
    setAppointments(apptSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Appointment)));
    setOrders(ordSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Order)));
  }

  useEffect(() => {
    loadClientRecords();
  }, [user]);

  async function handleCancelAppointment(appt: Appointment) {
    await updateAppointmentStatus(appt, 'Cancelado');
    await loadClientRecords();
    setFeedback('Agendamento cancelado com sucesso.');
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    await updateClientProfileData({
      nomeCompleto: nome,
      telefoneWhatsapp: telefone,
      dataNascimento,
      consentimentoWhatsapp: wppAgendamentos || wppPromocoes,
      preferenciasComunicacao: {
        whatsappAgendamentos: wppAgendamentos,
        whatsappPromocoes: wppPromocoes,
        emailNovidades
      }
    });
    setFeedback('Dados cadastrais e preferências atualizados!');
  }

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (novaSenha.length < 6) {
      setFeedback('A nova senha precisa ter ao menos 6 caracteres.');
      return;
    }
    await changeUserPassword(novaSenha);
    setNovaSenha('');
    setFeedback('Senha alterada com sucesso!');
  }

  async function handleDeleteRequest(e: React.FormEvent) {
    e.preventDefault();
    await requestAccountDeletion(motivoExclusao);
    setFeedback('Solicitação de exclusão LGPD registrada e encaminhada à administração.');
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">
            Olá, {clientProfile?.nomeCompleto || 'Cliente'}
          </h1>
          <p className="text-xs text-stone-500">
            ID Único: <code>{user?.uid}</code> • {clientProfile?.email}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          {[
            { id: 'agendamentos', label: 'Meus Agendamentos' },
            { id: 'pedidos', label: 'Meus Pedidos' },
            { id: 'dados', label: 'Dados & Preferências' },
            { id: 'seguranca', label: 'Senha & Exclusão LGPD' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setTab(item.id as any);
                setFeedback('');
              }}
              className={`px-3.5 py-2 rounded-lg ${
                tab === item.id
                  ? 'bg-brand-900 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm">
          {feedback}
        </div>
      )}

      {tab === 'agendamentos' && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-lg">Histórico de Agendamentos</h2>
          {appointments.length === 0 ? (
            <p className="text-sm text-stone-500">Você ainda não possui agendamentos.</p>
          ) : (
            <div className="divide-y divide-stone-100">
              {appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-stone-900">{appt.serviceNome}</p>
                    <p className="text-xs text-stone-600">
                      Profissional: {appt.employeeNome} • Data: {appt.data} às {appt.horario} • R${' '}
                      {appt.valor.toFixed(2)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-800">
                      {appt.status}
                    </span>
                    {(appt.status === 'Pendente' || appt.status === 'Confirmado') && (
                      <button
                        onClick={() => handleCancelAppointment(appt)}
                        className="text-xs text-red-600 hover:underline font-semibold"
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'pedidos' && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-lg">Meus Pedidos na Loja</h2>
          {orders.length === 0 ? (
            <p className="text-sm text-stone-500">Nenhum pedido realizado ainda.</p>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => (
                <div key={ord.id} className="border border-stone-200 rounded-xl p-4">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-2 mb-2">
                    <span className="text-xs font-mono text-stone-500">Pedido #{ord.id.slice(0, 8)}</span>
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-100 text-brand-900">
                      {ord.status}
                    </span>
                  </div>
                  <ul className="text-xs text-stone-700 space-y-1">
                    {ord.itens.map((it, idx) => (
                      <li key={idx}>
                        {it.quantidade}x {it.nome} — R$ {(it.precoUnitario * it.quantidade).toFixed(2)}
                      </li>
                    ))}
                  </ul>
                  <p className="text-sm font-bold text-right mt-2">
                    Total: R$ {ord.total.toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'dados' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4 max-w-2xl"
        >
          <h2 className="font-bold text-lg">Meus Dados Cadastrais & Preferências</h2>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Nome completo</label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Telefone WhatsApp
            </label>
            <input
              type="tel"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Data de nascimento
            </label>
            <input
              type="date"
              value={dataNascimento}
              onChange={(e) => setDataNascimento(e.target.value)}
              className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div className="pt-3 border-t border-stone-100 space-y-2 text-xs text-stone-700">
            <p className="font-semibold text-stone-900">Preferências de Comunicação (LGPD):</p>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={wppAgendamentos}
                onChange={(e) => setWppAgendamentos(e.target.checked)}
              />
              <span>Receber confirmações e lembretes de agendamento no WhatsApp</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={wppPromocoes}
                onChange={(e) => setWppPromocoes(e.target.checked)}
              />
              <span>Receber promoções e cupons da loja pelo WhatsApp</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={emailNovidades}
                onChange={(e) => setEmailNovidades(e.target.checked)}
              />
              <span>Receber avisos de pedidos por e-mail</span>
            </label>
          </div>

          <button
            type="submit"
            className="bg-brand-700 hover:bg-brand-900 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
          >
            Salvar Alterações
          </button>
        </form>
      )}

      {tab === 'seguranca' && (
        <div className="grid md:grid-cols-2 gap-6">
          <form
            onSubmit={handlePasswordUpdate}
            className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-bold text-lg">Alterar Senha</h2>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Nova senha</label>
              <input
                type="password"
                required
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="bg-brand-900 text-white px-4 py-2 rounded-lg text-xs font-semibold"
            >
              Atualizar Senha
            </button>
          </form>

          <form
            onSubmit={handleDeleteRequest}
            className="bg-white border border-red-200 rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-bold text-lg text-red-700">Solicitar Exclusão da Conta (LGPD)</h2>
            <p className="text-xs text-stone-600">
              Conforme a LGPD, você pode solicitar a exclusão definitiva do seu cadastro e dados
              pessoais.
            </p>
            {clientProfile?.solicitacaoExclusao?.solicitado ? (
              <div className="p-3 bg-amber-50 text-amber-800 text-xs rounded-lg">
                Solicitação já registrada em{' '}
                {new Date(clientProfile.solicitacaoExclusao.dataSolicitacao).toLocaleDateString()}.
              </div>
            ) : (
              <>
                <textarea
                  value={motivoExclusao}
                  onChange={(e) => setMotivoExclusao(e.target.value)}
                  placeholder="Motivo opcional da solicitação..."
                  className="w-full border border-stone-300 rounded-lg p-2.5 text-xs"
                  rows={3}
                />
                <button
                  type="submit"
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-xs font-semibold"
                >
                  Solicitar Exclusão Definitiva
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
};