import "katex/dist/katex.min.css";
import "./admin.css";
export const metadata = {
  title: "Club administration",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="admin">{children}</div>;
}
