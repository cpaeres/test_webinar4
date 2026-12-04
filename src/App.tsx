import { useEffect, useState } from 'react';
import { generateItinerary, type CityName, type Itinerary, type TripInput } from './lib/trips';
import { getCurrentUser, isSupabaseConfigured, listItineraries, listObservabilityEvents, saveItinerary, signInWithOtp, signOut, supabase } from './lib/supabase';

type View = 'inicio' | 'plan' | 'admin' | 'observabilidad';
type SavedTrip = { id: string; createdAt: string; input: TripInput; plan: Itinerary };

const cities: { name: CityName; icon: string; descriptor: string; color: string }[] = [
  { name: 'Barranquilla', icon: '🎭', descriptor: 'Ritmo, río y Carnaval', color: 'sun' },
  { name: 'Bogotá', icon: '🏛️', descriptor: 'Arte, altura y sabores', color: 'blue' },
  { name: 'Medellín', icon: '🌼', descriptor: 'Montañas e innovación', color: 'green' },
  { name: 'Cali', icon: '🎶', descriptor: 'Salsa y cultura viva', color: 'pink' },
  { name: 'Cartagena', icon: '🌴', descriptor: 'Historia junto al mar', color: 'orange' },
];
const interests = ['Gastronomía', 'Cultura', 'Naturaleza', 'Aventura', 'Vida nocturna', 'Historia', 'Familia', 'Descanso'];
const pesos = (value: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(value);
const storageKey = 'rumbocolombia-trips-v1';

function loadTrips(): SavedTrip[] {
  try { return JSON.parse(localStorage.getItem(storageKey) || '[]') as SavedTrip[]; } catch { return []; }
}

export default function App() {
  const [view, setView] = useState<View>('inicio');
  const [form, setForm] = useState<TripInput>({ origin: '', destination: 'Cartagena', travelers: 2, budgetCop: 1500000, days: 3, interests: ['Cultura', 'Gastronomía'] });
  const [trips, setTrips] = useState<SavedTrip[]>(loadTrips);
  const [current, setCurrent] = useState<SavedTrip | null>(null);
  const [error, setError] = useState('');
  const [errorCount, setErrorCount] = useState(0);
  useEffect(() => {
    const onError = () => setErrorCount(count => count + 1);
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onError);
    return () => { window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onError); };
  }, []);

  const update = <K extends keyof TripInput>(key: K, value: TripInput[K]) => setForm(prev => ({ ...prev, [key]: value }));
  const toggleInterest = (interest: string) => setForm(prev => ({ ...prev, interests: prev.interests.includes(interest) ? prev.interests.filter(item => item !== interest) : [...prev.interests, interest] }));
  const planTrip = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.origin.trim()) { setError('Cuéntanos desde dónde viajas.'); return; }
    if (form.budgetCop < 100000 || form.days < 1 || form.travelers < 1) { setError('Revisa el presupuesto, los días y el número de viajeros.'); return; }
    setError('');
    try {
      const plan = generateItinerary(form);
      const trip = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), input: { ...form }, plan };
      const next = [trip, ...trips];
      localStorage.setItem(storageKey, JSON.stringify(next));
      setTrips(next); setCurrent(trip); setView('plan');
      if (isSupabaseConfigured) void getCurrentUser().then(user => user ? saveItinerary(form, plan) : undefined).catch(() => {
        setError('La ruta quedó guardada en este navegador, pero no se pudo sincronizar con Supabase.');
      });
    } catch { setError('No pudimos crear la ruta. Revisa los datos e inténtalo de nuevo.'); setErrorCount(count => count + 1); }
  };

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => setView('inicio')} aria-label="Ir al inicio"><span className="brand-mark">✳</span><span>rumbo<span className="brand-accent">colombia</span></span></button>
      <nav aria-label="Navegación principal">
        <button className={view === 'inicio' ? 'active' : ''} onClick={() => setView('inicio')}>Explorar</button>
        <button className={view === 'plan' ? 'active' : ''} onClick={() => setView('plan')}>Mi ruta</button>
        <button className={view === 'admin' ? 'active' : ''} onClick={() => setView('admin')}>Administración</button>
        <button className={view === 'observabilidad' ? 'active' : ''} onClick={() => setView('observabilidad')}>Observabilidad</button>
      </nav>
      <span className="top-tag">Hecho para descubrir 🇨🇴</span>
    </header>

    {view === 'inicio' && <main>
      <section className="hero"><div className="hero-copy"><span className="eyebrow">TU PRÓXIMA HISTORIA EMPIEZA AQUÍ</span><h1>Colombia, <em>a tu manera.</em></h1><p>Cuéntanos cómo sueñas viajar. Diseñamos una ruta hecha para ti, con el ritmo, los lugares y el presupuesto que prefieres.</p><a className="hero-link" href="#planificador">Diseñar mi viaje <span>↗</span></a><div className="hero-foot"><span>✦ Rutas personalizadas</span><span>✦ 5 ciudades increíbles</span></div></div><div className="hero-art" aria-hidden="true"><div className="sun-orb"/><div className="art-hill hill-back"/><div className="art-hill hill-front"/><div className="art-card"><span>📍 CARTAGENA, COLOMBIA</span><strong>Encuentra tu próximo lugar favorito.</strong></div></div></section>
      <section className="section destinations"><div className="section-head"><div><span className="eyebrow">DESTINOS PARA SENTIR</span><h2>Una ciudad para cada viajero</h2></div><p>De la brisa del Caribe a las montañas andinas. Elige dónde empieza tu historia.</p></div><div className="city-grid">{cities.map(city => <button className={`city-card ${city.color} ${form.destination === city.name ? 'selected' : ''}`} key={city.name} onClick={() => { update('destination', city.name); document.getElementById('planificador')?.scrollIntoView({ behavior: 'smooth' }); }}><span className="city-icon">{city.icon}</span><span className="city-info"><strong>{city.name}</strong><small>{city.descriptor}</small></span><span className="city-arrow">↗</span></button>)}</div></section>
      <section className="planner-section" id="planificador"><div className="planner-intro"><span className="eyebrow">TU VIAJE, TU RITMO</span><h2>Hagamos una ruta que se sienta tuya.</h2><p>Responde unas preguntas y te damos un itinerario inicial. Siempre podrás ajustarlo antes de viajar.</p><div className="planner-note"><span>✳</span><p><strong>Una guía, no una reserva.</strong><br/>Los costos son estimados y pueden cambiar según temporada y disponibilidad.</p></div></div><form className="planner-form" onSubmit={planTrip}><div className="form-heading"><span className="step-badge">01 / 04</span><h3>Cuéntanos sobre tu viaje</h3><p>Empecemos con lo esencial.</p></div><div className="form-grid"><label>¿Desde dónde sales?<input value={form.origin} onChange={event => update('origin', event.target.value)} placeholder="Ej. Bogotá, Colombia" required /></label><label>¿A dónde quieres ir?<select value={form.destination} onChange={event => update('destination', event.target.value as CityName)}>{cities.map(city => <option key={city.name}>{city.name}</option>)}</select></label><label>¿Cuántas personas viajan?<input type="number" min="1" max="20" value={form.travelers} onChange={event => update('travelers', Number(event.target.value))} required /></label><label>¿Cuántos días tienes?<input type="number" min="1" max="14" value={form.days} onChange={event => update('days', Number(event.target.value))} required /></label><label className="wide">Presupuesto total en pesos colombianos<input type="number" min="100000" step="50000" value={form.budgetCop} onChange={event => update('budgetCop', Number(event.target.value))} required /><small>Para todo el grupo · {pesos(form.budgetCop || 0)}</small></label></div><fieldset><legend>¿Qué te gusta hacer?</legend><div className="interest-grid">{interests.map(interest => <button type="button" className={form.interests.includes(interest) ? 'interest chosen' : 'interest'} key={interest} onClick={() => toggleInterest(interest)} aria-pressed={form.interests.includes(interest)}>{form.interests.includes(interest) ? '✓ ' : '+ '}{interest}</button>)}</div></fieldset>{error && <p className="form-error" role="alert">{error}</p>}<button className="submit-button" type="submit">Crear mi ruta personalizada <span>↗</span></button><p className="form-disclaimer">Tu ruta se guarda solo en este navegador.</p></form></section>
    </main>}

    {view === 'plan' && <main className="page-main"><div className="page-head"><span className="eyebrow">HECHO PARA TI</span><h1>Mi ruta</h1><p>Una primera guía para que descubras Colombia a tu manera.</p></div>{current ? <><div className="plan-summary"><div><span className="eyebrow">{current.input.destination.toUpperCase()} · {current.input.days} DÍAS</span><h2>{current.plan.title}</h2><p>{current.plan.summary}</p></div><div className="estimate"><small>Presupuesto estimado</small><strong>{pesos(current.plan.estimatedTotalCop)}</strong><span>Para {current.input.travelers} {current.input.travelers === 1 ? 'persona' : 'personas'}</span></div></div><div className="days-grid">{current.plan.dailyPlans.map(day => <article className="day-card" key={day.day}><span className="day-number">DÍA {String(day.day).padStart(2, '0')}</span><h3>{day.title}</h3><div className="activity-list">{day.activities.map((activity, index) => <div className="activity" key={`${activity.time}-${index}`}><time>{activity.time}</time><div><strong>{activity.name}</strong><p>{activity.description}</p><small>Estimado: {pesos(activity.estimatedCostCop)}</small></div></div>)}</div></article>)}</div><section className="tips"><h3>Antes de salir ✳</h3><ul>{current.plan.tips.map((tip, index) => <li key={index}>{tip}</li>)}</ul></section></> : <div className="empty-state"><span>🧭</span><h2>Tu aventura empieza con una pregunta.</h2><p>Responde el formulario y aquí aparecerá tu ruta personalizada.</p><button className="submit-button" onClick={() => { setView('inicio'); setTimeout(() => document.getElementById('planificador')?.scrollIntoView({ behavior: 'smooth' }), 0); }}>Diseñar mi viaje ↗</button></div>}</main>}

    {(view === 'admin' || view === 'observabilidad') && <OperationsPanel mode={view} localTrips={trips} localErrors={errorCount} />}
    <footer><span className="brand"><span className="brand-mark">✳</span><span>rumbo<span className="brand-accent">colombia</span></span></span><span>Viaja con curiosidad. Viaja con rumbo.</span><small>© {new Date().getFullYear()} Rumbo Colombia</small></footer>
  </div>;
}

