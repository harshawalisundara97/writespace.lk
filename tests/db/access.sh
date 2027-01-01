# Who can do what through the public Data API. Sourced by run.sh.
q() { P -d $DB -c "$1"; }
as() { P -d $DB -c "set role $1" -c "set request.jwt.claim.sub='$2'" -c "$3"; }
denied() { has "$1" "$2" "permission denied"; }
A=10000000-0000-4000-8000-000000000001 C=10000000-0000-4000-8000-000000000002 ST=10000000-0000-4000-8000-000000000003 AD=10000000-0000-4000-8000-000000000004
PR=20000000-0000-4000-8000-000000000001 DR=20000000-0000-4000-8000-000000000002 O=30000000-0000-4000-8000-000000000001
VP=40000000-0000-4000-8000-000000000001 VD=40000000-0000-4000-8000-000000000002 RV=50000000-0000-4000-8000-000000000001
echo "== $kind: first admin script"
first() { sed "s/REPLACE-WITH-OWNER-EMAIL/$1/" supabase/production/3_first_admin.sql | P -d $DB -v ON_ERROR_STOP=1 -f -; }
has "placeholder refused" "$(first REPLACE-WITH-OWNER-EMAIL)" "No verified account"
q "insert into auth.users(id,email) values('$AD','owner@example.test')"
has "unverified account refused" "$(first owner@example.test)" "No verified account"
q "update auth.users set email_confirmed_at=now() where id='$AD'"
eq "verified owner becomes admin" "$(first Owner@Example.test)" "1"
has "second run refused" "$(first owner@example.test)" "admin already exists"
q "insert into auth.users(id,email,email_confirmed_at) values('$A','a@example.test',now()),('$C','c@example.test',now()),('$ST','staff@example.test',now());
 insert into admin_users(id,role,permissions) values('$ST','staff','[\"orders:write\",\"products:write\",\"staff:write\",\"settings:write\",\"customers:write\",\"inventory:write\",\"promotions:write\",\"refunds:create\"]');
 insert into products(id,name,slug,status) values('$PR','Pub','pub','published'),('$DR','Secret','secret','draft');
 insert into product_variants(id,product_id,sku,price_minor,is_active) values('$VP','$PR','P',100,true),(gen_random_uuid(),'$PR','OFF',50,false),('$VD','$DR','D',999,true);
 insert into inventory(variant_id,on_hand) values('$VP',5),('$VD',7);
 insert into promotions(name,type,value,is_active) values('Ten','percentage',10,true);
 insert into bundles(id,name,slug,status,bundle_price_minor) values('$PR','B','b','published',1),('$DR','HB','hb','draft',1);
 insert into bundle_items(bundle_id,product_id,quantity) values('$PR','$PR',1),('$DR','$PR',1);
 insert into school_book_lists(school,grade,academic_year,status,notes) values('School One','1','2027','published','staff secret'),('Hidden One','1','2027','draft','x');
 insert into orders(id,order_number,email,customer_id,total_minor,notes) values('$O','WS-A','a@example.test','$A',500,'staff note');
 insert into order_items(order_id,product_name,sku,unit_price_minor,quantity,line_total_minor) values('$O','Pub','P',100,5,500);
 insert into payments(order_id,provider,amount_minor) values('$O','cod',500);
 insert into loyalty_ledger(customer_id,kind,points) values('$A','earn',10);
 insert into addresses(customer_id,full_name,phone,line1,city) values('$A','A','0771234567','1 Rd','Colombo');
 insert into reviews(id,product_id,customer_id,rating,is_approved) values('$RV','$PR','$A',5,true);
 insert into search_misses(term) values('pen')"
