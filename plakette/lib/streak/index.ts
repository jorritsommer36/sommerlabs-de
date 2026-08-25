/**
 * Streak-Berechnung (F-08).
 *
 * Ein Streak-Tag ist ein Kalendertag in der Zeitzone des Geräts, an dem
 * mindestens ein *neues* Kennzeichen erfasst wurde. Wiederholte Sichtungen
 * zählen nicht — sonst wäre der Streak beliebig verlängerbar.
 *
 * Kulanz: Innerhalb von je sieben Tagen darf ein Tag fehlen ("Joker"). Der
 * Joker wird automatisch eingelöst und ausgewiesen; ein verlorener Streak
 * erzeugt keine Warnung und keine Benachrichtigung (Kein Guilt-Design).
 */

/** Lokaler Kalendertag als YYYY-MM-DD — bewusst nicht UTC. */
export function localDayKey(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const year = d.getFullYear();
  const month = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Abstand zweier Kalendertage in Tagen. Rechnet über UTC-Mitternacht der
 * jeweiligen Datumsangabe, damit Sommerzeitwechsel keinen halben Tag
 * erzeugen.
 */
export function dayDistance(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number) as [number, number, number];
  const [by, bm, bd] = b.split("-").map(Number) as [number, number, number];
  const ms = Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad);
  return Math.round(ms / 86_400_000);
}

export interface StreakResult {
  current: number;
  best: number;
  /** Anzahl der im laufenden Streak eingelösten Joker. */
  jokersUsed: number;
  /** true, wenn heute bereits ein neues Zeichen erfasst wurde. */
  activeToday: boolean;
  /** Letzter Tag mit einem neuen Zeichen, null bei leerer Sammlung. */
  lastDay: string | null;
}

const JOKER_WINDOW = 7;

/**
 * @param days Kalendertage mit mindestens einem neuen Zeichen, in beliebiger
 *             Reihenfolge und ggf. mit Duplikaten.
 * @param today Bezugstag (Testbarkeit).
 */
export function computeStreak(days: string[], today = localDayKey(new Date())): StreakResult {
  const unique = [...new Set(days)].sort();
  if (unique.length === 0) {
    return { current: 0, best: 0, jokersUsed: 0, activeToday: false, lastDay: null };
  }

  // Bestwert: längste Kette über die gesamte Historie, mit derselben
  // Joker-Regel wie der laufende Streak.
  let best = 0;
  let run = 0;
  let runJokers: number[] = [];
  for (let i = 0; i < unique.length; i++) {
    const day = unique[i]!;
    if (i === 0) {
      run = 1;
      runJokers = [];
    } else {
      const gap = dayDistance(unique[i - 1]!, day);
      if (gap === 1) {
        run += 1;
      } else if (gap === 2 && canSpendJoker(runJokers, day)) {
        // Genau ein fehlender Tag wird durch einen Joker überbrückt.
        runJokers.push(dayIndexOf(unique[i - 1]!, 1));
        run += 2;
      } else {
        run = 1;
        runJokers = [];
      }
    }
    best = Math.max(best, run);
  }

  // Laufender Streak: rückwärts ab heute bzw. ab gestern.
  const last = unique[unique.length - 1]!;
  const sinceLast = dayDistance(last, today);
  if (sinceLast > 2) {
    return { current: 0, best, jokersUsed: 0, activeToday: false, lastDay: last };
  }

  let current = 0;
  let jokersUsed = 0;
  const spent: number[] = [];
  for (let i = unique.length - 1; i >= 0; i--) {
    const day = unique[i]!;
    if (current === 0) {
      current = 1;
      continue;
    }
    const gap = dayDistance(day, unique[i + 1]!);
    if (gap === 1) {
      current += 1;
    } else if (gap === 2 && canSpendJoker(spent, unique[i + 1]!)) {
      spent.push(dayIndexOf(day, 1));
      jokersUsed += 1;
      current += 2;
    } else {
      break;
    }
  }

  return {
    current,
    best: Math.max(best, current),
    jokersUsed,
    activeToday: last === today,
    lastDay: last,
  };
}

/** Absolute Tagesnummer, damit Joker-Abstände vergleichbar sind. */
function dayIndexOf(day: string, offset = 0): number {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000) + offset;
}

/** Höchstens ein Joker je Sieben-Tage-Fenster. */
function canSpendJoker(spent: number[], atDay: string): boolean {
  const index = dayIndexOf(atDay);
  return spent.every((s) => Math.abs(index - s) >= JOKER_WINDOW);
}
