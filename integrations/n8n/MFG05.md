# MFG-05 online image-edit draft

Connected workflow: https://group-2-new.app.n8n.cloud/workflow/Khw3r9WwLchgG7wQ

The SDK and portable JSON were validated against the connected instance. The workflow is **inactive and has never been executed**. Gateway credits were automatically assigned to its image-edit node; the connector does not expose a balance, expiry or a guarantee of free execution. No paid credit purchase is authorized.

This is a synthetic-only evaluation draft, not the S23 production integration. It accepts exactly one item with `contract_version: 1`, `synthetic_only: true`, `owner_authorized: true` and two bounded PNG base64 fields: `person_base64` first, `garment_base64` second. Separate human authorization is still required before running it; setting a boolean does not grant that authorization. Use an already calibrated front garment composite, never treat generated content as calibration evidence. The fixed edit requests one image with high input fidelity, medium quality and zero automatic retries. No webhook, database, public endpoint or application button invokes it.

Success/error/manual execution payload retention and execution-progress saving are disabled; timeout is 120 seconds and workflow callers are disabled. The portable backup omits credential references and is inactive. Reconnect an appropriate Gateway/image credential before importing elsewhere.

Personal photos are deliberately unsupported. Before S23 release: verify n8n binary handling does not persist application image files, disclose n8n/OpenAI processing and retention separately, validate actual model availability and trial allowance, implement authenticated app-side attempt/concurrency limits, exact design/photo/session invalidation and memory disposal, deterministic synthetic person presets, per-photo consent, and evaluate real output. Do not claim provider deletion at browser close or exact identity/logo preservation. No subject-segmentation capability is implied by this generative edit draft.
