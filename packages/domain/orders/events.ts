import "server-only";
import type {PoolClient} from "pg";

const notices:Record<string,string>={OrderCreated:"Đơn hàng mới đã được tạo.",DigitalDesignApproved:"Thiết kế số đã được duyệt.",SampleStarted:"Dony bắt đầu chuẩn bị mẫu vật.",SampleDispatched:"Mẫu vật đã được gửi.",SampleApproved:"Mẫu vật đã được duyệt.",SampleRevisionRequested:"Khách hàng yêu cầu chỉnh sửa mẫu.",SampleRevisionQuoted:"Báo giá vòng mẫu mới đang chờ xác nhận.",SampleRevisionAccepted:"Báo giá mẫu mới đã được xác nhận.",ContractGenerated:"Hợp đồng demo đã sẵn sàng để xem.",ContractSigned:"Khách hàng đã xác nhận hợp đồng demo.",ProductionStarted:"Đơn hàng đã bắt đầu sản xuất.",OrderShipped:"Đơn hàng đã được gửi đi.",DeliveryEvidenceRecorded:"Dony đã ghi nhận chứng từ giao hàng.",CustomerReceiptConfirmed:"Đã ghi nhận xác nhận nhận hàng.",DemoPaymentSucceeded:"Thanh toán mô phỏng đã thành công.",DemoPaymentFailed:"Thanh toán mô phỏng chưa thành công."};
export async function recordOrderEvent(client:PoolClient,actor:string,orderId:string,type:string,details:Record<string,unknown>={}){
 const event=(await client.query("insert into app_private.order_events(order_id,actor_user_id,event_type,details) values($1,$2,$3,$4) returning event_id",[orderId,actor,type,JSON.stringify(details)])).rows[0];
 const analyticsType=type==="ContractGenerated"?"contract_ready":type==="ContractSigned"?"contract_signed":type.replace(/[A-Z]/g,(c,i)=>`${i?"_":""}${c.toLowerCase()}`);
 const outbox=(await client.query("insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json) values('MFG-06','OrderEvent',$1,$2,$3) returning outbox_event_id",[event.event_id,analyticsType,JSON.stringify({order_id:orderId,event_type:type,details})])).rows[0];
 const notice=notices[type]??"Đơn hàng của bạn vừa được cập nhật.";
 await client.query(`insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
  select o.customer_id,$2::uuid,'OrderUpdated','Cập nhật đơn hàng', $3,'/orders/'||o.order_id::text from app_private.orders o where o.order_id=$1
  union all select s.user_id,$2::uuid,'OrderUpdated','Đơn hàng cần theo dõi',$3,'/admin/orders/'||$1::text from app_private.staff_accounts s where s.role='SalesAdmin' and s.status='Active'`,[orderId,outbox.outbox_event_id,notice]);
}
