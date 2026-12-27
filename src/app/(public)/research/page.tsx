import { catalog } from "@/lib/catalog";
import { Title, Entry, Empty } from "@/components/Editorial";
import { readable } from "@/lib/schema";
export const metadata = { title: "Research" };
export default async function Research() {
  const c = await catalog();
  return (
    <>
      <Title eyebrow="Reading room" title="Research">
        Explore a proof, work through an example or read a project write-up.
      </Title>
      <div className="wrap inner split">
        <aside>
          <h2>Notes and articles</h2>
        </aside>
        <div>
          {c.blog_posts.length ? (
            c.blog_posts.map((p) => (
              <Entry
                key={p.slug}
                href={"/research/" + p.slug}
                title={p.title}
                tag={readable(p.category)}
                subtitle={p.excerpt + " — " + p.authors.join(", ")}
              />
            ))
          ) : (
            <Empty title="No articles published yet">
              In the meantime, explore these readings from the resource library.
            </Empty>
          )}
          <h2 className="mt-10">Further reading</h2>
          {c.resources
            .filter((r) => ["paper", "book"].includes(r.resource_type))
            .map((r) => (
              <Entry
                href={r.url}
                key={r.slug}
                title={r.title}
                subtitle={r.author_org ?? r.topic}
              />
            ))}
          <Entry href="/resources" title="Full resource library" />
        </div>
      </div>
    </>
  );
}
