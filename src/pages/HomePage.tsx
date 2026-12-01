import React, { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  ShoppingBag,
  Star,
  Clock,
  CheckCircle2,
  Plus,
  Minus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Search,
  Tag,
  Award,
  ArrowRight,
  ArrowLeftRight,
  Phone,
  MapPin,
  Instagram,
  MessageCircle,
  Send,
  Check,
  Crown,
  X,
  Scissors,
} from 'lucide-react';
import { db, isFirebaseConfigured } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  createAppointmentSafe,
  createStoreOrder,
  getWhatsAppSettings,
} from '../services/firestoreService';
import {
  OrderItem,
  Product,
  Promotion,
  Review,
  SalonService,
  StaffMember,
  WhatsAppSettings,
} from '../types';
import { PlaceholderVariant, SalonImage } from '../components/SalonImage';

interface HeroSlide {
  id: number;
  tag: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaHref: string;
  image: string;
  variant: PlaceholderVariant;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 1,
    tag: 'EXPERIÊNCIA HAUTE COIFFURE',
    title: 'SUA BELEZA MERECE ESSE MOMENTO.',
    subtitle:
      'Rituais exclusivos de visagismo, brilho espelhado e cuidado personalizado em um ambiente pensado para renovar sua autoestima.',
    ctaText: 'CONHEÇA NOSSOS SERVIÇOS',
    ctaHref: '#servicos',
    image:
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1800&q=80',
    variant: 'plum',
  },
  {
    id: 2,
    tag: 'VISAGISMO & COR DE ALTA PRECISÃO',
    title: 'UMA NOVA VERSÃO DE VOCÊ.',
    subtitle:
      'Técnicas internacionais de iluminação, corte estratégico e transformação capilar com diagnóstico individualizado.',
    ctaText: 'AGENDAR TRANSFORMAÇÃO',
    ctaHref: '#agendar',
    image:
      'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=1800&q=80',
    variant: 'rose',
  },
  {
    id: 3,
    tag: 'ESPECIALISTAS EM TEXTURAS NATURAIS',
    title: 'CELEBRAMOS TODOS OS TIPOS DE BELEZA.',
    subtitle:
      'Protocolos dedicados para cabelos cacheados e crespos com definição duradoura, nutrição profunda e corte a seco.',
    ctaText: 'DESCUBRA NOSSOS TRATAMENTOS',
    ctaHref: '#servicos',
    image:
      'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=1800&q=80',
    variant: 'lilac',
  },
  {
    id: 4,
    tag: 'BOUTIQUE OFICIAL HOME CARE',
    title: 'CUIDADO PROFISSIONAL COMEÇA EM CASA.',
    subtitle:
      'Curadoria de máscaras, óleos reparadores e linhas profissionais para prolongar o resultado do salão todos os dias.',
    ctaText: 'VISITAR NOSSA LOJA',
    ctaHref: '#loja',
    image:
      'https://images.unsplash.com/photo-1526947425960-945c6e72858f?auto=format&fit=crop&w=1800&q=80',
    variant: 'champagne',
  },
];

const SPECIALTY_CATEGORIES = [
  'Todos',
  'Cortes',
  'Coloração',
  'Mechas',
  'Loiros',
  'Cabelos Cacheados',
  'Cabelos Crespos',
  'Hidratação',
  'Reconstrução',
  'Escova',
  'Penteados',
  'Serviços Masculinos',
];

const SHOWCASE_SERVICES_PREVIEW: Array<{
  nome: string;
  categoria: string;
  descricao: string;
  duracao: number;
  variant: PlaceholderVariant;
}> = [
  {
    nome: 'Corte Bordado & Visagismo',
    categoria: 'Cortes',
    descricao: 'Design personalizado conforme o formato do rosto, movimento e caimento natural dos fios.',
    duracao: 60,
    variant: 'plum',
  },
  {
    nome: 'Coloração Global & Cobertura',
    categoria: 'Coloração',
    descricao: 'Pigmentos de alta fixação com proteção lipídica para cor vibrante e brilho intenso.',
    duracao: 90,
    variant: 'rose',
  },
  {
    nome: 'Mechas Contour & Morena Iluminada',
    categoria: 'Mechas',
    descricao: 'Transições suaves e naturais sem marcação na raiz com tecnologia plex.',
    duracao: 180,
    variant: 'champagne',
  },
  {
    nome: 'Loiro Pérola & Matização Luxo',
    categoria: 'Loiros',
    descricao: 'Descoloração segura com reconstrução imediata e neutralização sob medida.',
    duracao: 210,
    variant: 'lilac',
  },
  {
    nome: 'Fitagem & Corte para Cabelos Cacheados',
    categoria: 'Cabelos Cacheados',
    descricao: 'Modelagem respeitando a curvatura natural, controle de frizz e volume equilibrado.',
    duracao: 90,
    variant: 'rose',
  },
  {
    nome: 'Nutrição & Definição para Cabelos Crespos',
    categoria: 'Cabelos Crespos',
    descricao: 'Reposição intensiva de óleos vegetais e definição de alta durabilidade.',
    duracao: 90,
    variant: 'plum',
  },
  {
    nome: 'Hidratação Profunda Infusão de Seda',
    categoria: 'Hidratação',
    descricao: 'Reposição hídrica imediata para devolver maciez, leveza e toque aveludado.',
    duracao: 50,
    variant: 'lilac',
  },
  {
    nome: 'Reconstrução Capilar Bio-Queratina',
    categoria: 'Reconstrução',
    descricao: 'Tratamento estrutural para fios sensibilizados por processos químicos ou térmicos.',
    duracao: 60,
    variant: 'champagne',
  },
  {
    nome: 'Escova Modelada & Brilho Espelhado',
    categoria: 'Escova',
    descricao: 'Finalização impecável com proteção térmica e movimento duradouro.',
    duracao: 45,
    variant: 'rose',
  },
  {
    nome: 'Penteados Gala & Noivas',
    categoria: 'Penteados',
    descricao: 'Produções clássicas ou despojadas para casamentos, formaturas e eventos especiais.',
    duracao: 90,
    variant: 'plum',
  },
  {
    nome: 'Corte Masculino & Visagismo Barba',
    categoria: 'Serviços Masculinos',
    descricao: 'Acabamento de precisão na tesoura e máquina com ritual relaxante.',
    duracao: 45,
    variant: 'dark',
  },
];

interface TransformationItem {
  id: string;
  titulo: string;
  categoria: string;
  tecnica: string;
  duracao: string;
  beforeImg?: string;
  afterImg?: string;
}

const TRANSFORMATIONS_DATA: TransformationItem[] = [
  {
    id: 'tr-1',
    titulo: 'Iluminação Champagne & Reconstrução',
    categoria: 'Loiros & Mechas',
    tecnica: 'Mechas Freehands + Protocolo Plex',
    duracao: '3h 30min',
  },
  {
    id: 'tr-2',
    titulo: 'Definição & Corte em Camadas Cachos',
    categoria: 'Cachos & Crespos',
    tecnica: 'Corte a Seco + Nutrição Lipídica',
    duracao: '1h 40min',
  },
  {
    id: 'tr-3',
    titulo: 'Morena Iluminada Caramelo & Brilho',
    categoria: 'Coloração & Corte',
    tecnica: 'Contour Iluminado + Infusão de Seda',
    duracao: '2h 50min',
  },
];

const SHOWCASE_REVIEWS: Review[] = [
  {
    id: 'rev-demo-1',
    clientNome: 'Mariana Vasconcelos',
    nota: 5,
    comentario:
      'Atendimento impecável do início ao fim. Meu loiro ficou exatamente no tom champagne que eu sonhava e o cabelo saiu super saudável!',
    aprovada: true,
    criadoEm: '2026-11-15',
  },
  {
    id: 'rev-demo-2',
    clientNome: 'Camila Andrade',
    nota: 5,
    comentario:
      'Finalmente encontrei profissionais que entendem de cabelos cacheados e crespos. A definição durou dias e o agendamento online foi super prático.',
    aprovada: true,
    criadoEm: '2026-11-18',
  },
  {
    id: 'rev-demo-3',
    clientNome: 'Fernanda Oliveira',
    nota: 5,
    comentario:
      'Comprei a máscara de reconstrução na loja do site e fiz o tratamento no salão. Ambiente sofisticado, cheiro maravilhoso e resultado de revista.',
    aprovada: true,
    criadoEm: '2026-11-22',
  },
];

