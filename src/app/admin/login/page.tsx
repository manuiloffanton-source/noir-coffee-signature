import { redirect } from "next/navigation";
import { getCurrentAdminSession } from "@/lib/auth/session";
import { getActiveDbDriverName } from "@/lib/db";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getCurrentAdminSession();
  if (session) {
    redirect("/admin");
  }

  return <AdminLoginClient dbDriver={getActiveDbDriverName()} />;
}
