import {RequestTriage} from "./request-triage";
export const dynamic="force-dynamic";
export default function Page(){return <main className="design-triage"><p>Design support / Admin triage</p><h1>Design requests</h1><p>Submitted requests require verified Customer linkage and classification in the Sales pipeline before assessment or assignment.</p><RequestTriage/></main>;}
