import { AdminShell } from "@/components/admin/AdminShell";
import { InventoryManager } from "@/components/admin/InventoryManager";

export default function AdminInventoryPage() {
  return (
    <AdminShell>
      <InventoryManager />
    </AdminShell>
  );
}
