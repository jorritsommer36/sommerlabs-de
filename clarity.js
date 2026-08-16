'use strict';
/**
 * Port of BlubbCore's ClarityEngine and ClarityStage.
 *
 * This file exists so the landing page shows the real formula rather than a
 * plausible-looking imitation. It is a port, not a second source of truth: if
 * the Swift constants change, these change with them, and `parityCheck()` below
 * asserts the same expectations the Swift check suite does. Keep both in step.
 */

const ClarityTuning = Object.freeze({
  usagePenaltyAtBudget: 75,
  usageRatioCap: 1.5,
  focusBonusPerMinute: 0.5,
  focusBonusCap: 25,
  cheatPenaltyPerOverdraft: 5,
  minimumBudgetMinutes: 15,
  maximumBudgetMinutes: 480,
  defaultBudgetMinutes: 60,
});

function clampBudget(minutes) {
  return Math.min(
    Math.max(minutes, ClarityTuning.minimumBudgetMinutes),
    ClarityTuning.maximumBudgetMinutes
  );
}

/**
 * Swift's `Double.rounded()` rounds halves away from zero; JavaScript's
 * `Math.round` rounds them towards positive infinity. They disagree on −12.5,
 * which the clamp would hide — so match Swift explicitly rather than relying on
 * the clamp to paper over it.
 */
function roundHalfAwayFromZero(value) {
  return value < 0 ? -Math.round(-value) : Math.round(value);
}

function evaluateClarity({ rotMinutes, budgetMinutes, focusMinutes, overdrafts }) {
  const budget = clampBudget(budgetMinutes);
  const rot = Math.max(0, rotMinutes);
  const focus = Math.max(0, focusMinutes);
  const cheats = Math.max(0, overdrafts);

  const ratio = Math.min(ClarityTuning.usageRatioCap, rot / budget);
  const usagePenalty = ClarityTuning.usagePenaltyAtBudget * ratio;
  const focusBonus = Math.min(
    ClarityTuning.focusBonusCap,
    focus * ClarityTuning.focusBonusPerMinute
  );
  const cheatPenalty = cheats * ClarityTuning.cheatPenaltyPerOverdraft;

  const raw = 100 - usagePenalty + focusBonus - cheatPenalty;
  const clarity = Math.min(100, Math.max(0, roundHalfAwayFromZero(raw)));

  return { usagePenalty, focusBonus, cheatPenalty, clarity };
}

/** The four decay stages. Boundaries must match ClarityStage.swift exactly. */
function stageForClarity(clarity) {
  if (clarity < 35) return 'swamp';
  if (clarity < 60) return 'algae';
  if (clarity < 85) return 'murky';
  return 'crystal';
}

const STAGES = Object.freeze(['swamp', 'algae', 'murky', 'crystal']);

/** Representative clarity value for each stage, for the static shield previews. */
const STAGE_SAMPLE = Object.freeze({ swamp: 18, algae: 47, murky: 72, crystal: 96 });

const STAGE_COPY = Object.freeze({
  swamp: {
    de: { name: 'Sumpf', quip: 'Blubb liegt schief im Sumpf. Ein Wasserwechsel würde helfen.' },
    en: { name: 'Swamp', quip: 'Blubb is lying sideways in the swamp. A water change would help.' },
  },
  algae: {
    de: { name: 'Algig', quip: 'Grünstich. Blubb sieht das Glas von innen zuwachsen.' },
    en: { name: 'Algae', quip: 'Green tint. Blubb is watching the glass close in.' },
  },
  murky: {
    de: { name: 'Leicht trüb', quip: 'Das Wasser wird milchig.' },
    en: { name: 'Slightly murky', quip: 'The water is turning milky.' },
  },
  crystal: {
    de: { name: 'Kristallklar', quip: 'Blubb macht Bahnen. Weiter so.' },
    en: { name: 'Crystal clear', quip: 'Blubb is doing laps. Keep it up.' },
  },
});