const BeforeAfterCard: React.FC<{ item: TransformationItem }> = ({ item }) => {
  const [sliderPos, setSliderPos] = useState(50);

  return (
    <div className="bg-white rounded-3xl overflow-hidden shadow-editorial border border-[#D8B98A]/35 flex flex-col group">
      <div className="relative h-80 sm:h-96 w-full select-none overflow-hidden">
        {/* LADO DEPOIS (FUNDO COMPLETO) */}
        <div className="absolute inset-0">
          <SalonImage
            src={item.afterImg}
            alt={`${item.titulo} - Depois`}
            category="RESULTADO FINAL"
            placeholderTitle="DEPOIS"
            variant="plum"
            className="w-full h-full"
          />
          <span className="absolute top-4 right-4 z-10 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#2A1438]/90 text-[#D8B98A] border border-[#D8B98A]/50">
            Depois
          </span>
        </div>

        {/* LADO ANTES (RECORTADO PELO SLIDER) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
        >
          <SalonImage
            src={item.beforeImg}
            alt={`${item.titulo} - Antes`}
            category="DIAGNÓSTICO INICIAL"
            placeholderTitle="ANTES"
            variant="champagne"
            className="w-full h-full"
          />
          <span className="absolute top-4 left-4 z-10 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/90 text-[#2A1438] shadow-sm">
            Antes
          </span>
        </div>

        {/* LINHA DIVISÓRIA E CONTROLE */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-[#D8B98A] shadow-[0_0_12px_rgba(0,0,0,0.5)] z-20 pointer-events-none"
          style={{ left: `${sliderPos}%` }}
        >
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-[#2A1438] text-[#D8B98A] border-2 border-[#D8B98A] flex items-center justify-center shadow-lg">
            <ArrowLeftRight className="w-4 h-4" />
          </div>
        </div>

        <input
          type="range"
          min={5}
          max={95}
          value={sliderPos}
          onChange={(e) => setSliderPos(Number(e.target.value))}
          aria-label={`Comparar antes e depois de ${item.titulo}`}
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30"
        />
      </div>

      <div className="p-6 flex-1 flex flex-col justify-between bg-white">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#B85D6F] uppercase tracking-wider mb-1.5">
            <span>{item.categoria}</span>
            <span className="text-[#2A1438]/60 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> {item.duracao}
            </span>
          </div>
          <h3 className="font-editorial text-2xl font-bold text-[#2A1438]">{item.titulo}</h3>
          <p className="text-xs text-[#2A1438]/70 mt-1">{item.tecnica}</p>
        </div>

        <div className="mt-4 pt-4 border-t border-[#F7F2EC] flex items-center justify-between">
          <span className="text-[11px] text-[#2A1438]/55">Arraste o controle sobre a foto</span>
          <a
            href="#agendar"
            className="text-xs font-bold text-[#B85D6F] hover:text-[#2A1438] inline-flex items-center gap-1 transition-colors"
          >
            Quero este resultado <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};

export const HomePage: React.FC = () => {
  const { user, role, clientProfile } = useAuth();
  const navigate = useNavigate();

  // Dados reais do Firestore
  const [services, setServices] = useState<SalonService[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [waSettings, setWaSettings] = useState<WhatsAppSettings | null>(null);

  // Carrossel Hero
  const [currentSlide, setCurrentSlide] = useState(0);
  const [pauseCarousel, setPauseCarousel] = useState(false);

  // Filtros de Serviços & Transformações
  const [activeServiceCat, setActiveServiceCat] = useState('Todos');
  const [activeTransformCat, setActiveTransformCat] = useState('Todas');

  // Formulário de Agendamento (Lógica preservada)
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('09:00');
  const [observacoes, setObservacoes] = useState('');
  const [apptFeedback, setApptFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [submittingAppt, setSubmittingAppt] = useState(false);

  // Loja Virtual & Carrinho Lateral (Lógica preservada)
  const [storeSearch, setStoreSearch] = useState('');
  const [storeCategory, setStoreCategory] = useState('Todos');
  const [storeSort, setStoreSort] = useState<'destaque' | 'menor' | 'maior' | 'promo'>('destaque');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedPromotion, setAppliedPromotion] = useState<Promotion | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [orderFeedback, setOrderFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Carrossel de Depoimentos & Newsletter
  const [reviewIndex, setReviewIndex] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const [copiedCoupon, setCopiedCoupon] = useState<string | null>(null);

  // Rotação automática do Hero Carousel
  useEffect(() => {
    if (pauseCarousel) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [pauseCarousel]);

  // Carregamento do catálogo público no Firestore
  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;

    async function loadPublicCatalog() {
      if (!db) return;
      const [srvSnap, stfSnap, prdSnap, revSnap, promoSnap] = await Promise.all([
        getDocs(query(collection(db, 'services'), where('ativo', '==', true))),
        getDocs(query(collection(db, 'employees'), where('ativo', '==', true))),
        getDocs(query(collection(db, 'products'), where('ativo', '==', true))),
        getDocs(query(collection(db, 'reviews'), where('aprovada', '==', true))),
        getDocs(query(collection(db, 'promotions'), where('ativa', '==', true))).catch(() => null),
      ]);

      setServices(srvSnap.docs.map((d) => ({ id: d.id, ...d.data() } as SalonService)));
      setStaff(stfSnap.docs.map((d) => ({ id: d.id, ...d.data() } as StaffMember)));
      setProducts(prdSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Product)));
      setReviews(revSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Review)));
      if (promoSnap) {
        setPromotions(promoSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Promotion)));
      }

      const settings = await getWhatsAppSettings().catch(() => null);
      if (settings) setWaSettings(settings);
    }

    loadPublicCatalog();
  }, []);

  // Selecionar serviço e rolar para agendamento
  function handleQuickSelectService(serviceId: string) {
    setSelectedServiceId(serviceId);
    const el = document.getElementById('agendar');
    el?.scrollIntoView({ behavior: 'smooth' });
  }

  // Selecionar profissional e rolar para agendamento
  function handleQuickSelectStaff(employeeId: string) {
    setSelectedEmployeeId(employeeId);
    const el = document.getElementById('agendar');
    el?.scrollIntoView({ behavior: 'smooth' });
  }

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
        valor: service.preco,
        ...(observacoes.trim() ? { observacoes: observacoes.trim() } : {}),
      });
      setObservacoes('');
      setApptFeedback({
        type: 'ok',
        msg: 'Agendamento registrado com sucesso! Acompanhe o status na Área do Cliente.',
      });
    } catch (err: any) {
      setApptFeedback({ type: 'err', msg: err.message || 'Erro ao agendar.' });
    } finally {
      setSubmittingAppt(false);
    }
  }

  // Funções do Carrinho
  function addToCart(product: Product) {
    const unitPrice =
      product.precoPromocional && product.precoPromocional > 0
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
      return [
        ...prev,
        { productId: product.id, nome: product.nome, quantidade: 1, precoUnitario: unitPrice },
      ];
    });
    setCartDrawerOpen(true);
  }

  function updateCartQuantity(productId: string, delta: number) {
    const prod = products.find((p) => p.id === productId);
    const maxStock = prod ? prod.estoque : 99;

    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = item.quantidade + delta;
          if (nextQty <= 0) return null;
          return { ...item, quantidade: Math.min(nextQty, maxStock) };
        })
        .filter(Boolean) as OrderItem[]
    );
  }

  function removeFromCart(productId: string) {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  }

  function handleApplyCoupon(codeToApply?: string) {
    const code = (codeToApply ?? couponInput).trim().toUpperCase();
    if (!code) return;
    const found = promotions.find((p) => p.ativa && p.codigoCupom.toUpperCase() === code);
    if (found) {
      setAppliedPromotion(found);
      setCouponInput(found.codigoCupom);
      setCouponMsg(`Cupom ${found.codigoCupom} aplicado (${found.descontoPercentual}% OFF)!`);
    } else {
      setAppliedPromotion(null);
      setCouponMsg('Cupom inválido ou expirado no momento.');
    }
  }

  const cartSubtotal = cart.reduce((acc, item) => acc + item.precoUnitario * item.quantidade, 0);
  const discountAmount = appliedPromotion
    ? (cartSubtotal * appliedPromotion.descontoPercentual) / 100
    : 0;
  const cartTotal = Math.max(0, cartSubtotal - discountAmount);
  const totalCartItems = cart.reduce((a, b) => a + b.quantidade, 0);

  async function handleCheckout() {
    if (!user || role !== 'cliente' || !clientProfile) {
      setCartDrawerOpen(false);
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
        total: Number(cartTotal.toFixed(2)),
        ...(appliedPromotion ? { cupomAplicado: appliedPromotion.codigoCupom } : {}),
      });
      setCart([]);
      setAppliedPromotion(null);
      setCouponInput('');
      setCouponMsg(null);
      setOrderFeedback({
        type: 'ok',
        msg: 'Pedido realizado com sucesso! Consulte o andamento na Área do Cliente.',
      });
    } catch (err: any) {
      setOrderFeedback({ type: 'err', msg: err.message || 'Erro ao finalizar pedido.' });
    } finally {
      setSubmittingOrder(false);
    }
  }

  // Filtragem de Serviços
  const filteredServices = useMemo(() => {
    if (activeServiceCat === 'Todos') return services;
    return services.filter(
      (s) =>
        s.categoria.toLowerCase().includes(activeServiceCat.toLowerCase()) ||
        s.nome.toLowerCase().includes(activeServiceCat.toLowerCase())
    );
  }, [services, activeServiceCat]);

  // Filtragem de Transformações
  const filteredTransformations = useMemo(() => {
    if (activeTransformCat === 'Todas') return TRANSFORMATIONS_DATA;
    return TRANSFORMATIONS_DATA.filter((t) => t.categoria === activeTransformCat);
  }, [activeTransformCat]);

  // Categorias e Filtragem da Loja
  const productCategories = useMemo(() => {
    const cats = Array.from(new Set(products.map((p) => p.categoria).filter(Boolean)));
    return ['Todos', ...cats];
  }, [products]);

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (storeCategory !== 'Todos') {
      list = list.filter((p) => p.categoria === storeCategory);
    }
    if (storeSearch.trim()) {
      const q = storeSearch.toLowerCase();
      list = list.filter(
        (p) =>
          p.nome.toLowerCase().includes(q) ||
          p.descricao.toLowerCase().includes(q) ||
          p.categoria.toLowerCase().includes(q)
      );
    }
    if (storeSort === 'menor') {
      list.sort(
        (a, b) =>
          (a.precoPromocional && a.precoPromocional > 0 ? a.precoPromocional : a.preco) -
          (b.precoPromocional && b.precoPromocional > 0 ? b.precoPromocional : b.preco)
      );
    } else if (storeSort === 'maior') {
      list.sort(
        (a, b) =>
          (b.precoPromocional && b.precoPromocional > 0 ? b.precoPromocional : b.preco) -
          (a.precoPromocional && a.precoPromocional > 0 ? a.precoPromocional : a.preco)
      );
    } else if (storeSort === 'promo') {
      list = list.filter((p) => p.precoPromocional && p.precoPromocional > 0);
    }
    return list;
  }, [products, storeCategory, storeSearch, storeSort]);

  const displayedReviews = reviews.length > 0 ? reviews : SHOWCASE_REVIEWS;

  const whatsappDirectLink = useMemo(() => {
    const cleanNumber = waSettings?.numeroOficialSalao?.replace(/\D/g, '');
    if (!cleanNumber) return '#agendar';
    return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(
      'Olá! Gostaria de mais informações sobre agendamentos e produtos do salão.'
    )}`;
  }, [waSettings]);

  const slide = HERO_SLIDES[currentSlide];

  return (
    <div className="bg-[#F7F2EC] text-[#18101E] overflow-x-hidden">
      {/* =====================================================================
          1. CARROSSEL PRINCIPAL CINEMATOGRÁFICO
      ====================================================================== */}
      <section
        onMouseEnter={() => setPauseCarousel(true)}
        onMouseLeave={() => setPauseCarousel(false)}
        className="relative w-full h-[600px] sm:h-[680px] lg:h-[740px] bg-[#18101E] overflow-hidden"
      >
        {HERO_SLIDES.map((s, idx) => {
          const isActive = idx === currentSlide;
          return (
            <div
              key={s.id}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <SalonImage
                src={s.image}
                alt={s.title}
                category={s.tag}
                placeholderTitle={s.title}
                variant={s.variant}
                className="w-full h-full"
                imgClassName={`w-full h-full object-cover ${isActive ? 'animate-slowZoom' : ''}`}
              />
              {/* Overlay editorial em degradê profundo */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#18101E]/90 via-[#2A1438]/65 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#18101E]/75 via-transparent to-[#18101E]/25" />
            </div>
          );
        })}

        {/* Conteúdo sobreposto do Slide ativo */}
        <div className="relative z-20 max-w-7xl mx-auto h-full px-4 sm:px-6 flex flex-col justify-center">
          <div key={slide.id} className="max-w-2xl space-y-6 animate-fadeUp">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold tracking-[0.22em] uppercase bg-white/10 text-[#D8B98A] border border-[#D8B98A]/45 backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5" />
              {slide.tag}
            </span>

            <h1 className="font-editorial text-4xl sm:text-6xl lg:text-7xl font-bold text-white leading-[1.05] tracking-tight drop-shadow-sm">
              {slide.title}
            </h1>

            <p className="text-base sm:text-lg text-[#F7F2EC]/90 leading-relaxed max-w-xl font-light">
              {slide.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href={slide.ctaHref}
                className="inline-flex items-center gap-2.5 bg-gradient-gold text-[#18101E] font-bold text-xs sm:text-sm uppercase tracking-wider px-7 py-4 rounded-2xl shadow-champagne hover:brightness-105 transition-all hover:-translate-y-0.5"
              >
                <span>{slide.ctaText}</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href="#agendar"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl text-xs sm:text-sm font-semibold uppercase tracking-wider text-white border border-white/35 bg-white/10 hover:bg-white/20 backdrop-blur-md transition-all"
              >
                <Calendar className="w-4 h-4 text-[#D8B98A]" />
                <span>Reserva Online</span>
              </a>
            </div>
          </div>
        </div>

        {/* Setas de Navegação */}
        <button
          type="button"
          onClick={() =>
            setCurrentSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
          }
          aria-label="Slide anterior"
          className="hidden sm:flex absolute left-6 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full glass-dark text-white hover:text-[#D8B98A] border border-white/20 items-center justify-center transition-all hover:scale-105"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <button
          type="button"
          onClick={() => setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length)}
          aria-label="Próximo slide"
          className="hidden sm:flex absolute right-6 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full glass-dark text-white hover:text-[#D8B98A] border border-white/20 items-center justify-center transition-all hover:scale-105"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        {/* Indicadores de Posição */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setCurrentSlide(idx)}
              aria-label={`Ir para slide ${idx + 1}`}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                idx === currentSlide
                  ? 'w-10 bg-[#D8B98A]'
                  : 'w-2.5 bg-white/45 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      </section>

      {/* =====================================================================
          2. AGENDAMENTO INTEGRADO EM TEMPO REAL (PRESERVA FIRESTORE LOCKS)
      ====================================================================== */}
      <section id="agendar" className="relative z-30 max-w-7xl mx-auto px-4 sm:px-6 -mt-12 sm:-mt-16">
        <div className="bg-white rounded-3xl shadow-editorial border border-[#D8B98A]/40 overflow-hidden grid lg:grid-cols-12">
          {/* Coluna Editorial Esquerda */}
          <div className="lg:col-span-5 bg-gradient-maison text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute -bottom-16 -right-16 w-56 h-56 rounded-full border border-[#D8B98A]/25 pointer-events-none" />
            <div className="space-y-4 relative z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-widest bg-white/10 text-[#D8B98A] border border-[#D8B98A]/30">
                <Crown className="w-3.5 h-3.5" />
                Agenda Inteligente
              </span>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold leading-tight">
                Reserve seu horário exclusivo em segundos.
              </h2>
              <p className="text-sm text-[#F9E6EA]/85 leading-relaxed">
                Escolha o procedimento desejado, selecione seu especialista favorito e garanta sua
                vaga sem espera, com confirmação e acompanhamento direto na Área do Cliente.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-2 gap-4 text-xs relative z-10">
              <div>
                <p className="text-[#D8B98A] font-bold uppercase tracking-wider">Atendimento</p>
                <p className="text-white/90 mt-1">Terça a Sábado • 09h às 19h</p>
              </div>
              <div>
                <p className="text-[#D8B98A] font-bold uppercase tracking-wider">Confirmação</p>
                <p className="text-white/90 mt-1">Bloqueio instantâneo de horário</p>
              </div>
            </div>
          </div>

          {/* Coluna Formulário Funcional Direita */}
          <div className="lg:col-span-7 p-8 sm:p-10 bg-white">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-editorial text-2xl sm:text-3xl font-bold text-[#2A1438] flex items-center gap-2.5">
                <Calendar className="w-6 h-6 text-[#B85D6F]" />
                Agendamento Online
              </h3>
              {user && clientProfile && (
                <span className="text-xs font-medium bg-[#F9E6EA] text-[#2A1438] px-3 py-1 rounded-full">
                  Olá, {clientProfile.nomeCompleto.split(' ')[0]}
                </span>
              )}
            </div>

            {!isFirebaseConfigured ? (
              <p className="text-sm text-[#2A1438]/75 bg-[#F7F2EC] p-5 rounded-2xl border border-[#D8B98A]/30">
                Configure as variáveis do Firebase no arquivo <code>.env</code> para carregar os
                serviços e profissionais cadastrados no banco de dados.
              </p>
            ) : (
              <form onSubmit={handleBookAppointment} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#2A1438]/75 mb-1.5">
                      Serviço Desejado
                    </label>
                    <select
                      value={selectedServiceId}
                      onChange={(e) => setSelectedServiceId(e.target.value)}
                      required
                      className="w-full bg-[#F7F2EC]/70 border border-[#D8B98A]/50 focus:border-[#B85D6F] focus:ring-2 focus:ring-[#B85D6F]/20 rounded-xl px-3.5 py-3 text-sm text-[#18101E] outline-none transition"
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
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#2A1438]/75 mb-1.5">
                      Profissional Especialista
                    </label>
                    <select
                      value={selectedEmployeeId}
                      onChange={(e) => setSelectedEmployeeId(e.target.value)}
                      required
                      className="w-full bg-[#F7F2EC]/70 border border-[#D8B98A]/50 focus:border-[#B85D6F] focus:ring-2 focus:ring-[#B85D6F]/20 rounded-xl px-3.5 py-3 text-sm text-[#18101E] outline-none transition"
                    >
                      <option value="">Selecione um profissional...</option>
                      {staff.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#2A1438]/75 mb-1.5">
                      Data
                    </label>
                    <input
                      type="date"
                      value={selectedDate}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      required
                      className="w-full bg-[#F7F2EC]/70 border border-[#D8B98A]/50 focus:border-[#B85D6F] rounded-xl px-3.5 py-3 text-sm text-[#18101E] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#2A1438]/75 mb-1.5">
                      Horário
                    </label>
                    <select
                      value={selectedTime}
                      onChange={(e) => setSelectedTime(e.target.value)}
                      className="w-full bg-[#F7F2EC]/70 border border-[#D8B98A]/50 focus:border-[#B85D6F] rounded-xl px-3.5 py-3 text-sm text-[#18101E] outline-none"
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

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#2A1438]/75 mb-1.5">
                      Observações (Opcional)
                    </label>
                    <input
                      type="text"
                      value={observacoes}
                      onChange={(e) => setObservacoes(e.target.value)}
                      placeholder="Ex.: comprimento, alergias..."
                      className="w-full bg-[#F7F2EC]/70 border border-[#D8B98A]/50 focus:border-[#B85D6F] rounded-xl px-3.5 py-3 text-sm text-[#18101E] outline-none"
                    />
                  </div>
                </div>

                {apptFeedback && (
                  <div
                    className={`p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 ${
                      apptFeedback.type === 'ok'
                        ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                        : 'bg-red-50 text-red-900 border border-red-200'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{apptFeedback.msg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingAppt}
                  className="w-full bg-gradient-maison hover:opacity-95 text-white font-bold uppercase tracking-wider py-4 rounded-2xl text-xs sm:text-sm shadow-editorial border border-[#D8B98A]/40 transition-all hover:-translate-y-0.5"
                >
                  {user
                    ? submittingAppt
                      ? 'Confirmando horário exclusivo...'
                      : 'Confirmar Agendamento Agora'
                    : 'Entrar na Área do Cliente para Agendar'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* =====================================================================
          3. SEÇÃO DE SERVIÇOS & ESPECIALIDADES (11 CATEGORIAS EM DESTAQUE)
      ====================================================================== */}
      <section id="servicos" className="py-20 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-[0.2em] bg-[#F9E6EA] text-[#B85D6F]">
            <Scissors className="w-3.5 h-3.5" />
            Menu de Alta Coiffure
          </span>
          <h2 className="font-editorial text-4xl sm:text-5xl font-bold text-[#2A1438]">
            Nossos Serviços &amp; Protocolos Exclusivos
          </h2>
          <p className="text-sm sm:text-base text-[#2A1438]/70">
            Do visagismo personalizado aos tratamentos de reconstrução profunda e cuidados
            especializados para cachos, crespos, loiros e público masculino.
          </p>
        </div>

        {/* Filtros das 11 Especialidades */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 no-scrollbar">
          {SPECIALTY_CATEGORIES.map((cat) => {
            const active = activeServiceCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveServiceCat(cat)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-[#2A1438] text-[#D8B98A] shadow-md border border-[#D8B98A]/40'
                    : 'bg-white text-[#2A1438]/80 hover:bg-[#F9E6EA] border border-[#D8B98A]/30'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Grade de Serviços Reais do Firestore OU Catálogo Demonstrativo das 11 Especialidades */}
        {services.length > 0 ? (
          filteredServices.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-[#D8B98A]/30 space-y-3">
              <p className="font-editorial text-2xl font-bold text-[#2A1438]">
                Nenhum serviço ativo nesta categoria ainda
              </p>
              <p className="text-sm text-[#2A1438]/70">
                Explore todas as opções disponíveis ou entre em contato pelo WhatsApp para avaliação.
              </p>
              <button
                type="button"
                onClick={() => setActiveServiceCat('Todos')}
                className="px-5 py-2.5 rounded-xl bg-[#B85D6F] text-white text-xs font-semibold"
              >
                Ver Todos os Serviços
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredServices.map((srv, index) => {
                const variants: PlaceholderVariant[] = ['plum', 'rose', 'lilac', 'champagne'];
                const variant = variants[index % variants.length];
                return (
                  <div
                    key={srv.id}
                    className="bg-white rounded-3xl overflow-hidden border border-[#D8B98A]/30 shadow-sm hover:shadow-cardHover transition-all duration-300 hover:-translate-y-1.5 flex flex-col group"
                  >
                    <SalonImage
                      src={(srv as any).imagemUrl}
                      alt={srv.nome}
                      category={srv.categoria}
                      placeholderTitle="FOTO DO SERVIÇO"
                      variant={variant}
                      className="h-56 w-full"
                      badge={`${srv.duracaoMinutos} min`}
                    />

                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-widest text-[#B85D6F]">
                          {srv.categoria}
                        </span>
                        <h3 className="font-editorial text-2xl font-bold text-[#2A1438] mt-1 group-hover:text-[#B85D6F] transition-colors">
                          {srv.nome}
                        </h3>
                        <p className="text-sm text-[#2A1438]/70 mt-2 line-clamp-3">
                          {srv.descricao}
                        </p>
                      </div>

                      <div className="mt-6 pt-4 border-t border-[#F7F2EC] flex items-center justify-between gap-3">
                        <div>
                          <span className="text-[11px] text-[#2A1438]/55 block">Investimento</span>
                          <span className="text-xl font-bold text-[#2A1438]">
                            R$ {srv.preco.toFixed(2)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickSelectService(srv.id)}
                          className="inline-flex items-center gap-1.5 bg-[#F9E6EA] hover:bg-[#B85D6F] text-[#2A1438] hover:text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-colors"
                        >
                          <span>Agendar</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          /* Exibição editorial das 11 especialidades quando o banco ainda não tem serviços cadastrados */
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {SHOWCASE_SERVICES_PREVIEW.filter(
              (item) => activeServiceCat === 'Todos' || item.categoria === activeServiceCat
            ).map((item) => (
              <div
                key={item.nome}
                className="bg-white rounded-3xl overflow-hidden border border-[#D8B98A]/30 shadow-sm hover:shadow-cardHover transition-all duration-300 hover:-translate-y-1.5 flex flex-col"
              >
                <SalonImage
                  alt={item.nome}
                  category={item.categoria}
                  placeholderTitle="FOTO DO SERVIÇO"
                  variant={item.variant}
                  className="h-56 w-full"
                  badge={`${item.duracao} min`}
                />
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#B85D6F]">
                      {item.categoria}
                    </span>
                    <h3 className="font-editorial text-2xl font-bold text-[#2A1438] mt-1">
                      {item.nome}
                    </h3>
                    <p className="text-sm text-[#2A1438]/70 mt-2">{item.descricao}</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-[#F7F2EC] flex items-center justify-between">
                    <span className="text-xs font-medium text-[#2A1438]/60">
                      Consulte valores no painel
                    </span>
                    <a
                      href="#agendar"
                      className="inline-flex items-center gap-1.5 bg-[#F9E6EA] hover:bg-[#B85D6F] text-[#2A1438] hover:text-white px-4 py-2 rounded-xl text-xs font-bold transition-colors"
                    >
                      <span>Reservar</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* =====================================================================
          4. SEÇÃO DE TRANSFORMAÇÕES (ANTES & DEPOIS INTERATIVO)
      ====================================================================== */}
      <section
        id="transformacoes"
        className="py-20 sm:py-24 px-4 sm:px-6 bg-gradient-champagne border-y border-[#D8B98A]/30"
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-[0.2em] bg-white text-[#2A1438] border border-[#D8B98A]/40">
                <Sparkles className="w-3.5 h-3.5 text-[#B85D6F]" />
                Resultados Reais
              </span>
              <h2 className="font-editorial text-4xl sm:text-5xl font-bold text-[#2A1438]">
                Transformações: Antes &amp; Depois
              </h2>
              <p className="text-sm sm:text-base text-[#2A1438]/75">
                Deslize o controle interativo sobre cada imagem para comparar o diagnóstico inicial e
                o acabamento final assinado pela nossa equipe.
              </p>
            </div>

            {/* Filtros de Categoria */}
            <div className="flex flex-wrap gap-2">
              {['Todas', 'Loiros & Mechas', 'Cachos & Crespos', 'Coloração & Corte'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveTransformCat(cat)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                    activeTransformCat === cat
                      ? 'bg-[#B85D6F] text-white shadow-sm'
                      : 'bg-white/80 text-[#2A1438] hover:bg-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {filteredTransformations.map((item) => (
              <BeforeAfterCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          5. SEÇÃO DE PROMOÇÕES, COMBOS & CUPONS VIP
      ====================================================================== */}
      <section id="promocoes" className="py-20 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
        {/* Banner Principal de Promoção */}
        <div className="rounded-3xl bg-gradient-maison text-white p-8 sm:p-12 lg:p-14 shadow-editorial border border-[#D8B98A]/40 relative overflow-hidden mb-10">
          <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-[#D8B98A]/15 blur-2xl pointer-events-none" />
          <div className="absolute bottom-0 right-10 w-64 h-64 rounded-full border border-[#D8B98A]/25 pointer-events-none" />

          <div className="relative z-10 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#D8B98A] text-[#18101E] text-xs font-extrabold uppercase tracking-wider">
                <Tag className="w-3.5 h-3.5" />
                Oferta Especial da Semana • Até 25% OFF
              </div>
              <h2 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight">
                Ritual Iluminação &amp; Reconstrução Completa
              </h2>
              <p className="text-sm sm:text-base text-[#F9E6EA]/90 max-w-2xl leading-relaxed">
                Agende qualquer protocolo de mechas, loiros ou tratamento de cachos e ganhe
                diagnóstico capilar digital + finalização de brilho espelhado.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
              <a
                href="#agendar"
                className="w-full text-center bg-gradient-gold text-[#18101E] font-bold uppercase tracking-wider text-xs sm:text-sm py-4 px-6 rounded-2xl shadow-champagne hover:brightness-105 transition-all"
              >
                Garantir Condição Especial
              </a>
              <a
                href="#loja"
                className="w-full text-center bg-white/10 hover:bg-white/20 text-white border border-white/30 font-semibold uppercase tracking-wider text-xs py-3.5 px-6 rounded-2xl transition-all"
              >
                Ver Produtos em Oferta
              </a>
            </div>
          </div>
        </div>

        {/* Cards de Combos & Cupons Ativos do Firestore */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* Card Combo 1 */}
          <div className="rounded-3xl bg-[#F9E6EA] border border-[#B85D6F]/30 p-7 flex flex-col justify-between relative overflow-hidden">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[#B85D6F] text-white text-[11px] font-bold uppercase tracking-wider mb-3">
                Combo Beleza • -20% OFF
              </span>
              <h3 className="font-editorial text-2xl font-bold text-[#2A1438]">
                Corte Visagismo + Hidratação Infusão + Escova
              </h3>
              <p className="text-xs text-[#2A1438]/75 mt-2 leading-relaxed">
                Renovação completa do corte com reposição hídrica profunda e finalização de salão.
              </p>
            </div>
            <a
              href="#agendar"
              className="mt-6 inline-flex items-center justify-between w-full bg-white text-[#2A1438] hover:bg-[#2A1438] hover:text-white px-4 py-3 rounded-xl text-xs font-bold transition-colors"
            >
              <span>Agendar Combo</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          {/* Card Combo 2 */}
          <div className="rounded-3xl bg-[#EFE6F8] border border-[#C8AEE0] p-7 flex flex-col justify-between relative overflow-hidden">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[#2A1438] text-[#D8B98A] text-[11px] font-bold uppercase tracking-wider mb-3">
                Especial Cachos &amp; Crespos
              </span>
              <h3 className="font-editorial text-2xl font-bold text-[#2A1438]">
                Cronograma Nutri-Definição + Corte a Seco
              </h3>
              <p className="text-xs text-[#2A1438]/75 mt-2 leading-relaxed">
                Tratamento rico em manteigas vegetais com definição duradoura e movimento natural.
              </p>
            </div>
            <a
              href="#agendar"
              className="mt-6 inline-flex items-center justify-between w-full bg-white text-[#2A1438] hover:bg-[#2A1438] hover:text-white px-4 py-3 rounded-xl text-xs font-bold transition-colors"
            >
              <span>Reservar Sessão</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          {/* Card Dinâmico de Cupons da Loja (Firestore Promotions) ou Oferta Home Care */}
          {promotions.length > 0 ? (
            <div className="rounded-3xl bg-[#2A1438] text-white border border-[#D8B98A]/40 p-7 flex flex-col justify-between">
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-[#D8B98A] text-[#18101E] text-[11px] font-bold uppercase tracking-wider mb-3">
                  Cupom Oficial Ativo • {promotions[0].descontoPercentual}% OFF
                </span>
                <h3 className="font-editorial text-2xl font-bold text-white">
                  {promotions[0].titulo}
                </h3>
                <p className="text-xs text-[#F9E6EA]/80 mt-2">
                  Válido até {promotions[0].validade}. Aplique direto no carrinho da loja oficial:
                </p>
                <div className="mt-3 px-3.5 py-2 rounded-xl bg-white/10 border border-dashed border-[#D8B98A] font-mono text-sm font-bold text-[#D8B98A] text-center">
                  {promotions[0].codigoCupom}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleApplyCoupon(promotions[0].codigoCupom);
                  setCopiedCoupon(promotions[0].codigoCupom);
                  setCartDrawerOpen(true);
                }}
                className="mt-5 w-full bg-gradient-gold text-[#18101E] py-3 rounded-xl text-xs font-bold uppercase tracking-wider"
              >
                {copiedCoupon === promotions[0].codigoCupom
                  ? 'Cupom Aplicado no Carrinho!'
                  : 'Aplicar Cupom na Loja'}
              </button>
            </div>
          ) : (
            <div className="rounded-3xl bg-[#2A1438] text-white border border-[#D8B98A]/40 p-7 flex flex-col justify-between">
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-[#D8B98A] text-[#18101E] text-[11px] font-bold uppercase tracking-wider mb-3">
                  Boutique Home Care
                </span>
                <h3 className="font-editorial text-2xl font-bold text-white">
                  Kits Profissionais com Preço Promocional
                </h3>
                <p className="text-xs text-[#F9E6EA]/80 mt-2 leading-relaxed">
                  Leve para casa os mesmos produtos utilizados pelos nossos especialistas com
                  descontos exclusivos na loja virtual.
                </p>
              </div>
              <a
                href="#loja"
                className="mt-6 inline-flex items-center justify-between w-full bg-gradient-gold text-[#18101E] px-4 py-3 rounded-xl text-xs font-bold transition-transform hover:-translate-y-0.5"
              >
                <span>Explorar Ofertas da Loja</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          6. LOJA VIRTUAL DE COSMÉTICOS (E-COMMERCE COMPLETO + CARRINHO LATERAL)
      ====================================================================== */}
      <section id="loja" className="py-20 sm:py-24 px-4 sm:px-6 bg-white border-t border-[#D8B98A]/30">
        <div className="max-w-7xl mx-auto">
          {/* Banner de Destaque da Boutique */}
          <div className="rounded-3xl bg-gradient-champagne border border-[#D8B98A]/45 p-8 sm:p-10 mb-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#B85D6F]">
                <ShoppingBag className="w-4 h-4" />
                Boutique Oficial de Cosméticos
              </span>
              <h2 className="font-editorial text-4xl sm:text-5xl font-bold text-[#2A1438]">
                Cosméticos Profissionais &amp; Home Care
              </h2>
              <p className="text-sm text-[#2A1438]/75">
                Tratamentos de alta performance selecionados pelos nossos especialistas com baixa
                automática de estoque e acompanhamento do pedido.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="inline-flex items-center justify-center gap-3 bg-[#2A1438] hover:bg-[#18101E] text-white px-6 py-4 rounded-2xl shadow-editorial border border-[#D8B98A]/40 transition-all shrink-0"
            >
              <ShoppingBag className="w-5 h-5 text-[#D8B98A]" />
              <div className="text-left">
                <span className="block text-[11px] uppercase tracking-wider text-[#D8B98A]">
                  Minha Sacola
                </span>
                <span className="text-sm font-bold">
                  {totalCartItems} {totalCartItems === 1 ? 'item' : 'itens'} • R${' '}
                  {cartTotal.toFixed(2)}
                </span>
              </div>
            </button>
          </div>

          {/* Barra de Busca e Filtros Modernos */}
          <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center mb-6">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#2A1438]/50 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={storeSearch}
                onChange={(e) => setStoreSearch(e.target.value)}
                placeholder="Buscar shampoo, máscara, óleo reparador..."
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#F7F2EC] border border-[#D8B98A]/40 focus:border-[#B85D6F] text-sm outline-none"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <select
                value={storeSort}
                onChange={(e) => setStoreSort(e.target.value as any)}
                className="bg-[#F7F2EC] border border-[#D8B98A]/40 rounded-2xl px-4 py-3 text-xs font-semibold text-[#2A1438] outline-none"
              >
                <option value="destaque">Ordenar: Mais Vendidos</option>
                <option value="promo">Apenas em Promoção</option>
                <option value="menor">Menor Preço</option>
                <option value="maior">Maior Preço</option>
              </select>
            </div>
          </div>

          {/* Categorias Ilustradas / Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8">
            {productCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setStoreCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  storeCategory === cat
                    ? 'bg-[#B85D6F] text-white shadow-sm'
                    : 'bg-[#F7F2EC] text-[#2A1438]/80 hover:bg-[#F9E6EA]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Grade de Produtos */}
          {products.length === 0 ? (
            <div className="rounded-3xl bg-[#F7F2EC] border border-[#D8B98A]/35 p-10 text-center space-y-2">
              <p className="font-editorial text-2xl font-bold text-[#2A1438]">
                Vitrine em preparação
              </p>
              <p className="text-sm text-[#2A1438]/70">
                Nenhum produto ativo encontrado no Firestore. Cadastre itens no Painel
                Administrativo para exibi-los automaticamente aqui.
              </p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-3xl bg-[#F7F2EC] p-10 text-center space-y-3">
              <p className="font-editorial text-2xl font-bold text-[#2A1438]">
                Nenhum cosmético encontrado para esse filtro
              </p>
              <button
                type="button"
                onClick={() => {
                  setStoreSearch('');
                  setStoreCategory('Todos');
                  setStoreSort('destaque');
                }}
                className="px-5 py-2.5 rounded-xl bg-[#2A1438] text-[#D8B98A] text-xs font-bold"
              >
                Limpar Filtros
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredProducts.map((prod, idx) => {
                const hasPromo = Boolean(prod.precoPromocional && prod.precoPromocional > 0);
                const precoFinal = hasPromo ? prod.precoPromocional! : prod.preco;
                const discountPct = hasPromo
                  ? Math.round(((prod.preco - prod.precoPromocional!) / prod.preco) * 100)
                  : 0;

                return (
                  <div
                    key={prod.id}
                    className="bg-[#F7F2EC]/60 rounded-3xl overflow-hidden border border-[#D8B98A]/35 shadow-sm hover:shadow-cardHover transition-all duration-300 hover:-translate-y-1.5 flex flex-col group"
                  >
                    <div className="relative">
                      <SalonImage
                        src={prod.imagemUrl}
                        alt={prod.nome}
                        category={prod.categoria}
                        placeholderTitle="FOTO DO PRODUTO"
                        variant={idx % 2 === 0 ? 'champagne' : 'rose'}
                        className="h-60 w-full"
                        imgClassName="w-full h-full object-cover group-hover:scale-105"
                        badge={
                          hasPromo
                            ? `-${discountPct}% OFF`
                            : idx < 2
                            ? 'MAIS VENDIDO'
                            : undefined
                        }
                      />
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between bg-white">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#B85D6F]">
                            {prod.categoria}
                          </span>
                          <div className="flex items-center gap-0.5 text-[#D8B98A]">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span className="text-[11px] font-bold text-[#2A1438]">4.9</span>
                          </div>
                        </div>

                        <h3 className="font-editorial text-xl font-bold text-[#2A1438] line-clamp-1">
                          {prod.nome}
                        </h3>
                        <p className="text-xs text-[#2A1438]/65 mt-1 line-clamp-2">
                          {prod.descricao}
                        </p>
                      </div>

                      <div className="mt-5 pt-4 border-t border-[#F7F2EC]">
                        <div className="flex items-baseline gap-2 mb-3">
                          <span className="text-xl font-extrabold text-[#2A1438]">
                            R$ {precoFinal.toFixed(2)}
                          </span>
                          {hasPromo && (
                            <span className="text-xs text-[#2A1438]/45 line-through">
                              R$ {prod.preco.toFixed(2)}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => addToCart(prod)}
                          disabled={prod.estoque <= 0}
                          className="w-full bg-gradient-maison hover:opacity-95 disabled:bg-stone-300 disabled:bg-none text-white py-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-sm"
                        >
                          <ShoppingBag className="w-4 h-4 text-[#D8B98A]" />
                          <span>
                            {prod.estoque > 0 ? 'Adicionar à Sacola' : 'Produto Esgotado'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          7. ÁREA DE PROFISSIONAIS (EQUIPE REAL DO FIRESTORE)
      ====================================================================== */}
      <section id="equipe" className="py-20 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-[0.2em] bg-[#EFE6F8] text-[#2A1438]">
            <Award className="w-3.5 h-3.5 text-[#B85D6F]" />
            Time de Especialistas
          </span>
          <h2 className="font-editorial text-4xl sm:text-5xl font-bold text-[#2A1438]">
            Artistas da Beleza
          </h2>
          <p className="text-sm sm:text-base text-[#2A1438]/70">
            Profissionais certificados em colorimetria, cortes de precisão, terapias capilares e
            curvaturas naturais.
          </p>
        </div>

        {staff.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {staff.map((member, idx) => {
              const variants: PlaceholderVariant[] = ['plum', 'lilac', 'rose'];
              return (
                <div
                  key={member.id}
                  className="bg-white rounded-3xl overflow-hidden border border-[#D8B98A]/35 shadow-editorial hover:-translate-y-1.5 transition-all duration-300 flex flex-col"
                >
                  <SalonImage
                    src={(member as any).fotoUrl}
                    alt={member.nome}
                    category={member.role === 'admin_principal' ? 'DIREÇÃO ARTÍSTICA' : 'ESPECIALISTA'}
                    placeholderTitle={member.nome}
                    variant={variants[idx % variants.length]}
                    className="h-72 w-full"
                  />

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-editorial text-2xl font-bold text-[#2A1438]">
                        {member.nome}
                      </h3>
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {member.especialidades && member.especialidades.length > 0 ? (
                          member.especialidades.map((esp) => (
                            <span
                              key={esp}
                              className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F9E6EA] text-[#B85D6F]"
                            >
                              {esp}
                            </span>
                          ))
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#EFE6F8] text-[#2A1438]">
                            Atendimento Personalizado
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleQuickSelectStaff(member.id)}
                      className="mt-6 w-full py-3 rounded-xl bg-[#F7F2EC] hover:bg-[#2A1438] text-[#2A1438] hover:text-[#D8B98A] text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>Agendar com {member.nome.split(' ')[0]}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid sm:grid-cols-3 gap-8">
            {[
              {
                nome: 'Direção de Colorimetria & Mechas',
                esp: ['Loiros', 'Mechas Contour', 'Visagismo'],
                variant: 'plum' as PlaceholderVariant,
              },
              {
                nome: 'Especialista em Cachos & Crespos',
                esp: ['Corte a Seco', 'Nutrição', 'Definição'],
                variant: 'lilac' as PlaceholderVariant,
              },
              {
                nome: 'Terapia Capilar & Penteados',
                esp: ['Reconstrução', 'Noivas', 'Escova Luxo'],
                variant: 'rose' as PlaceholderVariant,
              },
            ].map((demo) => (
              <div
                key={demo.nome}
                className="bg-white rounded-3xl overflow-hidden border border-[#D8B98A]/35 shadow-sm"
              >
                <SalonImage
                  alt={demo.nome}
                  category="EQUIPE STUDIO"
                  placeholderTitle="FOTO DO PROFISSIONAL"
                  variant={demo.variant}
                  className="h-64 w-full"
                />
                <div className="p-6">
                  <h3 className="font-editorial text-2xl font-bold text-[#2A1438]">{demo.nome}</h3>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {demo.esp.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F9E6EA] text-[#B85D6F]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* =====================================================================
          8. CARROSSEL DE DEPOIMENTOS SOFISTICADO
      ====================================================================== */}
      <section className="py-20 sm:py-24 px-4 sm:px-6 bg-gradient-maison text-white relative overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 rounded-full bg-[#B85D6F]/20 blur-3xl pointer-events-none" />
        <div className="max-w-5xl mx-auto relative z-10">
          <div className="text-center space-y-2 mb-12">
            <span className="text-xs font-bold uppercase tracking-[0.24em] text-[#D8B98A]">
              Experiências Reais
            </span>
            <h2 className="font-editorial text-4xl sm:text-5xl font-bold">
              O Que Dizem Nossas Clientes
            </h2>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-[#D8B98A]/35 rounded-3xl p-8 sm:p-12 text-center shadow-editorial">
            <div className="flex items-center justify-center gap-1.5 text-[#D8B98A] mb-6">
              {Array.from({ length: displayedReviews[reviewIndex % displayedReviews.length].nota }).map(
                (_, i) => (
                  <Star key={i} className="w-5 h-5 fill-current" />
                )
              )}
            </div>

            <blockquote className="font-editorial italic text-2xl sm:text-3xl text-white leading-relaxed max-w-3xl mx-auto">
              &ldquo;{displayedReviews[reviewIndex % displayedReviews.length].comentario}&rdquo;
            </blockquote>

            <div className="mt-8 flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-gradient-gold text-[#18101E] font-bold flex items-center justify-center text-base mb-2 shadow-md">
                {displayedReviews[reviewIndex % displayedReviews.length].clientNome
                  .charAt(0)
                  .toUpperCase()}
              </div>
              <p className="font-bold text-sm tracking-wide text-[#D8B98A]">
                {displayedReviews[reviewIndex % displayedReviews.length].clientNome}
              </p>
              <span className="text-[11px] text-[#F9E6EA]/70">Cliente Verificada</span>
            </div>

            {/* Controles do Carrossel de Depoimentos */}
            {displayedReviews.length > 1 && (
              <div className="mt-8 flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    setReviewIndex(
                      (prev) => (prev - 1 + displayedReviews.length) % displayedReviews.length
                    )
                  }
                  aria-label="Depoimento anterior"
                  className="w-10 h-10 rounded-full border border-white/25 hover:border-[#D8B98A] flex items-center justify-center text-white hover:text-[#D8B98A] transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-2">
                  {displayedReviews.map((r, idx) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setReviewIndex(idx)}
                      aria-label={`Depoimento ${idx + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === reviewIndex % displayedReviews.length
                          ? 'w-8 bg-[#D8B98A]'
                          : 'w-2 bg-white/35'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setReviewIndex((prev) => (prev + 1) % displayedReviews.length)}
                  aria-label="Próximo depoimento"
                  className="w-10 h-10 rounded-full border border-white/25 hover:border-[#D8B98A] flex items-center justify-center text-white hover:text-[#D8B98A] transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =====================================================================
          9. RODAPÉ COMPLETO E PROFISSIONAL
      ====================================================================== */}
      <footer id="contato" className="bg-[#18101E] text-[#F7F2EC] pt-16 pb-10 border-t border-[#D8B98A]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
            {/* Marca & Manifesto */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-maison flex items-center justify-center border border-[#D8B98A]/50">
                  <Scissors className="w-5 h-5 text-[#D8B98A]" />
                </div>
                <div>
                  <span className="font-editorial text-2xl font-bold text-white block leading-none">
                    {waSettings?.nomeEstabelecimento || 'Studio & Store Pro'}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.24em] text-[#D8B98A]">
                    Beleza &amp; Cosméticos
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#F7F2EC]/70 leading-relaxed">
                Alta coiffure, visagismo, tratamentos personalizados para todas as curvaturas e
                boutique oficial de cosméticos profissionais com agendamento online integrado.
              </p>

              <div className="flex items-center gap-3 pt-2">
                <a
                  href="#contato"
                  aria-label="Instagram"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#B85D6F] flex items-center justify-center transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href={whatsappDirectLink}
                  target={whatsappDirectLink.startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer"
                  aria-label="WhatsApp Oficial"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-emerald-600 flex items-center justify-center transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Links Rápidos & Serviços */}
            <div className="lg:col-span-2 space-y-3">
              <h4 className="font-editorial text-xl font-bold text-[#D8B98A]">Navegação</h4>
              <ul className="space-y-2 text-xs text-[#F7F2EC]/75">
                <li>
                  <a href="#servicos" className="hover:text-[#D8B98A] transition-colors">
                    Nossos Serviços
                  </a>
                </li>
                <li>
                  <a href="#transformacoes" className="hover:text-[#D8B98A] transition-colors">
                    Antes &amp; Depois
                  </a>
                </li>
                <li>
                  <a href="#promocoes" className="hover:text-[#D8B98A] transition-colors">
                    Promoções &amp; Combos
                  </a>
                </li>
                <li>
                  <a href="#loja" className="hover:text-[#D8B98A] transition-colors">
                    Loja Oficial
                  </a>
                </li>
                <li>
                  <a href="#equipe" className="hover:text-[#D8B98A] transition-colors">
                    Profissionais
                  </a>
                </li>
              </ul>
            </div>

            {/* Contato & Horários */}
            <div className="lg:col-span-3 space-y-3">
              <h4 className="font-editorial text-xl font-bold text-[#D8B98A]">
                Atendimento &amp; Horários
              </h4>
              <ul className="space-y-2.5 text-xs text-[#F7F2EC]/75">
                <li className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-[#D8B98A] shrink-0 mt-0.5" />
                  <span>Terça a Sábado: 09:00 às 19:00</span>
                </li>
                <li className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#D8B98A] shrink-0 mt-0.5" />
                  <span>Atendimento presencial com hora marcada &amp; retirada na loja</span>
                </li>
                {waSettings?.numeroOficialSalao && (
                  <li className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#D8B98A] shrink-0" />
                    <span>+{waSettings.numeroOficialSalao}</span>
                  </li>
                )}
              </ul>
            </div>

            {/* Newsletter VIP */}
            <div className="lg:col-span-3 space-y-3">
              <h4 className="font-editorial text-xl font-bold text-[#D8B98A]">Clube VIP</h4>
              <p className="text-xs text-[#F7F2EC]/75 leading-relaxed">
                Receba convites para semanas promocionais, lançamentos de cosméticos e dicas de
                cuidados capilares.
              </p>
              {newsletterSubscribed ? (
                <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-xs text-emerald-200 flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>Inscrição confirmada no Clube VIP!</span>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newsletterEmail.trim()) {
                      setNewsletterSubscribed(true);
                      setNewsletterEmail('');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Seu melhor e-mail"
                    className="flex-1 bg-white/10 border border-white/20 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-white/45 outline-none focus:border-[#D8B98A]"
                  />
                  <button
                    type="submit"
                    aria-label="Inscrever"
                    className="px-4 py-2.5 rounded-xl bg-gradient-gold text-[#18101E] font-bold text-xs"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#F7F2EC]/55">
            <p>
              © {new Date().getFullYear()}{' '}
              {waSettings?.nomeEstabelecimento || 'Studio & Store Pro'}. Todos os direitos
              reservados.
            </p>
            <p>Sistema protegido conforme LGPD • Agendamento e Loja Integrados</p>
          </div>
        </div>
      </footer>

      {/* =====================================================================
          PAINEL LATERAL DO CARRINHO DE COMPRAS (DRAWER)
      ====================================================================== */}
      {cartDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setCartDrawerOpen(false)}
            className="fixed inset-0 bg-[#18101E]/65 backdrop-blur-xs"
          />

          <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between animate-fadeUp">
            {/* Topo do Drawer */}
            <div className="p-6 bg-gradient-maison text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#D8B98A]" />
                <div>
                  <h3 className="font-editorial text-2xl font-bold leading-none">Sua Sacola</h3>
                  <span className="text-[11px] text-[#F9E6EA]/80">
                    {totalCartItems} {totalCartItems === 1 ? 'produto selecionado' : 'produtos selecionados'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Lista de Itens */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
                  <div className="w-16 h-16 rounded-full bg-[#F9E6EA] text-[#B85D6F] flex items-center justify-center">
                    <ShoppingBag className="w-7 h-7" />
                  </div>
                  <p className="font-editorial text-2xl font-bold text-[#2A1438]">
                    Sua sacola está vazia
                  </p>
                  <p className="text-xs text-[#2A1438]/65 max-w-xs">
                    Explore nossa linha de cosméticos profissionais e adicione seus favoritos.
                  </p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.productId}
                    className="p-4 rounded-2xl bg-[#F7F2EC] border border-[#D8B98A]/35 flex items-center justify-between gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-[#2A1438] truncate">{item.nome}</p>
                      <p className="text-xs text-[#B85D6F] font-semibold mt-0.5">
                        R$ {item.precoUnitario.toFixed(2)} un.
                      </p>

                      <div className="inline-flex items-center gap-2 mt-2 bg-white rounded-lg border border-[#D8B98A]/40 px-2 py-1">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, -1)}
                          className="p-0.5 text-[#2A1438] hover:text-[#B85D6F]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold px-1.5">{item.quantidade}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, 1)}
                          className="p-0.5 text-[#2A1438] hover:text-[#B85D6F]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="text-right space-y-2">
                      <p className="font-extrabold text-sm text-[#2A1438]">
                        R$ {(item.precoUnitario * item.quantidade).toFixed(2)}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg inline-flex"
                        title="Remover item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}

              {orderFeedback && (
                <div
                  className={`p-3.5 rounded-xl text-xs font-medium ${
                    orderFeedback.type === 'ok'
                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                      : 'bg-red-50 text-red-900 border border-red-200'
                  }`}
                >
                  {orderFeedback.msg}
                </div>
              )}
            </div>

            {/* Rodapé do Carrinho: Cupom + Checkout */}
            {cart.length > 0 && (
              <div className="p-6 border-t border-[#D8B98A]/35 bg-[#F7F2EC]/70 space-y-4">
                {/* Campo de Cupom */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Código do cupom promocional"
                    className="flex-1 bg-white border border-[#D8B98A]/50 rounded-xl px-3.5 py-2.5 text-xs uppercase outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    className="px-4 py-2.5 rounded-xl bg-[#2A1438] text-[#D8B98A] text-xs font-bold"
                  >
                    Aplicar
                  </button>
                </div>
                {couponMsg && (
                  <p className="text-[11px] font-medium text-[#B85D6F]">{couponMsg}</p>
                )}

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#2A1438]/70">
                    <span>Subtotal</span>
                    <span>R$ {cartSubtotal.toFixed(2)}</span>
                  </div>
                  {appliedPromotion && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Desconto ({appliedPromotion.codigoCupom})</span>
                      <span>- R$ {discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-extrabold text-[#2A1438] pt-2 border-t border-[#D8B98A]/30">
                    <span>Total do Pedido</span>
                    <span>R$ {cartTotal.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={submittingOrder}
                  className="w-full bg-gradient-maison hover:opacity-95 text-white py-4 rounded-2xl text-xs font-bold uppercase tracking-wider shadow-editorial border border-[#D8B98A]/40"
                >
                  {user
                    ? submittingOrder
                      ? 'Processando pedido...'
                      : 'Finalizar Compra Agora'
                    : 'Entrar para Finalizar Compra'}
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};
