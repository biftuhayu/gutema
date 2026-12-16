import { redirect } from "next/navigation";
import { UsersSideNav } from "@/components/users/UsersSideNav";
import { getMe } from "@/lib/api";

export default async function UsersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await getMe();
  if (me.role !== "admin") redirect("/dashboard");

  return (
    <div className="user-management-layout">
      <UsersSideNav />
      <div className="user-management-content">{children}</div>
    </div>
  );
}