/** Shield copy per stage — friendly when clear, snippy when not (BRIEF.md §5.7). */
const SHIELD_COPY = Object.freeze({
  swamp: {
    de: { title: 'Blubb schwimmt schon schief.', sub: 'Wirklich noch mehr?', primary: 'Nee, du hast recht.' },
    en: { title: 'Blubb is already listing.', sub: 'Really, more?', primary: 'No, you are right.' },
  },
  algae: {
    de: { title: 'Wirklich jetzt?', sub: 'Blubb sagt nein.', primary: 'Nee, du hast recht.' },
    en: { title: 'Really, now?', sub: 'Blubb says no.', primary: 'No, you are right.' },
  },
  murky: {
    de: { title: 'Kurz überlegt?', sub: 'Das Wasser war eben noch klar.', primary: 'Okay, ich lass es.' },
    en: { title: 'Give it a second?', sub: 'The water was clear a moment ago.', primary: 'Fine, I will leave it.' },
  },
  crystal: {
    de: { title: 'Heute läuft es gut.', sub: 'Wäre schade drum.', primary: 'Okay, ich lass es.' },
    en: { title: 'Today is going well.', sub: 'Would be a shame.', primary: 'Fine, I will leave it.' },
  },
});

/**
 * Mirrors the expectations from ClarityChecks.swift, so a drift between the
 * Swift core and this port shows up in the browser console instead of silently
 * making the landing page lie about the formula.
 */
function parityCheck() {
  const cases = [
    [{ rotMinutes: 0, budgetMinutes: 60, focusMinutes: 0, overdrafts: 0 }, 100],
    [{ rotMinutes: 30, budgetMinutes: 60, focusMinutes: 0, overdrafts: 0 }, 63],
    [{ rotMinutes: 60, budgetMinutes: 60, focusMinutes: 0, overdrafts: 0 }, 25],
    [{ rotMinutes: 90, budgetMinutes: 60, focusMinutes: 0, overdrafts: 0 }, 0],
    [{ rotMinutes: 6000, budgetMinutes: 60, focusMinutes: 0, overdrafts: 0 }, 0],
    [{ rotMinutes: 60, budgetMinutes: 60, focusMinutes: 50, overdrafts: 0 }, 50],
    [{ rotMinutes: 60, budgetMinutes: 60, focusMinutes: 500, overdrafts: 0 }, 50],
    [{ rotMinutes: 0, budgetMinutes: 60, focusMinutes: 50, overdrafts: 0 }, 100],
    [{ rotMinutes: 0, budgetMinutes: 60, focusMinutes: 0, overdrafts: 3 }, 85],
    [{ rotMinutes: 60, budgetMinutes: 60, focusMinutes: 0, overdrafts: 5 }, 0],
    [{ rotMinutes: 15, budgetMinutes: 0, focusMinutes: 0, overdrafts: 0 }, 25],
    [{ rotMinutes: -30, budgetMinutes: 60, focusMinutes: -5, overdrafts: -2 }, 100],
    [{ rotMinutes: 30, budgetMinutes: 60, focusMinutes: 20, overdrafts: 1 }, 68],
  ];
  const stageCases = [
    [0, 'swamp'], [34, 'swamp'], [35, 'algae'], [59, 'algae'],
    [60, 'murky'], [84, 'murky'], [85, 'crystal'], [100, 'crystal'],
  ];

  const failures = [];
  for (const [input, expected] of cases) {
    const actual = evaluateClarity(input).clarity;
    if (actual !== expected) failures.push(`${JSON.stringify(input)} → ${actual}, expected ${expected}`);
  }
  for (const [value, expected] of stageCases) {
    const actual = stageForClarity(value);
    if (actual !== expected) failures.push(`stage(${value}) → ${actual}, expected ${expected}`);
  }

  if (failures.length) {
    console.error('[blubb] clarity parity FAILED', failures);
  } else {
    console.info(`[blubb] clarity parity ok — ${cases.length + stageCases.length} cases match BlubbCore`);
  }
  return failures;
}
