import "server-only";
import {join} from "node:path";
import {existsSync} from "node:fs";
import {readFile} from "node:fs/promises";
import fontkit from "@pdf-lib/fontkit";
import {PDFDocument,StandardFonts,rgb,type PDFFont,type PDFPage} from "pdf-lib";
import {vndInWords} from "./money-words.ts";
import {sizeEntries} from "../../../../packages/domain/orders/model.ts";

const localFontDir=join(process.cwd(),"node_modules","@fontsource","tinos","files");
const fontDir=existsSync(localFontDir)?localFontDir:join(process.cwd(),"..","..","node_modules","@fontsource","tinos","files");
// Tinos has the same metrics as Times New Roman, the usual typeface of Vietnamese contracts.
const fontFiles=(style:string)=>[`tinos-latin-${style}.woff`,`tinos-vietnamese-${style}.woff`].map(f=>readFile(join(fontDir,f)));
const regularFonts=fontFiles("400-normal"),boldFonts=fontFiles("700-normal"),italicFonts=fontFiles("400-italic");

export type ContractLanguage="vi"|"en";
export type ContractSnapshot={orderNumber:string;buyerName:string;buyerType:string;taxId:string;billingAddress:string;recipient:string;phone:string;contactPhone?:string;email?:string;signerPosition?:string;citizenId?:string;deliveryAddress:string;product:string;sku:string;designVersion:string;sampleCycle:number;quantities:Record<string,number>;merchandiseVnd:number;designFeeVnd:number;sampleFeeVnd?:number;shippingVnd:number;discountVnd:number;taxVnd:number;totalVnd:number;depositPercent:number;generatedAt:string;
 // MFG-09: render the accepted standard/flexible production terms from the order snapshot (MFG-10 BR-001/002).
 productionTerms?:{kind:"Standard"}|{kind:"Flexible";policyVersion:string}|{kind:"Batch";officialDate:string};
 // MFG-09 FR-006: plain-text clauses from the selected template version, already filled from this snapshot.
 templateTerms?:{name:string;version:number;text:string};
 // Owner request 2026-12-17: the whole PDF follows the template's language. Older snapshots have none and stay Vietnamese.
 language?:ContractLanguage;contractVersion?:number;
 // The account holder who confirms the contract for Party A.
 representative?:string;
 // Template editor previews carry a watermark so they cannot be mistaken for a contract.
 preview?:boolean};

