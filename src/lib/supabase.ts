import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Itinerary, TripInput } from './trips';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && anonKey);
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;

function requireClient(): SupabaseClient {
  if (!supabase) throw new Error('Supabase no está configurado. Agrega VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.');
  return supabase;
}

export async function signInWithOtp(email: string): Promise<void> {
  const { error } = await requireClient().auth.signInWithOtp({ email });
  if (error) throw error;
}

export async function getCurrentUser() {
  const { data, error } = await requireClient().auth.getUser();
  if (error) throw error;
  return data.user;
}

export async function signOut(): Promise<void> {
  const { error } = await requireClient().auth.signOut();
  if (error) throw error;
}

export async function saveItinerary(input: TripInput, plan: Itinerary): Promise<string> {
  const client = requireClient();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error('Inicia sesión para guardar tu ruta.');
  const { data, error } = await client.from('itineraries').insert({
    owner_id: user.id,
    origin: input.origin,
    destination: input.destination,
    travelers: input.travelers,
    days: input.days,
    budget_cop: input.budgetCop,
    interests: input.interests,
    plan,
  }).select('id').single();
  if (error) throw error;
  return data.id as string;
}

export async function listItineraries() {
  const { data, error } = await requireClient().from('itineraries').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function listObservabilityEvents() {
  const { data, error } = await requireClient().from('observability_events').select('*').order('created_at', { ascending: false }).limit(200);
  if (error) throw error;
  return data;
}

export async function logObservabilityEvent(event: {
  kind: 'application_error' | 'ai_usage' | 'vulnerability';
  severity: 'info' | 'warning' | 'critical';
  source: string;
  message: string;
  aiTokens?: number;
  aiCostCop?: number;
}): Promise<void> {
  const client = requireClient();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error('Inicia sesión para registrar eventos.');
  const { error } = await client.from('observability_events').insert({
    actor_id: user.id,
    kind: event.kind,
    severity: event.severity,
    source: event.source,
    message: event.message,
    ai_tokens: event.aiTokens ?? null,
    ai_cost_cop: event.aiCostCop ?? null,
  });
  if (error) throw error;
}
