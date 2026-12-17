"use client";
import {useEffect,useState} from "react";
import {SpinView} from "../designs/new/spin-view";

const styles=[["tee","T-shirt","tee-spin-v1"],["polo","Polo","polo-spin-v1"]] as const;
const area={w:300,h:400};

export function Compare(){
  const [style,setStyle]=useState(0),[colour,setColour]=useState("navy");
  const [logo,setLogo]=useState<ImageBitmap|null>(null);
  // Same WEAVELINK text the 3D page shows by default, so both views carry a comparable print.
  useEffect(()=>{const c=document.createElement("canvas");c.width=800;c.height=160;const x=c.getContext("2d")!;
    x.fillStyle="#e0a82e";x.font="900 128px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("WEAVELINK",400,84);
    createImageBitmap(c).then(setLogo);},[]);
  const [key,name,folder]=styles[style];
  return <>
    <div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"12px 0"}}>
      {styles.map(([k,n],i)=><button key={k} aria-pressed={style===i} onClick={()=>setStyle(i)}>{n}</button>)}
      <label>Old view colour <select value={colour} onChange={e=>setColour(e.target.value)}>{["white","black","navy"].map(c=><option key={c}>{c}</option>)}</select></label>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(380px,1fr))",gap:16}}>
      <section><h2>Current: 360° photos</h2><div style={{aspectRatio:"1",maxWidth:620}}>
        {logo&&<SpinView key={folder+colour} colour={`${folder}/${colour}`} surface={{front:area}} assets={[{image:logo,x:20,y:20,w:260,h:52,side:"front"}]}/>}
      </div></section>
      <section><h2>New: 3D model</h2>
        <iframe key={key} title={`${name} 3D mockup`} src={`/mockup-3d/${key}.html`} style={{width:"100%",height:620,border:0,borderRadius:12}}/>
        <p>Missing? Rebuild the page with build_shirt.py into public/mockup-3d/{key}.html.</p>
      </section>
    </div>
    {key==="tee"&&<section><h2>Trial: 360° photos + print placed on the 3D model</h2>
      <iframe title="Hybrid 360 mockup" src="/mockup-3d/tee-hybrid.html" style={{width:"100%",height:700,border:0,borderRadius:12}}/>
    </section>}
  </>;
}
