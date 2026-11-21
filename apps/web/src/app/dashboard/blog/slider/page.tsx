import { redirect } from "next/navigation";
import { SliderPhotosManager } from "@/components/SliderPhotosManager";
import { SliderAdminTabs } from "@/components/SliderAdminTabs";
import { api, getMe } from "@/lib/api";
import type { SliderPhoto } from "@/lib/types";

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
