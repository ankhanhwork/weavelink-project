// Localhost check of a style's 3D Mockups with an unsaved draft: signs in as the demo Customer (.env),
// puts a red "F" artwork on Front and a blue "B" artwork on Back, then saves 8 angles and the approval PDF.
// Usage (repo root, dev server on :3000): node --env-file=.env prototypes/mockup-3d/hy3d/draft-check.mjs <out-prefix> <product id>
import {chromium} from "playwright";
const [out,product]=process.argv.slice(2);
const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const page=await browser.newPage({viewport:{width:1500,height:950},acceptDownloads:true});
const errors=[];page.on("console",m=>{if(m.type()==="error")errors.push(m.text());});page.on("pageerror",e=>errors.push(String(e)));
const art=async(letter,colour)=>Buffer.from((await page.evaluate(([l,c])=>{const k=document.createElement("canvas");k.width=k.height=400;const x=k.getContext("2d");
  x.fillStyle=c;x.beginPath();x.arc(200,200,190,0,7);x.fill();x.fillStyle="#fff";x.font="bold 260px sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(l,200,215);return k.toDataURL("image/png");},[letter,colour])).split(",")[1],"base64");
await page.goto("http://localhost:3000/login");
await page.getByLabel("Email address").fill(process.env.DEMO_CUSTOMER_EMAIL);
await page.getByLabel("Password",{exact:true}).fill(process.env.DEMO_CUSTOMER_PASSWORD);
await page.getByRole("button",{name:"Sign in",exact:true}).click();
await page.waitForURL(u=>!u.pathname.startsWith("/login"),{timeout:60000});
await page.goto(`http://localhost:3000/designs/new?product_id=${product}`);
for(const [side,letter,colour] of [["Front","F","#d62828"],["Back","B","#1d4ed8"]]){
  await page.getByRole("tab",{name:side,exact:true}).click({timeout:120000});
  await page.locator(".dt-stage-cta input[type=file]").setInputFiles({name:`${letter}.png`,mimeType:"image/png",buffer:await art(letter,colour)});
  await page.waitForTimeout(2500);
  const centre=page.getByRole("button",{name:"Centre chest"});if(await centre.count())await centre.first().click();
  await page.waitForTimeout(1000);}
await page.screenshot({path:`${out}_design.png`});
await page.getByRole("button",{name:"Mockups",exact:true}).click();
await page.locator("canvas.spin-canvas").waitFor({timeout:180000});
await page.waitForTimeout(5000);
await page.screenshot({path:`${out}_mockups.png`});
for(const deg of "0,45,90,135,180,225,270,315".split(",")){
  await page.getByLabel("Angle in degrees").fill(deg);await page.waitForTimeout(900);
  await page.locator("canvas.spin-canvas").screenshot({path:`${out}_spin${deg}.png`});}
const dl=page.waitForEvent("download");await page.getByRole("button",{name:"Download approval PDF"}).click();
await (await dl).saveAs(`${out}_approval.pdf`);
await page.request.post("http://localhost:3000/api/auth/logout",{headers:{origin:"http://localhost:3000"}}).then(r=>console.log("logout",r.status())).catch(e=>console.log("logout failed",String(e)));
console.log("errors",JSON.stringify(errors.slice(0,10)));
await browser.close();
