import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, User, Phone, Calendar, CheckCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { LegalModals } from '../components/LegalModals';

export const ClientAuthPage: React.FC = () => {
  const { loginClient, registerClient, recoverPassword } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register' | 'recover'>('login');
  const [legalModal, setLegalModal] = useState<'termos' | 'privacidade' | null>(null);

  const [nomeCompleto, setNomeCompleto] = useState('');
  const [email, setEmail] = useState('');
  const [telefoneWhatsapp, setTelefoneWhatsapp] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [senha, setSenha] = useState('');
  const [aceiteTermos, setAceiteTermos] = useState(false);
  const [consentimentoWhatsapp, setConsentimentoWhatsapp] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (mode === 'login') {
        await loginClient(email, senha);
        navigate('/cliente');
      } else if (mode === 'register') {
        if (senha.length < 6) {
          throw new Error('A senha deve ter no mínimo 6 caracteres.');
        }
        await registerClient({
          nomeCompleto,
          email,
          telefoneWhatsapp,
          dataNascimento,
          senha,
          aceiteTermos,
          consentimentoWhatsapp
        });
        navigate('/cliente');
      } else {
        await recoverPassword(email);
        setSuccessMsg('E-mail de redefinição de senha enviado! Verifique sua caixa de entrada.');
      }
    } catch (err: any) {
      setError(err.message || 'Não foi possível concluir a operação.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white border border-stone-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-brand-900 text-white p-6 text-center">
          <h1 className="text-2xl font-bold">
            {mode === 'login' && 'Acesso do Cliente'}
            {mode === 'register' && 'Criar Conta de Cliente'}
            {mode === 'recover' && 'Recuperar Senha'}
          </h1>
          <p className="text-xs text-stone-300 mt-1">
            Gerencie seus agendamentos, pedidos na loja e dados cadastrais
          </p>
        </div>

        <div className="flex border-b border-stone-200 text-sm font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setSuccessMsg('');
            }}
            className={`flex-1 py-3 ${
              mode === 'login'
                ? 'text-brand-900 border-b-2 border-brand-700 bg-brand-50'
                : 'text-stone-500'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setSuccessMsg('');
            }}
            className={`flex-1 py-3 ${
              mode === 'register'
                ? 'text-brand-900 border-b-2 border-brand-700 bg-brand-50'
                : 'text-stone-500'
            }`}
          >
            Criar Conta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Nome completo *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={nomeCompleto}
                    onChange={(e) => setNomeCompleto(e.target.value)}
                    placeholder="Ex.: Maria Oliveira"
                    className="w-full border border-stone-300 rounded-lg pl-9 pr-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Telefone com WhatsApp *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    required
                    value={telefoneWhatsapp}
                    onChange={(e) => setTelefoneWhatsapp(e.target.value)}
                    placeholder="(32) 99999-9999"
                    className="w-full border border-stone-300 rounded-lg pl-9 pr-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Data de nascimento (opcional)
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                  <input
                    type="date"
                    value={dataNascimento}
                    onChange={(e) => setDataNascimento(e.target.value)}
                    className="w-full border border-stone-300 rounded-lg pl-9 pr-3 py-2 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">E-mail *</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seuemail@exemplo.com"
                className="w-full border border-stone-300 rounded-lg pl-9 pr-3 py-2 text-sm"
              />
            </div>
          </div>

          {mode !== 'recover' && (
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Senha *</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full border border-stone-300 rounded-lg pl-9 pr-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-2.5 pt-2 border-t border-stone-100 text-xs text-stone-700">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={aceiteTermos}
                  onChange={(e) => setAceiteTermos(e.target.checked)}
                  className="mt-0.5 rounded border-stone-300"
                />
                <span>
                  Li e aceito os{' '}
                  <button
                    type="button"
                    onClick={() => setLegalModal('termos')}
                    className="text-brand-700 underline font-semibold"
                  >
                    Termos de Uso
                  </button>{' '}
                  e a{' '}
                  <button
                    type="button"
                    onClick={() => setLegalModal('privacidade')}
                    className="text-brand-700 underline font-semibold"
                  >
                    Política de Privacidade (LGPD)
                  </button>
                  . *
                </span>
              </label>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentimentoWhatsapp}
                  onChange={(e) => setConsentimentoWhatsapp(e.target.checked)}
                  className="mt-0.5 rounded border-stone-300"
                />
                <span>
                  Autorizo receber confirmações de agendamentos, status de pedidos e novidades pelo
                  meu WhatsApp.
                </span>
              </label>
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-lg flex items-center gap-2">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-700 hover:bg-brand-900 text-white font-semibold py-2.5 rounded-xl text-sm transition"
          >
            {loading
              ? 'Processando...'
              : mode === 'login'
              ? 'Entrar na Minha Conta'
              : mode === 'register'
              ? 'Concluir Cadastro'
              : 'Enviar Link de Recuperação'}
          </button>

          {mode === 'login' && (
            <button
              type="button"
              onClick={() => setMode('recover')}
              className="w-full text-center text-xs text-brand-700 hover:underline pt-1"
            >
              Esqueci minha senha
            </button>
          )}
        </form>
      </div>

      <LegalModals type={legalModal} onClose={() => setLegalModal(null)} />
    </div>
  );
};