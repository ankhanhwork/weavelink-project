import test from "node:test";
import assert from "node:assert/strict";
import {buyerInputErrors,citizenIdOk,cleanCitizenId,cleanPhone,cleanTaxId,fullAddress} from "../packages/domain/orders/buyer-input.ts";
import {findUnit,provinces,searchUnits,splitAddress,wardsOf} from "../packages/domain/address/units.ts";

const HCM="Thành phố Hồ Chí Minh";
const company={buyer_type:"BusinessBuyer",buyer_legal_name:"Công ty Mẫu",buyer_tax_id:"0000000000",billing_address:"1 Đường Mẫu",signer_position:"Giám đốc",contact_phone:"0900 000 000",contact_email:"buyer@example.com",recipient_name:"Người nhận mẫu",phone:"0900000000",address_line:"1 Đường Mẫu",ward:"Phường Sài Gòn",province:HCM,country:"VN"};
const {signer_position:_,...noSigner}=company,individual={...noSigner,buyer_type:"Individual",buyer_tax_id:""};

test("S30: a company gives tax ID and signer position, an individual neither",()=>{
 assert.deepEqual(buyerInputErrors(company),{});assert.deepEqual(buyerInputErrors(individual),{});
 assert.deepEqual(Object.keys(buyerInputErrors({...company,buyer_tax_id:" ",signer_position:undefined})),["buyer_tax_id","signer_position"]);
 assert.deepEqual(Object.keys(buyerInputErrors({...company,buyer_type:"ResellerShop"})),["buyer_type"]);
});
test("S30: contact and delivery fields are checked one by one",()=>{
 for(const [field,bad] of [["contact_phone","123"],["contact_phone",""],["contact_email","buyer"],["phone","abc12345"],["recipient_name","x".repeat(101)],["buyer_legal_name","x".repeat(201)],["country","US"],["province","TP.HCM"],["ward","Phường Ba Đình"],["address_line",5]])
  assert.deepEqual(Object.keys(buyerInputErrors({...company,[field]:bad})),[field],`${field}=${bad}`);
 assert.equal(cleanPhone("+84 (90) 000-00.00"),"+84900000000");
 assert.equal(fullAddress(company),`1 Đường Mẫu, Phường Sài Gòn, ${HCM}`);
});
test("S30: a company tax ID is 10 digits, or 10-3 for a branch",()=>{
 for(const ok of ["0101234567","0101234567-001"])assert.deepEqual(buyerInputErrors({...company,buyer_tax_id:ok}),{},ok);
 for(const bad of ["35etyewrt34","010123456","01012345678","0101234567-01","0101234567001"])assert.deepEqual(Object.keys(buyerInputErrors({...company,buyer_tax_id:bad})),["buyer_tax_id"],bad);
 assert.equal(cleanTaxId("0101 234.567"),"0101234567");assert.equal(cleanTaxId("0101234567001"),"0101234567-001");
});
test("S33: a citizen ID is exactly 12 digits and keeps its leading zero",()=>{
 assert.equal(cleanCitizenId("000 000 000 000"),"000000000000");
 assert.ok(citizenIdOk("000000000000"));for(const bad of ["","00000000000","0000000000000","00000000000a"])assert.ok(!citizenIdOk(bad));
});
test("S30: the address list is the 34 provinces and 3,321 communes, found without accents",()=>{
 assert.equal(provinces.length,34);assert.equal(provinces.reduce((n,p)=>n+wardsOf(p).length,0),3321);
 for(const p of provinces){const w=wardsOf(p);assert.equal(new Set(w).size,w.length,p);assert.ok(w.every(x=>/^(Phường|Xã|Đặc khu) \S/.test(x)),p);}
 for(const typed of ["hcm","ho chi minh","TP. Hồ Chí Minh","TP.HCM",HCM])assert.equal(findUnit(provinces,typed),HCM,typed);
 assert.equal(searchUnits(provinces,"da nang")[0],"Thành phố Đà Nẵng");assert.equal(searchUnits(wardsOf(HCM),"sai gon")[0],"Phường Sài Gòn");
 // Wards established in 2026; an address stored with the old commune name still finds its unit.
 for(const [p,wards] of [["Thành phố Đồng Nai",33],["Thành phố Bắc Ninh",45]])assert.equal(wardsOf(p).filter(w=>w.startsWith("Phường ")).length,wards,p);
 for(const n of ["Yên Phong","Tiên Du","Chi Lăng","Phù Lãng","Lương Tài","Gia Bình","Nhân Thắng","Hiệp Hòa","Bố Hạ","Lạng Giang","Kép","Lục Nam"])assert.equal(findUnit(wardsOf("Thành phố Bắc Ninh"),`Xã ${n}`),`Phường ${n}`);
 assert.equal(findUnit(provinces,"h"),undefined);assert.equal(findUnit(provinces,"Test City"),undefined);assert.deepEqual(wardsOf("toString"),[]);
});
test("S30: a stored address splits back into province, ward and street, and unknown parts stay visible",()=>{
 assert.deepEqual(splitAddress(fullAddress(company)),{province:HCM,ward:"Phường Sài Gòn",address_line:"1 Đường Mẫu"});
 assert.deepEqual(splitAddress("Tầng 2, 5 Đường Mẫu, Phường Cũ, Quận 1, TP.HCM"),{province:HCM,ward:"",address_line:"Tầng 2, 5 Đường Mẫu, Phường Cũ, Quận 1"});
 assert.deepEqual(splitAddress("1 Duong Mau"),{province:"",ward:"",address_line:"1 Duong Mau"});assert.deepEqual(splitAddress(""),{province:"",ward:"",address_line:""});
});
