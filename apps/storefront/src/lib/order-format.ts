// Plain-language labels for values the order screens used to print raw (enum names, JSON).
export const buyerLabel=(type:string)=>type==="BusinessBuyer"?"Business Buyer":type==="ResellerShop"?"Reseller Shop":type==="Individual"?"Individual (B2C)":type;
export const sizesLabel=(quantities:Record<string,number>)=>Object.entries(quantities).filter(([,n])=>Number(n)>0).map(([size,n])=>`${size}: ${n}`).join(" · ");
