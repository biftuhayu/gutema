import { redirect } from "next/navigation";
import { SliderPhotosManager } from "@/components/blog/SliderPhotosManager";
import { SliderAdminTabs } from "@/components/blog/SliderAdminTabs";
import { api, getMe } from "@/lib/api";
import type { SliderPhoto } from "@app/types";

export default async function BlogSliderPage() {
  const me = await getMe();
  if (me.role !== "admin") redirect("/dashboard/blog/posts");

  const slides = await api<SliderPhoto[]>("/blog/slider?audience=homepage");

  return (
    <>
      <header className="page-heading slider-admin-heading">
        <div>
          <p className="eyebrow">Update Slider Photos</p>
        </div>
      </header>
      <SliderAdminTabs active="homepage" />
      <section className="panel">
        <SliderPhotosManager slides={slides} audience="homepage" />
      </section>
    </>
  );
}
