// Localhost check of the 3D Mockups view: signs in as the demo Customer (.env), opens a design in Mockups,
// saves the 360° view at several angles and the approval PDF.
// Usage (repo root, dev server on :3000): node --env-file=.env prototypes/mockup-3d/hy3d/capture.mjs <out-prefix> "<design url>"
// Options: DEGS=0,90,180 (angles), NOPDF=1 (skip the PDF).
import {chromium} from "playwright";
const out=process.argv[2];
const url=process.argv[3];
const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const page=await browser.newPage({viewport:{width:1500,height:950},acceptDownloads:true});
const errors=[];page.on("console",m=>{if(m.type()==="error")errors.push(m.text());});page.on("pageerror",e=>errors.push(String(e)));
await page.goto("http://localhost:3000/login");
await page.getByLabel("Email address").fill(process.env.DEMO_CUSTOMER_EMAIL);
await page.getByLabel("Password",{exact:true}).fill(process.env.DEMO_CUSTOMER_PASSWORD);
await page.getByRole("button",{name:"Sign in",exact:true}).click();
await page.waitForURL(u=>!u.pathname.startsWith("/login"),{timeout:60000});
await page.goto(url);
await page.locator("canvas.spin-canvas").waitFor({timeout:180000});
await page.waitForTimeout(5000);
await page.screenshot({path:`${out}_mockups.png`});
for(const deg of (process.env.DEGS??"0,45,90,135,180,225,270,315").split(",")){
  await page.getByLabel("Angle in degrees").fill(deg);await page.waitForTimeout(900);
  await page.locator("canvas.spin-canvas").screenshot({path:`${out}_spin${deg}.png`});}
if(!process.env.NOPDF){const dl=page.waitForEvent("download");await page.getByRole("button",{name:"Download approval PDF"}).click();
  await (await dl).saveAs(`${out}_approval.pdf`);}
console.log("errors",JSON.stringify(errors.slice(0,10)));
await browser.close();
