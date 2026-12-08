# Estilo Kids — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Admin-Only Private Financial & PII Isolation**: `productPrivate` (acquisition costs), `customers` (PII), `orders` (customer PII reads/updates), `suppliers`, `purchases`, `stockMovements`, `expenses`, and `admins` must NEVER be readable or writable by non-admin callers.
2. **Public Checkout Integrity**: Public shoppers may only `create` documents in `orders` with `status == 'Pedido recebido'`, `paymentStatus == 'Aguardando confirmação'`, `syncedToBackoffice == false`, bounded `items` (`1..50`), positive amounts, and server-verified timestamps (`request.time`).
3. **Price & Promotion Invariant**: Products cannot have `promoPrice > salePrice` or negative prices/stock.
4. **Path & Size Hardening**: Every document ID matches `^[a-zA-Z0-9_-]+$` (`<= 128` chars), every string has explicit `.size()` bounds, and every array has `.size()` bounds.
5. **Immutable Audit Fields**: `createdAt` cannot be modified on update; `updatedAt` must equal `request.time`.
6. **Verified Admin Authentication**: Admin checks require `request.auth != null && request.auth.token.email_verified == true` and either the bootstrapped owner email or presence in `/admins/{uid}`.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Product Create**: Non-admin attempting `create` on `/products/p1` -> `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: User with `email_verified: false` claiming admin email reading `/customers` -> `PERMISSION_DENIED`.
3. **Public Cost Leakage**: Non-admin attempting `get` or `list` on `/productPrivate/p1` -> `PERMISSION_DENIED`.
4. **Public Customer PII Scrape**: Non-admin attempting `list` on `/customers` -> `PERMISSION_DENIED`.
5. **Public Order PII Read**: Non-admin attempting `get` or `list` on `/orders` -> `PERMISSION_DENIED`.
6. **Checkout Status Spoofing**: Public shopper creating `/orders/o1` with `status: 'Pagamento aprovado'` -> `PERMISSION_DENIED`.
7. **Checkout Shadow Field Injection**: Public shopper creating `/orders/o1` with extra ghost key `isPaid: true` -> `PERMISSION_DENIED`.
8. **Negative Order Total**: Public shopper creating `/orders/o1` with `totalAmount: -50` -> `PERMISSION_DENIED`.
9. **Promo Price Exceeding Sale Price**: Admin creating `/products/p1` with `salePrice: 50, promoPrice: 90` -> `PERMISSION_DENIED`.
10. **ID Poisoning**: Creating `/orders/invalid$id..with.dots` or 1.5KB ID -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Creating `/orders/o1` with client-backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
12. **Blanket List on Inactive Products**: Unauthenticated user listing `/products` without `active == true` constraint -> `PERMISSION_DENIED`.
