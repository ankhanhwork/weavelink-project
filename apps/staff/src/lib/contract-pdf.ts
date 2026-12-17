import "server-only";
import {join} from "node:path";
import {existsSync} from "node:fs";
import {readFile} from "node:fs/promises";
import fontkit from "@pdf-lib/fontkit";
import {PDFDocument,StandardFonts,rgb,type PDFFont,type PDFPage} from "pdf-lib";

const localFontDir=join(process.cwd(),"node_modules","@fontsource","noto-sans","files");
const fontDir=existsSync(localFontDir)?localFontDir:join(process.cwd(),"..","..","node_modules","@fontsource","noto-sans","files");
const fontFiles=(weight:number)=>[`noto-sans-latin-${weight}-normal.woff`,`noto-sans-vietnamese-${weight}-normal.woff`].map(f=>readFile(join(fontDir,f)));
const regularFonts=fontFiles(400),boldFonts=fontFiles(700);

export type ContractLanguage="vi"|"en";
export type ContractSnapshot={orderNumber:string;buyerName:string;buyerType:string;taxId:string;billingAddress:string;recipient:string;phone:string;deliveryAddress:string;product:string;sku:string;designVersion:string;sampleCycle:number;quantities:Record<string,number>;merchandiseVnd:number;designFeeVnd:number;sampleFeeVnd?:number;shippingVnd:number;discountVnd:number;taxVnd:number;totalVnd:number;depositPercent:number;generatedAt:string;
 // MFG-09: render the accepted standard/flexible production terms from the order snapshot (MFG-10 BR-001/002).
 productionTerms?:{kind:"Standard"}|{kind:"Flexible";policyVersion:string};
 // MFG-09 FR-006: plain-text clauses from the selected template version, already filled from this snapshot.
 templateTerms?:{name:string;version:number;text:string};
 // Owner request 2026-12-17: the whole PDF follows the template's language. Older snapshots have none and stay Vietnamese.
 language?:ContractLanguage;contractVersion?:number;
 // Template editor previews carry a watermark so they cannot be mistaken for a contract.
 preview?:boolean};

