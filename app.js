'use strict';
/** Wiring: sliders → clarity → tank, readout and shield preview, plus DE/EN. */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const SECONDARY_LABEL = { de: '5 Minuten Notfall', en: '5 minute emergency' };
const UNIT = { de: { min: 'Min' }, en: { min: 'min' } };

const el = (id) => document.getElementById(id);

const inputs = {
  rot: el('rot'),
  budget: el('budget'),
  focus: el('focus'),
  over: el('over'),
};

const out = {
  rot: el('rot-out'),
  budget: el('budget-out'),
  focus: el('focus-out'),
  over: el('over-out'),
  clarity: el('clarity-out'),
  stage: el('stage-out'),
  quip: el('quip-out'),
  usage: el('term-usage'),
  focusTerm: el('term-focus'),
  cheat: el('term-cheat'),
  shieldTitle: el('shield-title'),
  shieldSub: el('shield-sub'),
  shieldPrimary: el('shield-primary'),
  shieldSecondary: el('shield-secondary'),
};

const shieldIcon = el('shield-icon');
const aquarium = new Aquarium(el('aquarium'));

let lang = 'de';
let lastStage = null;

/** German uses a decimal comma; the numbers are small but they are visible. */
function formatSigned(value, sign) {
  const text = Math.abs(value).toFixed(1);
  const localised = lang === 'de' ? text.replace('.', ',') : text;
  return `${sign}${localised}`;
}

function currentInput() {
  return {
    rotMinutes: Number(inputs.rot.value),
    budgetMinutes: Number(inputs.budget.value),
    focusMinutes: Number(inputs.focus.value),
    overdrafts: Number(inputs.over.value),
  };
}

function update() {
  const input = currentInput();
  const result = evaluateClarity(input);
  const stage = stageForClarity(result.clarity);

  const min = UNIT[lang].min;
  out.rot.textContent = `${input.rotMinutes} ${min}`;
  out.budget.textContent = `${input.budgetMinutes} ${min}`;
  out.focus.textContent = `${input.focusMinutes} ${min}`;
  out.over.textContent = String(input.overdrafts);

  out.clarity.textContent = String(result.clarity);
  out.stage.textContent = STAGE_COPY[stage][lang].name;
  out.quip.textContent = STAGE_COPY[stage][lang].quip;

  out.usage.textContent = formatSigned(result.usagePenalty, '−');
  out.focusTerm.textContent = formatSigned(result.focusBonus, '+');
  out.cheat.textContent = formatSigned(result.cheatPenalty, '−');

  const shield = SHIELD_COPY[stage][lang];
  out.shieldTitle.textContent = shield.title;
  out.shieldSub.textContent = shield.sub;
  out.shieldPrimary.textContent = shield.primary;
  out.shieldSecondary.textContent = SECONDARY_LABEL[lang];

  // The shield asset is one of four and only changes when the stage does —
  // redrawing it per frame would misrepresent what the platform allows.
  if (stage !== lastStage) {
    renderShieldIcon(shieldIcon, stage);
    lastStage = stage;
  }

  aquarium.setClarity(result.clarity);
  if (reduceMotion) {
    aquarium.displayed = result.clarity;
    drawScene(aquarium.ctx, aquarium.cssWidth, aquarium.cssHeight, {
      clarity: result.clarity,
      time: 2200,
    });
  }
}

function applyLanguage(next) {
  lang = next;
  document.documentElement.lang = next;

  for (const node of document.querySelectorAll('[data-de][data-en]')) {
    const text = node.dataset[next];
    if (text) node.textContent = text;
  }

  const button = document.querySelector('[data-lang-switch]');
  button.textContent = next === 'de' ? 'EN' : 'DE';
  button.dataset.langSwitch = next === 'de' ? 'en' : 'de';
  button.setAttribute('aria-pressed', String(next === 'en'));

  update();
}

document.querySelector('[data-lang-switch]').addEventListener('click', (event) => {
  applyLanguage(event.currentTarget.dataset.langSwitch);
});

for (const input of Object.values(inputs)) {
  input.addEventListener('input', update);
}

// Start on a plausible bad day rather than a perfect one: the point of the demo
// is the decay, and a page that opens at 100 % hides the product.
inputs.rot.value = '45';
inputs.focus.value = '10';

parityCheck();
update();
if (!reduceMotion) aquarium.start();
window.addEventListener('resize', () => {
  lastStage = null;
  update();
});
