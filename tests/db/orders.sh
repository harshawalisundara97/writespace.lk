# Cash orders under pressure: simultaneous requests, retries, failures. Sourced by run.sh.
P1=60000000-0000-4000-8000-000000000001 V1=61000000-0000-4000-8000-000000000001 V2=61000000-0000-4000-8000-000000000002
q "insert into products(id,name,slug,status) values('$P1','Pens','pens','published');
   insert into product_variants(id,product_id,sku,price_minor) values('$V1','$P1','V1',100),('$V2','$P1','V2',50);
   insert into inventory(variant_id,on_hand) values('$V1',0),('$V2',0)"
stock() { q "select string_agg(on_hand::text,'/' order by variant_id) from inventory where variant_id in ('$V1','$V2')"; }
reset() { q "delete from orders; delete from carts; delete from inventory_ledger; delete from loyalty_ledger; update inventory set on_hand=$1, reserved=0 where variant_id='$V1'; update inventory set on_hand=$2, reserved=0 where variant_id='$V2'"; }
cart() { q "insert into carts(id) values('$1'); insert into cart_items(cart_id,variant_id,quantity) values('$1','$V1',$2)$([ -n "${3:-}" ] && echo ",('$1','$V2',$3)")"; }
uid() { printf '70000000-0000-4000-8000-%012d' $1; }
# key cart phone email qty1 [qty2] [total] [extra order json]
sql() {
  local lines="{\"variant_id\":\"$V1\",\"quantity\":$5,\"unit_price_minor\":100,\"product_name\":\"Pens\",\"sku\":\"V1\"}" sub=$(( $5 * 100 ))
  [ -n "${6:-}" ] && { lines+=",{\"variant_id\":\"$V2\",\"quantity\":$6,\"unit_price_minor\":50,\"product_name\":\"Pens\",\"sku\":\"V2\"}"; sub=$(( sub + $6 * 50 )); }
  echo "select place_cod_order('$1','$2','{\"email\":\"$4\",\"subtotal_minor\":$sub,\"total_minor\":${7:-$sub},\"delivery_method\":\"standard\",\"shipping_address\":{\"phone\":\"$3\"}${8:-}}','[$lines]')->>'duplicate'"
}
place() { as service_role '' "$(sql "$@")"; }
both() { # the order, its items, payment, stock history and audit entry agree
  q "select (select count(*) from orders)||' orders '||(select count(distinct order_id) from order_items)||' with items '||(select count(*) from payments)||' payments '||(select coalesce(-sum(change),0) from inventory_ledger where variant_id='$V1')||' taken'"; }
tally() { sort "$T"/out.* | uniq -c | sed 's/^ *//' | grep -oE '^[0-9]+ (t|f|true|false)$|^[0-9]+ .*(OUT_OF_STOCK|CART_CHANGED|TOO_MANY_ORDERS)|.*deadlock.*' | sed -E 's/ERROR: *//' | tr '\n' ';'; rm -f "$T"/out.*; }

echo "== one order"
reset 10 10; cart $(uid 1) 2 3
eq "placed" "$(place k1 $(uid 1) 0771234567 a@x.test 2 3)" "false"
eq "stock taken exactly" "$(stock)" "8/7"
eq "order, items, payment and history agree" "$(both)" "1 orders 1 with items 1 payments 2 taken"
eq "cart is empty" "$(q 'select count(*) from cart_items')" "0"
eq "number looks right" "$(q "select order_number ~ '^WS-[0-9]{8}-[0-9]{6}\$' from orders")" "t"
eq "same page sent again returns the same order" "$(place k1 $(uid 1) 0771234567 a@x.test 2 3)" "true"
eq "nothing more taken" "$(stock) $(both)" "8/7 1 orders 1 with items 1 payments 2 taken"
q "insert into carts(id) values('$(uid 2)')"
has "someone else's key is refused" "$(place k1 $(uid 2) 0771234567 a@x.test 2)" "BAD_ORDER"

echo "== 30 simultaneous clicks on one checkout page"
reset 100 0; cart $(uid 1) 2
for i in $(seq 30); do place k2 $(uid 1) 0771234567 a@x.test 2 > "$T/out.$i" & done; wait
eq "1 new order, 29 get the same one" "$(tally)" "1 false;29 true;"
eq "one order, stock taken once" "$(stock) $(both)" "98/0 1 orders 1 with items 1 payments 2 taken"

echo "== the same cart ordered from 20 tabs at once (different keys)"
reset 100 0; cart $(uid 1) 2
for i in $(seq 20); do place tab$i $(uid 1) 0771234567 a@x.test 2 > "$T/out.$i" & done; wait
eq "1 order, 19 refused" "$(tally)" "19 CART_CHANGED;1 false;"
eq "stock taken once" "$(stock) $(both)" "98/0 1 orders 1 with items 1 payments 2 taken"

echo "== 40 shoppers, 10 pens, all at once"
reset 10 1000; for i in $(seq 40); do cart $(uid $i) 1 1; done
for i in $(seq 40); do place s$i $(uid $i) $(printf '077%07d' $i) s$i@x.test 1 1 > "$T/out.$i" & done; wait
eq "10 succeed, 30 refused, no deadlock" "$(tally)" "30 OUT_OF_STOCK;10 false;"
eq "stock ends at 0, never below; the second item is untouched by refusals" "$(stock) $(both)" "0/990 10 orders 10 with items 10 payments 10 taken"
eq "refused shoppers keep their carts" "$(q 'select count(distinct cart_id) from cart_items')" "30"

