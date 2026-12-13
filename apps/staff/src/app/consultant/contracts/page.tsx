import { activeContractTemplates } from "../../../lib/contract-templates";
import { staffPageRequest } from "../../../lib/staff-page-access";

type Template = { template_id: string; name: string; active_version: number; body: string };

export default async function Page() {
  const response = await activeContractTemplates(await staffPageRequest("/consultant/contracts"));
  if (!response.ok) return <main className="admin-products"><h1>Contracts</h1><p role="alert">{(await response.json()).error.message}</p></main>;
  const { templates } = await response.json() as { templates: Template[] };
  return <main className="admin-products">
    <h1>Contracts</h1>
    {!templates.length && <p>No active contract templates.</p>}
    {templates.map(template => <details className="staff-order-card" key={template.template_id}>
      <summary>{template.name} · v{template.active_version}</summary>
      <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{template.body}</div>
    </details>)}
  </main>;
}
