// Per-state wholesaling rules table. STARTER DATA - not legal advice; each row needs a lawyer's review.
'use strict';
const STATES = {
  TX: { note: 'Written equitable-interest disclosure required; no brokering without license.', requires: ['equitable_interest_disclosure'], no_brokering: true },
  OR: { note: 'Oregon: wholesaling regulated (HB 2022/ORS 696 rules on marketing). Confirm current rules with an Oregon attorney.', requires: ['attorney_review'] },
  IL: { note: 'Illinois: wholesaling act applies; verify license and disclosure requirements.', requires: ['attorney_review'] },
  OK: { note: 'Oklahoma: wholesaling statute requires disclosure; verify.', requires: ['disclosure', 'attorney_review'] },
  PA: { note: 'Pennsylvania: verify license/disclosure rules.', requires: ['attorney_review'] },
  SC: { note: 'South Carolina: verify license/disclosure rules.', requires: ['attorney_review'] },
  NJ: { note: 'New Jersey: verify license/disclosure rules.', requires: ['attorney_review'] },
  ND: { note: 'North Dakota: verify license/disclosure rules.', requires: ['attorney_review'] },
};
// Randy 2026-12-22: out-of-state single family cards he has already researched may get outreach (email from him, per-message approval).
// Only cards he or a bot flags inputs.sfr_outside_ok=true on are opened up. Everything else outside Oregon stays blocked.
function laneAllowed(lane, state, inputs) {
  if (lane === 'sfr' && String(state || '').toUpperCase() !== 'OR' && !(inputs && inputs.sfr_outside_ok === true))
    return { allowed: false, reason: 'Single family is Oregon-only per Randy 2026-12-18.' };
  return { allowed: true };
}
function outreachGate(lane, state, inputs) {
  const a = laneAllowed(lane, state, inputs);
  const s = STATES[String(state || '').toUpperCase()];
  return { ...a, state_rule: s || { note: 'No rule on file for this state. Check wholesaling law before outreach.', requires: ['state_law_check'] } };
}
module.exports = { STATES, laneAllowed, outreachGate };
