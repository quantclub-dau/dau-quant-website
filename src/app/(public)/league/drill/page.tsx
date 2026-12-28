import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Drill from "./Drill";
import "../quant.css";
export const metadata = {
  title: "Two-minute drill · Quant League",
  description:
    "Two minutes of mental maths for quant interview practice, with a new shared set every day.",
};
export default function DrillPage() {
  return (
    <div className="wrap inner lg-drill">
      <Link href="/league" className="back">
        <ArrowLeft size={17} /> Quant League
      </Link>
      <Drill />
    </div>
  );
}