echo "== staff cut stock while 30 orders arrive"
reset 30 0; for i in $(seq 30); do cart $(uid $i) 1; done
for i in $(seq 30); do place r$i $(uid $i) $(printf '077%07d' $i) s$i@x.test 1 > "$T/out.$i" & done
for i in 1 2 3 4 5; do as service_role '' "select adjust_stock('[{\"variant_id\":\"$V1\",\"change\":-2}]',null,'damaged')" > "$T/adj.$i" & done; wait; rm -f "$T"/out.*
adj=$(grep -L ERROR "$T"/adj.* | wc -l | tr -d ' '); rm -f "$T"/adj.*
eq "every unit is accounted for" "$(q "select on_hand + (select count(*) from orders) + 2*$adj from inventory where variant_id='$V1'")" "30"

echo "== a failure part-way leaves nothing behind"
reset 10 1; cart $(uid 1) 2 5
has "second item short" "$(place f1 $(uid 1) 0771234567 a@x.test 2 5)" "OUT_OF_STOCK"
eq "first item's stock is back, no order" "$(stock) $(both)" "10/1 0 orders 0 with items 0 payments 0 taken"
q "create function boom() returns trigger language plpgsql as \$\$ begin raise exception 'boom'; end \$\$" >/dev/null
for t in order_items payments inventory_ledger audit_logs; do
  reset 10 10; cart $(uid 1) 2 3; q "create trigger boom before insert on $t for each row execute function boom()"
  has "$t can't be saved" "$(place f2 $(uid 1) 0771234567 a@x.test 2 3)" "boom"
  eq "  no order, stock and cart as before" "$(stock) $(both) $(q 'select count(*) from cart_items')" "10/10 0 orders 0 with items 0 payments 0 taken 2"
  q "drop trigger boom on $t"
  eq "  trying again works" "$(place f2 $(uid 1) 0771234567 a@x.test 2 3)" "false"
done
reset 10 10; cart $(uid 1) 2
has "changed cart refused" "$(place c1 $(uid 1) 0771234567 a@x.test 3)" "CART_CHANGED"
has "amounts that don't add up refused" "$(as service_role '' "$(sql c2 $(uid 1) 0771234567 a@x.test 2 | sed 's/"subtotal_minor":200/"subtotal_minor":1/')")" "BAD_ORDER"
has "negative total refused" "$(place c3 $(uid 1) 0771234567 a@x.test 2 '' -5)" "BAD_ORDER"
q "update products set status='draft' where id='$P1'"; has "unpublished product refused" "$(place c4 $(uid 1) 0771234567 a@x.test 2)" "NOT_FOR_SALE"; q "update products set status='published' where id='$P1'"
has "points they don't have refused" "$(place c5 $(uid 1) 0771234567 a@x.test 2 '' 100 ",\"customer_id\":\"$A\",\"loyalty_points_redeemed\":1,\"loyalty_discount_minor\":100")" "NOT_ENOUGH_POINTS"
q "insert into loyalty_ledger(customer_id,kind,points,expires_at,created_at) values('$A','earn',100,now()-interval '1 day',now()-interval '1 year'),('$A','redeem',-100,null,now()-interval '2 month'),('$A','earn',50,null,now())"
eq "spending is allowed after older points expired" "$(place c6 $(uid 1) 0771234567 a@x.test 2 '' 100 ",\"customer_id\":\"$A\",\"loyalty_points_redeemed\":50,\"loyalty_discount_minor\":100")" "false"
eq "amounts refused or placed, stock is right" "$(stock)" "8/10"

echo "== limits"
reset 100 0; for i in $(seq 20); do cart $(uid $i) 1; done
for i in $(seq 20); do place p$i $(uid $i) 0771234567 p$i@x.test 1 > "$T/out.$i" & done; wait
eq "20 at once with one phone: 5 orders" "$(tally)" "15 TOO_MANY_ORDERS;5 false;"
reset 100 0; for i in $(seq 20); do cart $(uid $i) 1; done
for i in $(seq 20); do place e$i $(uid $i) $(printf '071%07d' $i) Same@x.test 1 > "$T/out.$i" & done; wait
eq "20 at once with one email: 5 orders" "$(tally)" "15 TOO_MANY_ORDERS;5 false;"
for i in $(seq 40); do as service_role '' "select take_rate_limit('k',10,3600)" > "$T/out.$i" & done; wait
eq "40 simultaneous requests, limit 10: 10 allowed" "$(tally)" "30 f;10 t;"
eq "another visitor is not affected" "$(as service_role '' "select take_rate_limit('k2',10,3600)")" "t"

echo "== cancelling"
reset 10 10; cart $(uid 1) 2 3; place x1 $(uid 1) 0771234567 a@x.test 2 3 >/dev/null; OID=$(q 'select id from orders')
for i in $(seq 20); do as service_role '' "select cancel_stocked_order('$OID','pending_payment',null)" > "$T/out.$i" & done; wait
eq "20 at once: one cancels" "$(tally)" "19 f;1 t;"
eq "stock returns once, payment closed" "$(stock) $(q 'select o.status::text||p.status::text from orders o join payments p on p.order_id=o.id')" "10/10 cancelledfailed"
reset 10 10; cart $(uid 1) 2 3; place x2 $(uid 1) 0771234567 a@x.test 2 3 >/dev/null; OID=$(q 'select id from orders')
q "create trigger boom before insert on inventory_ledger for each row execute function boom()"
has "if the stock can't go back" "$(as service_role '' "select cancel_stocked_order('$OID','pending_payment',null)")" "boom"
q "drop trigger boom on inventory_ledger"; eq "  the order is not cancelled either" "$(stock) $(q 'select status from orders')" "8/7 pending_payment"
has "stock can never be negative, whatever asks" "$(as service_role '' "update inventory set on_hand=-1")" "violates check"
for r in anon authenticated; do has "$r can't call it directly" "$(as $r '' "$(sql z $(uid 1) 0771234567 a@x.test 2)")" "permission denied"; done
