import { redirect } from "next/navigation";
import { SliderPhotosManager } from "@/components/blog/SliderPhotosManager";
import { SliderAdminTabs } from "@/components/blog/SliderAdminTabs";
import { DataExportMenu } from "@/components/common/DataExportMenu";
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
        <DataExportMenu
          className="slider-page-export"
          title="Homepage slider photos"
          sections={[{
            title: "Homepage slides",
            columns: ["Title", "Description", "Created", "Photo URL", "Crop X", "Crop Y", "Rotation"],
            rows: slides.map((slide) => [
              slide.photoTitle,
              slide.photoDescription,
              slide.createdAt,
              slide.photoUrl,
              slide.cropX,
              slide.cropY,
              slide.rotation,
            ]),
          }]}
        />
      </header>
      <SliderAdminTabs active="homepage" />
      <section className="panel">
        <SliderPhotosManager slides={slides} audience="homepage" />
      </section>
    </>
  );
}
