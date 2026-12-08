export type JacketSize = 'M' | 'L' | 'XL' | 'XXL';

export type ProductCategory = 'all' | 'striped' | 'solid' | 'dual-tone';

export type NavTab = 'home' | 'wishlist' | 'bag' | 'call' | 'me';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount';

export type DeliveryZone = 'inside-dhaka' | 'outside-dhaka';

export type PaymentMethod = 'cod' | 'bkash' | 'nagad';

export interface Product {
  id: string;
  sku: string;
  title: string;
  shortTitle: string;
  category: Exclude<ProductCategory, 'all'>;
  categoryLabel: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  image: string;
  jacketColor: string;
  teeColor: string;
  fabric: string;
  gsm: string;
  description: string;
  sizes: JacketSize[];
  inStock: boolean;
}

export interface CartItem {
  productId: string;
  size: JacketSize;
  quantity: number;
}

export interface CustomerProfile {
  name: string;
  phone: string;
  address: string;
  zone: DeliveryZone;
}

export interface OrderItemSnapshot {
  productId: string;
  title: string;
  image: string;
  size: JacketSize;
  quantity: number;
  unitPrice: number;
}

export interface StoreSettings {
  bkashNumber: string;
  hotline: string;
}

export interface OrderRecord {
  orderId: string;
  createdAt: string;
  status: 'Confirmed' | 'Preparing Shipment' | 'Out for Delivery';
  customer: CustomerProfile;
  paymentMethod: PaymentMethod;
  bkashSender?: string;
  bkashTrxId?: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  deliveryFee: number;
  total: number;
}
