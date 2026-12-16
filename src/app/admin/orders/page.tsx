import { AdminShell } from "@/components/admin/AdminShell";
import { OrdersDashboard } from "@/components/admin/OrdersDashboard";

export default function AdminOrdersPage() {
  return (
    <AdminShell>
      <OrdersDashboard />
    </AdminShell>
  );
}
