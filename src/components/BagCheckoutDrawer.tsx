import { FormEvent, useMemo, useRef, useState } from 'react';
import { Check, CheckCircle2, Copy, FileDown, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { FREE_DELIVERY_THRESHOLD } from '../data/products';
import { downloadOrderPdf } from '../lib/orderPdf';
import {
  CartItem,
  CustomerProfile,
  DeliveryZone,
  JacketSize,
  OrderRecord,
  PaymentMethod,
  Product,
} from '../types/store';

interface BagCheckoutDrawerProps {
  open: boolean;
  products: Product[];
  bag: CartItem[];
  expressItem: { product: Product; size: JacketSize; quantity: number } | null;
  profile: CustomerProfile;
  bkashNumber: string;
  hotline?: string;
  onClose: () => void;
  onQuickAddToBag: (productId: string) => void;
  onUpdateBagQty: (productId: string, size: JacketSize, delta: number) => void;
  onRemoveBagItem: (productId: string, size: JacketSize) => void;
  onSwitchExpressToBag: (productId: string, size: JacketSize, quantity: number) => void;
  onUpdateExpressSize: (size: JacketSize) => void;
  onUpdateExpressQty: (delta: number) => void;
  onPlaceOrder: (order: OrderRecord) => void;
}

export function BagCheckoutDrawer({
  open,
  products,
  bag,
  expressItem,
  profile,
  bkashNumber,
  hotline,
  onClose,
  onQuickAddToBag,
  onUpdateBagQty,
  onRemoveBagItem,
  onSwitchExpressToBag,
  onUpdateExpressSize,
  onUpdateExpressQty,
  onPlaceOrder,
}: BagCheckoutDrawerProps) {
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [address, setAddress] = useState(profile.address);
  const [zone, setZone] = useState<DeliveryZone>(profile.zone);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [bkashSender, setBkashSender] = useState('');
  const [bkashTrxId, setBkashTrxId] = useState('');
  const [copiedBkash, setCopiedBkash] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const lineItems = useMemo(() => {
    if (expressItem) {
      return [
        {
          product: expressItem.product,
          size: expressItem.size,
          quantity: expressItem.quantity,
        },
      ];
    }
    return bag
      .map((entry) => {
        const product = products.find((p) => p.id === entry.productId);
        if (!product) return null;
        return { product, size: entry.size, quantity: entry.quantity };
      })
      .filter((x): x is { product: Product; size: JacketSize; quantity: number } => x !== null);
  }, [expressItem, bag, products]);

  const subtotal = useMemo(
    () => lineItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [lineItems]
  );

  const deliveryFee =
    subtotal === 0
      ? 0
      : subtotal >= FREE_DELIVERY_THRESHOLD
        ? 0
        : zone === 'inside-dhaka'
          ? 70
          : 120;

  const total = subtotal + deliveryFee;

  if (!open) return null;

  const handleClose = () => {
    setConfirmedOrder(null);
    setError('');
    onClose();
  };

  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanAddress = address.trim();

    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: 'smooth' });
      return;
    }
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(cleanPhone.replace(/[\s-]/g, ''))) {
      setError('Enter a valid 11-digit mobile number (e.g. 01712345678).');
      bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: 'smooth' });
      return;
    }
    if (cleanAddress.length < 6) {
      setError('Please enter your complete delivery address (House/Road/Area).');
      bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: 'smooth' });
      return;
    }

    const order: OrderRecord = {
      orderId: `DM-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      status: 'Confirmed',
      customer: {
        name: cleanName,
        phone: cleanPhone,
        address: cleanAddress,
        zone,
      },
      paymentMethod,
      bkashSender: paymentMethod === 'bkash' ? bkashSender.trim() || undefined : undefined,
      bkashTrxId: paymentMethod === 'bkash' ? bkashTrxId.trim() || undefined : undefined,
      items: lineItems.map((item) => ({
        productId: item.product.id,
        title: item.product.shortTitle,
        image: item.product.image,
        size: item.size,
        quantity: item.quantity,
        unitPrice: item.product.price,
      })),
      subtotal,
      deliveryFee,
      total,
    };

    setConfirmedOrder(order);
    onPlaceOrder(order);
    bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyBkash = async () => {
    try {
      await navigator.clipboard.writeText(bkashNumber.replace(/-/g, ''));
      setCopiedBkash(true);
      setTimeout(() => setCopiedBkash(false), 1800);
    } catch {
      setCopiedBkash(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag and Checkout"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md h-full bg-white shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#236B19]" />
            <h2 className="font-display text-base font-bold text-zinc-900">
              {confirmedOrder
                ? 'Order Successful'
                : expressItem
                  ? 'Express Order (Cash on Delivery)'
                  : `Your Shopping Bag (${lineItems.reduce((a, b) => a + b.quantity, 0)})`}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close drawer"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div ref={bodyRef} className="flex-1 overflow-y-auto p-5 space-y-5">
          {confirmedOrder ? (
            <div className="space-y-5">
              <div className="p-5 rounded-xl bg-[#236B19]/10 border border-[#236B19]/25 text-center space-y-2">
                <CheckCircle2 className="w-12 h-12 text-[#236B19] mx-auto" />
                <p className="font-display text-xl font-bold text-zinc-900">
                  Order Successful!
                </p>
                <p className="text-xs font-semibold text-[#236B19] tabular-nums">
                  Order #{confirmedOrder.orderId} Confirmed
                </p>
                <p className="text-xs text-zinc-600">
                  Preparing shipment for {confirmedOrder.customer.name} ({confirmedOrder.customer.phone}).
                </p>
              </div>

              <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-100">
                {confirmedOrder.items.map((item) => (
                  <div key={`${item.productId}-${item.size}`} className="p-3 flex items-center gap-3">
                    <img
                      src={
                        item.image ||
                        products.find((p) => p.id === item.productId)?.image ||
                        ''
                      }
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-md object-cover bg-zinc-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-zinc-900 truncate">{item.title}</p>
                      <p className="text-xs text-zinc-500">
                        Size {item.size} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-zinc-900 tabular-nums">
                      ৳{item.unitPrice * item.quantity}
                    </span>
                  </div>
                ))}
                <div className="p-3 space-y-1.5 text-sm tabular-nums bg-zinc-50 rounded-b-xl">
                  <div className="flex justify-between text-zinc-600">
                    <span>Delivery ({confirmedOrder.customer.zone === 'inside-dhaka' ? 'Inside Chattogram' : 'Outside Chattogram'})</span>
                    <span>{confirmedOrder.deliveryFee === 0 ? 'Free' : `৳${confirmedOrder.deliveryFee}`}</span>
                  </div>
                  <div className="flex justify-between font-bold text-zinc-900 pt-1 border-t border-zinc-200">
                    <span>Total Payable ({confirmedOrder.paymentMethod.toUpperCase()})</span>
                    <span>৳{confirmedOrder.total}</span>
                  </div>
                  {confirmedOrder.bkashTrxId && (
                    <div className="flex justify-between text-xs text-zinc-600 pt-1">
                      <span>bKash TrxID</span>
                      <span className="font-semibold text-zinc-900">{confirmedOrder.bkashTrxId}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  onClick={() => downloadOrderPdf(confirmedOrder, { bkashNumber, hotline })}
                  className="w-full min-h-[46px] rounded-md bg-[#236B19] hover:bg-[#1C5614] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Download Order PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full min-h-[44px] rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-900 text-sm font-semibold transition-colors"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : lineItems.length === 0 ? (
            <div className="py-6 space-y-6">
              <div className="text-center space-y-2.5 pt-4">
                <ShoppingBag className="w-10 h-10 text-zinc-300 mx-auto" />
                <p className="font-display text-base font-semibold text-zinc-900">Your bag is empty</p>
                <p className="text-xs sm:text-sm text-zinc-500 max-w-xs mx-auto leading-relaxed">
                  Tap the bag icon on any combo to add it here, or tap Order Now for instant Cash on Delivery.
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-1 px-5 py-2.5 rounded-md bg-[#236B19] hover:bg-[#1C5614] text-white text-sm font-semibold transition-colors"
                >
                  Browse Jackets
                </button>
              </div>

              {products.length > 0 && (
                <div className="pt-4 border-t border-zinc-200 space-y-2.5">
                  <p className="text-xs font-semibold text-zinc-700">
                    Quick Add Popular Combos (Size L)
                  </p>
                  <div className="space-y-2">
                    {products.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-xl border border-zinc-200 bg-zinc-50/70 flex items-center gap-3"
                      >
                        <img
                          src={item.image}
                          alt={item.shortTitle}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-md object-cover bg-zinc-100 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-zinc-900 truncate">
                            {item.shortTitle}
                          </p>
                          <div className="flex items-baseline gap-2 tabular-nums mt-0.5">
                            <span className="text-xs font-bold text-zinc-900">৳{item.price}</span>
                            <span className="text-[11px] text-zinc-400 line-through">
                              ৳{item.originalPrice}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onQuickAddToBag(item.id)}
                          className="px-3 py-1.5 rounded-md bg-[#236B19] hover:bg-[#1C5614] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                        >
                          + Add
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Free delivery progress */}
              <div className="flex items-center gap-2.5 p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-700">
                <Truck className="w-4 h-4 text-[#236B19] shrink-0" />
                {subtotal >= FREE_DELIVERY_THRESHOLD ? (
                  <span className="font-medium text-[#236B19]">
                    You unlocked Free Nationwide Delivery on this order.
                  </span>
                ) : (
                  <span>
                    Add <strong className="tabular-nums">৳{FREE_DELIVERY_THRESHOLD - subtotal}</strong> more for Free Delivery.
                  </span>
                )}
              </div>

              {/* Line Items */}
              <div className="space-y-3">
                {lineItems.map(({ product, size, quantity }) => (
                  <div
                    key={`${product.id}-${size}`}
                    className="p-3 rounded-xl border border-zinc-200 bg-white flex gap-3"
                  >
                    <img
                      src={product.image}
                      alt={product.shortTitle}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 rounded-lg object-cover bg-zinc-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-zinc-900 truncate">
                            {product.shortTitle}
                          </h3>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            {expressItem ? 'Choose Size:' : `Size: ${size}`}
                          </p>
                        </div>
                        {!expressItem && (
                          <button
                            type="button"
                            onClick={() => onRemoveBagItem(product.id, size)}
                            aria-label={`Remove ${product.shortTitle}`}
                            className="p-1 text-zinc-400 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {expressItem && (
                        <div className="flex items-center gap-1.5 my-1.5">
                          {product.sizes.map((sz) => (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => onUpdateExpressSize(sz)}
                              className={`px-2 py-0.5 text-xs font-semibold rounded border ${
                                size === sz
                                  ? 'bg-zinc-900 text-white border-zinc-900'
                                  : 'bg-white text-zinc-700 border-zinc-200'
                              }`}
                            >
                              {sz}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between mt-1">
                        <div className="inline-flex items-center border border-zinc-200 rounded">
                          <button
                            type="button"
                            onClick={() =>
                              expressItem
                                ? onUpdateExpressQty(-1)
                                : onUpdateBagQty(product.id, size, -1)
                            }
                            aria-label="Decrease quantity"
                            className="w-7 h-7 flex items-center justify-center text-zinc-700 hover:bg-zinc-50"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              expressItem
                                ? onUpdateExpressQty(1)
                                : onUpdateBagQty(product.id, size, 1)
                            }
                            aria-label="Increase quantity"
                            className="w-7 h-7 flex items-center justify-center text-zinc-700 hover:bg-zinc-50"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-bold text-zinc-900 tabular-nums">
                          ৳{product.price * quantity}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}

                {expressItem && (
                  <button
                    type="button"
                    onClick={() =>
                      onSwitchExpressToBag(
                        expressItem.product.id,
                        expressItem.size,
                        expressItem.quantity
                      )
                    }
                    className="w-full py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 underline underline-offset-2"
                  >
                    Add this combo to Bag and continue shopping
                  </button>
                )}
              </div>

              {/* Checkout Form */}
              <form
                id="checkout-form"
                noValidate
                onSubmit={handleSubmit}
                className="space-y-3.5 pt-2 border-t border-zinc-200"
              >
                <h3 className="font-display text-sm font-bold text-zinc-900">
                  Delivery Details
                </h3>

                <div>
                  <label htmlFor="cust-name" className="block text-xs font-medium text-zinc-700 mb-1">
                    Full Name
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Tariqul Islam"
                    className="w-full h-10 px-3 rounded-md border border-zinc-300 text-sm text-zinc-900 focus:outline-none focus:border-[#236B19]"
                  />
                </div>

                <div>
                  <label htmlFor="cust-phone" className="block text-xs font-medium text-zinc-700 mb-1">
                    Mobile Number
                  </label>
                  <input
                    id="cust-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full h-10 px-3 rounded-md border border-zinc-300 text-sm text-zinc-900 tabular-nums focus:outline-none focus:border-[#236B19]"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-zinc-700 mb-1">
                    Delivery Area
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setZone('inside-dhaka')}
                      className={`min-h-[40px] px-3 rounded-md border text-xs font-semibold transition-colors ${
                        zone === 'inside-dhaka'
                          ? 'border-[#236B19] bg-[#236B19]/8 text-[#236B19]'
                          : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      Inside Chattogram (৳70)
                    </button>
                    <button
                      type="button"
                      onClick={() => setZone('outside-dhaka')}
                      className={`min-h-[40px] px-3 rounded-md border text-xs font-semibold transition-colors ${
                        zone === 'outside-dhaka'
                          ? 'border-[#236B19] bg-[#236B19]/8 text-[#236B19]'
                          : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      Outside Chattogram (৳120)
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="cust-address" className="block text-xs font-medium text-zinc-700 mb-1">
                    Full Delivery Address
                  </label>
                  <textarea
                    id="cust-address"
                    rows={2}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House, Road, Area, Thana / District"
                    className="w-full p-2.5 rounded-md border border-zinc-300 text-sm text-zinc-900 focus:outline-none focus:border-[#236B19]"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-zinc-700 mb-1">
                    Payment Method
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'cod', label: 'Cash on Delivery' },
                        { id: 'bkash', label: 'bKash' },
                        { id: 'nagad', label: 'Nagad' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`min-h-[38px] px-2 rounded-md border text-xs font-medium transition-colors ${
                          paymentMethod === m.id
                            ? 'border-zinc-900 bg-zinc-900 text-white'
                            : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {paymentMethod === 'bkash' && (
                  <div className="p-3.5 rounded-lg bg-[#E2136E]/6 border border-[#E2136E]/25 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-medium text-zinc-600">
                          bKash Send Money Number
                        </p>
                        <p className="text-base font-bold text-[#E2136E] tabular-nums">
                          {bkashNumber}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyBkash}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-zinc-300 bg-white text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
                      >
                        {copiedBkash ? (
                          <Check className="w-3.5 h-3.5 text-[#236B19]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedBkash ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-zinc-600 leading-relaxed">
                      Send Money <strong className="tabular-nums">৳{total}</strong> to{' '}
                      <strong className="tabular-nums">{bkashNumber}</strong> and enter your bKash info below.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="tel"
                        value={bkashSender}
                        onChange={(e) => setBkashSender(e.target.value)}
                        placeholder="Your bKash No."
                        aria-label="Your bKash Number"
                        className="h-9 px-2.5 rounded border border-zinc-300 bg-white text-xs text-zinc-900 tabular-nums focus:outline-none focus:border-[#E2136E]"
                      />
                      <input
                        type="text"
                        value={bkashTrxId}
                        onChange={(e) => setBkashTrxId(e.target.value)}
                        placeholder="TrxID (e.g. 9G7H2K)"
                        aria-label="bKash Transaction ID"
                        className="h-9 px-2.5 rounded border border-zinc-300 bg-white text-xs text-zinc-900 focus:outline-none focus:border-[#E2136E]"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'nagad' && (
                  <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-600">
                    Pay via Nagad or confirm Cash on Delivery — our team will verify on {bkashNumber}.
                  </div>
                )}

                {error && (
                  <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                    {error}
                  </p>
                )}
              </form>
            </>
          )}
        </div>

        {/* Sticky Footer Summary */}
        {!confirmedOrder && lineItems.length > 0 && (
          <div className="p-4 border-t border-zinc-200 bg-zinc-50 space-y-3">
            <div className="space-y-1 text-xs tabular-nums">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span>৳{subtotal}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Delivery Charge</span>
                <span>{deliveryFee === 0 ? 'Free' : `৳${deliveryFee}`}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-zinc-900 pt-1 border-t border-zinc-200">
                <span>Total Payable</span>
                <span>৳{total}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleSubmit()}
              className="w-full min-h-[46px] rounded-md bg-[#236B19] hover:bg-[#1C5614] text-white text-sm font-semibold transition-colors active:scale-[0.98]"
            >
              Confirm Order · ৳{total}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