// Seller details as written in the approved B2B/B2C templates (docs/build/contract-templates).
const SELLER={name:"DONY Garment Manufacturing Co., Ltd.",address:{vi:"C2/1F Quách Điêu, Vĩnh Lộc A, Bình Chánh, TP. Hồ Chí Minh",en:"C2/1F Quach Dieu, Vinh Loc A, Binh Chanh, Ho Chi Minh City, Vietnam"},phone:"090 189 3234"};
const T={
 vi:{title:"HỢP ĐỒNG ĐẶT MAY",subtitle:"Theo đơn đặt may trên hệ thống WeaveLink",
  order:"Thông tin đơn hàng",orderNo:"Mã đơn",contractVersion:"Phiên bản hợp đồng",created:"Ngày lập",design:"Thiết kế đã duyệt",sample:"Mẫu đã duyệt",cycle:"Chu kỳ",noSample:"Không may mẫu (theo thiết kế đã duyệt)",
  parties:"Các bên và giao hàng",seller:"Bên B · Bên nhận may",buyer:"Bên A · Bên đặt may",tax:"Mã số thuế",billing:"Địa chỉ thanh toán",recipient:"Người nhận",phone:"Điện thoại",delivery:"Địa chỉ giao",
  products:"Sản phẩm và giá trị",product:"Sản phẩm",qty:"Số lượng",merch:"Tiền hàng",designFee:"Phí dịch vụ thiết kế",sampleFee:"Phí áo mẫu",shipping:"Vận chuyển",discount:"Giảm giá",taxDemo:"Thuế",total:"TỔNG CỘNG",
  production:"Điều khoản sản xuất",plan:"Phương án",flexible:"Sản xuất linh hoạt · chính sách",incentive:"Ưu đãi linh hoạt",incentiveNote:"(5% tiền hàng, tối đa 250.000 VND)",wait:"Thời gian chờ ghép",waitV:"7 ngày làm việc (thứ 2–6) từ ngày sẵn sàng",make:"Thời gian sản xuất",makeV:"8–14 ngày làm việc sau thời gian chờ",deadline:"Hạn hoàn thành tối đa",deadlineV:"Ngày làm việc thứ 21 tính từ ngày sẵn sàng",readyNote:"Ngày sẵn sàng là ngày xác nhận tiền cọc (sau khi duyệt mẫu và ký hợp đồng); cuối tuần tính sang thứ 2. Giao hàng tính riêng.",
  payment:"Thanh toán",deposit:"Tạm ứng",balance:"Còn lại",due:"Hạn thanh toán",dueV:"Trong 7 ngày lịch từ khi xác nhận đã nhận hàng",termsNote:"Điều khoản chi tiết của hợp đồng bắt đầu từ trang 2.",
  terms:"Điều khoản hợp đồng",template:"Mẫu",version:"phiên bản",sign:"Xác nhận của các bên",
  signIntro:"Bên A xác nhận đã đọc toàn bộ hợp đồng và các snapshot đơn hàng, và đồng ý các điều khoản trên bằng xác nhận điện tử trên hệ thống WeaveLink. Hệ thống lưu mã SHA-256 của tệp PDF này cùng thời điểm xác nhận.",
  buyerSign:"ĐẠI DIỆN BÊN A",sellerSign:"ĐẠI DIỆN BÊN B",name:"Người đại diện",date:"Ngày xác nhận",page:"Trang",watermark:"BẢN XEM TRƯỚC",previewNote:"Bản xem trước mẫu hợp đồng, không dùng để ký."},
 en:{title:"GARMENT MANUFACTURING CONTRACT",subtitle:"For a made-to-order request placed in the WeaveLink system",
  order:"Order information",orderNo:"Order number",contractVersion:"Contract version",created:"Issued on",design:"Approved design",sample:"Approved sample",cycle:"Cycle",noSample:"No physical sample (approved design applies)",
  parties:"Parties and delivery",seller:"Party B · Manufacturer",buyer:"Party A · Buyer",tax:"Tax ID",billing:"Billing address",recipient:"Recipient",phone:"Phone",delivery:"Delivery address",
  products:"Products and value",product:"Product",qty:"Quantity",merch:"Merchandise",designFee:"Design service fee",sampleFee:"Sample fee",shipping:"Shipping",discount:"Discount",taxDemo:"Tax",total:"TOTAL",
  production:"Production terms",plan:"Plan",flexible:"Flexible production · policy",incentive:"Flexible incentive",incentiveNote:"(5% of merchandise, up to 250,000 VND)",wait:"Merge waiting period",waitV:"7 working days (Mon–Fri) from the ready date",make:"Production time",makeV:"8–14 working days after the waiting period",deadline:"Latest completion",deadlineV:"21st working day from the ready date",readyNote:"The ready date is the day the deposit is confirmed (after sample approval and signing); weekends move to Monday. Delivery time is separate.",
  payment:"Payment",deposit:"Deposit",balance:"Balance",due:"Balance due",dueV:"Within 7 calendar days after receipt is confirmed",termsNote:"The detailed contract terms start on page 2.",
  terms:"Contract terms",template:"Template",version:"version",sign:"Confirmation by the parties",
  signIntro:"Party A confirms having read the whole contract and the order snapshots, and accepts these terms by electronic confirmation in the WeaveLink system. The system stores the SHA-256 hash of this PDF file with the time of confirmation.",
  buyerSign:"FOR PARTY A",sellerSign:"FOR PARTY B",name:"Representative",date:"Date confirmed",page:"Page",watermark:"PREVIEW",previewNote:"Template preview, not for signing."}} as const;

