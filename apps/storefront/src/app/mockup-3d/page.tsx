import {Compare} from "./compare";
export const metadata={title:"WeaveLink | 3D mockup comparison"};
// Local comparison page (owner request 2026-12-17): not linked from navigation; 3D preview is outside the approved MFG-05 scope.
export default function Page(){
  return <main className="store-page"><h1>Mockup comparison</h1><p>Prototype for team review. Orders still use the 2D design; 3D print size is an estimate.</p><Compare/></main>;
}
