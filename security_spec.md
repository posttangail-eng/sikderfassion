# Deen Fashion Firestore Security Specification

## 1. Data Invariants
1. **Owner-Only Catalog Writes**: Only the verified store owner (`bdraselsikder@gmail.com` with `email_verified == true`, or UID listed in `/admins/{uid}`) may create, update, or delete `/products/{productId}` and `/storeSettings/{settingId}`.
2. **Public Catalog Read**: Anyone visiting the storefront may read `/products/{productId}` and `/storeSettings/main` (needed to render prices and checkout bKash number `01714-831813`).
3. **Order Integrity & PII Protection**:
   - Anyone (authenticated or guest shopper) may create an `/orders/{orderId}` document ONLY when `status == 'Confirmed'`, `createdAt == request.time`, `updatedAt == request.time`, `items` is a bounded non-empty list (`<= 20`), and all string fields adhere to strict `maxLength` bounds.
   - If signed in and `customerUid` is set on creation, `customerUid == request.auth.uid`.
   - Reading (`get`, `list`) customer orders containing PII (`customerPhone`, `customerAddress`) is strictly restricted to `isAdmin()` OR `(isSignedIn() && existing().customerUid == request.auth.uid)`.
   - Only `isAdmin()` may update `/orders/{orderId}` (restricted to status transitions and `updatedAt == request.time`) or delete orders.
4. **Admin Escalation Prevention**: `/admins/{adminUid}` cannot be self-created or modified by non-admins.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated user attempts `create` or `update` on `/products/classic-stripped-black` -> `PERMISSION_DENIED`.
2. Non-owner authenticated user (`other@gmail.com`) attempts to update `price` on `/products/classic-stripped-black` -> `PERMISSION_DENIED`.
3. Owner email spoofed with `email_verified: false` attempts to write `/products/p1` -> `PERMISSION_DENIED`.
4. Unauthenticated user attempts `get` or `list` on `/orders` -> `PERMISSION_DENIED`.
5. Non-owner authenticated user attempts `get` on another user's `/orders/DM-1001` -> `PERMISSION_DENIED`.
6. Non-owner authenticated user attempts `list` on `/orders` without `customerUid == request.auth.uid` -> `PERMISSION_DENIED`.
7. Guest shopper creates `/orders/DM-9999` with `status: 'Out for Delivery'` (state shortcut) -> `PERMISSION_DENIED`.
8. Guest shopper creates `/orders/DM-9999` with shadow field `isPaidOverride: true` -> `PERMISSION_DENIED`.
9. Guest shopper creates `/orders/bad..id!` (ID poisoning) -> `PERMISSION_DENIED`.
10. Guest shopper creates `/orders/DM-9999` with forged client `createdAt` timestamp -> `PERMISSION_DENIED`.
11. Non-owner attempts to update `/storeSettings/main` (`bkashNumber`) -> `PERMISSION_DENIED`.
12. Non-owner attempts to write `/admins/{theirUid}` to escalate privileges -> `PERMISSION_DENIED`.
