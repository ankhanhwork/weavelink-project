-- Owner request 2026-12-17: a contract template is written in one language, Vietnamese or English; no bilingual templates.
-- The generated PDF (order summary, parties, payment and signatures) follows the template's language.
alter table app_private.contract_templates add column language text not null default 'vi' check (language in ('vi', 'en'));
-- Restoring an earlier version creates a new immutable version; keep its source for the audit trail.
alter table app_private.contract_template_versions add column restored_from_version integer check (restored_from_version is null or (restored_from_version >= 1 and restored_from_version < version));

-- The two bilingual templates (20261217120000) were never used by a contract; archive them so they cannot be chosen.
update app_private.contract_templates set status = 'Archived', archived_at = now(), version = version + 1, updated_at = now()
where template_id in (md5('contract-template:business:vi-en')::uuid, md5('contract-template:individual:vi-en')::uuid) and status <> 'Archived';

-- English B2B and B2C templates from docs/build/contract-templates/*.en.txt.
insert into app_private.contract_templates (template_id, name, status, latest_version, active_version, version, published_at, language) values
  (md5('contract-template:business:en')::uuid, 'Standard garment order contract (English)', 'Active', 1, 1, 1, now() - interval '1 minute', 'en'),
  (md5('contract-template:individual:en')::uuid, 'Garment order terms for individual customers (English)', 'Active', 1, 1, 1, now() - interval '1 minute', 'en');
insert into app_private.contract_template_versions (template_id, version, name, body) values
  (md5('contract-template:business:en')::uuid, 1, 'Standard garment order contract (English)', $en$Under the Civil Code No. 91/2015/QH13 and the Commercial Law No. 36/2005/QH11 of Vietnam, the parties agree on made-to-order garments under order {{order.id}}.

ARTICLE 1. PARTIES
1.1. Party A (the Buyer): {{buyer.legal_name}}, tax ID {{buyer.tax_id}}. Person confirming the contract: {{customer.full_name}}. Address and phone number are listed in the section "Parties and delivery".
1.2. Party B (the Manufacturer): DONY Garment Manufacturing Co., Ltd. Address: C2/1F Quach Dieu, Vinh Loc A, Binh Chanh, Ho Chi Minh City, Vietnam. Phone: +84 90 189 3234.
1.3. The person confirming the contract warrants that they are authorized to bind Party A.

ARTICLE 2. PRODUCTS
2.1. Party B makes {{product.name}} for Party A. Quantities by size are listed in the section "Products and value".
2.2. Approved design: {{order.design_version_id}}. Source design request, if any: {{order.source_design_request_id}}.
2.3. Approved physical sample: {{order.approved_sample_id}}. If the order has no physical sample, the approved design is the reference.
2.4. Party B supplies the materials and trims.

ARTICLE 3. QUALITY
3.1. Delivered goods must be new and match the product, material, design, quantity and approved sample (if any).
3.2. Size variation follows the tolerance stated in the product size chart.
3.3. Any change to design, material, quantity or price needs Party A's approval again before production.

ARTICLE 4. CONTRACT VALUE
4.1. Merchandise: {{order.merchandise_vnd}}. Design service fee: {{order.design_fee_vnd}}. Shipping: {{order.shipping_vnd}}. Discount: {{order.discount_vnd}}. Tax: {{order.tax_vnd}}. Any sample fee is listed in the section "Products and value".
4.2. Total contract value: {{order.total_vnd}}. Party B may not add charges outside this contract.

ARTICLE 5. PAYMENT
5.1. After signing, Party A pays an advance of {{order.deposit_percent}}, equal to {{order.deposit_due_vnd}}. The advance is deducted from the total contract value.
5.2. The balance is due 7 calendar days after Party A confirms receipt, or after the system confirms receipt automatically 3 days after Dony verifies delivery. The amount is listed in the section "Payment and confirmation".
5.3. Party A pays in Vietnamese dong using the payment method shown on the order page.
5.4. If payment is overdue, Party B sends a reminder and charges no late fee.

ARTICLE 6. PRODUCTION AND DELIVERY
6.1. Party B starts production only after the contract is signed and the advance is verified.
6.2. Standard option: production within 7 calendar days after the advance is verified. Flexible option: the periods in the section "Production terms" apply. Shipping time is separate.
6.3. Delivery address: {{shipping_address}}.
6.4. Party A checks the quantity and condition of the goods on delivery, then confirms receipt in the system.
6.5. Party B bears the risk of loss or damage until the goods are delivered to Party A.

ARTICLE 7. LATE DELIVERY
7.1. If a delay is likely, Party B promptly tells Party A the reason and the new expected date.
7.2. Party A may grant more time. If Party B still has not finished by the end of that extension, Party A may terminate the contract, recover payments for undelivered goods and claim damages.

ARTICLE 8. DEFECTIVE GOODS
8.1. Party A reports missing, incorrect or defective goods within 7 working days after receipt, with photos and quantities.
8.2. If Party B is at fault, Party B repairs, remakes or replaces the goods at its own cost, including shipping. The parties agree on the completion time in writing.

ARTICLE 9. DESIGNS, LOGOS AND CONFIDENTIALITY
9.1. Party A warrants that it has the right to use the logos, images and content it provides.
9.2. Party B uses this content only to fulfill the order and may not supply products bearing Party A's logo to others without Party A's consent.
9.3. Each party keeps the other party's information confidential, unless the law requires disclosure.

ARTICLE 10. CANCELLATION AND TERMINATION
10.1. Party A may cancel before the order enters production. Party B refunds 100% of the amount paid to the original payment method, with no cancellation fee.
10.2. Once production has started, Party A may not cancel only because its needs have changed. Party A's rights if Party B breaches the contract are not affected.
10.3. If Party B cannot fulfill the order through its own fault, Party B refunds payments for the unperformed part and compensates damage under the law.

ARTICLE 11. BREACH AND FORCE MAJEURE
11.1. The party in breach is liable and compensates damage under the law.
11.2. Force majeure is an objective event that could not be foreseen and cannot be remedied even though all necessary measures have been taken.
11.3. The affected party promptly notifies the other. The parties agree on a new schedule, or terminate the contract with a refund for the unperformed part.

ARTICLE 12. DISPUTES
Vietnamese law governs this contract. The parties first try to negotiate. If they cannot agree, either party may bring the matter to a competent court in Vietnam.

ARTICLE 13. EFFECT
13.1. The contract takes effect when Party A confirms acceptance in the system and ends when delivery, payment and the handling of defective goods are complete.
13.2. Confirmation in the system is not a certified digital signature. Both parties can view and download the confirmed contract.
13.3. Changes after signing need both parties' written agreement.$en$),
  (md5('contract-template:individual:en')::uuid, 1, 'Garment order terms for individual customers (English)', $en$Under the Civil Code No. 91/2015/QH13 and the Law on Protection of Consumer Rights No. 19/2023/QH15 of Vietnam, the parties agree on made-to-order garments under order {{order.id}}.

ARTICLE 1. PARTIES
1.1. Customer: {{buyer.legal_name}}. Person confirming: {{customer.full_name}}. Address and phone number are listed in the section "Parties and delivery".
1.2. Manufacturer: DONY Garment Manufacturing Co., Ltd. ("Dony"). Address: C2/1F Quach Dieu, Vinh Loc A, Binh Chanh, Ho Chi Minh City, Vietnam. Phone: +84 90 189 3234.

ARTICLE 2. PRODUCTS
2.1. Dony custom-makes {{product.name}} for the Customer using design {{order.design_version_id}}. The goods are made in Vietnam. Quantities by size are listed in the section "Products and value".
2.2. Approved physical sample: {{order.approved_sample_id}}. If the Customer chose no physical sample, the approved design is the reference.
2.3. Delivered goods must be new and match the material, design, quantity and approved sample (if any). Size variation follows the tolerance stated in the product size chart.

ARTICLE 3. PRICE
3.1. Merchandise: {{order.merchandise_vnd}}. Design service fee: {{order.design_fee_vnd}}. Shipping: {{order.shipping_vnd}}. Discount: {{order.discount_vnd}}. Tax: {{order.tax_vnd}}. Any sample fee is listed in the section "Products and value".
3.2. Total payable by the Customer: {{order.total_vnd}}. Dony may not raise the price or add charges after the Customer confirms.

ARTICLE 4. PAYMENT
4.1. After confirming these terms, the Customer pays an advance of {{order.deposit_percent}}, equal to {{order.deposit_due_vnd}}. The advance is deducted from the total payable.
4.2. The balance is due 7 calendar days after the Customer confirms receipt, or after the system confirms receipt automatically 3 days after Dony verifies delivery. The amount is listed in the section "Payment and confirmation".
4.3. The Customer pays in Vietnamese dong using the payment method shown on the order page.
4.4. If payment is overdue, Dony sends a reminder and charges no late fee.

ARTICLE 5. PRODUCTION AND DELIVERY
5.1. Dony starts production after the Customer confirms these terms and the advance is verified.
5.2. Standard option: production within 7 calendar days after the advance is verified. Flexible option: the periods in the section "Production terms" apply. Shipping time is separate.
5.3. Delivery address: {{shipping_address}}. The Customer should check the quantity and condition of the goods on delivery.
5.4. Dony bears the risk of loss or damage until the goods are delivered to the Customer.
5.5. If a delay is likely, Dony promptly gives the new expected date. The Customer may grant more time. If Dony still has not finished by the end of that extension, the Customer may terminate the order, recover payments for undelivered goods and claim damages.

ARTICLE 6. DEFECTS, EXCHANGES AND RETURNS
6.1. The Customer should report missing, incorrect or defective goods within 7 working days after receipt, with photos, so Dony can act quickly. Reporting later does not remove the Customer's legal rights.
6.2. If Dony is at fault, Dony repairs, remakes or replaces the goods and pays all costs, including shipping.
6.3. Because the goods are custom-made, Dony does not accept exchanges or returns only because the Customer changes their mind after production.

ARTICLE 7. CANCELLATION AND TERMINATION
7.1. The Customer may cancel before the order enters production. Dony refunds 100% of the amount paid to the original payment method, with no cancellation fee.
7.2. Once production has started, the Customer may not cancel only because they change their mind. All legal rights to terminate, receive a refund and claim damages remain.
7.3. If Dony gives inaccurate or incomplete mandatory information, the Customer may terminate within 30 days after the contract is made, free of charge except for goods already used. Dony refunds the Customer within 30 days after the termination notice.
7.4. If Dony cannot fulfill the order through its own fault, Dony refunds payments for the unperformed part and compensates damage under the law.

ARTICLE 8. DESIGNS AND PERSONAL DATA
8.1. The Customer warrants that they have the right to use the images and content provided for printing or embroidery.
8.2. Dony uses the Customer's designs and personal data only to fulfill the order and its legal obligations.
8.3. Dony protects the Customer's personal data. The Customer may ask to view, correct or delete it as the law provides.

ARTICLE 9. FORCE MAJEURE
9.1. Force majeure is an objective event that could not be foreseen and cannot be remedied even though all necessary measures have been taken.
9.2. If such an event delays the order, Dony promptly notifies the Customer so the parties can agree on a new date or terminate the order. On termination, Dony refunds payments for the unperformed part.

ARTICLE 10. COMPLAINTS AND DISPUTES
10.1. The Customer may send complaints by phone, to the address in Article 1 or through the Contact page. Dony receives the complaint and starts negotiation within 7 working days.
10.2. The Customer may choose negotiation, mediation, arbitration or court under Vietnamese law. A term with more than one meaning is interpreted in the Customer's favor.

ARTICLE 11. EFFECT
11.1. The Customer may read all terms, ask Dony questions and download the PDF before confirming.
11.2. These terms take effect when the Customer confirms acceptance in the system and end when delivery, payment and the handling of defective goods are complete. This confirmation is not a certified digital signature.
11.3. Dony may not change the terms unilaterally after the Customer confirms. If the Customer loses their copy, Dony provides another within 7 working days after the request.$en$);
