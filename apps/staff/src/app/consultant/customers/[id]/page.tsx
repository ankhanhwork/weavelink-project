import { CustomerProfile } from "../../../customer-profile";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <CustomerProfile id={(await params).id} base="/consultant/customers" />;
}
