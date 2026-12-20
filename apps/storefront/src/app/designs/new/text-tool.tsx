"use client";
// Owner request 2026-12-19: type text onto the garment. Text is drawn to a transparent PNG in this browser and then
// placed, printed and saved like any uploaded artwork (it counts toward the five-artwork limit).
// shortcut: after a save and reopen the text is an image and cannot be retyped; store the text spec in the design if that is needed.
export type TextSpec={content:string;font:string;size:number;bold:boolean;italic:boolean;underline:boolean;align:"left"|"center"|"right";color:string};
export const fonts:[string,string][]=[["Arial","Arial, Helvetica, sans-serif"],["Verdana","Verdana, Geneva, sans-serif"],["Tahoma","Tahoma, sans-serif"],["Trebuchet MS","'Trebuchet MS', sans-serif"],["Georgia","Georgia, serif"],["Times New Roman","'Times New Roman', Times, serif"],["Courier New","'Courier New', monospace"],["Impact","Impact, 'Arial Black', sans-serif"],["Comic Sans MS","'Comic Sans MS', cursive"]];
export const newText=(dark:boolean):TextSpec=>({content:"",font:fonts[0][1],size:48,bold:true,italic:false,underline:false,align:"center",color:dark?"#ffffff":"#19334f"});
const PT=25.4/72; // millimetres per point

/** Draws the text at print resolution (about 300 dpi, less for very large text) and returns its physical size. */
export async function renderText(t:TextSpec):Promise<{blob:Blob;width_mm:number;height_mm:number}>{
  const lines=t.content.split("\n"),font=(px:number)=>`${t.italic?"italic ":""}${t.bold?700:400} ${px}px ${t.font}`;
  await document.fonts?.load(font(40)).catch(()=>undefined);
  const probe=document.createElement("canvas").getContext("2d")!;probe.font=font(100);
  const em=t.size*PT,lineH=1.25,pad=.12;
  const widthMm=Math.max(...lines.map(l=>probe.measureText(l||" ").width))/100*em+2*pad*em,heightMm=(lines.length*lineH+2*pad)*em;
  const scale=Math.min(12,Math.sqrt(12e6/(widthMm*heightMm))),px=em*scale; // pixels per mm, bounded to 12 MP
  const c=document.createElement("canvas");c.width=Math.max(1,Math.ceil(widthMm*scale));c.height=Math.max(1,Math.ceil(heightMm*scale));
  const x=c.getContext("2d")!;x.font=font(px);x.fillStyle=x.strokeStyle=t.color;x.textAlign=t.align;x.textBaseline="middle";
  const left=pad*px,anchor=t.align==="left"?left:t.align==="right"?c.width-left:c.width/2;
  lines.forEach((line,i)=>{const y=(pad+(i+.5)*lineH)*px;x.fillText(line,anchor,y);
    if(t.underline&&line){const w=x.measureText(line).width,start=t.align==="left"?anchor:t.align==="right"?anchor-w:anchor-w/2;x.fillRect(start,y+px*.42,w,Math.max(1,px*.06));}});
  const blob=await new Promise<Blob>((ok,fail)=>c.toBlob(b=>b?ok(b):fail(new Error("Unable to draw the text.")),"image/png"));
  return {blob,width_mm:c.width/scale,height_mm:c.height/scale};
}
const B=(d:string)=><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={d}/></svg>;
const alignIcons={left:B("M4 6h16M4 10h10M4 14h16M4 18h10"),center:B("M4 6h16M7 10h10M4 14h16M7 18h10"),right:B("M4 6h16M10 10h10M4 14h16M10 18h10")};
export function TextFields({value,onChange}:{value:TextSpec;onChange:(t:TextSpec)=>void}){
  const set=(patch:Partial<TextSpec>)=>onChange({...value,...patch});
  return <div className="dt-text">
    <label>Text<textarea rows={3} maxLength={200} value={value.content} placeholder="Type your text" onChange={e=>set({content:e.target.value})}/></label>
    <div className="dt-text-row"><label>Font<select value={value.font} onChange={e=>set({font:e.target.value})}>{fonts.map(([name,stack])=><option key={name} value={stack} style={{fontFamily:stack}}>{name}</option>)}</select></label>
      <label className="dt-text-size">Size (pt)<input type="number" min={6} max={400} step={1} value={Math.round(value.size)} onChange={e=>{const n=e.target.valueAsNumber;if(Number.isFinite(n))set({size:Math.min(400,Math.max(6,n))});}}/></label></div>
    <div className="dt-text-row">
      <div className="dt-toggles" role="group" aria-label="Text style">
        <button type="button" aria-pressed={value.bold} aria-label="Bold" title="Bold" onClick={()=>set({bold:!value.bold})}><b>B</b></button>
        <button type="button" aria-pressed={value.italic} aria-label="Italic" title="Italic" onClick={()=>set({italic:!value.italic})}><i>I</i></button>
        <button type="button" aria-pressed={value.underline} aria-label="Underline" title="Underline" onClick={()=>set({underline:!value.underline})}><u>U</u></button></div>
      <div className="dt-toggles" role="group" aria-label="Alignment">{(["left","center","right"] as const).map(a=><button key={a} type="button" aria-pressed={value.align===a} aria-label={`Align ${a}`} title={`Align ${a}`} onClick={()=>set({align:a})}>{alignIcons[a]}</button>)}</div>
      <label className="dt-text-colour" title="Text colour"><span className="visually-hidden">Text colour</span><input type="color" value={value.color} onChange={e=>set({color:e.target.value})}/></label></div>
  </div>;
}
