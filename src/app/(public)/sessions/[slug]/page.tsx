import { catalog } from "@/lib/catalog";
import { Detail } from "@/components/Editorial";
import { Gallery } from "@/components/Gallery";
import { MathText } from "@/components/MathText";
import { dateLabel, readable } from "@/lib/schema";
import { notFound } from "next/navigation";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = (await catalog()).sessions.find((p) => p.slug === slug);
  return { title: item?.title };
}
export default async function Session({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [c, { slug }] = await Promise.all([catalog(), params]);
  const s = c.sessions.find((a) => a.slug === slug);
  if (!s) notFound();
  const upcoming = s.is_upcoming && Date.parse(s.held_at) > Date.now();
  const time = new Date(s.held_at).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
  });
  return (
    <Detail back="sessions" title={s.title} tag={readable(s.session_type)}>
      <p>
        {[dateLabel(s.held_at), time + " IST", s.venue, ...s.speakers]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <MathText>{s.summary_md}</MathText>
      <div className="actions">
        {upcoming && s.rsvp_url && (
          <a href={s.rsvp_url} className="btn primary">
            RSVP ↗
          </a>
        )}
        {upcoming && (
          <a href={"/api/calendar.ics?type=session&id=" + s.id} className="btn">
            Add to calendar
          </a>
        )}
        {[
          ["Notebook", s.notebook_url],
          ["Recording", s.recording_url],
          ["Open slides", s.slides_pdf_url],
        ].map(
          ([label, url]) =>
            url && (
              <a className="btn" href={url} key={label}>
                {label} ↗
              </a>
            ),
        )}
      </div>
      {s.slides_pdf_url && (
        <iframe
          title="Session slides"
          sandbox=""
          src={s.slides_pdf_url}
          className="mt-8 w-full aspect-video"
          loading="lazy"
        />
      )}
      <Gallery photos={c.session_photos.filter((p) => p.session_id === s.id)} />
    </Detail>
  );
}
