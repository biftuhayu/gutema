import { redirect } from "next/navigation";
import { SliderPhotosManager } from "@/components/blog/SliderPhotosManager";
import { SliderAdminTabs } from "@/components/blog/SliderAdminTabs";
import { api, getMe } from "@/lib/api";
import type { SliderPhoto } from "@app/types";

export default async function DashboardSliderPage() {
  const me = await getMe();
  if (me.role !== "admin") redirect("/dashboard/blog/posts");

  const slides = await api<SliderPhoto[]>("/blog/slider?audience=dashboard");

  return (
    <div className="slider-admin-page">
      <SliderAdminTabs active="dashboard" />
      <section className="panel">
        <SliderPhotosManager slides={slides} audience="dashboard" />
      </section>
    </div>
  );
}
