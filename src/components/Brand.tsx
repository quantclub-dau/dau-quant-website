import Image from "next/image";
import Link from "next/link";
export default function Brand() {
  return (
    <Link className="brand" href="/">
      <Image
        src="/quant-club.jpg"
        alt=""
        width={52}
        height={52}
        unoptimized
        loading="eager"
      />
      Quant Club DAU
    </Link>
  );
}
