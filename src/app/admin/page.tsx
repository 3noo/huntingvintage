import { AdminShell } from "@/components/admin/AdminShell";
import { OrdersDashboard } from "@/components/admin/OrdersDashboard";

export default function AdminOrdersHomePage() {
  return (
    <AdminShell>
      <OrdersDashboard />
    </AdminShell>
  );
}
