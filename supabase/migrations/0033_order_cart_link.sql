-- AUD-04 (audit BUG-01). Link an order to the cart it was placed from, so the purchased
-- lines can be removed from that cart when the order is placed (COD) or paid (webhook,
-- which has no visitor cookie to resolve the cart). Null for quote/invoice orders and
-- orders placed before this migration.
alter table orders add column if not exists cart_id uuid references carts(id) on delete set null;
create index if not exists idx_orders_cart on orders(cart_id);
