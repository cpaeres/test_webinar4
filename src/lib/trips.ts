export const CITIES = ['Barranquilla', 'Bogotá', 'Medellín', 'Cali', 'Cartagena'] as const;
export type CityName = (typeof CITIES)[number];

export type TripInput = {
  origin: string;
  destination: CityName;
  travelers: number;
  budgetCop: number;
  days: number;
  interests: string[];
};

export type Activity = {
  time: string;
  name: string;
  description: string;
  estimatedCostCop: number;
};

export type Itinerary = {
  title: string;
  summary: string;
  estimatedTotalCop: number;
  dailyPlans: { day: number; title: string; activities: Activity[] }[];
  tips: string[];
};

type Place = { name: string; description: string; cost: number; interests: string[] };

const PLACES: Record<CityName, Place[]> = {
  Barranquilla: [
    { name: 'Gran Malecón', description: 'Paseo junto al río Magdalena y vista del atardecer.', cost: 0, interests: ['naturaleza', 'cultura'] },
    { name: 'Museo del Carnaval', description: 'Conoce la historia y los personajes de la fiesta.', cost: 30000, interests: ['cultura', 'historia'] },
    { name: 'Barrio El Prado', description: 'Recorrido por arquitectura y cafés tradicionales.', cost: 25000, interests: ['gastronomía', 'historia'] },
    { name: 'Ciénaga de Mallorquín', description: 'Sendero ecológico y observación de aves.', cost: 40000, interests: ['naturaleza', 'aventura'] },
  ],
  Bogotá: [
    { name: 'La Candelaria', description: 'Calles históricas, arte urbano y plazas.', cost: 20000, interests: ['cultura', 'historia'] },
    { name: 'Museo del Oro', description: 'Colecciones prehispánicas en el centro.', cost: 30000, interests: ['cultura', 'historia'] },
    { name: 'Monserrate', description: 'Panorama de la ciudad desde los cerros.', cost: 35000, interests: ['naturaleza', 'aventura'] },
    { name: 'Mercado de Paloquemao', description: 'Frutas locales y sabores de la región.', cost: 40000, interests: ['gastronomía', 'cultura'] },
  ],
  Medellín: [
    { name: 'Comuna 13', description: 'Arte urbano e historia local con guía comunitario.', cost: 60000, interests: ['cultura', 'historia'] },
    { name: 'Jardín Botánico', description: 'Paseo entre jardines y especies nativas.', cost: 0, interests: ['naturaleza'] },
    { name: 'Pueblito Paisa', description: 'Mirador y arquitectura tradicional antioqueña.', cost: 20000, interests: ['historia', 'gastronomía'] },
    { name: 'Parque Arví', description: 'Senderos y naturaleza en Santa Elena.', cost: 60000, interests: ['naturaleza', 'aventura'] },
  ],
  Cali: [
    { name: 'Barrio San Antonio', description: 'Calles coloniales y cafés caleños.', cost: 30000, interests: ['gastronomía', 'historia'] },
    { name: 'Bulevar del Río', description: 'Paseo urbano junto al río Cali.', cost: 0, interests: ['cultura', 'naturaleza'] },
    { name: 'Clase de salsa', description: 'Aprende pasos básicos con instructores locales.', cost: 70000, interests: ['cultura', 'aventura'] },
    { name: 'Cristo Rey', description: 'Mirador de la ciudad y paisaje de montaña.', cost: 25000, interests: ['naturaleza', 'historia'] },
  ],
  Cartagena: [
    { name: 'Ciudad Amurallada', description: 'Plazas y calles del centro histórico.', cost: 20000, interests: ['cultura', 'historia'] },
    { name: 'Castillo de San Felipe', description: 'Fortaleza colonial y vistas de la bahía.', cost: 35000, interests: ['historia'] },
    { name: 'Getsemaní', description: 'Murales, música y cocina local.', cost: 40000, interests: ['cultura', 'gastronomía'] },
    { name: 'Playa de Bocagrande', description: 'Tarde de playa dentro de la ciudad.', cost: 20000, interests: ['naturaleza', 'aventura'] },
  ],
};

export const CITY_GUIDES = CITIES.map((name) => ({ name, highlights: PLACES[name].map((place) => place.name) }));

/** Estimate of local activities only; travel to destination, lodging and meals are excluded. */
export function generateItinerary(input: TripInput): Itinerary {
  if (!CITIES.includes(input.destination)) throw new Error('Destino no disponible');
  if (!Number.isInteger(input.travelers) || input.travelers < 1 || input.travelers > 30) throw new Error('Número de viajeros inválido');
  if (!Number.isInteger(input.days) || input.days < 1 || input.days > 14) throw new Error('Duración inválida');
  if (!Number.isFinite(input.budgetCop) || input.budgetCop < 0) throw new Error('Presupuesto inválido');

  const wanted = new Set(input.interests.map((interest) => interest.trim().toLocaleLowerCase('es-CO')));
  const places = [...PLACES[input.destination]].sort((a, b) => {
    const score = (place: Place) => place.interests.filter((interest) => wanted.has(interest)).length;
    return score(b) - score(a) || a.cost - b.cost;
  });
  const dailyPlans = Array.from({ length: input.days }, (_, index) => {
    const first = places[(index * 2) % places.length];
    const second = places[(index * 2 + 1) % places.length];
    const activities: Activity[] = [first, second].map((place, slot) => ({
      time: slot === 0 ? '09:00' : '15:00',
      name: place.name,
      description: place.description,
      estimatedCostCop: place.cost * input.travelers,
    }));
    return { day: index + 1, title: `Día ${index + 1} en ${input.destination}`, activities };
  });
  const estimatedTotalCop = dailyPlans.reduce((total, day) => total + day.activities.reduce((sum, activity) => sum + activity.estimatedCostCop, 0), 0);
  const tips = [
    'Los valores son estimaciones de actividades para todo el grupo; confirma precios y disponibilidad antes de reservar.',
    'Transporte desde el origen, alojamiento, comidas y traslados locales no están incluidos.',
  ];
  if (estimatedTotalCop > input.budgetCop) tips.unshift('Las actividades estimadas superan tu presupuesto. Ajusta la duración o el número de viajeros.');
  return {
    title: `Tu ruta por ${input.destination}`,
    summary: `${input.days} ${input.days === 1 ? 'día' : 'días'} para ${input.travelers} ${input.travelers === 1 ? 'persona' : 'personas'}, saliendo de ${input.origin.trim() || 'tu ciudad'}.`,
    estimatedTotalCop,
    dailyPlans,
    tips,
  };
}
