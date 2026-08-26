/**
 * Prozentwerte für Sammelfortschritte.
 *
 * Zwei Regeln, die überall gelten:
 *
 *  - Nie 100 %, solange etwas fehlt. Wer 696 von 697 hat, läse sonst „100 %“
 *    und hielte die Sammlung für fertig.
 *  - Nie 0 %, solange etwas da ist. Der erste Fund muss sichtbar sein, sonst
 *    wirkt er wirkungslos.
 */
export function percent(collected: number, total: number): number {
  if (total <= 0) return 0;
  if (collected >= total) return 100;
  if (collected <= 0) return 0;
  const raw = (collected / total) * 100;
  if (raw >= 99.5) return 99;
  if (raw < 1) return 1;
  return Math.round(raw);
}

/** Mit schmalem Abstand vor dem Zeichen, wie im Deutschen üblich. */
export function formatPercent(collected: number, total: number): string {
  return `${percent(collected, total)} %`;
}
