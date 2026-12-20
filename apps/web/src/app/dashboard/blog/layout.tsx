import { BlogSideNav } from "@/components/blog/BlogSideNav";
import { getMe } from "@/lib/api";

export default async function BlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await getMe();
  return (
    <div className="user-management-layout blog-management-layout">
      <BlogSideNav isAdmin={me.role === "admin"} />
      <div className="user-management-content">{children}</div>
    </div>
  );
}