// Seller details as written in the approved B2B/B2C templates (docs/build/contract-templates).
const SELLER={name:"DONY Garment Manufacturing Co., Ltd.",address:{vi:"C2/1F Quách Điêu, Vĩnh Lộc A, Bình Chánh, TP. Hồ Chí Minh",en:"C2/1F Quach Dieu, Vinh Loc A, Binh Chanh, Ho Chi Minh City, Vietnam"},phone:"090 189 3234"};
const T={
 vi:{nation:"CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",motto:"Độc lập - Tự do - Hạnh phúc",title:"HỢP ĐỒNG ĐẶT MAY",no:"Số",version:"Phiên bản",
  made:(d:string,m:string,y:string)=>`Hợp đồng này được lập ngày ${d} tháng ${m} năm ${y} trên hệ thống WeaveLink, giữa các bên sau đây:`,
  partyA:"BÊN A (BÊN ĐẶT MAY)",partyB:"BÊN B (BÊN NHẬN MAY)",company:"Tên doanh nghiệp",person:"Họ và tên",address:"Địa chỉ",phone:"Điện thoại",email:"Email",citizenId:"Số CCCD",tax:"Mã số thuế",rep:"Người đại diện",position:"Chức vụ",confirmer:"Người xác nhận",receiver:"Người nhận hàng",
  agree:"Hai bên thống nhất ký kết hợp đồng với các điều khoản sau:",
  cols:["STT","Tên hàng hóa, dịch vụ","ĐVT","Số lượng","Đơn giá (VND)","Thành tiền (VND)"],unit:"Chiếc",service:"Lần",sku:"Mã hàng",sizes:"Size",designFee:"Phí dịch vụ thiết kế",sampleFee:"Phí áo mẫu",shipping:"Phí vận chuyển",discount:"Giảm giá",taxRow:"Thuế",total:"TỔNG CỘNG",words:"Bằng chữ",
  flexible:"Điều khoản sản xuất linh hoạt",flexibleRows:(policy:string,incentive:string)=>[`Chính sách áp dụng: ${policy}. Ưu đãi: ${incentive} (5% tiền hàng, tối đa 250.000 VND), đã trừ trong bảng trên.`,"Thời gian chờ ghép: 7 ngày làm việc (thứ 2–6) từ ngày sẵn sàng. Thời gian sản xuất: 8–14 ngày làm việc sau thời gian chờ.","Hạn hoàn thành tối đa: ngày làm việc thứ 21 tính từ ngày sẵn sàng.","Ngày sẵn sàng là ngày xác nhận tiền tạm ứng (sau khi duyệt mẫu và ký hợp đồng); cuối tuần tính sang thứ 2. Thời gian giao hàng tính riêng."],
  signIntro:"Bên A ký hợp đồng bằng xác nhận điện tử trên hệ thống WeaveLink. Hệ thống lưu mã SHA-256 của tệp PDF này cùng thời điểm xác nhận.",
  signA:"ĐẠI DIỆN BÊN A",signPerson:"BÊN A",signB:"ĐẠI DIỆN BÊN B",hintA:"(Ký, ghi rõ họ tên, đóng dấu nếu có)",hintPerson:"(Ký, ghi rõ họ tên)",hintB:"(Ký, ghi rõ họ tên, đóng dấu)",
  template:"Mẫu",templateVersion:"bản",page:"Trang",watermark:"BẢN XEM TRƯỚC",previewNote:"Bản xem trước mẫu hợp đồng, không dùng để ký."},
 en:{nation:"THE SOCIALIST REPUBLIC OF VIETNAM",motto:"Independence - Freedom - Happiness",title:"GARMENT MANUFACTURING CONTRACT",no:"No.",version:"Version",
  made:(d:string,m:string,y:string)=>`This contract is made on ${new Date(Date.UTC(+y,+m-1,+d)).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"})} in the WeaveLink system, between the following parties:`,
  partyA:"PARTY A (THE BUYER)",partyB:"PARTY B (THE MANUFACTURER)",company:"Company name",person:"Full name",address:"Address",phone:"Phone",email:"Email",citizenId:"Citizen ID",tax:"Tax ID",rep:"Representative",position:"Position",confirmer:"Confirmed by",receiver:"Recipient",
  agree:"The parties agree to enter into this contract on the following terms:",
  cols:["No.","Goods and services","Unit","Quantity","Unit price (VND)","Amount (VND)"],unit:"Piece",service:"Service",sku:"SKU",sizes:"Size",designFee:"Design service fee",sampleFee:"Sample fee",shipping:"Shipping",discount:"Discount",taxRow:"Tax",total:"TOTAL",words:"In words",
  flexible:"Flexible production terms",flexibleRows:(policy:string,incentive:string)=>[`Policy: ${policy}. Incentive: ${incentive} (5% of merchandise, up to 250,000 VND), already deducted in the table above.`,"Merge waiting period: 7 working days (Mon–Fri) from the ready date. Production time: 8–14 working days after the waiting period.","Latest completion: the 21st working day from the ready date.","The ready date is the day the advance is confirmed (after sample approval and signing); weekends move to Monday. Delivery time is separate."],
  signIntro:"Party A signs this contract by electronic confirmation in the WeaveLink system. The system stores the SHA-256 hash of this PDF file with the time of confirmation.",
  signA:"FOR PARTY A",signPerson:"PARTY A",signB:"FOR PARTY B",hintA:"(Signature, full name, stamp if any)",hintPerson:"(Signature, full name)",hintB:"(Signature, full name, stamp)",
  template:"Template",templateVersion:"v",page:"Page",watermark:"PREVIEW",previewNote:"Template preview, not for signing."}} as const;

const BUYER_TYPES:Record<string,Record<ContractLanguage,string>>={BusinessBuyer:{vi:"Doanh nghiệp (B2B)",en:"Business (B2B)"},Individual:{vi:"Cá nhân (B2C)",en:"Individual (B2C)"},ResellerShop:{vi:"Cửa hàng bán lại",en:"Reseller shop"}};
export const buyerTypeLabel=(type:string,lang:ContractLanguage)=>BUYER_TYPES[type]?.[lang]??type;
export const formatVnd=(n:number,lang:ContractLanguage)=>`${n.toLocaleString(lang==="en"?"en-US":"vi-VN")} VND`;
// SR-002: timestamps are stored in UTC; the contract date is the Asia/Ho_Chi_Minh day. en-CA gives yyyy-mm-dd.
const vietnamDay=(iso:string)=>{const d=new Date(iso);return (Number.isNaN(d.getTime())?iso.slice(0,10):d.toLocaleDateString("en-CA",{timeZone:"Asia/Ho_Chi_Minh"})).split("-");};

