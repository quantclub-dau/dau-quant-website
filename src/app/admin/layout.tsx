import Brand from "@/components/Brand";
import "./admin.css";
export const metadata = {
  title: "Club administration",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <main className="wrap inner admin">
      <Brand />
      {children}
    </main>
  );
}
