import { CollapsibleSideNav } from "@/components/common/CollapsibleSideNav";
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
      <CollapsibleSideNav
        className="user-sidenav"
        title="Olmaa Har'aa"
        ariaLabel="Blog sections"
      >
        <a href="/dashboard/blog/view">
          <NavigationIcon name="blog" />
          <span className="finance-sidenav-label">Blog view</span>
        </a>
        <a href="/dashboard/blog/posts">
          <NavigationIcon name="blog" />
          <span className="finance-sidenav-label">Blog posts</span>
        </a>
        {me.role === "admin" && (
          <>
            <a href="/dashboard/blog/slider">
              <NavigationIcon name="blog" />
              <span className="finance-sidenav-label">Slider</span>
            </a>
            <a href="/dashboard/blog/settings">
              <NavigationIcon name="blog" />
              <span className="finance-sidenav-label">Blog settings</span>
            </a>
          </>
        )}
      </CollapsibleSideNav>
      <div className="user-management-content">{children}</div>
    </div>
  );
}
