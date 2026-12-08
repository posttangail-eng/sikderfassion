import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { CustomerProfile, OrderRecord, Product, StoreSettings } from '../types/store';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

export function subscribeProducts(
  onData: (products: Product[]) => void
): () => void {
  const path = 'products';
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Product[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id ?? d.id),
          sku: String(data.sku ?? ''),
          title: String(data.title ?? ''),
          shortTitle: String(data.shortTitle ?? ''),
          category: (data.category as Product['category']) ?? 'striped',
          categoryLabel: String(data.categoryLabel ?? 'Striped Series'),
          price: Number(data.price ?? 0),
          originalPrice: Number(data.originalPrice ?? 0),
          discountPercent: Number(data.discountPercent ?? 0),
          image: String(data.image ?? ''),
          jacketColor: String(data.jacketColor ?? ''),
          teeColor: String(data.teeColor ?? ''),
          fabric: String(data.fabric ?? ''),
          gsm: String(data.gsm ?? ''),
          description: String(data.description ?? ''),
          sizes: Array.isArray(data.sizes) ? data.sizes : ['M', 'L', 'XL', 'XXL'],
          inStock: Boolean(data.inStock ?? true),
        };
      });
      list.sort((a, b) => a.sku.localeCompare(b.sku));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeStoreSettings(
  onData: (settings: StoreSettings | null) => void
): () => void {
  const path = 'storeSettings/main';
  return onSnapshot(
    doc(db, 'storeSettings', 'main'),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      onData({
        bkashNumber: String(data.bkashNumber ?? ''),
        hotline: String(data.hotline ?? ''),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

function mapOrderDoc(data: Record<string, unknown>, id: string): OrderRecord {
  const customer: CustomerProfile = {
    name: String(data.customerName ?? ''),
    phone: String(data.customerPhone ?? ''),
    address: String(data.customerAddress ?? ''),
    zone: (data.customerZone as CustomerProfile['zone']) ?? 'inside-dhaka',
  };
  return {
    orderId: String(data.orderId ?? id),
    createdAt: tsToIso(data.createdAt),
    status: (data.status as OrderRecord['status']) ?? 'Confirmed',
    customer,
    paymentMethod: (data.paymentMethod as OrderRecord['paymentMethod']) ?? 'cod',
    bkashSender: typeof data.bkashSender === 'string' ? data.bkashSender : undefined,
    bkashTrxId: typeof data.bkashTrxId === 'string' ? data.bkashTrxId : undefined,
    items: Array.isArray(data.items) ? (data.items as OrderRecord['items']) : [],
    subtotal: Number(data.subtotal ?? 0),
    deliveryFee: Number(data.deliveryFee ?? 0),
    total: Number(data.total ?? 0),
  };
}

export function subscribeOwnerOrders(
  onData: (orders: OrderRecord[]) => void
): () => void {
  const path = 'orders';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) =>
        mapOrderDoc(d.data() as Record<string, unknown>, d.id)
      );
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeCustomerOrders(
  uid: string,
  onData: (orders: OrderRecord[]) => void
): () => void {
  const path = 'orders';
  const q = query(
    collection(db, path),
    where('customerUid', '==', uid),
    limit(30)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapOrderDoc(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createCustomerOrder(
  order: OrderRecord,
  customerUid?: string | null
): Promise<void> {
  const path = `orders/${order.orderId}`;
  const payload: Record<string, unknown> = {
    orderId: order.orderId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    status: 'Confirmed',
    customerName: order.customer.name.slice(0, 100),
    customerPhone: order.customer.phone.slice(0, 20),
    customerAddress: order.customer.address.slice(0, 300),
    customerZone: order.customer.zone,
    paymentMethod: order.paymentMethod,
    items: order.items.slice(0, 20).map((item) => ({
      ...item,
      image: item.image.startsWith('data:') ? '' : item.image.slice(0, 500),
    })),
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    total: order.total,
  };

  if (customerUid) {
    payload.customerUid = customerUid.slice(0, 128);
  }
  if (order.bkashSender && order.bkashSender.trim()) {
    payload.bkashSender = order.bkashSender.trim().slice(0, 24);
  }
  if (order.bkashTrxId && order.bkashTrxId.trim()) {
    payload.bkashTrxId = order.bkashTrxId.trim().slice(0, 40);
  }

  try {
    await setDoc(doc(db, 'orders', order.orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrderStatusInDb(
  orderId: string,
  status: OrderRecord['status']
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function productToPayload(product: Product): Record<string, unknown> {
  return {
    id: product.id.slice(0, 128),
    sku: product.sku.slice(0, 32),
    title: product.title.slice(0, 140),
    shortTitle: product.shortTitle.slice(0, 80),
    category: product.category,
    categoryLabel: product.categoryLabel.slice(0, 40),
    price: Number(product.price),
    originalPrice: Number(product.originalPrice),
    discountPercent: Number(product.discountPercent),
    image: product.image.slice(0, 200000),
    jacketColor: product.jacketColor.slice(0, 60),
    teeColor: product.teeColor.slice(0, 60),
    fabric: product.fabric.slice(0, 120),
    gsm: product.gsm.slice(0, 80),
    description: product.description.slice(0, 600),
    sizes: product.sizes.slice(0, 6),
    inStock: Boolean(product.inStock),
    updatedAt: serverTimestamp(),
  };
}

export async function upsertProductInDb(product: Product): Promise<void> {
  const path = `products/${product.id}`;
  try {
    await setDoc(doc(db, 'products', product.id), productToPayload(product));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedProductsBatchInDb(products: Product[]): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const p of products.slice(0, 10)) {
      batch.set(doc(db, 'products', p.id), productToPayload(p));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductInDb(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveStoreSettingsInDb(settings: StoreSettings): Promise<void> {
  const path = 'storeSettings/main';
  try {
    await setDoc(doc(db, 'storeSettings', 'main'), {
      bkashNumber: settings.bkashNumber.slice(0, 24),
      hotline: settings.hotline.slice(0, 24),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
