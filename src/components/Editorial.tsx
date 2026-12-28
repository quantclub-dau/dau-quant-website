import Link from "next/link";
import { ArrowUpRight, ArrowRight, ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Diagram } from "./Diagram";
export function Title({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="grid-bg title">
      <div className="wrap relative">
        <span className="label kicker">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{children}</p>
        <Diagram name={title} />
      </div>
    </section>
  );
}
export function Entry({
  href,
  title,
  subtitle,
  tag,
}: {
  href: string;
  title: string;
  subtitle?: string;
  tag?: string;
}) {
  return (
    <Link className="entry" href={href}>
      {tag && <span className="label">{tag}</span>}
      <span>
        {title}
        {subtitle && <small>{subtitle}</small>}
      </span>
      {href.startsWith("/") ? <ArrowRight /> : <ArrowUpRight />}
    </Link>
  );
}
export function Detail({
  back,
  title,
  tag,
  children,
}: {
  back: string;
  title: string;
  tag: string;
  children: ReactNode;
}) {
  return (
    <article className="wrap inner detail">
      <Link href={"/" + back} className="back">
        <ArrowLeft size={17} /> All {back}
      </Link>
      <div className="label">{tag}</div>
      <h1>{title}</h1>
      {children}
    </article>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
