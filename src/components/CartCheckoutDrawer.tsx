import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Minus,
  PackageCheck,
  Plus,
  ShoppingCart,
  Smartphone,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  EXPRESS_SHIPPING_FEE,
  formatINR,
  FREE_SHIPPING_THRESHOLD,
  PRODUCTS,
  STANDARD_SHIPPING_FEE,
  WHITE_GLOVE_SHIPPING_FEE,
} from '../data/catalog';
import {
  CartItem,
  DeliveryLocation,
  DeliveryMethod,
  OrderCustomer,
  OrderRecord,
  PaymentMethod,
} from '../types/store';
import { ProductVisual } from './ProductVisual';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  initialStep?: 'bag' | 'checkout';
  onClose: () => void;
  location: DeliveryLocation;
  cartItems: CartItem[];
  savedForLaterItems: CartItem[];
  onUpdateQuantity: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onSaveForLater: (productId: string, variantId: string) => void;
  onMoveToCart: (productId: string, variantId: string) => void;
  onRemoveSavedForLater: (productId: string, variantId: string) => void;
  onClearCart: () => void;
  onOrderCreated: (order: OrderRecord) => void;
}

type DrawerStep = 'bag' | 'checkout' | 'confirmed';

export function CartCheckoutDrawer({
  isOpen,
  initialStep = 'bag',
  onClose,
  location,
  cartItems,
  savedForLaterItems,
  onUpdateQuantity,
  onRemoveItem,
  onSaveForLater,
  onMoveToCart,
  onRemoveSavedForLater,
  onClearCart,
  onOrderCreated,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<DrawerStep>(initialStep);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoMessage, setPromoMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');

  const [customer, setCustomer] = useState<OrderCustomer>({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: location.city,
    postalCode: location.pincode,
  });
  const [cardDetails, setCardDetails] = useState({ number: '', expiry: '', cvc: '' });
  const [upiId, setUpiId] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep(initialStep);
      setCustomer((prev) => ({
        ...prev,
        city: prev.city || location.city,
        postalCode: prev.postalCode || location.pincode,
      }));
    }
  }, [isOpen, initialStep, location.city, location.pincode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resolveList = (list: CartItem[]) =>
    list
      .map((item) => {
        const product = PRODUCTS.find((p) => p.id === item.productId);
        if (!product) return null;
        const variant = product.variants.find((v) => v.id === item.variantId) ?? product.variants[0];
        return { ...item, product, variant };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const resolvedItems = resolveList(cartItems);
  const resolvedSavedForLater = resolveList(savedForLaterItems);

  const subtotal = resolvedItems.reduce(
    (sum, entry) => sum + entry.product.price * entry.quantity,
    0
  );
  const mrpTotal = resolvedItems.reduce(
    (sum, entry) => sum + entry.product.mrp * entry.quantity,
    0
  );
  const catalogSavings = Math.max(0, mrpTotal - subtotal);

  const discountRate = appliedPromo === 'STUDIO10' || appliedPromo === 'MEGA10' ? 0.1 : 0;
  const discount = Math.round(subtotal * discountRate);
  const afterDiscount = Math.max(0, subtotal - discount);

  const standardFee =
    afterDiscount >= FREE_SHIPPING_THRESHOLD || afterDiscount === 0 ? 0 : STANDARD_SHIPPING_FEE;
  const shippingFee =
    afterDiscount === 0
      ? 0
      : deliveryMethod === 'white-glove'
      ? WHITE_GLOVE_SHIPPING_FEE
      : deliveryMethod === 'express'
      ? EXPRESS_SHIPPING_FEE
      : standardFee;

  const total = afterDiscount + shippingFee;
  const amountRemainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - afterDiscount);
  const freeShippingProgress = Math.min(100, (afterDiscount / FREE_SHIPPING_THRESHOLD) * 100);

  const handleApplyPromo = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = promoInput.trim().toUpperCase();
    if (!cleaned) return;
    if (cleaned === 'STUDIO10' || cleaned === 'MEGA10') {
      setAppliedPromo(cleaned);
      setPromoMessage({ type: 'ok', text: `${cleaned} applied — extra 10% instant discount.` });
    } else {
      setPromoMessage({ type: 'err', text: 'Try MEGA10 or STUDIO10 for an extra 10% off.' });
    }
  };

  const validateCheckout = (): boolean => {
    const errors: Record<string, string> = {};
    if (!customer.fullName.trim()) errors.fullName = 'Full name is required.';
    if (!customer.email.includes('@')) errors.email = 'Enter a valid email address.';
    if (customer.phone.trim().length < 7) errors.phone = 'Enter a valid phone number.';
    if (!customer.address.trim()) errors.address = 'Street address is required.';
    if (!customer.city.trim()) errors.city = 'City is required.';
    if (customer.postalCode.trim().length < 3) errors.postalCode = 'PIN code is required.';

    if (paymentMethod === 'card') {
      const digits = cardDetails.number.replace(/\s+/g, '');
      if (digits.length < 12) errors.cardNumber = 'Enter a valid card number.';
      if (!/^\d{2}\s*\/\s*\d{2}$/.test(cardDetails.expiry.trim())) {
        errors.cardExpiry = 'Use MM/YY format.';
      }
      if (cardDetails.cvc.trim().length < 3) errors.cardCvc = 'Enter 3–4 digit CVC.';
    } else if (paymentMethod === 'upi') {
      if (!upiId.includes('@')) errors.upiId = 'Enter a valid UPI ID (e.g. name@okicici).';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePlaceOrder = (e: FormEvent) => {
    e.preventDefault();
    if (!validateCheckout()) return;

    const orderNum = `ZKT-${Math.floor(1040 + Math.random() * 8900)}`;
    const newOrder: OrderRecord = {
      orderNumber: orderNum,
      createdAt: new Date().toISOString(),
      stage: 'Confirmed',
      customer: { ...customer },
      deliveryMethod,
      paymentMethod,
      items: resolvedItems.map((entry) => ({
        productId: entry.product.id,
        name: entry.product.name,
        sku: entry.product.sku,
        variantName: entry.variant.name,
        unitPrice: entry.product.price,
        quantity: entry.quantity,
      })),
      subtotal,
      discount,
      shipping: shippingFee,
      total,
      promoCode: appliedPromo ?? undefined,
    };

    onOrderCreated(newOrder);
    onClearCart();
    setConfirmedOrder(newOrder);
    setStep('confirmed');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart and Checkout"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-lg bg-white h-full shadow-2xl border-l border-zinc-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between shrink-0 bg-[#2874F0] text-white">
          <div className="flex items-center gap-3">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('bag')}
                aria-label="Back to shopping cart"
                className="w-9 h-9 -ml-2 flex items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-editorial text-xl font-semibold">
              {step === 'bag' && 'Shopping Cart'}
              {step === 'checkout' && 'Secure Checkout'}
              {step === 'confirmed' && 'Order Confirmed'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-9 h-9 -mr-1.5 flex items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'bag' && (
          <>
            {resolvedItems.length > 0 && (
              <div className="px-6 py-3 bg-[#F8FAFC] border-b border-zinc-200 shrink-0">
                <div className="flex items-center justify-between text-xs text-zinc-600 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-[#2874F0]" />
                    {amountRemainingForFreeShipping > 0 ? (
                      <span>
                        Add{' '}
                        <strong className="font-mono text-[#111827] tabular-nums">
                          {formatINR(amountRemainingForFreeShipping)}
                        </strong>{' '}
                        for FREE standard delivery
                      </span>
                    ) : (
                      <span className="font-semibold text-[#388E3C]">
                        Your order qualifies for FREE standard delivery
                      </span>
                    )}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-zinc-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#388E3C] transition-all duration-300"
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {resolvedItems.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center text-center">
                  <div className="w-14 h-14 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-400 mb-4">
                    <ShoppingCart className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-semibold text-[#111827]">Your cart is empty</h3>
                  <p className="mt-1.5 text-sm text-zinc-500 max-w-xs">
                    Browse Mobiles, Electronics, Fashion, Accessories, Home, Beauty, and Gourmet essentials on ZestKart.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-5 px-5 py-2.5 bg-[#FF9F00] hover:bg-amber-400 text-[#111827] text-sm font-bold rounded-md transition-colors"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-zinc-200">
                  {resolvedItems.map(({ product, variant, quantity }) => (
                    <li key={`${product.id}-${variant.id}`} className="py-4 first:pt-0 flex gap-4">
                      <div className="w-24 aspect-[4/3] rounded-md overflow-hidden bg-[#ECEEEF] border border-zinc-200 shrink-0">
                        <ProductVisual product={product} variantHex={variant.swatchHex} />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold uppercase text-zinc-500">
                              {product.brand}
                            </p>
                            <h3 className="text-sm font-semibold text-[#111827] line-clamp-2">
                              {product.name}
                            </h3>
                            <p className="text-xs text-zinc-500 mt-0.5">{variant.name}</p>
                          </div>
                          <span className="font-mono text-sm font-bold text-[#111827] tabular-nums shrink-0">
                            {formatINR(product.price * quantity)}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex items-center border border-zinc-200 rounded-md h-8">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(product.id, variant.id, -1)}
                              aria-label="Decrease quantity"
                              className="w-8 h-full flex items-center justify-center text-zinc-600 hover:bg-zinc-50"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-8 text-center font-mono text-xs tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(product.id, variant.id, 1)}
                              aria-label="Increase quantity"
                              className="w-8 h-full flex items-center justify-center text-zinc-600 hover:bg-zinc-50"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="flex items-center gap-3 text-xs">
                            <button
                              type="button"
                              onClick={() => onSaveForLater(product.id, variant.id)}
                              className="text-[#2874F0] hover:underline font-medium"
                            >
                              Save for later
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(product.id, variant.id)}
                              className="inline-flex items-center gap-1 text-zinc-500 hover:text-red-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {resolvedSavedForLater.length > 0 && (
                <div className="pt-5 border-t border-zinc-200 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Saved for Later ({resolvedSavedForLater.length})
                  </h3>
                  <ul className="divide-y divide-zinc-200 border border-zinc-200 rounded-lg px-4">
                    {resolvedSavedForLater.map(({ product, variant }) => (
                      <li key={`${product.id}-${variant.id}`} className="py-3 flex items-center gap-3">
                        <div className="w-14 aspect-[4/3] rounded overflow-hidden bg-[#ECEEEF] shrink-0">
                          <ProductVisual product={product} variantHex={variant.swatchHex} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-[#111827] truncate">
                            {product.name}
                          </p>
                          <p className="font-mono text-xs text-zinc-600 tabular-nums">
                            {formatINR(product.price)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onMoveToCart(product.id, variant.id)}
                            className="px-2.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-[#111827] text-xs font-medium rounded"
                          >
                            Move to Cart
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveSavedForLater(product.id, variant.id)}
                            aria-label="Remove saved item"
                            className="p-1.5 text-zinc-400 hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {resolvedItems.length > 0 && (
              <div className="border-t border-zinc-200 bg-[#F8FAFC] px-6 py-5 space-y-4 shrink-0">
                <form onSubmit={handleApplyPromo} className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Coupon code (try MEGA10)"
                    aria-label="Coupon code"
                    className="flex-1 h-10 px-3 text-sm bg-white border border-zinc-300 rounded-md focus:outline-none focus:border-[#2874F0]"
                  />
                  <button
                    type="submit"
                    className="px-4 h-10 text-xs font-semibold bg-white border border-zinc-300 text-[#111827] rounded-md hover:border-[#111827] transition-colors shrink-0"
                  >
                    Apply
                  </button>
                </form>
                {promoMessage && (
                  <p
                    className={`text-xs ${
                      promoMessage.type === 'ok' ? 'text-emerald-700 font-medium' : 'text-red-700'
                    }`}
                  >
                    {promoMessage.text}
                  </p>
                )}

                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-zinc-600">
                    <dt>Subtotal</dt>
                    <dd className="font-mono tabular-nums text-[#111827]">
                      {formatINR(subtotal)}
                    </dd>
                  </div>
                  {catalogSavings > 0 && (
                    <div className="flex justify-between text-emerald-700 text-xs">
                      <dt>Marketplace MRP Savings</dt>
                      <dd className="font-mono tabular-nums">−{formatINR(catalogSavings)}</dd>
                    </div>
                  )}
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <dt>Coupon ({appliedPromo})</dt>
                      <dd className="font-mono tabular-nums">−{formatINR(discount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between text-zinc-600">
                    <dt>Delivery</dt>
                    <dd className="font-mono tabular-nums text-[#111827]">
                      {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
                    </dd>
                  </div>
                  <div className="pt-2 border-t border-zinc-200 flex justify-between font-bold text-[#111827]">
                    <dt>Order Total</dt>
                    <dd className="font-mono text-base tabular-nums">{formatINR(total)}</dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full h-11 bg-[#D84315] hover:bg-[#BF360C] text-white text-sm font-bold rounded-md transition-colors"
                >
                  Proceed to Checkout
                </button>
              </div>
            )}
          </>
        )}

        {step === 'checkout' && (
          <form onSubmit={handlePlaceOrder} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  1. Delivery Address
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={customer.fullName}
                      onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })}
                      placeholder="Aarav Sharma"
                      className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-md focus:outline-none focus:border-[#2874F0]"
                    />
                    {formErrors.fullName && (
                      <p className="mt-1 text-xs text-red-700">{formErrors.fullName}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={customer.email}
                      onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                      placeholder="aarav@domain.in"
                      className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-md focus:outline-none focus:border-[#2874F0]"
                    />
                    {formErrors.email && (
                      <p className="mt-1 text-xs text-red-700">{formErrors.email}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Mobile</label>
                    <input
                      type="tel"
                      value={customer.phone}
                      onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                      placeholder="+91 98450 12345"
                      className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-md focus:outline-none focus:border-[#2874F0]"
                    />
                    {formErrors.phone && (
                      <p className="mt-1 text-xs text-red-700">{formErrors.phone}</p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      House / Flat / Street Address
                    </label>
                    <input
                      type="text"
                      value={customer.address}
                      onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                      placeholder="42, 100 Feet Road, Indiranagar"
                      className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-md focus:outline-none focus:border-[#2874F0]"
                    />
                    {formErrors.address && (
                      <p className="mt-1 text-xs text-red-700">{formErrors.address}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">City</label>
                    <input
                      type="text"
                      value={customer.city}
                      onChange={(e) => setCustomer({ ...customer, city: e.target.value })}
                      className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-md focus:outline-none focus:border-[#2874F0]"
                    />
                    {formErrors.city && (
                      <p className="mt-1 text-xs text-red-700">{formErrors.city}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      PIN Code
                    </label>
                    <input
                      type="text"
                      value={customer.postalCode}
                      onChange={(e) => setCustomer({ ...customer, postalCode: e.target.value })}
                      className="w-full h-10 px-3 font-mono text-sm border border-zinc-300 rounded-md focus:outline-none focus:border-[#2874F0]"
                    />
                    {formErrors.postalCode && (
                      <p className="mt-1 text-xs text-red-700">{formErrors.postalCode}</p>
                    )}
                  </div>
                </div>
              </section>

              <section className="space-y-2.5 pt-3 border-t border-zinc-200">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  2. Delivery Speed
                </h3>
                <div className="space-y-2">
                  {[
                    {
                      id: 'standard' as const,
                      title: 'Standard Delivery (2–4 business days)',
                      sub: 'Free on orders over ₹1,999',
                      fee: standardFee === 0 ? 'FREE' : formatINR(STANDARD_SHIPPING_FEE),
                    },
                    {
                      id: 'express' as const,
                      title: 'Express Next-Day Air',
                      sub: 'Guaranteed tomorrow delivery before 8 PM',
                      fee: formatINR(EXPRESS_SHIPPING_FEE),
                    },
                    {
                      id: 'white-glove' as const,
                      title: 'White-Glove Room Placement',
                      sub: 'Recommended for furniture & espresso machines',
                      fee: formatINR(WHITE_GLOVE_SHIPPING_FEE),
                    },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDeliveryMethod(opt.id)}
                      className={`w-full p-3 text-left rounded-md border flex items-center justify-between transition-colors ${
                        deliveryMethod === opt.id
                          ? 'border-[#2874F0] bg-blue-50/50 ring-1 ring-[#2874F0]'
                          : 'border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-medium text-[#111827]">{opt.title}</p>
                        <p className="text-xs text-zinc-500">{opt.sub}</p>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#111827]">
                        {opt.fee}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-3 pt-3 border-t border-zinc-200">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  3. Payment Method
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    className={`p-2.5 rounded-md border text-center flex flex-col items-center gap-1.5 text-xs font-medium ${
                      paymentMethod === 'upi'
                        ? 'border-[#2874F0] bg-blue-50/50 text-[#111827] ring-1 ring-[#2874F0]'
                        : 'border-zinc-200 text-zinc-600'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>UPI / QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`p-2.5 rounded-md border text-center flex flex-col items-center gap-1.5 text-xs font-medium ${
                      paymentMethod === 'card'
                        ? 'border-[#2874F0] bg-blue-50/50 text-[#111827] ring-1 ring-[#2874F0]'
                        : 'border-zinc-200 text-zinc-600'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`p-2.5 rounded-md border text-center flex flex-col items-center gap-1.5 text-xs font-medium ${
                      paymentMethod === 'cod'
                        ? 'border-[#2874F0] bg-blue-50/50 text-[#111827] ring-1 ring-[#2874F0]'
                        : 'border-zinc-200 text-zinc-600'
                    }`}
                  >
                    <PackageCheck className="w-4 h-4" />
                    <span>Cash on Delivery</span>
                  </button>
                </div>

                {paymentMethod === 'upi' && (
                  <div className="pt-1">
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      UPI ID (GPay / PhonePe / Paytm / BHIM)
                    </label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="aarav@okicici"
                      className="w-full h-10 px-3 font-mono text-sm border border-zinc-300 rounded-md focus:outline-none focus:border-[#2874F0]"
                    />
                    {formErrors.upiId && (
                      <p className="mt-1 text-xs text-red-700">{formErrors.upiId}</p>
                    )}
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="col-span-2">
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Card Number
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cardDetails.number}
                        onChange={(e) => setCardDetails({ ...cardDetails, number: e.target.value })}
                        placeholder="4242 4242 4242 4242"
                        className="w-full h-10 px-3 font-mono text-sm border border-zinc-300 rounded-md focus:outline-none focus:border-[#2874F0]"
                      />
                      {formErrors.cardNumber && (
                        <p className="mt-1 text-xs text-red-700">{formErrors.cardNumber}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">MM / YY</label>
                      <input
                        type="text"
                        value={cardDetails.expiry}
                        onChange={(e) => setCardDetails({ ...cardDetails, expiry: e.target.value })}
                        placeholder="09/28"
                        className="w-full h-10 px-3 font-mono text-sm border border-zinc-300 rounded-md focus:outline-none focus:border-[#2874F0]"
                      />
                      {formErrors.cardExpiry && (
                        <p className="mt-1 text-xs text-red-700">{formErrors.cardExpiry}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">CVC</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cardDetails.cvc}
                        onChange={(e) => setCardDetails({ ...cardDetails, cvc: e.target.value })}
                        placeholder="424"
                        className="w-full h-10 px-3 font-mono text-sm border border-zinc-300 rounded-md focus:outline-none focus:border-[#2874F0]"
                      />
                      {formErrors.cardCvc && (
                        <p className="mt-1 text-xs text-red-700">{formErrors.cardCvc}</p>
                      )}
                    </div>
                  </div>
                )}

                {paymentMethod === 'cod' && (
                  <div className="p-3.5 bg-[#F8FAFC] border border-zinc-200 rounded-md text-xs text-zinc-700 space-y-1">
                    <p className="font-semibold text-[#111827]">
                      Pay <span className="font-mono tabular-nums">{formatINR(total)}</span> via
                      cash or UPI QR upon delivery
                    </p>
                    <p className="text-zinc-500">
                      PIN code {customer.postalCode || location.pincode} is verified for Pay on Delivery.
                    </p>
                  </div>
                )}
              </section>
            </div>

            <div className="border-t border-zinc-200 bg-[#F8FAFC] px-6 py-4 space-y-3 shrink-0">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-600">Order Total</span>
                <span className="font-mono text-lg font-bold text-[#111827] tabular-nums">
                  {formatINR(total)}
                </span>
              </div>
              <button
                type="submit"
                className="w-full h-11 bg-[#D84315] hover:bg-[#BF360C] text-white text-sm font-bold rounded-md transition-colors"
              >
                Place Order · {formatINR(total)}
              </button>
            </div>
          </form>
        )}

        {step === 'confirmed' && confirmedOrder && (
          <div className="flex-1 overflow-y-auto px-6 py-8 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-emerald-700 font-semibold">
                    Order #{confirmedOrder.orderNumber} Confirmed — Preparing Shipment
                  </p>
                  <h3 className="mt-1 font-editorial text-2xl font-semibold text-[#111827]">
                    Thank you, {confirmedOrder.customer.fullName.split(' ')[0]}.
                  </h3>
                  <p className="mt-1 text-sm text-zinc-600">
                    Track live fulfillment progress anytime from <strong>Orders</strong> in the top bar.
                  </p>
                </div>
              </div>

              <div className="border-t border-b border-zinc-200 py-4 space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Order Summary
                </h4>
                <ul className="space-y-2 text-sm">
                  {confirmedOrder.items.map((item) => (
                    <li key={`${item.productId}-${item.variantName}`} className="flex justify-between gap-4">
                      <div>
                        <p className="font-medium text-[#111827]">
                          {item.name} × {item.quantity}
                        </p>
                        <p className="text-xs text-zinc-500">{item.variantName}</p>
                      </div>
                      <span className="font-mono text-sm tabular-nums">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2 border-t border-zinc-100 flex justify-between font-bold text-sm text-[#111827]">
                  <span>Total ({confirmedOrder.paymentMethod.toUpperCase()})</span>
                  <span className="font-mono tabular-nums">{formatINR(confirmedOrder.total)}</span>
                </div>
              </div>

              <div className="text-xs text-zinc-600 space-y-1">
                <p className="font-semibold uppercase tracking-wider text-zinc-500">Shipping To</p>
                <p className="text-[#111827] font-medium">{confirmedOrder.customer.fullName}</p>
                <p>{confirmedOrder.customer.address}</p>
                <p>
                  {confirmedOrder.customer.city}, {confirmedOrder.customer.postalCode}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setStep('bag');
                onClose();
              }}
              className="w-full h-11 bg-[#2874F0] text-white text-sm font-bold rounded-md hover:bg-blue-700 transition-colors"
            >
              Continue Shopping
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