PRIVATE="admin_users audit_logs carts cart_items inventory_ledger payments promotions promotion_redemptions quotes quote_items refunds search_misses stock_alerts webhook_events rate_limits"
CATALOG="categories collections products product_collections product_variants inventory banners store_settings reviews review_media bundles bundle_items school_book_lists school_book_list_items search_synonyms"
DO_WRITES() { # label role uid tables...: every insert/update/delete is refused
  local label=$1 role=$2 uid=$3 bad=""; shift 3
  for t in "$@"; do
    for c in "insert into $t default values" "delete from $t"; do [[ "$(as $role "$uid" "$c")" == *"permission denied"* ]] || bad+=" [$c]"; done
    col=$(q "select attname from pg_attribute where attrelid='$t'::regclass and attnum>0 and not attisdropped and attidentity='' and attgenerated='' order by attnum limit 1")
    [[ "$(as $role "$uid" "update $t set $col=$col")" == *"permission denied"* ]] || bad+=" [update $t]"
  done; eq "$label" "$bad" ""
}
NO_READS() { local label=$1 role=$2 uid=$3 bad=""; shift 3; for t in "$@"; do [[ "$(as $role "$uid" "select * from $t")" == *"permission denied"* ]] || bad+=" $t"; done; eq "$label" "$bad" ""; }
FUNCS="$(q "select format('%I(%s)',proname,(select string_agg('null::'||format_type(u,null),',' order by n) from unnest(proargtypes) with ordinality x(u,n))) from pg_proc p where pronamespace='public'::regnamespace and prokind='f' and prorettype<>'trigger'::regtype and not exists(select 1 from pg_depend d where d.classid='pg_proc'::regclass and d.objid=p.oid and d.deptype='e') order by 1")"
CAN_RUN() { local out=""; while read -r f; do [[ "$(as $1 "$2" "select * from $f")" == *"permission denied for function"* ]] || out+="${f%%(*} "; done <<< "$FUNCS"; echo "$out"; }

echo "== $kind: signed-out visitor"
NO_READS "can't read anything private" anon '' $PRIVATE customers orders order_items addresses wishlists review_votes loyalty_ledger
DO_WRITES "can't write any table" anon '' $PRIVATE $CATALOG customers orders order_items addresses wishlists review_votes loyalty_ledger
eq "sees only published products" "$(as anon '' 'select slug from products')" "pub"
eq "sees only prices on sale, no drafts" "$(as anon '' 'select sku from product_variants')" "P"
eq "sees stock only for what is on sale" "$(as anon '' 'select on_hand from inventory')" "5"
eq "sees only published bundles and their items" "$(as anon '' 'select (select count(*) from bundles)||$$/$$||(select count(*) from bundle_items)')" "1/1"
eq "sees only published book lists" "$(as anon '' 'select school from school_book_lists')" "School One"
denied "can't read staff notes on book lists" "$(as anon '' 'select notes from school_book_lists')"
eq "can read shop settings and reviews" "$(as anon '' 'select (select count(*) from store_settings)||$$/$$||(select count(*) from reviews)')" "1/1"
eq "typo search works" "$(as anon '' "select slug from search_products_fuzzy('Pub',5)")" "pub"
eq "can run only the two search functions" "$(CAN_RUN anon '')" "log_search_miss search_products_fuzzy "

