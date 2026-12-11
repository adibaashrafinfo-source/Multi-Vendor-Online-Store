import { redirect } from "next/navigation";

// /admin itself has no content — the panel starts at the Dashboard.
export default function AdminIndex() {
  redirect("/admin/dashboard");
}
