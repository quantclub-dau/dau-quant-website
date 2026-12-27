import { Directory } from "@/components/Directory";
import { Title } from "@/components/Editorial";
import { catalog } from "@/lib/catalog";
import { readable } from "@/lib/schema";
export const metadata = { title: "Resource library" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const [c, initial] = await Promise.all([catalog(), searchParams]);
  return (
    <>
      <Title eyebrow="Study" title="Resource library">
        Explore courses, books and notes on probability, programming and
        quantitative finance.
      </Title>
      <div className="wrap inner">
        <Directory
          initial={initial}
          rows={c.resources.map((r) => ({
            title: r.title,
            href: r.url,
            meta: r.author_org ?? r.topic,
            desc: r.description,
            download: r.pdf_url ?? undefined,
            fields: {
              Topic: [r.topic],
              Format: [readable(r.resource_type)],
              Level: [readable(r.difficulty)],
              Access: [r.is_free ? "Free" : "Paid"],
            },
          }))}
        />
      </div>
    </>
  );
}
