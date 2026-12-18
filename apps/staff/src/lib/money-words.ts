// Contract totals are also written in words, as Vietnamese contracts do.
const VI=["không","một","hai","ba","bốn","năm","sáu","bảy","tám","chín"];
const EN=["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"];
const EN_TENS=["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"];

// `full` reads the leading zero hundred inside a longer number: 1.005.000 is "một triệu không trăm linh năm nghìn".
function viGroup(n:number,full:boolean){
 const h=Math.floor(n/100),t=Math.floor(n/10)%10,u=n%10,out:string[]=[];
 if(h||full)out.push(VI[h],"trăm");
 if(t>1)out.push(VI[t],"mươi");else if(t===1)out.push("mười");else if(u&&out.length)out.push("linh");
 if(u)out.push(u===1&&t>1?"mốt":u===4&&t>1?"tư":u===5&&t>0?"lăm":VI[u]);
 return out.join(" ");
}
function enGroup(n:number){
 const h=Math.floor(n/100),r=n%100,out:string[]=[];
 if(h)out.push(EN[h],"hundred");
 if(r)out.push(r<20?EN[r]:EN_TENS[Math.floor(r/10)]+(r%10?`-${EN[r%10]}`:""));
 return out.join(" ");
}

export function vndInWords(amount:number,lang:"vi"|"en"){
 if(!Number.isSafeInteger(amount)||amount<0||amount>=1e12)throw new RangeError("Unsupported amount");
 const units=lang==="vi"?["tỷ","triệu","nghìn",""]:["billion","million","thousand",""],out:string[]=[];
 [1e9,1e6,1e3,1].forEach((size,i)=>{const g=Math.floor(amount/size)%1000;if(g)out.push(`${lang==="vi"?viGroup(g,out.length>0):enGroup(g)} ${units[i]}`.trim());});
 const text=`${out.join(" ")||(lang==="vi"?VI[0]:EN[0])} ${lang==="vi"?"đồng":"Vietnamese dong"}`;
 return text[0].toLocaleUpperCase("vi-VN")+text.slice(1);
}
