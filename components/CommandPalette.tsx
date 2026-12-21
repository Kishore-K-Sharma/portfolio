"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import portfolioData from "@/data/portfolio.json";

type Cmd = {
  id: string;
  label: string;
  hint?: string;
  group: "navigate" | "system" | "external";
  run: () => void;
};

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [output, setOutput] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { resolvedTheme, setTheme } = useTheme();
  const router = useRouter();

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setCursor(0);
    setOutput(null);
  }, []);

  const go = useCallback(
    (id: string) => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ block: "start" });
      else router.push(`/#${id}`);
      close();
    },
    [close, router]
  );

  // Client-side navigation: keeps the app shell, theme and scroll handling
  // intact instead of a full page reload via window.location.
  const nav = useCallback(
    (path: string) => {
      router.push(path);
      close();
    },
    [router, close]
  );

  const commands: Cmd[] = useMemo(
    () => [
      { id: "nav-work", label: "open work", hint: "/work · all case studies", group: "navigate", run: () => nav("/work") },
      { id: "nav-writing", label: "open writing", hint: "/writing · long-form", group: "navigate", run: () => nav("/writing") },
      { id: "nav-about", label: "open about", hint: "/about · profile + experience", group: "navigate", run: () => nav("/about") },
      { id: "nav-resume", label: "open resume", hint: "/resume · experience + PDF", group: "navigate", run: () => nav("/resume") },
      { id: "nav-uses", label: "open uses", hint: "/uses · the toolkit", group: "navigate", run: () => nav("/uses") },
      { id: "nav-cap", label: "open capability", hint: "scroll · skills", group: "navigate", run: () => go("capability") },
      { id: "nav-proof", label: "open proof", hint: "scroll · testimonials + awards", group: "navigate", run: () => go("proof") },
      { id: "nav-contact", label: "open contact", hint: "scroll · get in touch", group: "navigate", run: () => go("contact") },
      { id: "sys-whoami", label: "whoami", hint: portfolioData.personal.title, group: "system", run: () => setOutput(`${portfolioData.personal.name} · ${portfolioData.personal.title} — schema → service → screen`) },
      { id: "sys-theme", label: "theme toggle", hint: `now: ${resolvedTheme ?? "system"}`, group: "system", run: () => { const next = resolvedTheme === "dark" ? "light" : "dark"; setTheme(next); setOutput(`theme → ${next}`); } },
      { id: "sys-trace", label: "trace request", hint: "watch the live request trace", group: "system", run: () => go("work") },
      { id: "sys-cat", label: "cat about", hint: "read manifesto", group: "system", run: () => go("manifesto") },
      { id: "sys-ls", label: "ls projects", hint: "list case studies", group: "system", run: () => go("work") },
      { id: "sys-grep", label: "grep skills java", hint: "jump to capability", group: "system", run: () => go("capability") },
      { id: "ext-linkedin", label: "open linkedin", hint: "↗ external", group: "external", run: () => { window.open(portfolioData.personal.linkedin, "_blank", "noopener,noreferrer"); close(); } },
      { id: "ext-rss", label: "subscribe rss", hint: "↗ /writing/rss.xml", group: "external", run: () => { window.open("/writing/rss.xml", "_blank", "noopener,noreferrer"); close(); } },
      { id: "open-contact", label: "open contact form", hint: "say hi via the form", group: "external", run: () => go("contact") },
    ],
    [go, nav, close, resolvedTheme, setTheme]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) =>
      c.label.toLowerCase().includes(q) || c.hint?.toLowerCase().includes(q)
    );
  }, [commands, query]);

  // Keep the cursor in bounds when the filter shrinks the list. Derived during
  // render rather than corrected in an effect: an effect would paint one frame
  // with an out-of-range highlight before snapping back.
  const safeCursor = cursor >= 0 && cursor < filtered.length ? cursor : 0;

  // Global hotkeys + custom open event
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) close();
        else if (!document.querySelector('[aria-modal="true"]')) setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("console:open", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("console:open", onOpen);
    };
  }, [open, close]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    inputRef.current?.focus();
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (open) dialogRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, safeCursor, query]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Command palette"
      onCancel={close}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      className="fixed inset-0 m-0 h-dvh w-full max-w-none max-h-none bg-transparent text-foreground open:flex items-start justify-center pt-[8dvh] px-4 backdrop:bg-background/70 backdrop:backdrop-blur-md"
    >
      {open && (
        <motion.div
          initial={{ y: -10, opacity: 0, scale: 0.98 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -10, opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-xl rounded-xl border border-subtle bg-surface shadow-2xl overflow-hidden"
        >
          <div className="flex items-center gap-3 px-4 py-3 border-b border-subtle/70">
            <span className="font-mono text-[0.72rem] tracking-wider text-accent">~/kks</span>
            <span className="font-mono text-[0.85rem] text-muted-foreground">$</span>
            <input
              ref={inputRef}
              aria-label="Search commands"
              aria-describedby="selected-command"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setCursor(0); }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing || !filtered.length) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setCursor((c) => Math.min(c + 1, filtered.length - 1));
                }
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setCursor((c) => Math.max(c - 1, 0));
                }
                if (e.key === "Enter") {
                  e.preventDefault();
                  filtered[safeCursor]?.run();
                }
              }}
              placeholder="Type a command — try whoami, theme toggle, trace request"
              className="min-w-0 flex-1 bg-transparent outline-none font-mono text-[0.9rem] placeholder:text-muted-foreground"
            />
            <button type="button" onClick={close} aria-label="Esc — close command palette" className="min-h-10 min-w-10 text-sm">Esc</button>
            <span id="selected-command" role="status" className="sr-only">
              {filtered[safeCursor]?.label ?? "No matching commands"}
            </span>
          </div>

          {output && (
            <div className="px-4 py-2.5 border-b border-subtle/70 font-mono text-[0.8rem] text-foreground flex items-start gap-2">
              <span className="text-edtech" aria-hidden>›</span>
              <span aria-live="polite">{output}</span>
            </div>
          )}

          <ul className="max-h-[50vh] overflow-y-auto py-2">
            {filtered.length === 0 && (
              <li className="px-4 py-3 font-mono text-[0.85rem] text-muted-foreground">
                command not found: <span className="text-foreground">{query}</span>
              </li>
            )}
            {filtered.map((cmd, i) => (
              <li key={cmd.id}>
                <button
                  aria-current={i === safeCursor ? "true" : undefined}
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => cmd.run()}
                  className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-4 font-mono text-[0.85rem] transition-colors ${
                    i === safeCursor ? "bg-accent/10 text-foreground" : "text-muted-foreground"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className={`text-[0.65rem] uppercase tracking-widest ${groupTone(cmd.group)}`}>
                      {cmd.group}
                    </span>
                    <span>{cmd.label}</span>
                  </span>
                  {cmd.hint && (
                    <span className="text-[0.78rem] text-muted-foreground truncate hidden sm:block">{cmd.hint}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>

          <div className="hidden sm:flex items-center justify-between px-4 py-2 border-t border-subtle/70 text-[0.7rem] font-mono text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="kbd">↑</span><span className="kbd">↓</span> navigate
            </span>
            <span className="flex items-center gap-2">
              <span className="kbd">↵</span> run
            </span>
            <span className="flex items-center gap-2">
              <span className="kbd">⌘K</span> toggle
            </span>
          </div>
        </motion.div>
      )}
    </dialog>
  );
}

function groupTone(g: Cmd["group"]) {
  if (g === "navigate") return "text-telecom";
  if (g === "system") return "text-edtech";
  return "text-fintech";
}
