import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Scissors,
  User,
  ShieldCheck,
  LogOut,
  AlertTriangle,
  Menu,
  X,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { isFirebaseConfigured } from '../config/firebase';

const navLinks = [
  { label: 'Serviços', href: '#servicos' },
  { label: 'Antes & Depois', href: '#transformacoes' },
  { label: 'Promoções', href: '#promocoes' },
  { label: 'Loja', href: '#loja' },
  { label: 'Profissionais', href: '#equipe' },
  { label: 'Contato', href: '#contato' },
];

export const Navbar: React.FC = () => {
  const { user, role, clientProfile, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    setMobileOpen(false);
    await logout();
    navigate('/');
  }

  function handleSectionNav(e: React.MouseEvent<HTMLAnchorElement>, hash: string) {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      e.preventDefault();
      navigate('/' + hash);
      setTimeout(() => {
        const el = document.querySelector(hash);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    }
  }

  return (
    <>
      {!isFirebaseConfigured && (
        <div className="bg-gradient-to-r from-[#2A1438] via-[#964354] to-[#2A1438] text-white text-xs px-4 py-2 flex items-center justify-center gap-2 font-medium border-b border-[#D8B98A]/30">
          <AlertTriangle className="w-4 h-4 shrink-0 text-[#D8B98A]" />
          <span>
            Banco de dados Firebase aguardando credenciais reais no arquivo{' '}
            <code className="bg-white/15 px-1.5 py-0.5 rounded">.env</code>. Nenhuma conexão
            simulada está ativa.
          </span>
        </div>
      )}

      <header className="glass-header border-b border-[#D8B98A]/35 sticky top-0 z-40 transition-all duration-300 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
          {/* LOGO COM DESTAQUE */}
          <Link to="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-maison flex items-center justify-center shadow-editorial border border-[#D8B98A]/50 group-hover:scale-105 transition-transform">
              <Scissors className="w-5 h-5 text-[#D8B98A]" />
            </div>
            <div className="flex flex-col">
              <span className="font-editorial text-2xl font-bold tracking-tight text-[#2A1438] leading-none">
                Studio &amp; Store
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#B85D6F] mt-1 flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 text-[#D8B98A]" />
                Haute Coiffure
              </span>
            </div>
          </Link>

          {/* MENU DE NAVEGAÇÃO DESKTOP */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#2A1438]/85">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleSectionNav(e, item.href)}
                className="relative py-1 hover:text-[#B85D6F] transition-colors after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-0 after:h-[2px] after:bg-[#B85D6F] hover:after:w-full after:transition-all after:duration-300"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* AÇÕES: LOGIN E AGENDAMENTO */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <a
              href="#agendar"
              onClick={(e) => handleSectionNav(e, '#agendar')}
              className="inline-flex items-center gap-2 bg-gradient-maison hover:opacity-95 text-white px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider shadow-editorial border border-[#D8B98A]/35 transition-all hover:-translate-y-0.5"
            >
              <Calendar className="w-4 h-4 text-[#D8B98A]" />
              <span>Agendar Horário</span>
            </a>

            {user && role === 'cliente' && (
              <Link
                to="/cliente"
                className="flex items-center gap-1.5 bg-[#F9E6EA] hover:bg-[#F2CED6] text-[#2A1438] border border-[#B85D6F]/30 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors"
              >
                <User className="w-4 h-4 text-[#B85D6F]" />
                <span>{clientProfile?.nomeCompleto?.split(' ')[0] || 'Minha Conta'}</span>
              </Link>
            )}

            {user && role && role !== 'cliente' && (
              <Link
                to="/admin"
                className="flex items-center gap-1.5 bg-[#2A1438] hover:bg-[#18101E] text-[#D8B98A] border border-[#D8B98A]/40 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Painel Admin</span>
              </Link>
            )}

            {!user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/acesso"
                  className="bg-white hover:bg-[#F9E6EA] text-[#2A1438] border border-[#2A1438]/15 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors"
                >
                  Entrar
                </Link>
                <Link
                  to="/admin/login"
                  className="text-[#2A1438]/65 hover:text-[#2A1438] px-2.5 py-2 rounded-xl text-xs font-medium transition-colors"
                >
                  Equipe
                </Link>
              </div>
            ) : (
              <button
                onClick={handleLogout}
                title="Sair"
                className="p-2.5 text-[#2A1438]/70 hover:text-[#B85D6F] hover:bg-[#F9E6EA] rounded-xl transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* BOTÃO MENU MOBILE */}
          <div className="flex items-center gap-2 md:hidden">
            <a
              href="#agendar"
              onClick={(e) => handleSectionNav(e, '#agendar')}
              className="bg-gradient-maison text-white px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm"
            >
              <Calendar className="w-3.5 h-3.5 text-[#D8B98A]" />
              <span>Agendar</span>
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Abrir menu"
              className="p-2.5 rounded-xl bg-[#F9E6EA] text-[#2A1438] hover:bg-[#F2CED6]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* DRAWER MOBILE */}
        {mobileOpen && (
          <div className="md:hidden bg-white border-t border-[#D8B98A]/30 px-4 pt-4 pb-6 space-y-4 shadow-editorial animate-fadeUp">
            <nav className="grid grid-cols-2 gap-2">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleSectionNav(e, item.href)}
                  className="px-3.5 py-2.5 rounded-xl bg-[#F7F2EC] hover:bg-[#F9E6EA] text-sm font-medium text-[#2A1438]"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="pt-3 border-t border-[#F7F2EC] flex flex-col gap-2">
              {user && role === 'cliente' && (
                <Link
                  to="/cliente"
                  onClick={() => setMobileOpen(false)}
                  className="w-full flex items-center justify-center gap-2 bg-[#F9E6EA] text-[#2A1438] py-3 rounded-xl text-sm font-semibold"
                >
                  <User className="w-4 h-4 text-[#B85D6F]" />
                  <span>{clientProfile?.nomeCompleto || 'Minha Conta'}</span>
                </Link>
              )}

              {user && role && role !== 'cliente' && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="w-full flex items-center justify-center gap-2 bg-[#2A1438] text-[#D8B98A] py-3 rounded-xl text-sm font-semibold"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Painel Administrativo</span>
                </Link>
              )}

              {!user ? (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/acesso"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center bg-[#B85D6F] text-white py-3 rounded-xl text-sm font-semibold"
                  >
                    Área do Cliente
                  </Link>
                  <Link
                    to="/admin/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center border border-[#2A1438]/20 text-[#2A1438] py-3 rounded-xl text-sm font-semibold"
                  >
                    Acesso Equipe
                  </Link>
                </div>
              ) : (
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 border border-red-200 text-red-700 py-2.5 rounded-xl text-sm font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sair da Conta</span>
                </button>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
};
