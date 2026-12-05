'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { money } from '@/lib/format';
import { computeShipping, type ShipConfig } from '@/lib/shipping/calc';
import c from './checkout.module.css';
import Icon, { type CheckoutIconName } from './CheckoutIcon';

const BANK_ALIAS = process.env.NEXT_PUBLIC_BANK_ALIAS || '';
const BANK_CBU = process.env.NEXT_PUBLIC_BANK_CBU || '';
const BANK_NAME = process.env.NEXT_PUBLIC_BANK_NAME || '';
const BANK_ON = !!(BANK_ALIAS || BANK_CBU);
// Mercado Envíos oculto hasta que la cuenta de MP lo tenga. Prender con NEXT_PUBLIC_ME_ENABLED=1.
const ME_FEATURE = process.env.NEXT_PUBLIC_ME_ENABLED === '1';

type Done = { id: number; next: string; whatsappUrl: string; payment: string; total: number };
type Pay = 'mercadopago' | 'whatsapp' | 'transferencia';

function initialSel(cfg: ShipConfig): string {
  if (cfg.pickup) return 'retiro';
  if (cfg.zones[0]) return cfg.zones[0].id;
  return 'retiro';
}

function Option({ name, value, selected, onChange, icon, title, description, price, disabled = false }: {
  name: string; value: string; selected: boolean; onChange: () => void;
  icon: CheckoutIconName; title: string; description: string; price?: string; disabled?: boolean;
}) {
  return (
    <label className={`${c.option} ${selected ? c.selected : ''} ${disabled ? c.disabled : ''}`}>
      <span className={c.optionIcon}><Icon name={icon} /></span>
      <span className={c.optionCopy}><b>{title}</b><small>{description}</small></span>
      {price && <span className={`${c.optionPrice} ${price === 'Gratis' ? c.free : ''}`}>{price}</span>}
      <input type="radio" name={name} value={value} checked={selected} onChange={onChange} disabled={disabled} />
    </label>
  );
}

