// Configuración y cálculo de envíos. Puro, compartido entre admin, checkout (cliente) y el server.

export type ShipZone = { id: string; name: string; cost: number };

export type ShipConfig = {
  pickup: boolean; // ofrecer retiro en el local (gratis)
  zones: ShipZone[]; // envío propio por zona (nombre + costo)
  freeOver: number; // envío gratis a partir de este monto (0 = desactivado)
  me: {
    enabled: boolean; // Mercado Envíos (solo cuando pagan con Mercado Pago)
    originZip: string; // CP de origen del comercio
    alto: number; // cm
    ancho: number; // cm
    largo: number; // cm
    peso: number; // gramos
  };
};

export const DEFAULT_SHIPPING: ShipConfig = {
  pickup: true,
  zones: [
    { id: 'caba', name: 'CABA', cost: 2500 },
    { id: 'gba', name: 'Gran Buenos Aires', cost: 4000 },
    { id: 'interior', name: 'Interior del país', cost: 6000 },
  ],
  freeOver: 0,
  me: { enabled: false, originZip: '', alto: 10, ancho: 20, largo: 30, peso: 500 },
};

export type ShipResult = { cost: number; label: string; me: boolean };

// selection: 'retiro' | 'me' | <id de zona>. subtotal se usa para el envío gratis.
export function computeShipping(cfg: ShipConfig, selection: string, subtotal: number): ShipResult {
  if (selection === 'retiro') return { cost: 0, label: 'Retiro en el local', me: false };
  if (selection === 'me' && cfg.me.enabled) return { cost: 0, label: 'Mercado Envíos', me: true };
  const z = cfg.zones.find((x) => x.id === selection);
  if (z) {
    const free = cfg.freeOver > 0 && subtotal >= cfg.freeOver;
    return { cost: free ? 0 : Math.max(0, Math.round(z.cost)), label: free ? `${z.name} (gratis)` : z.name, me: false };
  }
  return { cost: 0, label: 'Retiro en el local', me: false }; // fallback seguro
}

// Dimensiones en el formato que pide Mercado Envíos me2: "largoxanchoxalto,peso(gr)".
export function me2Dimensions(cfg: ShipConfig): string {
  const m = cfg.me;
  const n = (x: number, def: number) => (Number.isFinite(x) && x > 0 ? Math.round(x) : def);
  return `${n(m.largo, 30)}x${n(m.ancho, 20)}x${n(m.alto, 10)},${n(m.peso, 500)}`;
}
