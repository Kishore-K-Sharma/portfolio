import { describe, expect, it } from "vitest";
import {
  CAREER_START_ISO,
  experienceLabel,
  experienceWord,
  experienceYears,
} from "@/config/career";
import portfolioData from "@/data/portfolio.json";
import { FAQS } from "@/config/services";

const at = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe("experienceYears", () => {
  it("starts counting from the real first day", () => {
    expect(CAREER_START_ISO).toBe("2019-08-23");
    expect(experienceYears(at("2019-08-23"))).toBe(0);
  });

  it("rolls over on the anniversary, not before", () => {
    expect(experienceYears(at("2026-08-22"))).toBe(6);
    expect(experienceYears(at("2026-08-23"))).toBe(7);
    expect(experienceYears(at("2027-08-22"))).toBe(7);
    expect(experienceYears(at("2027-08-23"))).toBe(8);
  });

  it("handles a leap-year February without drifting", () => {
    expect(experienceYears(at("2028-02-29"))).toBe(8);
  });

  it("never reports a negative span", () => {
    expect(experienceYears(at("2015-01-01"))).toBe(0);
  });

  it("formats for display and for prose", () => {
    expect(experienceLabel(at("2026-09-21"))).toBe("7+");
    expect(experienceWord(at("2026-09-21"))).toBe("Seven");
  });
});

// The numeric figure is computed everywhere it is rendered, but three
// sentences spell it out in words and cannot interpolate cleanly. These
// assertions fail on the next anniversary rather than letting the copy quietly
// understate the number, which is exactly how it drifted to "6.5+" before.
describe("written copy agrees with the computed figure", () => {
  const word = experienceWord();
  const label = experienceLabel();

  it("keeps the portfolio summary in step", () => {
    expect(portfolioData.summary.startsWith(`${word} years`)).toBe(true);
  });

  it("keeps the resume summary in step", () => {
    expect(portfolioData.personal.professionalSummary).toContain(`${label} years`);
  });

  it("keeps the /hire FAQ in step", () => {
    const stack = FAQS.find((f) => f.q.includes("stack"))!;
    expect(stack.a).toContain(`${word} years across telecom`);
  });

  it("keeps the headline stat in step", () => {
    const stat = portfolioData.stats.find((s) => s.label.includes("years shipping"))!;
    expect(stat.value).toBe(String(experienceYears()));
  });

  it("no longer carries a hard-coded experienceYears field", () => {
    expect("experienceYears" in portfolioData.personal).toBe(false);
  });

  it("leaves no stale 6.5 anywhere in the shipped copy", () => {
    const blob = JSON.stringify(portfolioData) + JSON.stringify(FAQS);
    expect(blob).not.toContain("6.5");
    expect(blob).not.toContain("Six and a half");
  });

  it("agrees with what the label renders", () => {
    expect(label).toBe(`${experienceYears()}+`);
  });
});
