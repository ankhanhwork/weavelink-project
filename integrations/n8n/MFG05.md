# MFG-05 online image-edit draft

Current inactive draft: https://group-b-final.app.n8n.cloud/workflow/jzNHJmsbFw18yWvu

The 20 December 2026 restore from `group-b-3` preserved all four nodes, the 120-second timeout, caller policy `none` and disabled execution retention. This draft has no app webhook and has never been executed on `group-b-final`. See the [destination inventory](README.md#destination-drafts--20-december-2026) for the two published-source image workflows restored as inactive drafts.

The 18 November 2026 restore used the repository backups. That draft had no app webhook and was never executed on that account. The backup at that time preserved `binaryMode: separate`, which the MCP settings operation did not persist explicitly.

## Previous account evidence

Expired instance: https://group-b-1.app.n8n.cloud/workflow/fDPZ0Vw7dzRLqciy

Migrated on 3 November 2026 from the validated repository SDK backup. All four node configurations and the complete SDK passed validation on `n8n-group-b`. Gateway credits were assigned automatically; retention/progress saving remain disabled, timeout 120 seconds and caller policy `none`. The new copy remains inactive and was not executed. No application URL needs changing for this draft.

The SDK and portable JSON were validated against the connected instance. The workflow remains inactive. The one authorized synthetic test returned success as execution 6. The Gateway balance was displayed in the signed-in n8n UI. No paid credit purchase is authorized.

This is a synthetic-only evaluation draft, not the S23 production integration. It accepts exactly one item with `contract_version: 1`, `synthetic_only: true`, `owner_authorized: true` and two bounded PNG base64 fields: `person_base64` first, `garment_base64` second. Separate human authorization is still required before running it; setting a boolean does not grant that authorization. Use an already calibrated front garment composite, never treat generated content as calibration evidence. The fixed edit requests one image at medium quality with zero automatic retries. No webhook, database, public endpoint or application button invokes it.

Success/error/manual execution payload retention and execution-progress saving are disabled; timeout is 120 seconds and workflow callers are disabled. The portable backup omits credential references and is inactive. Reconnect an appropriate Gateway/image credential before importing elsewhere.

Personal photos are deliberately unsupported. Before S23 release: verify n8n binary handling does not persist application image files, disclose n8n/OpenAI processing and retention separately, validate actual model availability and trial allowance, implement authenticated app-side attempt/concurrency limits, exact design/photo/session invalidation and memory disposal, deterministic synthetic person presets, per-photo consent, and evaluate real output. Do not claim provider deletion at browser close or exact identity/logo preservation. No subject-segmentation capability is implied by this generative edit draft.

### Synthetic evaluation on 05/11/2026

The draft uses `gpt-image-2.5-sunburst` from the Gateway model picker. The retired `gpt-image-1` model was replaced and its legacy input-fidelity parameter was removed. The portable JSON reflects the current inactive graph and execution settings. The SDK uses the same image model and parameters.

The trial UI showed $1.96 Gateway credit and 12 days remaining. Top-up and auto-top-up require a paid upgrade. One authorized `test_workflow` invocation pinned only the synthetic trigger input. It used the White polo male preset and the Navy front mockup with the v3 demo artwork. Both inputs were captured from the Preview canvas and encoded as PNG for transport. The image-edit node was left unpinned. n8n reported `success` with execution ID `6`. The output read returned `Execution not found` with execution payload saving disabled. The post-run UI still displayed $1.96. This records the workflow test result and balance readback. A retrievable output image, visual fidelity and a per-request provider usage record were not verified. The authorized attempt is used.

The workflow remains a synthetic-only draft. Personal-photo retention and the authenticated S23 app integration are still open.

### Visual readback of the separately authorized rerun

Execution 7 on 05/11/2026 returned one synthetic PNG at 1024 × 1536. The edited image shows the navy polo and a recognizable left-chest graphic. The crop and exact graphic scale/detail differ from the inputs. Trial Gateway credit displayed USD 1.93 before the run and USD 1.91 after refresh. Temporary successful/manual payload retention was restored to disabled after readback. The inactive graph and settings match the portable files. The synthetic record may still be present in execution history. This run does not verify handling of personal photos.