function OperationsPanel({ mode, localTrips, localErrors }: { mode: 'admin' | 'observabilidad'; localTrips: SavedTrip[]; localErrors: number }) {
  const [email, setEmail] = useState('');
  const [notice, setNotice] = useState('');
  const [role, setRole] = useState<'loading' | 'guest' | 'traveler' | 'admin'>('loading');
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [events, setEvents] = useState<Record<string, unknown>[]>([]);
  const [updatedAt, setUpdatedAt] = useState('');
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) { setRole('guest'); return; }
    let mounted = true;
    async function refresh() {
      try {
        const user = await getCurrentUser();
        if (!mounted) return;
        if (!user) { setRole('guest'); return; }
        const { data, error } = await supabase!.from('profiles').select('role').eq('id', user.id).single();
        if (error) throw error;
        if (!mounted) return;
        if (data?.role !== 'admin') { setRole('traveler'); return; }
        setRole('admin');
        const [itineraries, observations] = await Promise.all([listItineraries(), listObservabilityEvents()]);
        if (mounted) { setRows(itineraries || []); setEvents(observations || []); setUpdatedAt(new Date().toLocaleString('es-CO')); }
      } catch { if (mounted) { setNotice('No pudimos cargar los datos de Supabase. Revisa la conexión y los permisos.'); setRole('guest'); } }
    }
    void refresh();
    const { data: listener } = supabase.auth.onAuthStateChange(() => { setTimeout(() => void refresh(), 0); });
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, []);
  const login = async (event: React.FormEvent) => { event.preventDefault(); try { await signInWithOtp(email); setNotice('Revisa tu correo para iniciar sesión.'); } catch { setNotice('No se pudo enviar el enlace. Revisa el correo y la configuración de Supabase.'); } };
  if (isSupabaseConfigured && role !== 'admin') return <main className="page-main"><div className="page-head"><span className="eyebrow">ACCESO RESTRINGIDO</span><h1>{mode === 'admin' ? 'Administración' : 'Observabilidad'}</h1><p>Este panel requiere una cuenta con rol de administrador.</p></div><section className="panel auth-panel">{role === 'loading' ? <p>Comprobando acceso…</p> : role === 'traveler' ? <p>Tu cuenta no tiene permisos de administración.</p> : <form onSubmit={login}><label>Correo electrónico de administrador<input type="email" value={email} onChange={event => setEmail(event.target.value)} required placeholder="tu@correo.com" /></label><button className="submit-button" type="submit">Enviar enlace de acceso ↗</button></form>}{notice && <p role="status">{notice}</p>}</section></main>;
  const demo = !isSupabaseConfigured;
  const tripRows = demo ? localTrips.map(trip => ({ id: trip.id, destination: trip.input.destination, origin: trip.input.origin, travelers: trip.input.travelers, budget_cop: trip.input.budgetCop, created_at: trip.createdAt })) : rows;
  const count = (kind: string) => events.filter(event => event.kind === kind).length;
  return <main className="page-main"><div className="page-head"><span className="eyebrow">{demo ? 'DEMOSTRACIÓN LOCAL · SIN ACCESO PROTEGIDO' : `DATOS DE SUPABASE · ${updatedAt || 'CARGANDO'}`}</span><h1>{mode === 'admin' ? 'Administración' : 'Observabilidad'}</h1><p>{demo ? 'Supabase aún no está configurado. Estos datos pertenecen solo a este navegador; el panel no tiene control de acceso.' : 'Información disponible para administradores. Los datos dependen de los registros existentes.'}</p>{!demo && <button className="text-button" onClick={() => void signOut()}>Cerrar sesión</button>}</div>{mode === 'admin' ? <><div className="metric-grid"><div className="metric"><span>Rutas registradas</span><strong>{tripRows.length}</strong><small>{demo ? 'Fuente: este navegador' : 'Fuente: Supabase'}</small></div><div className="metric"><span>Destinos activos</span><strong>5</strong><small>Catálogo del proyecto</small></div><div className="metric"><span>Viajeros planeados</span><strong>{tripRows.reduce((sum, trip) => sum + Number(trip.travelers || 0), 0)}</strong><small>{demo ? 'Fuente: este navegador' : 'Fuente: Supabase'}</small></div></div><section className="panel"><h2>Solicitudes recientes</h2>{tripRows.length ? <div className="table-wrap"><table><thead><tr><th>Destino</th><th>Origen</th><th>Personas</th><th>Presupuesto</th><th>Fecha</th></tr></thead><tbody>{tripRows.map(trip => <tr key={String(trip.id)}><td>{String(trip.destination)}</td><td>{String(trip.origin)}</td><td>{String(trip.travelers)}</td><td>{pesos(Number(trip.budget_cop))}</td><td>{new Date(String(trip.created_at)).toLocaleDateString('es-CO')}</td></tr>)}</tbody></table></div> : <p className="muted">Todavía no hay rutas registradas.</p>}</section></> : <><div className="metric-grid"><div className="metric"><span>Errores</span><strong>{demo ? localErrors : count('application_error')}</strong><small>{demo ? 'Esta sesión · navegador' : 'Eventos registrados · Supabase'}</small></div><div className="metric"><span>Consumo de IA</span><strong>{demo ? 'Sin medición' : events.filter(event => event.kind === 'ai_usage').reduce((sum, event) => sum + Number(event.ai_tokens || 0), 0)}</strong><small>{demo ? 'No hay proveedor conectado' : 'Tokens registrados · Supabase'}</small></div><div className="metric"><span>Vulnerabilidades</span><strong>{demo ? 'Sin medición' : count('vulnerability')}</strong><small>{demo ? 'No hay escáner conectado' : 'Eventos registrados; no equivale a un análisis completo'}</small></div></div><section className="panel status-panel"><h2>Fuentes y estado</h2><div><span>Planificador de rutas</span><strong className="status-ok">Reglas locales</strong></div><div><span>Base de datos y autenticación</span><strong className={demo ? 'status-pending' : 'status-ok'}>{demo ? 'Sin configurar' : 'Supabase conectado'}</strong></div><div><span>Escáner de seguridad</span><strong className="status-pending">Sin integrar</strong></div><div><span>Proveedor de IA</span><strong className="status-pending">Sin integrar</strong></div></section></>}</main>;
}
