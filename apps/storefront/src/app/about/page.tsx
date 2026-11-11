export const metadata = { title: "WeaveLink | About Dony" };
const areas=["Uniforms and workwear","Fashion manufacturing","Export garment production"];
const services=[
  ["Design","We work with your ideas and logo to prepare a garment design."],
  ["Sewing","Materials are cut and sewn by the production team."],
  ["Printing","Logos and designs are printed with care and precision."],
  ["Embroidery","Embroidery provides a clean, durable finish."],
];

const ink="#12264a";
const line={stroke:ink,strokeWidth:3,strokeLinejoin:"round",strokeLinecap:"round"} as const;
const shirt="M80 22 L103 12 Q120 30 137 12 L160 22 L200 50 L180 80 L162 68 L162 156 L78 156 L78 68 L60 80 L40 50 Z";
const logo=(x:number,y:number,color:string)=><><ellipse cx={x} cy={y} rx="12" ry="12" fill="none" stroke={color} strokeWidth="2.5"/><text x={x} y={y+5} textAnchor="middle" fontSize="14" fontWeight="800" fill={color} stroke="none">D</text></>;
// Flat garment illustrations for the three business areas (decorative, not product photos).
function AreaArt({index}:{index:number}){
  if(index===0)return <svg className="area-art" viewBox="0 0 240 170"><path d={shirt} fill="#ffc52e" {...line}/><path d="M103 12 L120 38 L108 54 L82 24 Z M137 12 L120 38 L132 54 L158 24 Z" fill={ink} {...line}/><path d="M120 38 V80" fill="none" {...line}/><ellipse cx="120" cy="56" rx="2.5" ry="2.5" fill={ink}/><ellipse cx="120" cy="68" rx="2.5" ry="2.5" fill={ink}/><ellipse cx="143" cy="88" rx="11" ry="11" fill="#fff" stroke={ink} strokeWidth="2.5"/><text x="143" y="93" textAnchor="middle" fontSize="13" fontWeight="800" fill={ink} stroke="none">D</text></svg>;
  if(index===1)return <svg className="area-art" viewBox="0 0 240 170"><path d={shirt} fill="#1f4fb4" {...line}/><path d="M103 12 Q120 34 137 12 L134 20 Q120 42 106 20 Z" fill="#163a82" {...line}/>{logo(120,92,"#ffc52e")}</svg>;
  return <svg className="area-art" viewBox="0 0 240 170"><path d="M14 112 Q70 100 130 114 Q100 130 40 126 Q16 122 14 112 Z" fill="#0f2850" {...line}/><path d="M22 110 Q22 58 74 56 Q126 58 126 110 Z" fill="#12305f" {...line}/><ellipse cx="74" cy="58" rx="4" ry="3" fill="#ffc52e"/>{logo(74,88,"#ffc52e")}<path d="M170 20 Q170 10 178 10 H202 Q210 10 210 20 V42 L228 54 L224 158 H156 L152 54 L170 42 Z" fill="#12305f" {...line}/><rect x="168" y="88" width="44" height="44" fill="none" stroke="#cbd6ea" strokeWidth="2" strokeDasharray="5 4"/></svg>;
}

export default function About(){
  return <main className="store-page about-page">
    <section className="about-hero"><div className="about-copy"><p className="catalog-kicker">ABOUT US</p><h1>Made to order.<br/>Made with care.</h1><p className="about-lead">Garment manufacturer in Bình Chánh, Ho Chi Minh City.</p><p>Dony produces uniforms and custom garments for business orders, with services from design through production.</p></div><img src="/images/dony-workshop-hero.png" alt="Illustrative view of garment makers sewing workwear in a workshop"/></section>
    <section className="about-highlights" aria-label="Dony at a glance"><article><span className="highlight-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5zm-9 5v9l9 5 9-5V8m-9 5v9"/></svg></span><div><strong>Up to 30,000 products / month</strong><p>Reported production capacity</p></div></article><article><span className="highlight-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0m1-5a5 5 0 0 1 5 5"/></svg></span><div><strong>Orders from 30 pieces</strong><p>Reported order quantity</p></div></article><article><span className="highlight-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/></svg></span><div><strong>More than 10 years</strong><p>Garment sewing experience</p></div></article></section>
    <section className="about-section"><div className="section-heading"><p className="catalog-kicker">OUR BUSINESS AREAS</p><h2>Made for different markets and needs</h2></div><div className="about-area-grid">{areas.map((area,index)=><article className={`about-area about-area-${index+1}`} key={area}><span className="about-garment-icon" aria-hidden="true"><AreaArt index={index}/></span><strong>{area}</strong></article>)}</div></section>
    <section className="about-section about-services"><div className="section-heading"><p className="catalog-kicker">OUR SERVICES</p><h2>From design to finished garment</h2><p>A straightforward production process for custom garments.</p></div><div className="service-grid">{services.map(([title,description],index)=><article className="service-card" key={title}><span className={`journey-number${index%2===0?" journey-number-active":""}`}>{index+1}</span><h3>{title}</h3><svg viewBox="0 0 64 64" aria-hidden="true"><path d={index===0?"M8 8h48v34H8zM23 54h18m-9-12v12":index===1?"M8 50h48v7H8zm8 0V18h23v32m-12-32V8h19l9 10v32":index===2?"m12 10 20-6 20 6v44H12zm14 1 6 9 6-9m-6 9v20": "M32 8v48m-15-8h30M24 21h16m-13 7 10 10m-10 0 10-10"}/></svg><p>{description}</p></article>)}</div></section>
  </main>;
}
