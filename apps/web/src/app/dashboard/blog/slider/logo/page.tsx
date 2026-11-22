import { redirect } from "next/navigation";
import { LogoManager } from "@/components/blog/LogoManager";
import { SliderAdminTabs } from "@/components/blog/SliderAdminTabs";
import { getMe } from "@/lib/api";

export default async function SliderLogoPage() {
  const me = await getMe();
  if (me.role !== "admin") redirect("/dashboard/blog/posts");

  return (
    <>
      <header className="page-heading slider-admin-heading">
        <div>
          <p className="eyebrow">Update Logo</p>
        </div>
      </header>
      <SliderAdminTabs active="logo" />
      <section className="panel">
        <LogoManager />
      </section>
    </>
  );
}
