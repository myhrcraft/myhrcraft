import { CheckCircle, LockSimple, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { CURRICULUM, WEEK_TITLES } from "@/content/curriculum";
import { getDict } from "@/lib/dict";
import { formatNumber, type Locale } from "@/lib/i18n";
import type { ChipState } from "@/lib/challenge-logic";

const STATE_CLASS: Record<ChipState, string> = {
  locked: "bg-sunken text-muted",
  open: "bg-sunken text-ink shadow-[inset_0_0_0_2px_var(--accent)]",
  done: "bg-accent text-accent-ink",
  missed: "bg-warn-soft text-ink shadow-[inset_0_3px_0_var(--warn)]",
};

function StateIcon({ state }: { state: ChipState }) {
  if (state === "done") return <CheckCircle size={16} aria-hidden />;
  if (state === "missed") return <WarningCircle size={16} aria-hidden className="text-warn" />;
  if (state === "locked") return <LockSimple size={14} aria-hidden />;
  return null;
}

/** The learner's real 30-chip board, also used in example mode on marketing pages. */
export function ChipBoard({ locale, states, hrefFor }: {
  locale: Locale;
  states?: Map<number, ChipState>;
  hrefFor?: (day: number) => string | null;
}) {
  const d = getDict(locale).chip;
  const weeks = [1, 2, 3, 4, 5];

  return (
    <div className="grid gap-3">
      {weeks.map((week) => (
        <section key={week} aria-label={WEEK_TITLES[week - 1][locale]} className="grid gap-x-4 gap-y-2 max-lg:mb-5 lg:grid-cols-[11rem_1fr]">
          <h3 className="py-2 text-sm text-muted lg:py-3">{WEEK_TITLES[week - 1][locale]}</h3>
          <ol className={`grid gap-3 ${week === 5 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4 lg:grid-cols-7"}`}>
            {CURRICULUM.filter((item) => item.week === week).map((item) => {
              const state = states?.get(item.day) ?? "locked";
              const label = item.title[locale];
              const special = item.kind !== "LESSON";
              const stateText = d[state];
              const cell = (
                <span className="flex h-full min-h-[6rem] flex-col gap-2 p-3">
                  <span className="meta flex items-center justify-between text-inherit opacity-80">
                    {d.day} {formatNumber(locale, item.day)}
                    {states && <StateIcon state={state} />}
                  </span>
                  <span className="text-sm leading-snug">{label}</span>
                </span>
              );
              const href = hrefFor?.(item.day);
              const finale = item.day === 30 ? "bg-action text-[#0d1a13]" : special ? "bg-accent-soft" : "bg-sunken";
              const base = `block h-full rounded-cell ${states ? STATE_CLASS[state] : finale}`;
              // Week seven-cell rows do not divide evenly at narrower widths, so the last cell takes the spare column.
              const span = week === 5 ? "" : "max-sm:last:col-span-2 sm:max-lg:last:col-span-2";
              return (
                <li key={item.day} className={span}>
                  {href ? (
                    <Link href={href} className={`${base} transition-opacity hover:opacity-85`} aria-label={`${d.day} ${item.day}: ${label}. ${stateText}`}>
                      {cell}
                    </Link>
                  ) : (
                    <div className={base} title={label} aria-label={states ? `${d.day} ${item.day}: ${label}. ${stateText}` : undefined}>
                      {cell}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

/** The hero visual: thirty squares that fill in as a learner progresses. Decorative, so the caption carries the meaning. */
export function ChipMosaic({ locale, states }: { locale: Locale; states: Map<number, ChipState> }) {
  return (
    <ol className="mosaic" aria-hidden>
      {CURRICULUM.map((item) => {
        const state = states.get(item.day) ?? "locked";
        const milestone = item.kind !== "LESSON" ? "mosaic-milestone" : "";
        return (
          <li key={item.day} className={`mosaic-${state} ${milestone}`} style={{ "--i": item.day } as React.CSSProperties}>
            {formatNumber(locale, item.day)}
          </li>
        );
      })}
    </ol>
  );
}

/** A clearly illustrative board state, used only as a visual on marketing pages. */
export function exampleStates(): Map<number, ChipState> {
  const states = new Map<number, ChipState>();
  for (let day = 1; day <= 30; day++) {
    states.set(day, day <= 11 ? "done" : day === 12 ? "open" : "locked");
  }
  return states;
}
