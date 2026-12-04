// Simbolos SVG de dispositivos (iconos de categoria). Se referencian con <use href="#ic-..."/>.
// Contenido estatico y de confianza -> dangerouslySetInnerHTML evita convertir cada atributo a JSX.
const SYMBOLS = `
<defs>
  <linearGradient id="g-dev" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8FB4FF"/><stop offset="1" stop-color="#3C6CFF"/></linearGradient>
</defs>
<symbol id="ic-phone" viewBox="0 0 64 64"><rect x="20" y="6" width="24" height="52" rx="6" fill="currentColor"/><rect x="23" y="12" width="18" height="36" rx="2" fill="#fff" opacity=".9"/><circle cx="32" cy="53" r="2" fill="#fff" opacity=".7"/><rect x="28" y="8.5" width="8" height="2" rx="1" fill="#fff" opacity=".6"/></symbol>
<symbol id="ic-earbuds" viewBox="0 0 64 64"><path d="M22 14c-5 0-9 5-9 12s4 11 8 11c3 0 4-3 4-7v-9c0-4-1-7-3-7Z" fill="currentColor"/><path d="M42 14c5 0 9 5 9 12s-4 11-8 11c-3 0-4-3-4-7v-9c0-4 1-7 3-7Z" fill="currentColor"/><rect x="20" y="36" width="5" height="14" rx="2.5" fill="currentColor"/><rect x="39" y="36" width="5" height="14" rx="2.5" fill="currentColor"/></symbol>
<symbol id="ic-watch" viewBox="0 0 64 64"><rect x="24" y="8" width="16" height="10" rx="3" fill="currentColor"/><rect x="24" y="46" width="16" height="10" rx="3" fill="currentColor"/><rect x="18" y="16" width="28" height="32" rx="8" fill="currentColor"/><rect x="22" y="20" width="20" height="24" rx="5" fill="#fff" opacity=".9"/></symbol>
<symbol id="ic-tablet" viewBox="0 0 64 64"><rect x="12" y="8" width="40" height="48" rx="5" fill="currentColor"/><rect x="16" y="13" width="32" height="34" rx="2" fill="#fff" opacity=".9"/><circle cx="32" cy="51.5" r="2" fill="#fff" opacity=".7"/></symbol>
<symbol id="ic-laptop" viewBox="0 0 64 64"><rect x="12" y="14" width="40" height="26" rx="3" fill="currentColor"/><rect x="15" y="17" width="34" height="20" rx="1" fill="#fff" opacity=".9"/><path d="M8 44h48l-4 6H12z" fill="currentColor"/></symbol>
<symbol id="ic-speaker" viewBox="0 0 64 64"><rect x="18" y="8" width="28" height="48" rx="8" fill="currentColor"/><circle cx="32" cy="24" r="6" fill="#fff" opacity=".85"/><circle cx="32" cy="42" r="8" fill="#fff" opacity=".7"/></symbol>
<symbol id="ic-charger" viewBox="0 0 64 64"><rect x="22" y="18" width="20" height="22" rx="5" fill="currentColor"/><path d="M27 18v-6M37 18v-6" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="M32 40v8c0 3 3 4 3 7" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/></symbol>
<symbol id="ic-cable" viewBox="0 0 64 64"><rect x="26" y="8" width="12" height="16" rx="3" fill="currentColor"/><path d="M32 24c0 10-14 8-14 18s14 8 14 16" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="26" y="52" width="12" height="6" rx="2" fill="currentColor"/></symbol>
<symbol id="ic-powerbank" viewBox="0 0 64 64"><rect x="16" y="14" width="32" height="36" rx="6" fill="currentColor"/><rect x="21" y="20" width="22" height="5" rx="2.5" fill="#fff" opacity=".85"/><path d="M33 30l-7 9h5l-1 6 7-9h-5z" fill="#fff" opacity=".9"/></symbol>
<symbol id="ic-case" viewBox="0 0 64 64"><rect x="18" y="8" width="28" height="48" rx="8" fill="currentColor"/><rect x="22" y="12" width="20" height="40" rx="5" fill="#fff" opacity=".35"/><circle cx="26" cy="20" r="3" fill="#fff" opacity=".7"/><circle cx="33" cy="20" r="3" fill="#fff" opacity=".7"/></symbol>
<symbol id="ic-headphones" viewBox="0 0 64 64"><path d="M14 36v-4a18 18 0 0 1 36 0v4" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="10" y="34" width="10" height="18" rx="5" fill="currentColor"/><rect x="44" y="34" width="10" height="18" rx="5" fill="currentColor"/></symbol>
`;

export default function DeviceSymbols() {
  return (
    <svg
      width="0"
      height="0"
      style={{ position: 'absolute' }}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: SYMBOLS }}
    />
  );
}
