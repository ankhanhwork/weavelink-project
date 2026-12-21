# Codex runbook: chuyển tài khoản n8n cho WeaveLink

Đối tượng đọc: **Codex/AI agent trong một phiên mới**, sau khi chủ dự án kết nối MCP tới tài khoản n8n đích và yêu cầu chuyển cấu hình. Cập nhật tài liệu: 18/11/2026. Đây là quy trình thực thi; việc đọc file hoặc có kết nối MCP không tự cấp quyền publish, sửa hosting hay gọi AI. Áp dụng phạm vi người dùng đã cho phép trong phiên hiện tại; không hỏi lại những bước đã được duyệt.

Ngày 20/12/2026, đã khôi phục sáu workflow từ `group-b-3` sang `group-b-final` và publish năm workflow có webhook. Đã cập nhật localhost, kiểm thử Preview nhánh `dev` của cả hai app, rồi chuyển và kiểm thử Production. Storefront Preview dùng Dony AI v2. Storefront Production giữ hợp đồng Copilot v1 và dùng Personal-photo Try-on. Staff Preview và Production dùng Analytics Explainer. Subject Segmentation dùng trên localhost. Synthetic Try-on giữ inactive. [Danh sách workflow đích](README.md#destination-drafts--20-december-2026)

## 1. Bắt đầu và tiếp tục một phiên dở dang

1. Đọc `AGENTS.md`, kiểm tra `git status`, bảo toàn thay đổi có sẵn. Không reset/stash/đổi checkout làm mất công việc chỉ để thực hiện runbook.
2. Đọc handoff hiện hành trong `docs/build/development-plan.md`, mục lịch sử 47 và các entry mới nhất của `docs/build/build-log.md`, README/MFG05 và JSON/SDK trong thư mục này. Nếu thay đổi hành vi sản phẩm, đọc thêm PRD/spec liên quan; migration giữ nguyên hành vi.
3. Discover tool qua inventory hiện tại, ưu tiên MCP/plugin thay vì browser. Tên connector có thể khác `n8n-group-b`; không cố gọi tên tool của phiên trước. Đọc schema và chỉ dẫn của tool trước khi dùng.
4. Dùng MCP đọc workflow, metadata project và credential **không lấy giá trị secret**. Xác minh domain/tài khoản đích bằng dữ liệu trả về và yêu cầu của người dùng. Nếu đích chưa xác định được, hỏi đúng thông tin thiếu trước khi ghi.
5. Chỉ kiểm tra tên biến, scope và trạng thái có/không trong `.env` và hosting. Chỉ đọc giá trị secret vào bộ nhớ khi thực sự cần đồng bộ; không đưa giá trị vào output, chat, đối số process hoặc tracked file.
6. Nếu phiên trước đã tạo workflow trên đích, tìm lại bằng tên/link/ID đã ghi, đối chiếu graph/settings rồi tiếp tục. Không import thêm bản trùng, chạy lại lượt AI đã dùng hay phát hành lại nếu không cần.
7. Lập bảng công việc ngắn: workflow nguồn → workflow đích → active/draft → credential còn thiếu → môi trường cần đổi → số lần AI được phép chạy → JSON local tương ứng.

## 2. Bản đồ tham chiếu — luôn kiểm tra lại

Đối chiếu nguồn `group-b-3` ngày 20/12/2026. Dùng JSON dưới đây để import inactive, rồi gắn credential của tài khoản đích.

| Workflow nguồn | JSON để khôi phục | Trạng thái nguồn | Biến ứng dụng |
|---|---|---|---|
| Dony AI chính · `InWn1NtPCeutDvSh` | [Copilot Local test](weavelink-mfg04-copilot-local.json) · 29 node | Published | Storefront `MFG04_AI_URL` / `MFG04_AI_SECRET`, `MFG04_POLICY_RAG_ENABLED=true` |
| Copilot cũ · `ornvL9lPYtqAIMcy` | [Bản published v1](weavelink-mfg04-copilot-published-v1.json) · 6 node | Published, có bản nháp [21 node](weavelink-mfg04-copilot.json) | Cùng cặp biến MFG04 khi môi trường dùng endpoint v1 |
| Analytics Explainer · `mJOuY1gcEcWMbHn9` | [Analytics](weavelink-mfg11-analytics-explainer.json) · 6 node | Published | Staff `MFG11_AI_URL` / `MFG11_AI_SECRET` |
| Personal-photo Try-on · `fkY8eKEmtqKrS9N4` | [Personal Try-on](weavelink-mfg05-tryon-personal.json) · 5 node | Published | Storefront `MFG05_TRYON_URL` / `MFG05_TRYON_SECRET` |
| Subject segmentation · `jiIdGg1V8xGlD9n1` | [Segmentation](weavelink-mfg05-segmentation.json) · 5 node | Published | Storefront `MFG05_SEGMENT_URL` / `MFG05_SEGMENT_SECRET` |
| Synthetic Try-on · `vdmBlhSFZ7i3n2nK` | [Synthetic Try-on](weavelink-mfg05-tryon.json) · 4 node | Inactive, caller policy `none` | Không có webhook ứng dụng |

Hai bản Copilot cũ dùng chung path v1. Khi cần phục hồi endpoint này, chọn JSON 6 node để publish. Giữ JSON 21 node làm bản nháp trong repo. Chủ dự án đã loại `Upload Document to Pinecone` khỏi gói chuyển tài khoản. Dony AI vẫn cần quyền truy vấn index hiện có `weavelink-policy-classic`. Email thuộc Staff/Resend.

Backend Copilot: `apps/storefront/src/lib/copilot.ts`; quota: `copilot-budget.ts`; public app route: `/api/catalog/copilot`. Kiểm tra lại callers bằng `rg` trước khi sửa.

| Loại URL | Dùng vào đâu |
|---|---|
| `/workflow/ID` | Link quản trị/ghi vào tài liệu |
| `/webhook/weavelink-mfg04-copilot-v1` | Giá trị server-only `MFG04_AI_URL` |
| `/mcp-server/http` | Kết nối Codex với n8n, không phải endpoint ứng dụng |

ID workflow và credential trên tài khoản cũ không dùng lại trên tài khoản mới. Giữ webhook path nếu không xung đột; lấy Production URL thực tế từ đích sau khi publish. Không thay domain hàng loạt trong historical evidence.

## 3. Chọn nguồn và khôi phục workflow

- Nếu tài khoản nguồn còn truy cập được, đọc graph hiện tại, phân biệt published version với draft; không âm thầm đưa draft chưa duyệt lên hoạt động. So sánh với JSON local và đồng bộ phần đã được duyệt.
- Nếu nguồn hết trial/không truy cập được, dùng JSON/SDK local và báo rõ không đối chiếu được thay đổi online sau backup. Không yêu cầu đăng nhập lại tài khoản đã hết hạn chỉ để đọc bản có sẵn.
- Kiểm tra JSON parse được, graph và settings đầy đủ, không có secrets/credential bindings/pin data. Không chạy workflow để xác nhận import.
- Trước mọi mutation n8n, đọc user preferences bằng tool tương ứng. Nếu dùng Workflow SDK, làm đúng các bước reference → best practices phù hợp → node discovery/types → validation mà MCP yêu cầu. Giữ model/prompt/contract hiện có, không tự đổi kiến trúc.
- Dùng SDK có sẵn khi phù hợp; validate trước create. Không dùng workflow JSON làm SDK code. Nếu connector không hỗ trợ import trực tiếp, dùng SDK hoặc chuyển JSON sang SDK theo reference, rồi đối chiếu graph đã tạo với bản local.
- Tạo/cập nhật tuần tự, ghi lại ID/link ngay sau từng bước để phiên khác tiếp tục được. Bản mới ban đầu inactive. Nếu phải dùng UI để import, chọn JSON qua menu `… → Import from File`, không chọn `.sdk.ts`.

## 4. Credential và settings phải giữ

### Dony AI chính và Copilot cũ

- Dony AI chính dùng POST `/webhook/weavelink-mfg04-copilot-local-v2` với Header Auth. Gắn credential cho các model OpenAI, node embedding và Pinecone. Giữ index `weavelink-policy-classic`, namespace mặc định, embedding `text-embedding-3-small` và giới hạn 4 kết quả.
- Cấu hình dưới đây áp dụng cho bản published v1 6 node. Cả hai bản dùng timeout workflow 15 giây và tắt lưu payload/progress.

- Sáu node: Catalogue webhook → Validate request → Grounded catalogue answer → Validate evidence → Return grounded response; Catalogue model là subnode model của LLM Chain.
- Webhook: POST, path `weavelink-mfg04-copilot-v1`, `authentication: headerAuth`, `responseMode: responseNode`.
- Header Name: `X-WeaveLink-Secret`; Value phải khớp `MFG04_AI_SECRET` phía backend.
- Model tham chiếu: `gpt-5.4-mini`, Responses API, maxTokens 2200, reasoning low, JSON object, timeout 14000 ms, maxRetries 0.
- Workflow timeout 15 giây; `saveDataSuccessExecution: none`, `saveDataErrorExecution: none`, `saveManualExecutions: false`, `saveExecutionProgress: false`. Không tự bật Retry On Fail.
- Reuse credential hợp lệ trên đích; Gateway có thể tự gắn nhưng phải kiểm tra kết quả. Không suy ra có credits/model chỉ vì Gateway xuất hiện. Không tự mua credits hoặc đổi model khi chưa được phép.

### Analytics và các workflow hình ảnh

- Analytics giữ timeout 25 giây. Segmentation và Personal-photo Try-on giữ timeout 120 giây và caller policy `none`. Cả ba cần Header Auth và credential model trên đích. Giữ model và cài đặt xử lý ảnh trong JSON.
- Synthetic Try-on giữ bốn node và model `gpt-image-2.5-sunburst` theo JSON, timeout 120 giây, caller policy `none`, tắt lưu payload/progress và retry.
- Giữ inactive, không publish/Execute hoặc thêm app URL. Không gửi ảnh cá nhân. Muốn nghiệm thu tạo ảnh phải có nhiệm vụ thực thi riêng.

### Secret và bàn giao cần thiết

- Với tài khoản mới, dùng secret ngẫu nhiên 32 byte; lưu chỉ ở `.env` git-ignored và credential/secret store thích hợp. Không hardcode vào Code node/SDK/JSON, không tắt authentication để vượt bước cấu hình.
- Dùng công cụ credential được cấp nếu có. Nếu không có khả năng ghi credential an toàn hoặc quy tắc công cụ yêu cầu người dùng thao tác, hoàn thành bản draft trước, gửi đúng link/node, yêu cầu người dùng nhập/lưu Header Auth rồi tiếp tục khi họ xác nhận. Không yêu cầu họ gửi secret vào chat.
- Khi bị chặn, ghi rõ bước đã xong/còn thiếu; tiếp tục phần độc lập. Không đổi app/hosting sang webhook chưa sẵn sàng.

## 5. Chuyển endpoint local và hosting

1. Sau khi credential sẵn sàng, publish các webhook trước đây nối ứng dụng và nằm trong phạm vi được duyệt. Đọc lại active version và webhook đích. Kiểm tra request thiếu/sai secret bị từ chối trước khi gọi AI. Giữ Try-on synthetic ở trạng thái inactive.
2. Với mỗi môi trường, đồng bộ **cùng một cặp URL/secret** và budget phù hợp:

   ```dotenv
   MFG04_AI_URL=https://DESTINATION_HOST/webhook/weavelink-mfg04-copilot-local-v2
   MFG04_AI_SECRET=<new-shared-secret>
   MFG04_AI_REQUEST_BUDGET=<authorized-total-attempt-cap>
   ```

   Đây là ví dụ cho Dony AI chính. Với môi trường còn dùng Copilot v1, giữ path v1 cho đến khi chủ dự án duyệt đổi phiên bản. Dùng Production webhook URL đọc từ workflow đích.
3. Local: cập nhật cặp URL/secret của từng webhook cần chuyển trong `.env` gốc, kiểm tra không trùng key và file vẫn git-ignored. Khởi động lại app tương ứng để nạp biến mới.
4. Vercel: xác minh team, project, environment và branch scope hiện tại. Storefront dùng các cặp URL/secret theo từng tính năng `MFG04_AI`, `MFG05_SEGMENT`, `MFG05_TRYON`; Staff dùng `MFG11_AI`. Chuyển cặp đã cấu hình khi webhook đích sẵn sàng. Chỉ thêm cặp mới cho môi trường được duyệt chạy tính năng đó. Giữ biến secret ở loại Secret. Không decrypt toàn bộ env.
5. Chú ý một variable có thể gắn cả Preview và Production. Giữ cấu hình scope hiện có trừ khi phạm vi chuyển đổi cần thay; không làm mất cấu hình môi trường khác. Kiểm tra target/commit trước redeploy, dùng đúng source đã được duyệt, chờ Ready.
6. Nghiệm thu Preview trước khi triển khai Production nếu đó là trình tự được duyệt. Không promote `dev` thành Production chỉ để sửa việc tài khoản n8n đổi. Nếu Production đã hỏng từ trước, báo riêng và ghi rõ chỉ biến đã được chuyển/chưa có deployment dùng được.
7. Giữ `STOREFRONT_ORIGIN` và alias đã xác minh; không đổi origin thành URL deployment ngẫu nhiên. Không đụng Staff, Supabase, Storage, database hoặc Resend nếu không có caller n8n liên quan.

Quota backend lưu bền vững theo hash URL endpoint, không reset khi restart/redeploy. Failed attempts cũng tiêu lượt. Trần 5 là tổng tối đa, không phải 5 lượt bổ sung hay số dư credits. Phải kiểm tra allowance hiện tại trước khi thử, không tự nâng trần/reset DB. Không khôi phục một con số từ phiên cũ nếu chưa có căn cứ được phép dùng nó.

## 6. Kiểm chứng giới hạn theo quyền hiện tại

- Đọc lại phạm vi execution/budget trong yêu cầu hiện tại. Nếu chưa có quyền gọi AI hoặc chưa xác định allowance còn lại, hoàn thành validation không tốn model rồi hỏi đúng phần còn thiếu. Không tự mặc định có hai lượt miễn phí.
- Chạy focused tests hiện có khi logic/contract có liên quan:

  ```powershell
  node --conditions=react-server --test tests/copilot-contract.test.mjs tests/copilot-http.test.mjs tests/copilot-budget.test.mjs
  ```

- Kiểm tra catalog và webhook thiếu/sai secret trong môi trường được duyệt. Phiên khách bị chặn trước khi gửi câu hỏi hoặc so sánh trong Dony AI chính.
- Nếu được phép chạy thử Dony AI, dùng tài khoản synthetic đã đăng nhập và 2–3 sản phẩm Published cùng loại cho ca so sánh. Kiểm tra câu trả lời, evidence và phiên bản hiện hành của sản phẩm theo hợp đồng. Một thao tác trên Storefront có thể gọi nhiều lượt, gồm cả lượt gợi ý câu hỏi, nên đối chiếu budget theo số lượt thực tế.
- Member technical follow-up dùng saved material facts, không tính là model test nếu backend trả lời trực tiếp. Đăng xuất phiên demo trong finally dù assertion khác thất bại.
- Ghi số **attempts**, kể cả lần lỗi; không auto retry. Khi budget/concurrency 429, dừng gọi model và báo đúng nguyên nhân, không tự sửa quota để test xanh.
- Không chạy script Storage tạo/upload/archive fixtures chỉ để thử n8n. Không load test AI. Giữ Deployment Protection; dùng auth/bypass hiện có đúng origin nếu được phép, không tạo share link/token mới ngoài phạm vi.
- Chỉ báo đã kiểm chứng boundary thực sự đi qua. API integration pass không đồng nghĩa browser UI, Production hay Try-on generation đã nghiệm thu.

## 7. Đồng bộ JSON local — bắt buộc cho mọi workflow tạo/sửa

Thực hiện sau mỗi lần tạo/sửa workflow, trước khi báo hoàn tất, kể cả workflow vẫn là draft:

1. Đọc lại graph/settings đã lưu trên n8n, không chỉ tin dữ liệu đã gửi hoặc response create thành công. Lấy đúng draft/published version thuộc phần thay đổi được duyệt.
2. Cập nhật file ổn định trong `integrations/n8n/`, ví dụ `weavelink-mfg04-copilot-local.json` cho Dony AI. Với workflow mới khác, dùng tên mô tả chức năng; không tạo một backup khác cho mỗi tài khoản.
3. Giữ các trường để import: name, nodes (type/typeVersion/name/parameters/position và các execution flags), connections và workflow settings. Không làm mất prompt, subnode connections, response contract, timeout hoặc no-retry/retention settings.
4. Portable copy đặt `active: false`; bỏ top-level live ID/version/ownership, node credential bindings, pinData, execution/history/binary data và secret/personal data. Credential được gắn lại trên tài khoản đích. Không chép metadata tài khoản vào backup; ID/link thuộc README/build log.
5. Nếu phát hiện secret/PII nằm ngay trong parameters, xử lý cấu hình credential/reference hợp lệ trong phạm vi đã được duyệt; không xuất nguyên trạng. Nếu chưa thể tạo bản import an toàn tương đương, ghi rõ blocker thay vì gọi backup hoàn chỉnh.
6. JSON local phản ánh bản đã lưu; giữ SDK hiện có đồng bộ nếu sửa node/logic tương ứng. Settings không được SDK biểu diễn vẫn phải có trong JSON và được xác minh trên workflow đích. Không tạo thêm định dạng không cần thiết.
7. Parse JSON, kiểm tra số node/connections và các settings cần giữ; xác nhận không có credential bindings/pinData hoặc secret đã biết. So sánh semantic graph/settings, không yêu cầu instance IDs giống nhau.
8. Nếu không đọc lại được bản đã lưu, bảo toàn bản local hiện có và báo chưa hoàn tất đồng bộ; không ghi đè bằng graph phỏng đoán. Quy tắc backup không cho phép bỏ validation hoặc báo hoàn tất khi artifact thiếu.

## 8. Ghi nhận và bàn giao cho phiên tiếp theo

- Cập nhật link workflow hiện tại trong [README](README.md), [MFG05](MFG05.md), hướng dẫn setup đang dùng; update origin guard trong `tools/check_catalog_services_live.mjs` khi đổi domain. Không thay link trong historical evidence.
- Ghi vào development plan/build log: ngày, nguồn backup, tài khoản/domain và ID đích, active/draft, credential đã gắn hay còn thiếu (không ghi Value), file JSON đã đồng bộ, môi trường/commit/deployment Ready, số attempts và kết quả, blocker và bước tiếp theo.
- Không ghi trạng thái lịch sử thành khẳng định live. Bằng chứng cũ: ngày 05/11/2026 có 9/9 focused tests đạt, compare/advisory qua Preview đạt; tổng bốn attempts được dùng trong trần 5 tại thời điểm đó. Không tái sử dụng allowance này cho một phiên mới mà chưa kiểm tra.
- Khi gián đoạn, ghi checkpoint đủ để tiếp tục từ bước dở dang, không recreate workflow hoặc retry model mù.
- Final trả link workflow/runbook, kết quả thật, changed files và lý do, phần chưa kiểm tra và rủi ro/quota còn lại. Chỉ archive/ngừng workflow cũ khi có quyền và đích đã nghiệm thu; tài khoản cũ hết hạn không phải rollback khả dụng.

## 9. Chẩn đoán tại boundary lỗi

| Hiện tượng | Hành động |
|---|---|
| Webhook 404 | Kiểm tra đúng domain/path, published version và Production URL |
| Webhook 401/403 với secret được cho là đúng | Đối chiếu credential assignment, Header Name, cặp secret và version đã publish; không tắt auth |
| `AI_NOT_CONFIGURED` | Kiểm tra URL HTTPS/secret tồn tại đúng môi trường và process/deployment đã nạp biến |
| `AI_BUDGET_OR_CONCURRENCY_LIMIT` / 429 | Kiểm tra allowance/leases; không tự tăng budget hoặc reset DB |
| `AI_UNAVAILABLE` / 503 | Kiểm tra provider credits/model/timeout/response validation trước khi cấp thêm lần thử |
| Vercel 302/trang login | Đây là Deployment Protection; dùng đường auth được duyệt, không coi là lỗi model |
| Local đạt, Preview lỗi | Kiểm tra scope/branch, cặp env và deployment mới Ready |
| MCP không có tool | Refresh inventory, kiểm tra OAuth/tài khoản và MCP visibility; không thay URL backend bằng MCP URL |
| Execution history trống | Có thể do retention đã tắt; dùng bằng chứng response đã kiểm tra, không bật lưu dữ liệu riêng tư chỉ để tạo log |

Nếu cần rollback/dừng AI, thực hiện trong phạm vi được duyệt: trần 0 + restart/redeploy để dừng, hoặc khôi phục cả URL và secret cũ nếu dịch vụ cũ còn chạy. Không xóa selection, seed lại data hay thay state nghiệp vụ để sửa migration.

## Nguồn tra cứu khi tool/schema thay đổi

- [n8n export/import](https://docs.n8n.io/workflows/export-import/)
- [n8n Webhook](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/)
- [n8n Header Auth](https://docs.n8n.io/integrations/builtin/credentials/webhook/)
- [n8n instance-level MCP](https://docs.n8n.io/connect/connect-to-n8n-mcp-server.md)
- [Vercel environment variables](https://vercel.com/docs/environment-variables)

Tài liệu này bắt đầu **sau khi MCP đích đã kết nối**. Nếu MCP chưa sẵn sàng, xử lý kết nối theo công cụ/tài liệu Codex hiện tại trước; không chạy migration dựa trên một dòng cấu hình chưa được kiểm chứng.
