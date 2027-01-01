import Link from "next/link";
import { Logo } from "@/components/Logo";
import { site } from "@/config/site";

export const wrap = "mx-auto w-full max-w-[1120px] px-5 md:px-8";

export function Nav() {
  return (
    <header className="border-b border-guide">
      <div className={`${wrap} flex h-16 items-center justify-between`}>
        <Logo />
        <nav className="flex items-center gap-6 text-[14px]">
          <a href="#features" className="hidden text-ink-soft hover:text-ink sm:inline">기능</a>
          <a href="#research" className="hidden text-ink-soft hover:text-ink sm:inline">설문·인터뷰</a>
          <Link href="/app" className="flex h-10 items-center border-b border-ink">플래너 열기</Link>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-guide">
      <div className={`${wrap} flex flex-col gap-3 py-10 text-[13px] text-ink-soft md:flex-row md:items-center md:justify-between`}>
        <Logo />
        <p className="max-w-[40em]">{site.slogan}</p>
      </div>
    </footer>
  );
}
