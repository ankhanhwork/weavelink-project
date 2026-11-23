import type {Evidence,Fact} from './explain.ts';

// The model selects a report concept. The server owns its definition, wording and cited values.
const overview = {
  revenue_refunds: ['A day can have negative net recognized revenue when refunds exceed recognized revenue that day. That alone does not establish a data error.', 'Doanh thu ghi nhận ròng trong ngày có thể âm khi tiền hoàn lớn hơn doanh thu ghi nhận ngày đó. Chỉ riêng giá trị âm chưa đủ để kết luận dữ liệu sai.'],
  order_date_basis: ['Count new orders on creation and recognize revenue on completion, even across months. Both use Vietnam business dates (Asia/Ho_Chi_Minh), including the start and excluding the end.', 'Đơn mới thuộc kỳ tạo đơn. Doanh thu thuộc kỳ hoàn tất, kể cả khi đơn được tạo ở tháng trước. Cả hai dùng ngày kinh doanh tại Việt Nam (Asia/Ho_Chi_Minh), gồm đầu kỳ và loại trừ cuối kỳ.'],
  first_customer: ['A new customer is placing their first order anywhere at Dony. A previous Dony order for any product excludes them, regardless of registration date or the product filter.', 'Khách mới là khách có đơn đầu tiên trên toàn Dony. Nếu khách đã mua sản phẩm khác ở Dony thì lần đầu mua sản phẩm đang lọc vẫn không được tính là khách mới.'],
  completed_order_value: ['The completed-orders table shows contract values. Recognized revenue also accounts for applicable refunds. Net cash uses accepted settlements less refunds by payment or refund date.', 'Bảng đơn hoàn tất hiển thị giá trị hợp đồng. Doanh thu ghi nhận còn tính các khoản hoàn tiền liên quan. Tiền thực thu tính theo ngày thanh toán được chấp nhận và ngày hoàn tiền.'],
};
const journey = {
  distinct_milestones: ['Each eligible cohort unit reaches a milestone once on its evidence chain. Reloads, extra design saves or multiple orders linked to one journey do not multiply the journey conversion. Linked order count is separate.', 'Mỗi đơn vị đủ điều kiện chỉ đạt một mốc một lần trên cùng chuỗi bằng chứng. Tải lại trang, lưu thêm phiên bản hoặc nhiều đơn liên kết với cùng hành trình không nhân số hành trình chuyển đổi. Số đơn liên kết được đếm riêng.'],
  observation_window: ['As-of observes each entry until the report cutoff, giving entries unequal time. Fixed follow-up gives each eligible entry the same time after entry and excludes immature entries. Compare figures only if both snapshots are available.', 'As-of theo dõi từng đơn vị đến lúc chốt nên thời gian quan sát khác nhau. Fixed follow-up dùng cùng thời lượng tính từ lúc vào nhóm và loại các đơn vị chưa đủ thời gian. Muốn so số cụ thể cần có cả hai bản báo cáo.'],
  terminal_wait: ['Cancelled and completed orders remain in the state inventory. Their waiting interval is closed, so neither contributes an open waiting age.', 'Đơn đã hủy hoặc hoàn tất vẫn có trong bảng trạng thái. Thời gian chờ của chúng đã kết thúc nên chúng không đóng góp vào thống kê tuổi chờ đang mở.'],
  wait_vs_approval: ['Open waiting age measures time since entry into the current state at cutoff. Creation-to-approval measures a completed interval for orders with an observed approval. They measure different populations and intervals.', 'Tuổi chờ mở tính từ khi vào trạng thái hiện tại đến lúc chốt. Thời gian từ tạo đơn đến duyệt mẫu là khoảng đã hoàn thành của các đơn có bằng chứng duyệt. Hai chỉ số dùng hai nhóm đơn và hai khoảng thời gian khác nhau.'],
  revision_timing: ['Each revision cycle needs its own start and decision. Without the start of that cycle its duration is unknown. Dividing the total or borrowing another cycle’s start cannot recover it.', 'Mỗi vòng sửa cần mốc bắt đầu và quyết định của chính vòng đó. Thiếu mốc bắt đầu thì thời gian vòng đó chưa xác định. Chia đều tổng thời gian hoặc lấy mốc của vòng khác đều không cho kết quả đáng tin cậy.'],
  zero_balance: ['An order can complete with no balance collection when nothing is due. Aggregate counts cannot establish whether an individual order was in error.', 'Đơn có thể hoàn tất mà không cần thu phần còn lại nếu số dư phải trả bằng không. Số liệu tổng hợp chưa đủ để kết luận một đơn cụ thể bị lỗi.'],
  payment_population: ['Payment outcomes count attempts, including retries, across the whole observed order cohort. Fixed follow-up conversion counts distinct eligible cohort units. The denominators differ.', 'Kết quả thanh toán đếm các lần thử, gồm cả thử lại, trên toàn bộ nhóm đơn quan sát. Chuyển đổi fixed follow-up đếm các đơn vị riêng biệt đủ điều kiện. Hai mẫu số khác nhau.'],
  zero_denominator: ['Step conversion is N/A when the previous-stage count is zero. Overall conversion is N/A when the eligible entry count is zero.', 'Tỷ lệ từ bước trước là N/A khi bước trước có mẫu số bằng không. Tỷ lệ từ đầu nhóm cũng là N/A khi số đơn vị đủ điều kiện bằng không.'],
};

