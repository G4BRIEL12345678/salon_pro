import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Scissors, User, ShieldCheck, LogOut, AlertTriangle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { isFirebaseConfigured } from '../config/firebase';

export const Navbar: React.FC = () => {
  const { user, role, clientProfile, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <>
      {!isFirebaseConfigured && (
        <div className="bg-amber-600 text-white text-xs px-4 py-2 flex items-center justify-center gap-2 font-medium">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Banco de dados Firebase aguardando credenciais reais no arquivo <code>.env</code>. Nenhuma
            conexão simulada está ativa.
          </span>
        </div>
      )}
      <header className="bg-brand-900 text-white border-b border-brand-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-lg tracking-tight">
            <div className="w-9 h-9 rounded-lg bg-brand-500 flex items-center justify-center">
              <Scissors className="w-5 h-5 text-white" />
            </div>
            <span>Studio & Store Pro</span>
          </Link>

          <nav className="flex items-center gap-3 sm:gap-5 text-sm">
            <Link to="/" className="text-stone-200 hover:text-white hidden sm:inline">
              Início & Loja
            </Link>

            {user && role === 'cliente' && (
              <Link
                to="/cliente"
                className="flex items-center gap-1.5 bg-brand-700 hover:bg-brand-500 px-3.5 py-2 rounded-lg font-medium"
              >
                <User className="w-4 h-4" />
                <span>{clientProfile?.nomeCompleto?.split(' ')[0] || 'Minha Conta'}</span>
              </Link>
            )}

            {user && role && role !== 'cliente' && (
              <Link
                to="/admin"
                className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 px-3.5 py-2 rounded-lg font-medium"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Painel Admin</span>
              </Link>
            )}

            {!user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/acesso"
                  className="bg-white text-brand-900 hover:bg-stone-100 px-3.5 py-2 rounded-lg font-semibold"
                >
                  Área do Cliente
                </Link>
                <Link
                  to="/admin/login"
                  className="border border-stone-500 text-stone-200 hover:text-white hover:border-white px-3 py-2 rounded-lg text-xs"
                >
                  Equipe
                </Link>
              </div>
            ) : (
              <button
                onClick={handleLogout}
                title="Sair"
                className="p-2 text-stone-300 hover:text-white hover:bg-white/10 rounded-lg"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </nav>
        </div>
      </header>
    </>
  );
};