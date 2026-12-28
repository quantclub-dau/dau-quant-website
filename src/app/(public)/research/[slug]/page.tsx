import { catalog } from "@/lib/catalog";
import { Detail } from "@/components/Editorial";
import { MathText } from "@/components/MathText";
import { dateLabel, readable } from "@/lib/schema";
import { notFound } from "next/navigation";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = (await catalog()).blog_posts.find((p) => p.slug === slug);
  return { title: item?.title, description: item?.excerpt };
}
import Image from "next/image";
export default async function Article({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [c, { slug }] = await Promise.all([catalog(), params]);
  const p = c.blog_posts.find((a) => a.slug === slug);
  if (!p) notFound();
  return (
    <Detail back="research" title={p.title} tag={readable(p.category)}>
      <div className="progress" />
      <p>
        {p.authors.join(", ")} {p.published_at && dateLabel(p.published_at)}
      </p>
      {p.cover_image_url && (
        <Image
          className="article-image"
          width={920}
          height={520}
          src={p.cover_image_url}
          alt=""
        />
      )}
      <MathText>{p.content_md}</MathText>
    </Detail>
  );
}
