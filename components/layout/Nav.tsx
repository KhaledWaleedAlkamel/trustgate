import Link from "next/link";

const ITEMS = [
  { href: "/reviews", label: "Reviews" },
  { href: "/reviews/new", label: "New Review" },
  { href: "/queue", label: "Queue" },
  { href: "/sources", label: "Sources" },
  { href: "/audit", label: "Audit" },
];

export function Nav() {
  return (
    <nav className="border-b bg-white">
      <div className="mx-auto flex max-w-5xl items-center gap-4 px-6 py-3 text-sm">
        <Link href="/" className="font-semibold">
          Trust Gate
        </Link>
        <div className="flex gap-3 text-slate-600">
          {ITEMS.map((i) => (
            <Link key={i.href} href={i.href} className="hover:text-slate-900">
              {i.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