export default function CheckoutView({
  email = '',
  mpEnabled = false,
  cfg,
}: {
  email?: string;
  mpEnabled?: boolean;
  cfg: ShipConfig;
}) {
  const cart = useCart();
  const [name, setName] = useState('');
  const [mail, setMail] = useState(email);
  const [phone, setPhone] = useState('');
  const [shipSel, setShipSel] = useState<string>(() => initialSel(cfg));
  const [addr, setAddr] = useState({ street: '', city: '', province: '', zip: '', notes: '' });
  const [pay, setPay] = useState<Pay>(mpEnabled ? 'mercadopago' : 'whatsapp');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [contactError, setContactError] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);

  const meAvailable = ME_FEATURE && cfg.me.enabled && mpEnabled;
  const shipR = computeShipping(cfg, shipSel, cart.subtotal);
  const needsAddress = shipSel !== 'retiro' && shipSel !== 'me';
  const total = cart.total + shipR.cost;
  const freeApplies = cfg.freeOver > 0 && cart.subtotal >= cfg.freeOver;

  function pickShip(sel: string) {
    setShipSel(sel);
    if (sel === 'me') setPay('mercadopago'); // Mercado Envíos requiere pagar con MP
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || cart.lines.length === 0) return;
    if (!mail.trim() && !phone.trim()) {
      setContactError(true);
      phoneRef.current?.focus();
      return;
    }
    setContactError(false);
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          items: cart.lines.map((l) => ({ id: l.product.id, qty: l.qty })),
          couponCode: cart.coupon?.code || '',
          payment: pay,
          shipSel,
          customer: { name, email: mail, phone },
          shipping: needsAddress ? addr : {},
        }),
      });
      const j = await r.json();
      if (!r.ok) {
        setErr(j?.error || 'No se pudo crear el pedido');
        requestAnimationFrame(() => errorRef.current?.focus());
        return;
      }
      // Mercado Pago: NO vaciar el carrito acá (se vacía solo al confirmarse el pago en /pago/retorno).
      if (j.next === 'redirect' && j.url) {
        window.location.href = j.url;
        return;
      }
      cart.clear();
      setDone({ id: j.id, next: j.next, whatsappUrl: j.whatsappUrl || '', payment: j.payment, total: typeof j.total === 'number' && Number.isFinite(j.total) && j.total >= 0 ? j.total : total });
      if (j.next === 'whatsapp' && j.whatsappUrl) {
        setTimeout(() => {
          window.location.href = j.whatsappUrl;
        }, 900);
      }
    } catch {
      setErr('Error de conexión. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  const paymentName = pay === 'mercadopago' ? 'Mercado Pago' : pay === 'transferencia' ? 'Transferencia bancaria' : 'Coordinar por WhatsApp';
  const paymentNote = pay === 'mercadopago'
    ? 'Vas a continuar en Mercado Pago para completar el pago.'
    : pay === 'transferencia'
      ? 'Al confirmar, vas a ver los datos para hacer la transferencia.'
      : 'Registramos tu pedido y coordinás el pago con la tienda.';

  if (done) {
    return (
      <section className={c.stateCard} aria-labelledby="order-received">
        <span className={`${c.stateIcon} ${c.successIcon}`}><Icon name="check" /></span>
        <span className={c.eyebrow}>GRACIAS POR ELEGIR KINGCELL</span>
        <h1 id="order-received">¡Recibimos tu pedido!</h1>
        <p>Tu número de pedido es <b>#{done.id}</b>. Ya estás un paso más cerca de tu próxima tecnología.</p>
        <div className={c.receiptTotal}><span>Total del pedido</span><b>{money(done.total)}</b></div>
        {done.next === 'whatsapp' ? (
          <><p>Continuá en WhatsApp para confirmar el pago y la entrega con la tienda.</p><a href={done.whatsappUrl} className={c.primary}><Icon name="message" />Abrir WhatsApp</a></>
        ) : done.payment === 'transferencia' && BANK_ON ? (
          <><p>Transferí el total y envianos el comprobante para coordinar la entrega.</p><dl className={c.bankDetails}>
            {BANK_NAME && <div><dt>Titular</dt><dd>{BANK_NAME}</dd></div>}
            {BANK_ALIAS && <div><dt>Alias</dt><dd>{BANK_ALIAS}</dd></div>}
            {BANK_CBU && <div><dt>CBU</dt><dd>{BANK_CBU}</dd></div>}
          </dl></>
        ) : <p>Te vamos a contactar para coordinar el pago y la entrega.</p>}
        <Link href="/" className={c.textLink}>Volver a la tienda</Link>
      </section>
    );
  }

  if (cart.lines.length === 0) {
    return (
      <section className={c.stateCard} aria-labelledby="empty-checkout">
        <span className={c.stateIcon}><Icon name="bag" /></span>
        <span className={c.eyebrow}>TU PRÓXIMA TECNOLOGÍA TE ESPERA</span>
        <h1 id="empty-checkout">Tu compra empieza por acá.</h1>
        <p>Sumá tus favoritos al carrito y volvé para elegir cómo recibirlos y pagarlos.</p>
        <Link href="/" className={c.primary}>Explorar productos</Link>
        <span className={c.stateFoot}>Celulares, audio, accesorios y mucho más.</span>
      </section>
    );
  }

  return (
    <>
      <nav className={c.breadcrumb} aria-label="Ruta de compra"><Link href="/carrito">Carrito</Link><Icon name="chevron" /><span aria-current="page">Finalizar compra</span></nav>
      <div className={c.intro}>
        <div><span className={c.eyebrow}>YA CASI ES TUYO</span><h1>Finalizá tu compra.</h1><p>Completá tus datos. Nosotros nos encargamos del resto.</p></div>
        <nav className={c.sectionLinks} aria-label="Secciones del checkout">
          <a href="#checkout-contact"><Icon name="user" />Tus datos</a><span /><a href="#checkout-delivery"><Icon name="truck" />Entrega</a><span /><a href="#checkout-payment"><Icon name="card" />Pago</a>
        </nav>
      </div>

      <form className={c.layout} onSubmit={submit} aria-label="Finalizar compra" aria-busy={busy}>
        <fieldset className={c.formColumn} disabled={busy}>
          <legend className={c.srOnly}>Datos, entrega y pago</legend>
          <section className={c.panel} id="checkout-contact" aria-labelledby="contact-title">
            <div className={c.sectionHead}><span className={c.sectionIcon}><Icon name="user" /></span><div><h2 id="contact-title">Tus datos de contacto</h2><p>Para avisarte sobre tu pedido y coordinar la entrega.</p></div></div>
            <div className={c.fields}>
              <label className={c.field} htmlFor="checkout-name">Nombre y apellido<input id="checkout-name" name="name" autoComplete="name" placeholder="Como figura en tu DNI" value={name} onChange={e => setName(e.target.value)} required /></label>
              <div className={c.row}>
                <label className={c.field} htmlFor="checkout-email">Email<input id="checkout-email" name="email" type="email" autoComplete="email" placeholder="vos@ejemplo.com" value={mail} onChange={e => { setMail(e.target.value); setContactError(false); }} aria-describedby="contact-help" aria-invalid={contactError} /></label>
                <label className={c.field} htmlFor="checkout-phone">Teléfono<input id="checkout-phone" name="phone" type="tel" autoComplete="tel" placeholder="Código de área y número" value={phone} ref={phoneRef} onChange={e => { setPhone(e.target.value); setContactError(false); }} aria-describedby="contact-help" aria-invalid={contactError} /></label>
              </div>
              <p className={`${c.fieldHelp} ${contactError ? c.contactError : ''}`} id="contact-help" role={contactError ? 'alert' : undefined}><Icon name="info" />{contactError ? 'Dejanos un email o teléfono para continuar con tu compra.' : 'Completá al menos un email o teléfono para que podamos contactarte.'}</p>
            </div>
          </section>

          <section className={c.panel} id="checkout-delivery" aria-labelledby="delivery-title">
            <div className={c.sectionHead}><span className={c.sectionIcon}><Icon name="truck" /></span><div><h2 id="delivery-title">¿Cómo querés recibirlo?</h2><p>Elegí la opción que te resulte más cómoda.</p></div></div>
            <fieldset className={c.choices} aria-labelledby="delivery-title">
              {cfg.pickup && <Option name="ship" value="retiro" selected={shipSel === 'retiro'} onChange={() => pickShip('retiro')} icon="store" title="Retiro en el local" description="Coordinamos el horario con vos" price="Gratis" />}
              {cfg.zones.map(z => <Option key={z.id} name="ship" value={z.id} selected={shipSel === z.id} onChange={() => pickShip(z.id)} icon="truck" title={`Envío a ${z.name}`} description="Lo llevamos a la dirección que nos indiques" price={freeApplies || z.cost === 0 ? 'Gratis' : money(z.cost)} />)}
              {meAvailable && <Option name="ship" value="me" selected={shipSel === 'me'} onChange={() => pickShip('me')} icon="truck" title="Mercado Envíos" description="Elegís el correo y el costo al pagar con Mercado Pago" />}
            </fieldset>
            {cfg.freeOver > 0 && shipSel !== 'retiro' && shipSel !== 'me' && <p className={c.deliveryNote}><Icon name="tag" />{freeApplies ? 'Tu compra alcanza el mínimo para envío gratis.' : `Envío gratis en compras desde ${money(cfg.freeOver)}.`}</p>}
            {needsAddress && <div className={c.address}>
              <h3>Dirección de entrega</h3>
              <div className={c.fields}>
                <label className={c.field} htmlFor="checkout-street">Calle y número<input id="checkout-street" name="street" autoComplete="address-line1" placeholder="Ej.: Av. Corrientes 1234, piso 2, depto. B" value={addr.street} onChange={e => setAddr({ ...addr, street:e.target.value })} required /></label>
                <div className={c.row}><label className={c.field} htmlFor="checkout-city">Localidad<input id="checkout-city" name="city" autoComplete="address-level2" placeholder="Ej.: Buenos Aires" value={addr.city} onChange={e => setAddr({ ...addr, city:e.target.value })} required /></label><label className={c.field} htmlFor="checkout-province">Provincia <small>(opcional)</small><input id="checkout-province" name="province" autoComplete="address-level1" placeholder="Ej.: Buenos Aires" value={addr.province} onChange={e => setAddr({ ...addr, province:e.target.value })} /></label></div>
                <div className={c.addressRow}><label className={c.field} htmlFor="checkout-zip">Código postal <small>(opcional)</small><input id="checkout-zip" name="zip" autoComplete="postal-code" placeholder="Ej.: C1043" value={addr.zip} onChange={e => setAddr({ ...addr, zip:e.target.value })} /></label><label className={c.field} htmlFor="checkout-notes">Indicaciones <small>(opcional)</small><input id="checkout-notes" name="notes" placeholder="Entre calles, timbre o referencias" value={addr.notes} onChange={e => setAddr({ ...addr, notes:e.target.value })} /></label></div>
              </div>
            </div>}
            {shipSel === 'me' && <p className={c.deliveryNote}><Icon name="info" />La dirección y el costo del envío se completan en Mercado Pago.</p>}
          </section>

          <section className={c.panel} id="checkout-payment" aria-labelledby="payment-title">
            <div className={c.sectionHead}><span className={c.sectionIcon}><Icon name="card" /></span><div><h2 id="payment-title">Elegí cómo pagar</h2><p>El último detalle antes de confirmar tu pedido.</p></div></div>
            <fieldset className={c.choices} aria-labelledby="payment-title">
              {mpEnabled && <Option name="pay" value="mercadopago" selected={pay === 'mercadopago'} onChange={() => setPay('mercadopago')} icon="card" title="Mercado Pago" description="Tarjetas de crédito, débito o dinero en cuenta" />}
              <Option name="pay" value="whatsapp" selected={pay === 'whatsapp'} onChange={() => setPay('whatsapp')} icon="message" title="Coordinar por WhatsApp" description="Confirmás el pago directamente con la tienda" disabled={shipSel === 'me'} />
              {BANK_ON && <Option name="pay" value="transferencia" selected={pay === 'transferencia'} onChange={() => setPay('transferencia')} icon="bank" title="Transferencia bancaria" description="Vas a ver los datos al confirmar el pedido" disabled={shipSel === 'me'} />}
            </fieldset>
            <p className={c.paymentHelp}><Icon name="info" />{shipSel === 'me' ? 'Mercado Envíos requiere pagar con Mercado Pago.' : pay === 'mercadopago' ? 'Los datos de tu tarjeta se ingresan directamente en Mercado Pago.' : paymentNote}</p>
          </section>
        </fieldset>

        <aside className={c.summaryColumn} aria-labelledby="summary-title">
          <div className={c.summary}>
            <div className={c.summaryHead}><div><span className={c.eyebrow}>TU PRÓXIMA TECNOLOGÍA</span><h2 id="summary-title">Resumen de tu compra</h2></div><span className={c.itemCount}>{cart.count}</span></div>
            <div className={c.products} role="region" aria-label="Productos de tu pedido" tabIndex={cart.lines.length > 3 ? 0 : undefined}>{cart.lines.map(l => <div key={l.product.id} className={c.product}>
              <div className={c.productImage}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <div className={c.photoCrop}><img src={l.product.image} alt="" className={l.product.image.includes('iphone-15-pro-natural') ? c.iphoneImage : undefined} /></div>
                <span>{l.qty}</span>
              </div>
              <div className={c.productCopy}><span>{l.product.brand}</span><b>{l.product.name}</b><small>{l.qty} {l.qty === 1 ? 'unidad' : 'unidades'}</small></div>
              <strong>{money(l.product.price * l.qty)}</strong>
            </div>)}</div>
            <Link href="/carrito" className={c.editCart}>Editar carrito</Link>
            {cart.discount > 0 && cart.coupon && <div className={c.coupon}><Icon name="tag" /><span>Cupón <b>{cart.coupon.code}</b> aplicado</span></div>}
            <dl className={c.totals}>
              <div><dt>Subtotal</dt><dd>{money(cart.subtotal)}</dd></div>
              {cart.discount > 0 && <div className={c.discount}><dt>Descuento</dt><dd>− {money(cart.discount)}</dd></div>}
              <div><dt>{shipSel === 'retiro' ? 'Retiro en el local' : 'Envío'}</dt><dd className={shipR.cost === 0 && !shipR.me ? c.free : undefined}>{shipR.me ? 'A calcular al pagar' : shipR.cost === 0 ? 'Gratis' : money(shipR.cost)}</dd></div>
              <div className={c.total}><dt>{shipR.me ? 'Total sin envío' : 'Total'}<small>En pesos argentinos</small></dt><dd>{money(total)}</dd></div>
            </dl>
            <div className={c.chosenPayment}><Icon name={pay === 'mercadopago' ? 'card' : pay === 'transferencia' ? 'bank' : 'message'} /><span>{paymentName}</span></div>
            {err && <p className={c.error} role="alert" tabIndex={-1} ref={errorRef}>{err}</p>}
            <button type="submit" className={c.primary} disabled={busy}>{busy ? <><span className={c.spinner} />Procesando tu pedido…</> : pay === 'mercadopago' ? 'Continuar a Mercado Pago' : 'Confirmar mi pedido'}</button>
            <p className={c.nextNote}>{paymentNote}</p>
          </div>
          <div className={c.reassurance}><Icon name="message" /><div><b>Te acompañamos en tu compra</b><p>Podés coordinar los detalles del pedido con Kingcell.</p></div></div>
          <p className={c.legal}>Consultá nuestros <Link href="/terminos">términos y condiciones</Link> y la <Link href="/privacidad">política de privacidad</Link>.</p>
        </aside>
      </form>
    </>
  );
}
