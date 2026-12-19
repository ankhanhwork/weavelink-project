// Owner request 2026-12-19: loading shows a spinner; the label stays for screen readers only.
export function Spinner({label,small=false}:{label:string;small?:boolean}){
  return <span className={`dt-spinner${small?" is-small":""}`} role="status"><span className="dt-spinner-ring" aria-hidden="true"/><span className="visually-hidden">{label}</span></span>;
}
