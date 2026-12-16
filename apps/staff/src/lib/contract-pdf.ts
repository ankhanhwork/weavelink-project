import "server-only";
import {join} from "node:path";
import {existsSync} from "node:fs";
import {readFile} from "node:fs/promises";
import fontkit from "@pdf-lib/fontkit";
import {PDFDocument,StandardFonts,rgb} from "pdf-lib";

const localFontDir=join(process.cwd(),"node_modules","@fontsource","noto-sans","files");
const fontDir=existsSync(localFontDir)?localFontDir:join(process.cwd(),"..","..","node_modules","@fontsource","noto-sans","files");
const latinFont=readFile(join(fontDir,"noto-sans-latin-400-normal.woff"));
const vietnameseFont=readFile(join(fontDir,"noto-sans-vietnamese-400-normal.woff"));
export type ContractSnapshot={orderNumber:string;buyerName:string;buyerType:string;taxId:string;billingAddress:string;recipient:string;phone:string;deliveryAddress:string;product:string;sku:string;designVersion:string;sampleCycle:number;quantities:Record<string,number>;merchandiseVnd:number;designFeeVnd:number;sampleFeeVnd?:number;shippingVnd:number;discountVnd:number;taxVnd:number;totalVnd:number;depositPercent:number;generatedAt:string;
 // MFG-09: render the accepted standard/flexible production terms from the order snapshot (MFG-10 BR-001/002).
 productionTerms?:{kind:"Standard"}|{kind:"Flexible";policyVersion:string};
 // MFG-09 FR-006: plain-text clauses from the selected template version, already filled from this snapshot.
 templateTerms?:{name:string;version:number;text:string}};
