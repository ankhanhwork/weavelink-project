-- BUG-73, owner request 2026-12-24: the cancellation clause follows MFG-06 BR-013 (fees already incurred are charged).
-- Text source: docs/build/contract-templates/. Published versions are immutable, so each Active template gets a new version; generated contracts keep theirs.
do $migration$
declare
  r record; t record; new_body text;
begin
  for r in select n.name, n.from_version, c.old_clause, c.new_clause from (values
    ('Hợp đồng đặt may tiêu chuẩn', 3, 'vi'),
    ('Điều khoản đặt may cho khách cá nhân', 3, 'vi'),
    ('Standard garment order contract (English)', 2, 'en'),
    ('Garment order terms for individual customers (English)', 2, 'en')
  ) as n(name, from_version, lang) join (values
    ('vi', $old$Bên A được hủy đơn trước khi đơn chuyển sang sản xuất. Bên B hoàn 100% số tiền đã thanh toán về phương thức thanh toán ban đầu và không trừ phí hủy.$old$,
           $new$Bên A được yêu cầu hủy đơn trước khi đơn chuyển sang sản xuất. Bên A chịu các khoản phí đã phát sinh, gồm phí dịch vụ thiết kế, phí áo mẫu và chi phí áo mẫu miễn phí đã gửi (nếu có); không tính phí giao áo mẫu. Các khoản này được trừ vào số tiền hoàn lại hoặc thu riêng khi hủy, và không thu hai lần. Bên B hoàn phần tiền còn lại về phương thức thanh toán ban đầu và không thu thêm phí hủy nào khác.$new$),
    ('en', $old$Party A may cancel before the order enters production. Party B refunds 100% of the amount paid to the original payment method, with no cancellation fee.$old$,
           $new$Party A may request cancellation before the order enters production. Party A bears the fees already incurred: the design service fee, the sample fee and the cost of a free sample already sent (if any); sample delivery is not charged. These fees are deducted from the refund or collected separately on cancellation, and are never charged twice. Party B refunds the remaining amount to the original payment method and charges no other cancellation fee.$new$)
  ) as c(lang, old_clause, new_clause) using (lang) loop
    -- Stops if someone edited the template meanwhile, instead of publishing over their text.
    select ct.template_id, v.body into strict t from app_private.contract_templates ct
      join app_private.contract_template_versions v on v.template_id = ct.template_id and v.version = ct.active_version
      where ct.name = r.name and ct.status = 'Active' and ct.latest_version = r.from_version and ct.active_version = r.from_version for update of ct;
    new_body := replace(t.body, r.old_clause, r.new_clause);
    if new_body = t.body then raise exception 'Clause not found in template %', r.name; end if;
    insert into app_private.contract_template_versions (template_id, version, name, body) values (t.template_id, r.from_version + 1, r.name, new_body);
    update app_private.contract_templates set latest_version = r.from_version + 1, active_version = r.from_version + 1, version = version + 1, published_at = now(), updated_at = now() where template_id = t.template_id;
  end loop;
end
$migration$;