export function reportAnswers(e:Evidence,english:boolean,format:(f:Fact)=>string){
  const result=new Map<string,{topic:string;text:string;evidence:{label:string;value:string}[]}>();
  const language=english?0:1;
  const define=(id:string,words:string[])=>result.set(id,{topic:words[0],text:words[language],evidence:[{label:english?'Report definition':'Định nghĩa báo cáo',value:e.context.report??'Analytics'}]});
  const isOverview=e.context.report==='Overview';
  define('unmeasured_cause',['The report shows observed outcomes. An external cause such as the weather cannot be established without evidence linking that factor to the outcome.','Báo cáo ghi nhận kết quả quan sát được. Muốn kết luận một yếu tố bên ngoài như thời tiết gây ra thay đổi, cần bằng chứng liên kết yếu tố đó với kết quả.']);
  for(const [id,words] of Object.entries(isOverview?overview:journey))define(id,words);
  if(e.context.report?.includes('design_service'))define('service_approval',['Simple assessment itself satisfies request approval. Only Complex requests use the fee-acceptance branch.','Đánh giá Simple đã đủ để qua bước duyệt yêu cầu. Chỉ yêu cầu Complex mới cần khách chấp nhận phí thiết kế.']);

  const metric=(id:string,en:string,vi:string,labels:string[])=>{
    const facts=labels.map(label=>e.facts.find(f=>f.label.split(' (kỳ báo cáo ')[0]===label));
    if(facts.some(f=>!f||f.value===null))return;
    const units:Record<string,string[]>={product_entry:['product entries','lượt vào sản phẩm'],journey:['journeys','hành trình'],order:['orders','đơn hàng']};
    const values=(facts as Fact[]).map(f=>({label:f.label.split(' (kỳ báo cáo ')[0],value:f.label.startsWith('Counting unit')?(units[String(f.value)]?.[language]??format(f)):format(f)}));
    const template=english?en:vi;
    result.set(id,{topic:en,text:template.replace(/\$(\d+)/g,(_,i)=>values[Number(i)].value),evidence:values});
  };
  if(isOverview){
    metric('first_customer',overview.first_customer[0]+' New customers in this report: $0.',overview.first_customer[1]+' Kỳ này có $0 khách mới.',['New ordering customers']);
    metric('revenue_and_cash','Recognized revenue was $0. Net cash collected was $1. Revenue follows completion and applicable refunds; cash follows settlement and refund dates.','Doanh thu ghi nhận là $0. Tiền thực thu ròng là $1. Doanh thu dựa trên thời điểm hoàn tất và các khoản hoàn liên quan, còn tiền thực thu dựa trên ngày thanh toán và hoàn tiền.',['Recognized revenue','Net cash collected']);
    metric('design_fees','Recognized revenue was $0, including $1 in design fees. The fee is already part of the revenue total.','Doanh thu ghi nhận là $0, trong đó có $1 phí thiết kế. Phí này đã nằm trong tổng doanh thu.',['Recognized revenue','Included design fees']);
    metric('daily_revenue_peak','The first date at the highest recognized revenue was $0 at $1. The number of days sharing that peak was $2.','Ngày đầu đạt doanh thu ghi nhận cao nhất là $0, với $1. Có $2 ngày cùng đạt mức cao nhất.',['First date with the highest daily recognized order revenue','Highest daily recognized order revenue','Number of days at the highest daily recognized order revenue (one means a unique peak)']);
    metric('activity_days','There were $0 days with activity and $1 days with positive revenue. Orders, customers or cash can create activity on a day without positive revenue.','Có $0 ngày có hoạt động và $1 ngày có doanh thu dương. Ngày có đơn, khách mới hoặc thu tiền vẫn có thể có hoạt động dù doanh thu không dương.',['Days with activity','Days with positive recognized revenue']);
    metric('peak_customer_week','The first highest new-customer week was $0 with $1 new customers. Number of weeks tied: $2.','Tuần đầu tiên đạt đỉnh khách mới là $0, với $1 khách mới. Số tuần cùng đạt đỉnh là $2.',['First highest new-customer week, inclusive dates','New customers in the highest week','Number of report weeks tied for most new customers']);
  }else{
    metric('counting_unit','The unit counted at each conversion stage is $0. Linked entities and current order inventory are counted separately.','Đơn vị đếm tại mỗi bước chuyển đổi là $0. Các đối tượng liên kết và số đơn trong bảng trạng thái được đếm riêng.',['Counting unit for this saved funnel']);
    metric('signed_without_deposit','$0 reached Contract signed without reaching Deposit accepted in the observation window. This does not establish abandonment.','Có $0 đơn vị đã ký hợp đồng nhưng chưa đạt bước cọc trong cửa sổ quan sát. Chưa tiến tiếp không đủ để kết luận khách bỏ mua.',['Reached Contract signed but not Deposit accepted']);
    metric('approval_duration','Median elapsed time from order creation to sample approval including revisions was $0, from $1 observed orders. This measures completed approvals, not current open waiting age.','Thời gian trung vị từ tạo đơn đến duyệt mẫu, gồm cả sửa mẫu, là $0 trên $1 đơn có bằng chứng. Đây là thời gian đến lúc đã duyệt mẫu, khác với tuổi chờ đang mở tại lúc chốt.',['Median elapsed time from creation to sample approval including rework, full observed order cohort','Observed orders with sample approval timing']);
    metric('waiting_age','Current open waiting age for $0: minimum $1, median $2 and maximum $3, from $4 timed orders. This covers the selected open state, not the time to sample approval for the cohort.','Tuổi chờ mở của nhóm $0 ngắn nhất là $1, trung vị $2, dài nhất $3. Có $4 đơn đo được trong trạng thái đã chọn. Thời gian từ tạo đơn đến duyệt mẫu là một chỉ số riêng.',['Selected inventory state','Minimum current open waiting age in selected state (seconds)','Median current open waiting age in selected state (seconds)','Maximum current open waiting age in selected state (seconds)','Orders with measurable open waiting age in selected state']);
    const sources=e.facts.filter(f=>f.label.startsWith('Selected state evidence: '));
    if(sources.length){
      const evidence=sources.map(f=>({label:f.label.split(' (kỳ báo cáo ')[0].slice('Selected state evidence: '.length),value:format(f)}));
      result.set('waiting_responsibility',{topic:'Responsible party and observed source event in selected waiting state',text:(english?'Observed event / responsible party in ':'Sự kiện ghi nhận / bên chịu trách nhiệm ở nhóm ')+e.context.selected_waiting_state+': '+evidence.map(x=>x.label).join('; ')+'.',evidence});
    }
  }
  // Individual saved facts let compound questions select multiple metrics without any generated prose.
  for(const f of e.facts){
    if(f.value===null)continue;
    const label=f.label.split(' (kỳ báo cáo ')[0],value=format(f);
    result.set(f.id,{topic:label,text:label+': '+value+'.',evidence:[{label,value}]});
  }
  if(!isOverview){
    const open=e.facts.filter(f=>f.label.startsWith('Current orders in ')&&!f.label.includes('(terminal,'));
    const evidence=open.map(f=>({label:f.label.split(' (kỳ báo cáo ')[0],value:format(f)}));
    if(evidence.length)result.set('open_inventory',{topic:'Where orders are currently waiting / counts by open state',text:evidence.map(item=>item.label+': '+item.value).join('; ')+'.',evidence});
    const rates=e.facts.filter(f=>f.label.includes(': step conversion from previous stage')&&typeof f.value==='number');
    if(rates.length){
      const minimum=Math.min(...rates.map(f=>Number(f.value)));
      const evidence=rates.filter(f=>f.value===minimum).map(f=>({label:f.label.split(':')[0],value:format(f)}));
      result.set('lowest_conversion',{topic:'Which stage has the lowest observed conversion from the previous stage, including ties',text:(english?'Lowest step conversion: ':'Tỷ lệ chuyển tiếp thấp nhất: ')+evidence.map(item=>item.label+' ('+item.value+')').join(', ')+'.',evidence});
    }
  }
  return result;
}