person() { # label uid: what any signed-in person, staff included, can do directly
  NO_READS "$1: can't read anything private" authenticated $2 ${PRIVATE/admin_users /}
  DO_WRITES "$1: can't change shop data, orders or staff (reviews below)" authenticated $2 $PRIVATE ${CATALOG/reviews /} orders order_items loyalty_ledger
  denied "$1: can't read staff roles" "$(as authenticated $2 'select role,permissions from admin_users')"
  denied "$1: can't read staff notes on orders" "$(as authenticated $2 'select notes from orders')"
  eq "$1: sees no drafts" "$(as authenticated $2 'select string_agg(sku,$$,$$) from product_variants')" "P"
  denied "$1: can't change own email" "$(as authenticated $2 "update customers set email='z@z.z'")"
  denied "$1: can't unblock themselves" "$(as authenticated $2 "update customers set is_blocked=false")"
  denied "$1: can't make themselves admin" "$(as authenticated $2 "insert into admin_users(id,role) values('$2','admin') on conflict(id) do update set role='admin'")"
  eq "$1: runs only the shop's public functions" "$(CAN_RUN authenticated $2)" "claim_guest_orders is_admin log_search_miss search_products_fuzzy "
}
echo "== $kind: customer"; person customer $A
eq "reads own order, items, points, address" "$(as authenticated $A 'select (select order_number from orders)||(select count(*) from order_items)||(select sum(points) from loyalty_ledger)||(select city from addresses)')" "WS-A110Colombo"
eq "points history with order number works" "$(as authenticated $A 'select count(*) from loyalty_ledger l left join orders o on o.id=l.order_id')" "1"
eq "another customer sees none of it" "$(as authenticated $C 'select (select count(*) from orders)+(select count(*) from order_items)+(select count(*) from loyalty_ledger)+(select count(*) from addresses)')" "0"
eq "sees only own account" "$(as authenticated $C 'select email from customers')" "c@example.test"
as authenticated $C "update customers set full_name='Hacked'" >/dev/null; eq "profile edit changes only own row" "$(q "select string_agg(email,',') from customers where full_name='Hacked'")" "c@example.test"
eq "sees no staff rows" "$(as authenticated $C 'select count(id) from admin_users')" "0"
eq "wishlist works" "$(as authenticated $C "insert into wishlists(customer_id,product_id) values('$C','$PR') on conflict(customer_id,product_id) do update set product_id=excluded.product_id"; as authenticated $C 'select count(*) from wishlists')" "1"
has "can't add an address for someone else" "$(as authenticated $C "insert into addresses(customer_id,full_name,phone,line1,city) values('$A','x','x','x','x')")" "row-level security"
has "can't review as someone else" "$(as authenticated $C "insert into reviews(product_id,customer_id,rating) values('$DR','$A',5)")" "row-level security"
as authenticated $C "insert into reviews(product_id,customer_id,rating,is_approved) values('$PR','$C',1,true)" >/dev/null
eq "own review always waits for approval" "$(q "select is_approved from reviews where customer_id='$C'")" "f"
eq "helpful vote works" "$(as authenticated $C "insert into review_votes(review_id,customer_id) values('$RV','$C')"; q "select helpful_count from reviews where id='$RV'")" "1"
q "delete from reviews where customer_id='$C'; update customers set is_blocked=true where id='$C'" >/dev/null
has "blocked customer can't review directly" "$(as authenticated $C "insert into reviews(product_id,customer_id,rating) values('$PR','$C',1)")" "row-level security"
echo "== $kind: staff with every permission (direct access, bypassing the server)"; person staff $ST
eq "finds only their own staff row" "$(as authenticated $ST 'select id from admin_users')" "$ST"
eq "sees no customer orders directly" "$(as authenticated $ST 'select count(*) from orders')" "0"
eq "sees no other customers directly" "$(as authenticated $ST 'select email from customers')" "staff@example.test"
echo "== $kind: admin (direct access, bypassing the server)"; person admin $AD
eq "sees no customer orders directly" "$(as authenticated $AD 'select count(*) from orders')" "0"
echo "== $kind: the server"
eq "reads everything the admin pages need" "$(as service_role '' 'select (select count(*) from orders)||$$$$||(select count(*) from customers)||(select count(*) from products)||(select count(*) from promotions)||(select count(*) from admin_users)')" "14212"
eq "changes an order" "$(as service_role '' "update orders set total_minor=501 where id='$O' returning total_minor")" "501"
eq "adds to the audit log" "$(as service_role '' "insert into audit_logs(action,entity) values('t','t') returning action")" "t"
denied "can't rewrite the audit log" "$(as service_role '' "update audit_logs set action='x'")"
denied "can't delete from the audit log" "$(as service_role '' "delete from audit_logs")"
q "delete from orders; delete from products; delete from bundles; delete from school_book_lists; delete from promotions" >/dev/null
