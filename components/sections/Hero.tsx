import Link from "next/link";
import portfolioData from "@/data/portfolio.json";
import { SmoothAnchor } from "@/components/SmoothAnchor";
import { experienceLabel } from "@/config/career";

export function Hero() {
  const { personal, domains } = portfolioData;

  return (
    <section
      id="hero"
      className="relative min-h-[min(100svh,64rem)] flex flex-col justify-center pt-28 md:pt-32 pb-14 overflow-hidden"
    >
      <div className="absolute inset-0 bg-grid bg-grid-fade opacity-40 pointer-events-none" aria-hidden />
      <div
        className="absolute -bottom-32 -right-32 w-[42rem] h-[42rem] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at center, hsl(var(--accent) / 0.18), transparent 60%)",
        }}
        aria-hidden
      />

      <div className="container-editorial relative">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-6 md:mb-8 eyebrow">
          <span className="flex items-center gap-2">
            <span className="size-1.5 shrink-0 rounded-full bg-edtech animate-pulse-soft" aria-hidden />
            Open to full-time and contract work
          </span>
          <span>{personal.location}</span>
          <span>{experienceLabel()} years</span>
        </div>

        <p className="mb-5 font-mono text-[0.8rem] md:text-[0.9rem] text-foreground">
          {personal.name}
          <span className="block sm:inline text-muted-foreground">
            <span className="hidden sm:inline"> · </span>{personal.title}
          </span>
          <span className="mt-1.5 block text-muted-foreground">
            {personal.coreStack.join(" · ")}
          </span>
        </p>

        <h1 className="font-display text-[clamp(2.5rem,13vw,9rem)] md:text-[clamp(5rem,min(11vw,17svh),9rem)] leading-[0.98] tracking-[-0.035em]">
          End to end.<br />
          No <span className="font-display-soft italic text-accent">handoffs.</span>
        </h1>

        <div className="mt-8 md:mt-10 grid md:grid-cols-2 gap-8 lg:gap-20">
          <div>
            <p className="max-w-[48ch] text-lead text-muted-foreground text-pretty">
              I build web and mobile apps, from the database and APIs to the screens people use. I’m currently a Module Lead at {portfolioData.experience[0].company}.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
              <SmoothAnchor
                href="#work"
                className="inline-flex items-center gap-2 px-4 min-h-11 rounded-md bg-foreground text-background hover:opacity-90 transition-opacity"
              >
                See the work <span aria-hidden>↓</span>
              </SmoothAnchor>
              <Link
                href="/resume"
                className="inline-flex items-center px-4 min-h-11 rounded-md border border-subtle hover:border-foreground/40 transition-colors"
              >
                Resume
              </Link>
            </div>
          </div>
          <div className="md:justify-self-end md:w-full md:max-w-sm">
            <p className="eyebrow mb-3">Operating across</p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2 font-mono text-[0.85rem]">
              {domains.map((d) => (
                <li key={d.id} className="flex items-center gap-2 text-foreground">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: `hsl(var(--${d.id}))` }}
                    aria-hidden
                  />
                  {d.name}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-x-6 text-sm">
              <Link href="/hire" className="inline-flex items-center min-h-11 hover:text-accent underline underline-offset-4 decoration-subtle">
                Hire me
              </Link>
              <Link href="/writing" className="inline-flex items-center min-h-11 hover:text-accent underline underline-offset-4 decoration-subtle">
                Technical writing
              </Link>
              <SmoothAnchor href="#contact" className="inline-flex items-center min-h-11 hover:text-accent underline underline-offset-4 decoration-subtle">
                Contact
              </SmoothAnchor>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
