import { supabaseAdmin } from '@/lib/supabase/server';
import { DEFAULT_SHIPPING, type ShipConfig, type ShipZone } from './calc';
import { slugify } from '@/lib/format';

export async function getShippingConfig(): Promise<ShipConfig> {
  const sb = supabaseAdmin();
  if (!sb) return DEFAULT_SHIPPING;
  const { data } = await sb.from('store_settings').select('value').eq('key', 'shipping').maybeSingle();
  if (!data?.value) return DEFAULT_SHIPPING;
  return normalize(data.value);
}

export async function saveShippingConfig(value: unknown): Promise<boolean> {
  const sb = supabaseAdmin();
  if (!sb) return false;
  const cfg = normalize(value);
  const { error } = await sb
    .from('store_settings')
    .upsert({ key: 'shipping', value: cfg as unknown as Record<string, unknown>, updated_at: new Date().toISOString() });
  return !error;
}

// Sanea la entrada (viene del admin o de la DB) a una ShipConfig válida.
function normalize(v: unknown): ShipConfig {
  const o = (v || {}) as Record<string, unknown>;
  const me = (o.me || {}) as Record<string, unknown>;
  const rawZones = Array.isArray(o.zones) ? (o.zones as Record<string, unknown>[]) : DEFAULT_SHIPPING.zones;

  const zones: ShipZone[] = [];
  const seen = new Set<string>();
  for (const z of rawZones.slice(0, 30)) {
    const name = String(z?.name || '').trim().slice(0, 60);
    if (!name) continue;
    let id = String(z?.id || slugify(name)) || slugify(name);
    if (!id || seen.has(id)) id = `${id || 'zona'}-${seen.size}`;
    seen.add(id);
    zones.push({ id, name, cost: Math.max(0, Math.round(Number(z?.cost) || 0)) });
  }

  const num = (x: unknown, def: number) => {
    const n = Number(x);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : def;
  };

  return {
    pickup: o.pickup !== false,
    zones: zones.length ? zones : DEFAULT_SHIPPING.zones,
    freeOver: Math.max(0, Math.round(Number(o.freeOver) || 0)),
    me: {
      enabled: me.enabled === true,
      originZip: String(me.originZip || '').trim().slice(0, 12),
      alto: num(me.alto, 10),
      ancho: num(me.ancho, 20),
      largo: num(me.largo, 30),
      peso: num(me.peso, 500),
    },
  };
}
