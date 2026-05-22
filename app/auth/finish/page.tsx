import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function AuthFinishPage() {
  const user = await getCurrentUser();
  redirect(user ? "/" : "/login");
}
