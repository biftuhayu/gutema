import { NavigationIcon } from "@/components/common/NavigationIcon";
import { getMe } from "@/lib/api";

export default async function BlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await getMe();
  return (
    <div className="user-management-layout blog-management-layout">
      <nav className="finance-sidenav user-sidenav" aria-label="Blog sections">
        <p className="finance-sidenav-title">Olmaa Har'aa</p>

        <a href="/dashboard/blog/view">
          <NavigationIcon name="blog" />
          Blog view
        </a>
        <a href="/dashboard/blog/posts">
          <NavigationIcon name="blog" />
          Blog posts
        </a>
        {me.role === "admin" && (
          <>
            <a href="/dashboard/blog/slider">
              <NavigationIcon name="blog" />
              Slider
            </a>
            <a href="/dashboard/blog/settings">
              <NavigationIcon name="blog" />
              Blog settings
            </a>
          </>
        )}
      </nav>
      <div className="user-management-content">{children}</div>
    </div>
  );
}
