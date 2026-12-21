"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CategorySlug } from "@/config/categories";
import { PAGE_SIZE } from "@/config/pagination";

export type NoteSummary = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  category: CategorySlug;
  readMin: number;
};

export type CategoryChip = {
  slug: CategorySlug;
  label: string;
  count: number;
};



interface NotesBrowserProps {
  notes: NoteSummary[];
  /** Override the search input placeholder (e.g. for tag pages). */
  searchPlaceholder?: string;
  /** Path the page lives on; used when rewriting the URL. Defaults to "/writing". */
  basePath?: string;
  /** Optional category chips. When provided, renders a filter bar above the search. */
  categories?: CategoryChip[];
}

export function NotesBrowser({
  notes,
  searchPlaceholder = "Search by title, description, or tag…",
  basePath = "/writing",
  categories,
}: NotesBrowserProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const topRef = useRef<HTMLDivElement>(null);

  const initialQuery = searchParams.get("q") ?? "";
  const initialPage = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const initialCategory = (() => {
    const v = searchParams.get("category");
    if (!v || !categories) return null;
    return categories.some((c) => c.slug === v) ? (v as CategorySlug) : null;
  })();

  const [query, setQuery] = useState(initialQuery);
  const [page, setPage] = useState(initialPage);
  const [activeCategory, setActiveCategory] = useState<CategorySlug | null>(initialCategory);

  const filtered = useMemo(() => {
    let list = notes;
    if (activeCategory) {
      list = list.filter((n) => n.category === activeCategory);
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((n) => {
        const haystack = [n.title, n.description, ...(n.tags ?? [])].join(" ").toLowerCase();
        return haystack.includes(q);
      });
    }
    return list;
  }, [notes, query, activeCategory]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageNotes = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Reset to page 1 whenever the query or category changes. Adjusted during
  // render (React's documented "changing state when props change" pattern)
  // rather than in an effect, which would render one frame on the stale page.
  const filterKey = `${query}\u0000${activeCategory ?? ""}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }

  // Keep the URL in sync with state so links are shareable.
  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (safePage > 1) params.set("page", String(safePage));
    if (activeCategory) params.set("category", activeCategory);
    const qs = params.toString();
    const url = qs ? `${basePath}?${qs}` : basePath;
    if (window.location.pathname + window.location.search !== url) {
      router.replace(url, { scroll: false });
    }
  }, [query, safePage, activeCategory, router, basePath]);

  // Scroll to the top of the browser when the user changes pages — but NOT
  // on every keystroke during search (that would be janky).
  const goToPage = useCallback((next: number) => {
    setPage(next);
    topRef.current?.focus({ preventScroll: true });
    topRef.current?.scrollIntoView({ block: "start" });
  }, []);

  // The real URL for a given page. Pagination used to be <button onClick>,
  // which meant every post past page 1 had no crawlable link pointing at it —
  // a crawler saw six articles and stopped. These are now anchors carrying a
  // genuine href, while the click handler keeps the instant client-side feel.
  const hrefForPage = useCallback(
    (n: number) => {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (n > 1) params.set("page", String(n));
      if (activeCategory) params.set("category", activeCategory);
      const qs = params.toString();
      return qs ? `${basePath}?${qs}` : basePath;
    },
    [query, activeCategory, basePath],
  );

  // Let the browser handle modified clicks (new tab, new window, download) so
  // the anchors behave like anchors; intercept only the plain left click.
  const handlePageClick = useCallback(
    (e: React.MouseEvent, n: number) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      goToPage(n);
    },
    [goToPage],
  );

  const totalForLabel = activeCategory ? filtered.length : notes.length;
  const matchLabel = (() => {
    if (query.trim()) {
      return `${filtered.length} ${filtered.length === 1 ? "match" : "matches"} for "${query.trim()}"`;
    }
    return `${totalForLabel} ${totalForLabel === 1 ? "piece" : "pieces"}`;
  })();

  return (
    <div ref={topRef} tabIndex={-1} className="scroll-mt-24">
      {categories && categories.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <CategoryButton
            active={activeCategory === null}
            onClick={() => setActiveCategory(null)}
            label="All"
            count={notes.length}
          />
          {categories.map((c) => (
            <CategoryButton
              key={c.slug}
              active={activeCategory === c.slug}
              onClick={() => setActiveCategory(c.slug)}
              label={c.label}
              count={c.count}
              dim={c.count === 0}
            />
          ))}
        </div>
      )}

      <div className="mb-10 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Search notes"
            className="w-full pl-9 pr-9 py-2.5 rounded-md border border-muted-foreground bg-background text-foreground text-base placeholder:text-muted-foreground focus:outline-none focus:border-foreground/40 transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 p-3 rounded text-muted-foreground hover:text-foreground transition-colors"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <span role="status" className="font-mono text-[0.72rem] text-muted-foreground sm:max-w-[40%]">
          {matchLabel}
        </span>
      </div>

      {pageNotes.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-mono text-[0.85rem] text-muted-foreground">
            {activeCategory && filtered.length === 0 && !query.trim()
              ? "No posts in this category yet — first one is being drafted."
              : "No matches. Try a different keyword."}
          </p>
          {(query || activeCategory) && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveCategory(null);
              }}
              className="mt-4 font-mono text-[0.78rem] text-accent hover:underline"
            >
              clear filters
            </button>
          )}
        </div>
      ) : (
        <ol className="divide-y divide-subtle/60">
          {pageNotes.map((n) => (
            <li key={n.slug} className="py-7 first:pt-0 last:pb-0">
              <Link href={`/writing/${n.slug}`} className="group block">
                <div className="flex items-baseline justify-between gap-4 mb-3">
                  <time
                    dateTime={n.date}
                    className="font-mono text-[0.72rem] text-muted-foreground"
                  >
                    {formatDate(n.date)}
                  </time>
                  <span className="font-mono text-[0.7rem] text-muted-foreground">
                    {n.readMin} min read
                  </span>
                </div>
                <h2 className="font-display text-heading md:text-display-sm text-foreground tracking-[-0.025em] leading-[1.1] text-balance group-hover:text-accent transition-colors">
                  {n.title}
                </h2>
                <p className="mt-3 text-[0.95rem] text-muted-foreground leading-relaxed text-pretty max-w-[58ch]">
                  {n.description}
                </p>
                {n.tags && n.tags.length > 0 && (
                  <ul className="mt-4 flex flex-wrap gap-x-1.5 gap-y-1.5">
                    {n.tags.map((t) => (
                      <li
                        key={t}
                        className="font-mono text-[0.7rem] text-muted-foreground"
                      >
                        #{t}
                      </li>
                    ))}
                  </ul>
                )}
              </Link>
            </li>
          ))}
        </ol>
      )}

      {totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="mt-10 pt-6 border-t border-subtle/40 flex items-center justify-between gap-2"
        >
          {safePage === 1 ? (
            <span
              aria-disabled="true"
              className="inline-flex items-center gap-1.5 min-h-11 min-w-0 px-2 sm:px-3 rounded-md border border-subtle/60 font-mono text-[0.78rem] text-muted-foreground cursor-not-allowed"
            >
              ← prev
            </span>
          ) : (
            <Link
              href={hrefForPage(safePage - 1)}
              rel="prev"
              onClick={(e) => handlePageClick(e, safePage - 1)}
              className="inline-flex items-center gap-1.5 min-h-11 min-w-0 px-2 sm:px-3 rounded-md border border-subtle/60 font-mono text-[0.78rem] text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
            >
              ← prev
            </Link>
          )}

          <span className="md:hidden text-center text-xs font-mono text-muted-foreground">{safePage} of {totalPages}</span>
          <ol className="hidden md:flex flex-1 flex-wrap items-center justify-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <li key={n}>
                <Link
                  href={hrefForPage(n)}
                  onClick={(e) => handlePageClick(e, n)}
                  aria-current={n === safePage ? "page" : undefined}
                  className={`inline-flex items-center justify-center min-w-[2.5rem] h-10 px-2 rounded font-mono text-[0.78rem] transition-colors ${
                    n === safePage
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {n}
                </Link>
              </li>
            ))}
          </ol>

          {safePage === totalPages ? (
            <span
              aria-disabled="true"
              className="inline-flex items-center gap-1.5 min-h-11 min-w-0 px-2 sm:px-3 rounded-md border border-subtle/60 font-mono text-[0.78rem] text-muted-foreground cursor-not-allowed"
            >
              next →
            </span>
          ) : (
            <Link
              href={hrefForPage(safePage + 1)}
              rel="next"
              onClick={(e) => handlePageClick(e, safePage + 1)}
              className="inline-flex items-center gap-1.5 min-h-11 min-w-0 px-2 sm:px-3 rounded-md border border-subtle/60 font-mono text-[0.78rem] text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
            >
              next →
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}

interface CategoryButtonProps {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  /** Empty categories render in a quieter style so the chip strip stays calm. */
  dim?: boolean;
}

function CategoryButton({ active, onClick, label, count, dim }: CategoryButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 min-h-11 px-3 rounded-md border font-mono text-[0.76rem] transition-colors ${
        active
          ? "bg-foreground text-background border-foreground"
          : dim
            ? "border-subtle/40 text-muted-foreground hover:text-foreground hover:border-foreground/40"
            : "border-subtle/60 text-muted-foreground hover:text-foreground hover:border-foreground/40"
      }`}
    >
      <span>{label}</span>
      <span className={active ? "opacity-80 num" : "text-muted-foreground num"}>
        {count}
      </span>
    </button>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}
