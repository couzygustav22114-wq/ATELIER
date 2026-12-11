import Link from "next/link";
import { MainNav } from "@/components/navigation/MainNav";
import { HeaderTools } from "@/components/navigation/HeaderTools";
import { BrandLogo } from "@/components/brand/BrandLogo";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand" aria-label="ATELIER home">
        <BrandLogo className="brand__logo" />
        <span className="brand__word">ATELIER</span>
      </Link>
      <MainNav />
      <HeaderTools />
    </header>
  );
}