const BUYER_TYPES:Record<string,Record<ContractLanguage,string>>={BusinessBuyer:{vi:"Doanh nghiệp (B2B)",en:"Business (B2B)"},Individual:{vi:"Cá nhân (B2C)",en:"Individual (B2C)"},ResellerShop:{vi:"Cửa hàng bán lại",en:"Reseller shop"}};
export const buyerTypeLabel=(type:string,lang:ContractLanguage)=>BUYER_TYPES[type]?.[lang]??type;
export const formatVnd=(n:number,lang:ContractLanguage)=>`${n.toLocaleString(lang==="en"?"en-US":"vi-VN")} VND`;
// SR-002: timestamps are stored in UTC and shown in Asia/Ho_Chi_Minh.
const vietnamTime=(iso:string,lang:ContractLanguage)=>{const d=new Date(iso);return Number.isNaN(d.getTime())?iso:d.toLocaleString(lang==="en"?"en-GB":"vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});};

const W=595.28,H=841.89,M=48,TOP=785,BOTTOM=70,ink=rgb(.07,.15,.29),muted=rgb(.34,.40,.49),gold=rgb(.91,.65,.03),line=rgb(.85,.87,.9);

export async function renderContractPdf(data:ContractSnapshot){
 const money=[data.merchandiseVnd,data.designFeeVnd,data.shippingVnd,data.discountVnd,data.taxVnd,data.totalVnd];
 if(!data.orderNumber||!data.buyerName||!data.recipient||!money.every(Number.isSafeInteger)||!money.every(n=>n>=0)||!Number.isSafeInteger(data.sampleFeeVnd??0)||(data.sampleFeeVnd??0)<0||data.totalVnd!==data.merchandiseVnd+data.designFeeVnd+(data.sampleFeeVnd??0)+data.shippingVnd-data.discountVnd+data.taxVnd||!Number.isInteger(data.depositPercent)||data.depositPercent<0||data.depositPercent>100)throw new RangeError("Invalid contract snapshot");
 const lang:ContractLanguage=data.language==="en"?"en":"vi",t=T[lang],vnd=(n:number)=>formatVnd(n,lang);
 const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);
 const embed=(files:Promise<Buffer>[])=>Promise.all(files.map(async bytes=>pdf.embedFont(await bytes,{subset:true})));
 const [regular,bold]=await Promise.all([embed(regularFonts),embed(boldFonts)]),fallback=await pdf.embedFont(StandardFonts.Helvetica),logo=await pdf.embedFont(StandardFonts.HelveticaBold);
 // Noto latin + vietnamese subsets cover the text; Helvetica only catches anything outside them.
 const fontFor=(set:PDFFont[],ch:string)=>set.find(f=>f.getCharacterSet().includes(ch.codePointAt(0)!))??fallback;
 const width=(text:string,size:number,b=false)=>[...text].reduce((w,ch)=>w+fontFor(b?bold:regular,ch).widthOfTextAtSize(ch,size),0);
 let page:PDFPage=pdf.addPage([W,H]),y=TOP;
 const draw=(text:string,x:number,at:number,size=10,color=ink,b=false)=>{let cursor=x;for(const ch of [...text]){const font=fontFor(b?bold:regular,ch);page.drawText(ch,{x:cursor,y:at,size,font,color});cursor+=font.widthOfTextAtSize(ch,size);}};
 const wrap=(text:string,max:number,size:number,b=false)=>{const rows:string[]=[];for(const para of text.split(/\r?\n/)){let row="";for(const word of para.split(/\s+/).filter(Boolean)){const next=row?`${row} ${word}`:word;if(width(next,size,b)>max&&row){rows.push(row);row=word;}else row=next;}rows.push(row);}return rows;};
 const newPage=()=>{page=pdf.addPage([W,H]);y=TOP;};
 const room=(h:number)=>{if(y-h<BOTTOM)newPage();};
 // Label/value rows wrap long values (addresses, product names) instead of running off the page.
 const row=(label:string,value:string)=>{const rows=wrap(value||"—",W-2*M-190,9.5);room(rows.length*13+6);draw(label,M,y,9.5,muted);rows.forEach((r,i)=>draw(r,M+190,y-i*13,9.5,ink));y-=rows.length*13+6;};
 const section=(title:string)=>{room(60);y-=6;draw(title.toLocaleUpperCase(lang==="en"?"en-US":"vi-VN"),M,y,10,ink,true);page.drawRectangle({x:M,y:y-7,width:W-2*M,height:1,color:gold});y-=22;};
 const paragraph=(text:string,size=9,color=muted)=>{for(const r of wrap(text,W-2*M,size)){room(size+5);draw(r,M,y,size,color);y-=size+5;}};

 // Page 1: the order summary that works as the invoice part of the contract.
 page.drawText("DONY",{x:M,y,size:23,font:logo,color:ink});page.drawRectangle({x:M,y:y-8,width:60,height:3,color:gold});
 const ref=`${t.orderNo}: ${data.orderNumber}${data.contractVersion?` · ${t.contractVersion} ${data.contractVersion}`:""}`;draw(ref,W-M-width(ref,9),y+6,9,muted);
 y-=38;draw(t.title,M,y,14,ink,true);y-=16;paragraph(t.subtitle,9);y-=6;
 section(t.order);row(t.orderNo,data.orderNumber);row(t.created,vietnamTime(data.generatedAt,lang));row(t.design,data.designVersion);row(t.sample,data.sampleCycle?`${t.cycle} ${data.sampleCycle}`:t.noSample);
 section(t.parties);row(t.buyer,`${data.buyerName} · ${buyerTypeLabel(data.buyerType,lang)}`);row(t.tax,data.taxId||"—");row(t.billing,data.billingAddress);row(t.recipient,data.recipient);row(t.phone,data.phone);row(t.delivery,data.deliveryAddress);y-=4;row(t.seller,`${SELLER.name} · ${SELLER.address[lang]} · ${SELLER.phone}`);
 section(t.products);row(t.product,`${data.product} · ${data.sku}`);row(t.qty,Object.entries(data.quantities).map(([size,count])=>`${size}: ${count}`).join(" · "));row(t.merch,vnd(data.merchandiseVnd));row(t.designFee,vnd(data.designFeeVnd));if(data.sampleFeeVnd)row(t.sampleFee,vnd(data.sampleFeeVnd));row(t.shipping,vnd(data.shippingVnd));row(t.discount,vnd(data.discountVnd));row(t.taxDemo,vnd(data.taxVnd));
 room(24);page.drawRectangle({x:M,y:y-6,width:W-2*M,height:22,color:rgb(.96,.97,.98)});draw(t.total,M+8,y,11,ink,true);draw(vnd(data.totalVnd),M+190,y,11,ink,true);y-=30;
 // Standard contracts keep the existing layout; only accepted flexible terms add this section.
 if(data.productionTerms?.kind==="Flexible"){section(t.production);row(t.plan,`${t.flexible} ${data.productionTerms.policyVersion}`);row(t.incentive,`${vnd(data.discountVnd)} ${t.incentiveNote}`);row(t.wait,t.waitV);row(t.make,t.makeV);row(t.deadline,t.deadlineV);paragraph(t.readyNote);}
 section(t.payment);const deposit=Math.floor(data.totalVnd*data.depositPercent/100);row(t.deposit,`${data.depositPercent}% · ${vnd(deposit)}`);row(t.balance,vnd(data.totalVnd-deposit));row(t.due,t.dueV);
 // Page 2 onwards: the template's clauses, then the confirmation block.
 if(data.templateTerms){y-=4;paragraph(t.termsNote,9,ink);newPage();
  draw(t.terms.toLocaleUpperCase(lang==="en"?"en-US":"vi-VN"),M,y,12,ink,true);y-=16;draw(`${t.template}: ${data.templateTerms.name} · ${t.version} ${data.templateTerms.version}`,M,y,9,muted);page.drawRectangle({x:M,y:y-8,width:W-2*M,height:1,color:gold});y-=26;
  for(const para of data.templateTerms.text.split(/\r?\n/)){if(!para.trim()){y-=6;continue;}
   // Article headings ("ĐIỀU 1." / "ARTICLE 1." / all-caps lines) stand out and keep space above them.
   const heading=/^(ĐIỀU|ARTICLE|PHẦN|PART)\s+\S+/i.test(para.trim())||(para.trim().length<80&&para.trim()===para.trim().toLocaleUpperCase("vi-VN")&&/\p{L}/u.test(para));
   const size=heading?10:9.5,rows=wrap(para,W-2*M,size,heading);if(heading){room(40);y-=4;}
   for(const r of rows){room(size+5);draw(r,M,y,size,ink,heading);y-=size+5;}y-=heading?2:3;}}
 room(230);section(t.sign);paragraph(t.signIntro,9,ink);y-=10;
 const col=(W-2*M-20)/2;for(const [i,title] of [t.buyerSign,t.sellerSign].entries()){const x=M+i*(col+20);page.drawRectangle({x,y:y-92,width:col,height:100,borderColor:line,borderWidth:1});draw(title,x+10,y-8,9,ink,true);const party=wrap(i?SELLER.name:data.buyerName,col-20,9,true)[0];draw(party,x+10,y-26,9,ink,true);draw(`${t.name}: ______________________`,x+10,y-54,9,muted);draw(`${t.date}: ______________`,x+10,y-76,9,muted);}
 y-=104;
 const pages=pdf.getPages(),templateRef=data.templateTerms?` · ${t.template} ${data.templateTerms.name} v${data.templateTerms.version}`:"";
 for(const [index,p] of pages.entries()){page=p;
  // Horizontal and centred: rotated per-glyph text misplaces Vietnamese marks. Glyph by glyph so the Noto fonts cover them.
  if(data.preview){const size=54;let x=(W-width(t.watermark,size,true))/2;for(const ch of [...t.watermark]){const f=fontFor(bold,ch);p.drawText(ch,{x,y:H/2-size/2,size,font:f,color:gold,opacity:.1});x+=f.widthOfTextAtSize(ch,size);}draw(t.previewNote,M,40,8,gold);}
  p.drawRectangle({x:M,y:34,width:W-2*M,height:.6,color:line});
  const left=`WEAVELINK · ${data.orderNumber}${templateRef}`.slice(0,110),right=`${t.page} ${index+1}/${pages.length}`;draw(left,M,24,7.5,muted);draw(right,W-M-width(right,7.5),24,7.5,muted);}
 return Buffer.from(await pdf.save());
}