// SR-002: timestamps are stored in UTC and shown in Asia/Ho_Chi_Minh.
const vietnamTime=(iso:string)=>{const d=new Date(iso);return Number.isNaN(d.getTime())?iso:d.toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});};
export async function renderContractPdf(data:ContractSnapshot){
 if(!data.orderNumber||!data.buyerName||!data.recipient||![data.merchandiseVnd,data.designFeeVnd,data.shippingVnd,data.discountVnd,data.taxVnd,data.totalVnd].every(Number.isSafeInteger)||![data.merchandiseVnd,data.designFeeVnd,data.shippingVnd,data.discountVnd,data.taxVnd,data.totalVnd].every(n=>n>=0)||!Number.isSafeInteger(data.sampleFeeVnd??0)||(data.sampleFeeVnd??0)<0||data.totalVnd!==data.merchandiseVnd+data.designFeeVnd+(data.sampleFeeVnd??0)+data.shippingVnd-data.discountVnd+data.taxVnd||!Number.isInteger(data.depositPercent)||data.depositPercent<0||data.depositPercent>100)throw new RangeError("Invalid contract snapshot");
 const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);const fonts=await Promise.all([latinFont,vietnameseFont].map(async bytes=>pdf.embedFont(await bytes,{subset:true})));const bold=await pdf.embedFont(StandardFonts.HelveticaBold),regular=await pdf.embedFont(StandardFonts.Helvetica);let page=pdf.addPage([595.28,841.89]),y=785;const ink=rgb(.07,.15,.29),muted=rgb(.34,.40,.49),gold=rgb(.91,.65,.03),margin=48;
 const draw=(text:string,x:number,at:number,size=10,color=ink)=>{let cursor=x;for(const ch of [...text]){const font=fonts.find(f=>f.getCharacterSet().includes(ch.codePointAt(0)!))??regular;page.drawText(ch,{x:cursor,y:at,size,font,color});cursor+=font.widthOfTextAtSize(ch,size);}};
 const line=(label:string,value:string)=>{if(y<90){page=pdf.addPage([595.28,841.89]);y=785;}draw(label,margin,y,10,muted);draw(value,margin+220,y,10,ink);y-=23;};
 page.drawText("DONY",{x:margin,y,size:23,font:bold,color:ink});page.drawRectangle({x:margin,y:y-8,width:60,height:3,color:gold});y-=35;draw("HỢP ĐỒNG ĐẶT MAY · BẢN DEMO HỌC TẬP",margin,y,12,ink);y-=28;
 draw("Tài liệu mô phỏng cho dự án môn học, không phải hợp đồng thương mại hay tư vấn pháp lý.",margin,y,9,muted);y-=33;
 const section=(title:string)=>{if(y<115){page=pdf.addPage([595.28,841.89]);y=785;}draw(title.toLocaleUpperCase("vi-VN"),margin,y,10,ink);page.drawRectangle({x:margin,y:y-8,width:499,height:1,color:gold});y-=25;};
 section("Thông tin đơn hàng");line("Mã đơn",data.orderNumber);line("Ngày lập",vietnamTime(data.generatedAt));line("Thiết kế đã duyệt",data.designVersion);line("Mẫu đã duyệt",`Chu kỳ ${data.sampleCycle}`);
 section("Các bên và giao hàng");line("Bên mua",`${data.buyerName} · ${data.buyerType}`);line("Mã số thuế",data.taxId||"—");line("Địa chỉ thanh toán",data.billingAddress);line("Người nhận",data.recipient);line("Điện thoại",data.phone);line("Địa chỉ giao",data.deliveryAddress);
 section("Sản phẩm và giá trị");line("Sản phẩm",`${data.product} · ${data.sku}`);line("Số lượng",Object.entries(data.quantities).map(([size,count])=>`${size}: ${count}`).join(" · "));line("Tiền hàng",`${data.merchandiseVnd.toLocaleString("vi-VN")} VND`);line("Phí dịch vụ thiết kế",`${data.designFeeVnd.toLocaleString("vi-VN")} VND`);if(data.sampleFeeVnd)line("Phí áo mẫu",`${data.sampleFeeVnd.toLocaleString("vi-VN")} VND`);line("Vận chuyển",`${data.shippingVnd.toLocaleString("vi-VN")} VND`);line("Giảm giá",`${data.discountVnd.toLocaleString("vi-VN")} VND`);line("Thuế demo",`${data.taxVnd.toLocaleString("vi-VN")} VND`);draw("TỔNG CỘNG",margin,y,11,ink);draw(`${data.totalVnd.toLocaleString("vi-VN")} VND`,margin+220,y,11,ink);y-=30;
 // Standard contracts keep their existing one-page layout; only accepted flexible terms add this section.
 if(data.productionTerms?.kind==="Flexible"){section("Điều khoản sản xuất");line("Phương án","Sản xuất linh hoạt · chính sách "+data.productionTerms.policyVersion);line("Ưu đãi linh hoạt",`${data.discountVnd.toLocaleString("vi-VN")} VND (5% tiền hàng, tối đa 250.000 VND)`);line("Thời gian chờ ghép","7 ngày làm việc (thứ 2–6) từ ngày sẵn sàng");line("Thời gian sản xuất","8–14 ngày làm việc sau thời gian chờ");line("Hạn hoàn thành tối đa","Ngày làm việc thứ 21 tính từ ngày sẵn sàng");draw("Ngày sẵn sàng là ngày xác nhận tiền cọc (sau khi duyệt mẫu và ký hợp đồng); cuối tuần tính sang thứ 2. Giao hàng tính riêng.",margin,y,9,muted);y-=24;}
 if(data.templateTerms){section(`Điều khoản theo mẫu · ${data.templateTerms.name} · phiên bản ${data.templateTerms.version}`);const width=(t:string)=>[...t].reduce((w,ch)=>w+(fonts.find(f=>f.getCharacterSet().includes(ch.codePointAt(0)!))??regular).widthOfTextAtSize(ch,9.5),0);
  for(const para of data.templateTerms.text.split(/\r?\n/)){let row="";for(const word of para.split(/\s+/).filter(Boolean)){const next=row?`${row} ${word}`:word;if(width(next)>499&&row){if(y<90){page=pdf.addPage([595.28,841.89]);y=785;}draw(row,margin,y,9.5,ink);y-=15;row=word;}else row=next;}if(y<90){page=pdf.addPage([595.28,841.89]);y=785;}draw(row,margin,y,9.5,ink);y-=para.trim()?15:8;}y-=10;}
 section("Thanh toán và xác nhận");const deposit=Math.floor(data.totalVnd*data.depositPercent/100);line("Tạm ứng",`${data.depositPercent}% · ${deposit.toLocaleString("vi-VN")} VND`);line("Còn lại",`${(data.totalVnd-deposit).toLocaleString("vi-VN")} VND`);line("Hạn thanh toán", "Trong 7 ngày lịch từ khi xác nhận đã nhận hàng");y-=8;draw("Khách hàng xác nhận đã đọc các snapshot đơn hàng và đồng ý các điều khoản thanh toán nêu trên.",margin,y,9,muted);y-=30;draw("Họ tên khách hàng: __________________________________    Ngày xác nhận: ______________",margin,y,9,ink);
 for(const [index,p] of pdf.getPages().entries())p.drawText(`WEAVELINK · ${data.orderNumber} · ${index+1}/${pdf.getPageCount()}`,{x:margin,y:25,size:8,font:regular,color:muted});return Buffer.from(await pdf.save());
}
