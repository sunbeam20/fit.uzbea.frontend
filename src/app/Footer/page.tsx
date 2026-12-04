import Link from "next/link";
import { brand } from "@/lib/brand";

const Footer = () => {
  return (
    <footer className="w-full border-t border-[var(--border)]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[var(--text)]">{brand.name}</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {brand.tagline}
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-[var(--text-muted)]">
          <Link href="/" className="hover:text-[var(--accent)]">
            Dashboard
          </Link>
          <Link href="/product" className="hover:text-[var(--accent)]">
            Products
          </Link>
          <Link href="/pos" className="hover:text-[var(--accent)]">
            POS
          </Link>
          <Link href="/settings" className="hover:text-[var(--accent)]">
            Settings
          </Link>
        </div>
        <p className="text-xs text-[var(--text-subtle)]">
          © {new Date().getFullYear()} {brand.name}
        </p>
      </div>
    </footer>
  );
};

export default Footer;