const W=595.28,H=841.89,M=62,CW=W-2*M,TOP=778,BOTTOM=66,SIZE=11.5,LEAD=16,ink=rgb(0,0,0),muted=rgb(.35,.35,.35),gold=rgb(.91,.65,.03);
const DOTS="…………………………";
const isHeading=(p:string)=>/^(ĐIỀU|ARTICLE|PHẦN|PART)\s+\S+/i.test(p)||(p.length<80&&p===p.toLocaleUpperCase("vi-VN")&&/\p{L}/u.test(p));

export async function renderContractPdf(data:ContractSnapshot){
 const money=[data.merchandiseVnd,data.designFeeVnd,data.shippingVnd,data.discountVnd,data.taxVnd,data.totalVnd];
 if(!data.orderNumber||!data.buyerName||!data.recipient||!money.every(Number.isSafeInteger)||!money.every(n=>n>=0)||!Number.isSafeInteger(data.sampleFeeVnd??0)||(data.sampleFeeVnd??0)<0||data.totalVnd!==data.merchandiseVnd+data.designFeeVnd+(data.sampleFeeVnd??0)+data.shippingVnd-data.discountVnd+data.taxVnd||!Number.isInteger(data.depositPercent)||data.depositPercent<0||data.depositPercent>100)throw new RangeError("Invalid contract snapshot");
 const lang:ContractLanguage=data.language==="en"?"en":"vi",t=T[lang],vnd=(n:number)=>formatVnd(n,lang);
 const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);
 const embed=(files:Promise<Buffer>[])=>Promise.all(files.map(async bytes=>pdf.embedFont(await bytes,{subset:true})));
 const [regular,bold,italic]=await Promise.all([embed(regularFonts),embed(boldFonts),embed(italicFonts)]),fallback=await pdf.embedFont(StandardFonts.TimesRoman);
 // The latin + vietnamese subsets cover the text; Times only catches anything outside them.
 const charsets=new Map([...regular,...bold,...italic].map(f=>[f,new Set(f.getCharacterSet())]));
 const fontFor=(set:PDFFont[],ch:string)=>set.find(f=>charsets.get(f)!.has(ch.codePointAt(0)!))??fallback;
 const width=(text:string,size:number,set=regular)=>[...text].reduce((w,ch)=>w+fontFor(set,ch).widthOfTextAtSize(ch,size),0);
 let page:PDFPage=pdf.addPage([W,H]),y=TOP;
 const draw=(text:string,x:number,at:number,size=SIZE,set=regular,color=ink)=>{let cursor=x;for(const ch of [...text]){const font=fontFor(set,ch);page.drawText(ch,{x:cursor,y:at,size,font,color});cursor+=font.widthOfTextAtSize(ch,size);}};
 const centered=(text:string,at:number,size:number,set=regular,x=M,w=CW)=>draw(text,x+(w-width(text,size,set))/2,at,size,set);
 // A word wider than the column (a long code) is cut so it cannot run off the page or into the next table cell.
 const wrap=(text:string,max:number,size:number,set=regular)=>{const rows:string[]=[];let row="";for(let word of text.split(/\s+/).filter(Boolean)){const next=row?`${row} ${word}`:word;if(width(next,size,set)<=max){row=next;continue;}if(row)rows.push(row);while(width(word,size,set)>max){let n=word.length-1;while(n>1&&width(word.slice(0,n),size,set)>max)n--;rows.push(word.slice(0,n));word=word.slice(n);}row=word;}rows.push(row);return rows;};
 const room=(h:number)=>{if(y-h<BOTTOM){page=pdf.addPage([W,H]);y=TOP;}};
 // Justified like a printed contract; the last line of a paragraph stays left-aligned.
 const paragraph=(text:string,set=regular,indent=0)=>{const rows=wrap(text,CW-indent,SIZE,set);rows.forEach((r,i)=>{room(LEAD);const words=r.split(" "),last=i===rows.length-1;
  if(last||words.length<2)draw(r,M+indent,y,SIZE,set);else{const gap=(CW-indent-words.reduce((w,x)=>w+width(x,SIZE,set),0))/(words.length-1);let x=M+indent;for(const word of words){draw(word,x,y,SIZE,set);x+=width(word,SIZE,set)+gap;}}
  y-=LEAD;});y-=2;};
 const field=(label:string,value:string,set=regular)=>{const rows=wrap(value||DOTS,CW-118,SIZE,set);room(rows.length*LEAD);draw(label,M,y);draw(":",M+106,y);rows.forEach((r,i)=>draw(r,M+118,y-i*LEAD,SIZE,set));y-=rows.length*LEAD+1;};

 const person=data.buyerType==="Individual",signer=data.representative??"";
 centered(t.nation,y,13,bold);y-=17;centered(t.motto,y,13,bold);const mottoWidth=width(t.motto,13,bold);page.drawRectangle({x:(W-mottoWidth)/2,y:y-5,width:mottoWidth,height:.8,color:ink});
 y-=42;centered(t.title,y,16,bold);y-=18;centered(`${t.no}: ${data.orderNumber}/HĐĐM${data.contractVersion?` · ${t.version} ${data.contractVersion}`:""}`,y,SIZE,italic);y-=26;

 // The template's text before its first article is the legal basis; the parties and the goods table come from the order snapshot.
 const lines=(data.templateTerms?.text??"").split(/\r?\n/).map(l=>l.trim()),article=(l:string)=>/^(ĐIỀU|ARTICLE)\s+\S+/i.test(l);
 const first=lines.findIndex(article),basis=lines.slice(0,Math.max(0,first)),body=lines.slice(Math.max(0,first));
 for(const l of basis)if(l)paragraph(l,italic);
 y-=4;const [year,month,day]=vietnamDay(data.generatedAt);paragraph(t.made(day??"",month??"",year??""));y-=4;
 room(LEAD*5);draw(t.partyA,M,y,SIZE,bold);y-=LEAD+1;field(person?t.person:t.company,data.buyerName,bold);if(person&&data.citizenId)field(t.citizenId,data.citizenId);field(t.address,data.billingAddress||data.deliveryAddress);
 // Orders before 2026-12-18 only have the recipient's phone.
 field(t.phone,data.contactPhone??data.phone);if(data.email)field(t.email,data.email);
 if(!person||data.taxId)field(t.tax,data.taxId);
 if(person){if(signer&&signer!==data.buyerName)field(t.confirmer,signer);}else{field(t.rep,signer);field(t.position,data.signerPosition??"");}
 field(t.receiver,data.contactPhone?`${data.recipient} · ${data.phone}`:data.recipient);
 y-=6;room(LEAD*6);draw(t.partyB,M,y,SIZE,bold);y-=LEAD+1;field(t.company,SELLER.name,bold);field(t.address,SELLER.address[lang]);field(t.phone,SELLER.phone);field(t.tax,"");field(t.rep,"");field(t.position,"");
 y-=4;paragraph(t.agree);

 const goodsTable=()=>{
  const widths=[28,171,44,52,80,96],pieces=Object.values(data.quantities).reduce((a,b)=>a+b,0),num=(n:number)=>n.toLocaleString(lang==="en"?"en-US":"vi-VN");
  const unitPrice=pieces&&data.merchandiseVnd%pieces===0?num(data.merchandiseVnd/pieces):"—";
  const sizes=`${t.sizes}: ${sizeEntries(data.quantities).filter(([,n])=>n>0).map(([s,n])=>`${s}×${n}`).join(", ")}`;
  const fee=(label:string,amount:number,sign="")=>[label,t.service,"1",num(amount),sign+num(amount)];
  const rows=[[data.product,t.unit,num(pieces),unitPrice,num(data.merchandiseVnd)],...(data.designFeeVnd?[fee(t.designFee,data.designFeeVnd)]:[]),...(data.sampleFeeVnd?[fee(t.sampleFee,data.sampleFeeVnd)]:[]),fee(t.shipping,data.shippingVnd),...(data.discountVnd?[fee(t.discount,data.discountVnd,"-")]:[]),...(data.taxVnd?[fee(t.taxRow,data.taxVnd)]:[])];
  const size=10.5,lead=14,tableRow=(cells:string[][],set=regular,spans=widths,aligns=["c","l","c","c","r","r"])=>{const h=Math.max(...cells.map(c=>c.length))*lead+8;room(h);let x=M;cells.forEach((c,i)=>{page.drawRectangle({x,y:y-h,width:spans[i],height:h,borderColor:ink,borderWidth:.6});
   c.forEach((r,k)=>{const at=y-13-k*lead-(aligns[i]==="l"?0:(h-8-c.length*lead)/2),w=width(r,size,set);draw(r,aligns[i]==="l"?x+5:aligns[i]==="r"?x+spans[i]-5-w:x+(spans[i]-w)/2,at,size,set);});x+=spans[i];});y-=h;};
  room(150);y+=8;
  tableRow(t.cols.map((c,i)=>wrap(c,widths[i]-6,size,bold)),bold,widths,["c","c","c","c","c","c"]);
  rows.forEach((r,i)=>tableRow([[String(i+1)],[...wrap(r[0],widths[1]-10,size),...(i?[]:[`${t.sku}: ${data.sku}`,sizes].flatMap(s=>wrap(s,widths[1]-10,size)))],...r.slice(1).map(c=>[c])]));
  tableRow([[t.total],[num(data.totalVnd)]],bold,[CW-96,96],["c","r"]);
  y-=16;paragraph(`${t.words}: ${vndInWords(data.totalVnd,lang)}.`,italic);
  // Standard contracts need no extra block; only accepted flexible terms add this one.
  if(data.productionTerms?.kind==="Batch"){room(LEAD*3);y-=2;draw(lang==="en"?"Batch production terms":"Điều khoản sản xuất theo đợt",M,y,SIZE,bold);y-=LEAD+1;const d=data.productionTerms.officialDate.split("-").reverse().join("/");paragraph(lang==="en"?`- Official delivery date: ${d}.`:`- Ngày giao hàng chính thức: ${d}.`);}
  if(data.productionTerms?.kind==="Flexible"){room(LEAD*3);y-=2;draw(t.flexible,M,y,SIZE,bold);y-=LEAD+1;for(const r of t.flexibleRows(data.productionTerms.policyVersion,vnd(data.discountVnd)))paragraph(`- ${r}`);}
 };
 // The goods table closes the first article. Text without a second article still gets the table, at its end.
 let articles=0,tableDrawn=false;
 for(const l of body){if(!l)continue;const heading=isHeading(l);
  if(article(l)&&++articles===2){goodsTable();tableDrawn=true;}
  if(heading){y-=6;room(LEAD*3);}
  paragraph(l,heading?bold:regular,/^[a-zđ]\) /.test(l)?16:0);}
 if(!tableDrawn)goodsTable();

 // Keep the whole signature block on one page.
 y-=8;room(165);paragraph(t.signIntro,italic);y-=14;
 const col=CW/2;for(const [i,[title,hint,name]] of ([[person?t.signPerson:t.signA,person?t.hintPerson:t.hintA,signer||(person?data.buyerName:"")],[t.signB,t.hintB,""]] as const).entries()){const x=M+i*col;centered(title,y,SIZE,bold,x,col);centered(hint,y-LEAD,10.5,italic,x,col);centered(wrap(name||DOTS,col-10,SIZE,bold)[0],y-LEAD-72,SIZE,name?bold:regular,x,col);}

 const pages=pdf.getPages(),templateRef=data.templateTerms?` · ${t.template}: ${data.templateTerms.name}, ${t.templateVersion} ${data.templateTerms.version}`:"";
 for(const [index,p] of pages.entries()){page=p;
  // Horizontal and centred: rotated per-glyph text misplaces Vietnamese marks. Glyph by glyph so the embedded fonts cover them.
  if(data.preview){const size=54;let x=(W-width(t.watermark,size,bold))/2;for(const ch of [...t.watermark]){const f=fontFor(bold,ch);p.drawText(ch,{x,y:H/2-size/2,size,font:f,color:gold,opacity:.14});x+=f.widthOfTextAtSize(ch,size);}draw(t.previewNote,M,44,8.5,italic,muted);}
  const right=`${t.page} ${index+1}/${pages.length}`,rightWidth=width(right,8.5);draw(wrap(`${data.orderNumber}${templateRef}`,CW-rightWidth-12,8.5)[0],M,30,8.5,regular,muted);draw(right,W-M-rightWidth,30,8.5,regular,muted);}
 return Buffer.from(await pdf.save());
}
