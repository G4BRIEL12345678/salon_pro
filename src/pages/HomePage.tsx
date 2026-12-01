import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { Calendar, ShoppingBag, Star, Clock, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { db, isFirebaseConfigured } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { createAppointmentSafe, createStoreOrder } from '../services/firestoreService';
import { OrderItem, Product, Review, SalonService, StaffMember } from '../types';

export const HomePage: React.FC = () => {
  const { user, role, clientProfile } = useAuth();
  const navigate = useNavigate();

  const [services, setServices] = useState<SalonService[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  // Formulário de Agendamento
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('09:00');
  const [apptFeedback, setApptFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [submittingAppt, setSubmittingAppt] = useState(false);

  // Carrinho da Loja
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [orderFeedback, setOrderFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;

    async function loadPublicCatalog() {
      if (!db) return;
      const [srvSnap, stfSnap, prdSnap, revSnap] = await Promise.all([
        getDocs(query(collection(db, 'services'), where('ativo', '==', true))),
        getDocs(query(collection(db, 'employees'), where('ativo', '==', true))),
        getDocs(query(collection(db, 'products'), where('ativo', '==', true))),
        getDocs(query(collection(db, 'reviews'), where('aprovada', '==', true)))
      ]);

      setServices(srvSnap.docs.map((d) => ({ id: d.id, ...d.data() } as SalonService)));
      setStaff(stfSnap.docs.map((d) => ({ id: d.id, ...d.data() } as StaffMember)));
      setProducts(prdSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Product)));
      setReviews(revSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Review)));
    }

    loadPublicCatalog();
  }, []);

  async function handleBookAppointment(e: React.FormEvent) {
    e.preventDefault();
    if (!user || role !== 'cliente' || !clientProfile) {
      navigate('/acesso');
      return;
    }

    const service = services.find((s) => s.id === selectedServiceId);
    const employee = staff.find((st) => st.id === selectedEmployeeId);
    if (!service || !employee || !selectedDate || !selectedTime) {
      setApptFeedback({ type: 'err', msg: 'Selecione serviço, profissional, data e horário.' });
      return;
    }

    setSubmittingAppt(true);
    setApptFeedback(null);
    try {
      await createAppointmentSafe({
        clientId: user.uid,
        clientNome: clientProfile.nomeCompleto,
        clientTelefone: clientProfile.telefoneWhatsapp,
        serviceId: service.id,
        serviceNome: service.nome,
        employeeId: employee.id,
        employeeNome: employee.nome,
        data: selectedDate,
        horario: selectedTime,
        valor: service.preco
      });
      setApptFeedback({
        type: 'ok',
        msg: 'Agendamento registrado com sucesso! Acompanhe o status na Área do Cliente.'
      });
    } catch (err: any) {
      setApptFeedback({ type: 'err', msg: err.message || 'Erro ao agendar.' });
    } finally {
      setSubmittingAppt(false);
    }
  }

  function addToCart(product: Product) {
    const unitPrice = product.precoPromocional && product.precoPromocional > 0
      ? product.precoPromocional
      : product.preco;

    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, quantidade: Math.min(item.quantidade + 1, product.estoque) }
            : item
        );
      }
      return [...prev, { productId: product.id, nome: product.nome, quantidade: 1, precoUnitario: unitPrice }];
    });
  }

  function removeFromCart(productId: string) {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  }

  const cartTotal = cart.reduce((acc, item) => acc + item.precoUnitario * item.quantidade, 0);

  async function handleCheckout() {
    if (!user || role !== 'cliente' || !clientProfile) {
      navigate('/acesso');
      return;
    }
    if (cart.length === 0) return;

    setSubmittingOrder(true);
    setOrderFeedback(null);
    try {
      await createStoreOrder({
        clientId: user.uid,
        clientNome: clientProfile.nomeCompleto,
        clientTelefone: clientProfile.telefoneWhatsapp,
        itens: cart,
        total: cartTotal
      });
      setCart([]);
      setOrderFeedback({
        type: 'ok',
        msg: 'Pedido realizado com sucesso! Consulte o andamento na Área do Cliente.'
      });
    } catch (err: any) {
      setOrderFeedback({ type: 'err', msg: err.message || 'Erro ao finalizar pedido.' });
    } finally {
      setSubmittingOrder(false);
    }
  }

  return (
    <div className="space-y-16 pb-20">
      {/* HERO */}
      <section className="bg-brand-900 text-white py-16 px-4">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <span className="inline-block bg-brand-700 text-brand-100 text-xs uppercase tracking-widest px-3 py-1 rounded-full font-semibold">
              Agendamento Online & Loja Oficial
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold leading-tight">
              Atendimento especializado e produtos profissionais em um só lugar.
            </h1>
            <p className="text-stone-300 text-base sm:text-lg">
              Reserve seu horário em tempo real com nossa equipe ou peça seus produtos favoritos com
              acompanhamento completo pelo painel do cliente.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="#agendar"
                className="bg-white text-brand-900 font-semibold px-6 py-3 rounded-xl hover:bg-stone-100"
              >
                Agendar Horário
              </a>
              <a
                href="#loja"
                className="border border-brand-500 text-white font-semibold px-6 py-3 rounded-xl hover:bg-brand-700"
              >
                Explorar Loja
              </a>
            </div>
          </div>

          {/* CARD DE AGENDAMENTO RÁPIDO */}
          <div id="agendar" className="bg-white text-stone-900 rounded-2xl p-6 sm:p-8 shadow-xl">
            <h2 className="text-xl font-bold flex items-center gap-2 mb-4">
              <Calendar className="w-5 h-5 text-brand-700" />
              Agendamento Integrado
            </h2>

            {!isFirebaseConfigured ? (
              <p className="text-sm text-stone-600 bg-stone-100 p-4 rounded-xl">
                Configure as variáveis do Firebase no arquivo <code>.env</code> para carregar os
                serviços e profissionais cadastrados no banco de dados.
              </p>
            ) : (
              <form onSubmit={handleBookAppointment} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">
                    Serviço
                  </label>
                  <select
                    value={selectedServiceId}
                    onChange={(e) => setSelectedServiceId(e.target.value)}
                    required
                    className="w-full border border-stone-300 rounded-lg px-3 py-2.5 text-sm"
                  >
                    <option value="">Selecione um serviço...</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nome} — R$ {s.preco.toFixed(2)} ({s.duracaoMinutos} min)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">
                    Profissional
                  </label>
                  <select
                    value={selectedEmployeeId}
                    onChange={(e) => setSelectedEmployeeId(e.target.value)}
                    required
                    className="w-full border border-stone-300 rounded-lg px-3 py-2.5 text-sm"
                  >
                    <option value="">Selecione um profissional...</option>
                    {staff.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">
                      Data
                    </label>
                    <input
                      type="date"
                      value={selectedDate}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      required
                      className="w-full border border-stone-300 rounded-lg px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">
                      Horário
                    </label>
                    <select
                      value={selectedTime}
                      onChange={(e) => setSelectedTime(e.target.value)}
                      className="w-full border border-stone-300 rounded-lg px-3 py-2.5 text-sm"
                    >
                      {['09:00', '10:00', '11:00', '13:30', '14:30', '15:30', '16:30', '17:30'].map(
                        (h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>

                {apptFeedback && (
                  <div
                    className={`p-3 rounded-lg text-xs font-medium ${
                      apptFeedback.type === 'ok'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-red-50 text-red-800 border border-red-200'
                    }`}
                  >
                    {apptFeedback.msg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingAppt}
                  className="w-full bg-brand-700 hover:bg-brand-900 text-white font-semibold py-3 rounded-xl text-sm transition"
                >
                  {user
                    ? submittingAppt
                      ? 'Confirmando horário...'
                      : 'Confirmar Agendamento'
                    : 'Entrar para Agendar'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* SERVIÇOS */}
      <section className="max-w-7xl mx-auto px-4">
        <h2 className="text-2xl font-bold text-brand-900 mb-6">Nossos Serviços</h2>
        {services.length === 0 ? (
          <p className="text-sm text-stone-500">
            Nenhum serviço ativo cadastrado no Firestore ainda. Adicione pelo Painel Administrativo.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((srv) => (
              <div key={srv.id} className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm">
                <span className="text-xs font-semibold text-brand-700 uppercase">{srv.categoria}</span>
                <h3 className="font-bold text-lg mt-1">{srv.nome}</h3>
                <p className="text-sm text-stone-600 mt-1">{srv.descricao}</p>
                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1 text-stone-500">
                    <Clock className="w-4 h-4" /> {srv.duracaoMinutos} min
                  </span>
                  <span className="font-bold text-brand-900 text-base">
                    R$ {srv.preco.toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* LOJA VIRTUAL INTEGRADA */}
      <section id="loja" className="max-w-7xl mx-auto px-4">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-brand-900 mb-6 flex items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-brand-700" />
              Loja Oficial
            </h2>

            {products.length === 0 ? (
              <p className="text-sm text-stone-500">
                Nenhum produto ativo encontrado no Firestore. Cadastre produtos no Painel
                Administrativo.
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((prod) => {
                  const precoFinal =
                    prod.precoPromocional && prod.precoPromocional > 0
                      ? prod.precoPromocional
                      : prod.preco;

                  return (
                    <div
                      key={prod.id}
                      className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm flex flex-col"
                    >
                      <div className="h-48 bg-stone-100 overflow-hidden">
                        {prod.imagemUrl ? (
                          <img
                            src={prod.imagemUrl}
                            alt={prod.nome}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-stone-400 text-xs">
                            Sem imagem
                          </div>
                        )}
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <span className="text-xs text-stone-500">{prod.categoria}</span>
                          <h3 className="font-bold text-base text-stone-900">{prod.nome}</h3>
                          <p className="text-xs text-stone-600 mt-1 line-clamp-2">{prod.descricao}</p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-stone-100">
                          <div className="flex items-baseline gap-2 mb-3">
                            <span className="text-lg font-bold text-brand-900">
                              R$ {precoFinal.toFixed(2)}
                            </span>
                            {prod.precoPromocional && prod.precoPromocional > 0 && (
                              <span className="text-xs text-stone-400 line-through">
                                R$ {prod.preco.toFixed(2)}
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => addToCart(prod)}
                            disabled={prod.estoque <= 0}
                            className="w-full bg-brand-700 hover:bg-brand-900 disabled:bg-stone-300 text-white py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
                          >
                            <Plus className="w-4 h-4" />
                            {prod.estoque > 0 ? 'Adicionar ao Carrinho' : 'Esgotado'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* RESUMO DO CARRINHO */}
          <aside className="w-full lg:w-80 bg-white border border-stone-200 rounded-2xl p-5 h-fit shadow-sm">
            <h3 className="font-bold text-base border-b border-stone-100 pb-3 mb-3">
              Seu Carrinho ({cart.reduce((a, b) => a + b.quantidade, 0)})
            </h3>
            {cart.length === 0 ? (
              <p className="text-xs text-stone-500 py-4">Seu carrinho está vazio.</p>
            ) : (
              <div className="space-y-3">
                {cart.map((item) => (
                  <div key={item.productId} className="flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-stone-800">{item.nome}</p>
                      <p className="text-stone-500">
                        {item.quantidade}x R$ {item.precoUnitario.toFixed(2)}
                      </p>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.productId)}
                      className="text-red-600 hover:bg-red-50 p-1 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <div className="pt-3 border-t border-stone-200 flex justify-between font-bold text-sm">
                  <span>Total:</span>
                  <span>R$ {cartTotal.toFixed(2)}</span>
                </div>
                <button
                  onClick={handleCheckout}
                  disabled={submittingOrder}
                  className="w-full bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 rounded-xl text-xs font-semibold"
                >
                  {user
                    ? submittingOrder
                      ? 'Processando...'
                      : 'Finalizar Pedido'
                    : 'Entrar para Comprar'}
                </button>
              </div>
            )}
            {orderFeedback && (
              <div
                className={`mt-3 p-2.5 rounded-lg text-xs ${
                  orderFeedback.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-red-50 text-red-800'
                }`}
              >
                {orderFeedback.msg}
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* AVALIAÇÕES APROVADAS */}
      {reviews.length > 0 && (
        <section className="max-w-7xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-brand-900 mb-6">Avaliações de Clientes</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {reviews.map((rev) => (
              <div key={rev.id} className="bg-white border border-stone-200 rounded-xl p-5">
                <div className="flex items-center gap-1 text-amber-500 mb-2">
                  {Array.from({ length: rev.nota }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-stone-700">"{rev.comentario}"</p>
                <p className="text-xs font-semibold text-stone-900 mt-3">{rev.clientNome}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};