// The provider classifies intent. Only IDs offered by this request can produce visible findings.
export function renderReportDecision(raw:unknown,catalog:ReturnType<typeof reportAnswers>,english:boolean){
  const empty={answer_status:'insufficient_data',findings:[] as {kind:'fact';text:string;evidence:{label:string;value:string}[]}[],caveats:[] as string[],clarification:null as string|null};
  if(!raw||typeof raw!=='object')return empty;
  const d=raw as Record<string,unknown>;
  if(d.contract_version!==2||Object.keys(d).some(k=>!['contract_version','decision','ids'].includes(k))||!Array.isArray(d.ids))return empty;
  if(d.decision==='answer'){
    if(!d.ids.length||d.ids.length>5||new Set(d.ids).size!==d.ids.length)return empty;
    for(const id of d.ids)if(typeof id!=='string'||!catalog.has(id))return empty;
    return {...empty,answer_status:'answered',findings:d.ids.map(id=>{
      const {text,evidence}=catalog.get(id)!;
      return {kind:'fact' as const,text,evidence};
    })};
  }
  if(d.ids.length)return empty;
  switch(d.decision){
    case 'clarify':return {...empty,answer_status:'clarification',clarification:english?'Which metric or stage in this report do you mean?':'Bạn muốn hỏi về chỉ số hoặc bước nào trong báo cáo này?'};
    case 'scope':return {...empty,answer_status:'unsupported',caveats:[english?'I can only explain this saved Analytics report.':'Trợ lý chỉ giải thích báo cáo Analytics đang xem.']};
    case 'restricted':return {...empty,answer_status:'unsupported',caveats:[english?'Only aggregate, read-only analysis is available.':'Trợ lý chỉ được đọc số liệu tổng hợp của báo cáo.']};
    case 'filters':return {...empty,answer_status:'unsupported',caveats:[english?'Apply the requested filters and ask about the new report.':'Hãy áp dụng bộ lọc cần xem rồi hỏi trên báo cáo mới.']};
    default:return empty;
  }
}
