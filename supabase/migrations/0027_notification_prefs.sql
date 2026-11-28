-- Notification preferences — CUST-08
-- Toggles on /account/profile and the tokenised /unsubscribe page (same flags).
-- Rules: src/lib/account/notification-prefs.ts. Cart reminders keep using
-- cart_reminders_opt_out (0017). Marketing is opt-in (consent); no marketing
-- sender exists yet — any future one must filter marketing_email_opt_in = true.
-- WhatsApp is stored only: order updates are always emailed, WhatsApp sending is out of scope.
alter table customers add column if not exists marketing_email_opt_in boolean not null default false;
alter table customers add column if not exists back_in_stock_opt_out boolean not null default false;
alter table customers add column if not exists order_updates_channel text not null default 'email';
alter table customers drop constraint if exists customers_order_updates_channel_check;
alter table customers add constraint customers_order_updates_channel_check
  check (order_updates_channel in ('email', 'whatsapp'));
