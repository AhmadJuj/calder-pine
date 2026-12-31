import SimpleHeader from "@/components/SimpleHeader";
import AdminApp from "@/components/admin/AdminApp";

export default function AdminPage() {
  return (
    <>
      <SimpleHeader cart={false} />
      <main className="admin">
        <AdminApp />
      </main>
    </>
  );
}
