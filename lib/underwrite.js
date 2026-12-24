// Shared underwriting engine. Pure functions, no I/O.
// NOTE: generic standard formulas. NOT yet verified against the Creative Finance
// Deal Checker .xlsx (file not located). See docs/CHANGELOG.md "Open: formula parity".
'use strict';

const num = (v, d = 0) => (v === undefined || v === null || v === '' || Number.isNaN(Number(v)) ? d : Number(v));

/** Monthly payment. rate is annual percent (e.g. 2.25). years = amortization. interestOnly supported. */
function payment(principal, ratePct, years, interestOnly = false) {
  const P = num(principal);
  if (P <= 0) return 0;
  const r = num(ratePct) / 100 / 12;
  const n = Math.round(num(years, 30) * 12);
  if (interestOnly) return P * r;
  if (n <= 0) return P;
  if (r === 0) return P / n;
  return (P * r) / (1 - Math.pow(1 + r, -n));
}

/** Remaining balance after `months` payments. */
function balance(principal, ratePct, years, months, interestOnly = false) {
  const P = num(principal);
  const r = num(ratePct) / 100 / 12;
  const n = Math.round(num(years, 30) * 12);
  if (interestOnly) return P;
  if (r === 0) return Math.max(0, P - (P / n) * months);
  const pmt = payment(P, ratePct, years);
  return Math.max(0, P * Math.pow(1 + r, months) - pmt * ((Math.pow(1 + r, months) - 1) / r));
}

const LANES = ['sfr', 'multifamily', 'rv_park', 'mhp', 'storage', 'lodge_business', 'land'];

/** Income -> NOI. Accepts gross annual income OR units*rent. */
function noiOf(d, incomeScale = 1) {
  const units = num(d.units, 1);
  const gross = d.gross_income_annual !== undefined && d.gross_income_annual !== ''
    ? num(d.gross_income_annual)
    : num(d.monthly_rent_per_unit) * units * 12;
  const other = num(d.other_income_annual);
  const vacancy = num(d.vacancy_pct, 8) / 100;
  const egi = (gross + other) * (1 - vacancy) * incomeScale;
  // Opex: explicit annual figure, explicit %, or a lane default. Randy 12/22 deal math rule: never a zero default.
  // If taxes, insurance, HOA or reserves are itemized, the default % covers only management, maintenance and capex,
  // so nothing is counted twice. If none are itemized, the default % is all in (it includes taxes and insurance).
  const itemizedAnnual = num(d.taxes_annual) + num(d.insurance_annual) + num(d.hoa_monthly) * 12 + num(d.reserves_annual);
  const itemized = itemizedAnnual > 0;
  const allIn = { sfr: 35, multifamily: 45, rv_park: 40, mhp: 40, storage: 35, lodge_business: 55, land: 0 };
  const controllable = { sfr: 18, multifamily: 28, rv_park: 25, mhp: 25, storage: 22, lodge_business: 40, land: 0 };
  const hasAnnual = d.opex_annual !== undefined && d.opex_annual !== '';
  const hasPct = d.opex_pct !== undefined && d.opex_pct !== '';
  const defaultPct = (itemized ? controllable : allIn)[d.lane] ?? (itemized ? 25 : 40);
  const pctUsed = hasPct ? num(d.opex_pct) : defaultPct;
  let opex = hasAnnual ? num(d.opex_annual) : egi * (pctUsed / 100);
  opex += itemizedAnnual;
  const opexMode = hasAnnual ? 'explicit_annual' : hasPct ? 'explicit_pct' : (itemized ? 'default_controllable_plus_itemized' : 'default_all_in');
  const assumptions = {
    vacancy_pct: vacancy * 100, opex_mode: opexMode, opex_pct_used: hasAnnual ? null : pctUsed,
    itemized_annual: Math.round(itemizedAnnual), income_stress_scale: incomeScale,
    note: itemized ? 'Percent covers management, maintenance and capex only. Taxes, insurance, HOA and reserves are the itemized lines.' : 'Percent is all in: management, maintenance, capex, taxes and insurance.',
    stacked_warning: (hasAnnual || hasPct) && itemized ? 'Your opex amount or percent was used AND taxes, insurance, HOA or reserves were added on top. Make sure your number does not already include them.' : null,
  };
  return { egi, opex, noi: egi - opex, assumptions };
}

function structureMetrics(name, d, st, noiBlock, price) {
  const closing = d.closing_costs !== undefined && d.closing_costs !== '' ? num(d.closing_costs) : num(price) * 0.03; // default 3 percent, an explicit 0 stays 0
  const cashIn = num(st.cash_in) + closing + num(d.rehab);
  const ds = num(st.annual_debt_service);
  const cashFlow = noiBlock.noi - ds;
  const dscr = ds > 0 ? noiBlock.noi / ds : null;
  return {
    name, price, cash_in: Math.round(cashIn), annual_debt_service: Math.round(ds),
    noi: Math.round(noiBlock.noi), cash_flow_annual: Math.round(cashFlow), cash_flow_monthly: Math.round(cashFlow / 12),
    dscr: dscr === null ? null : +dscr.toFixed(2),
    coc_pct: cashIn > 0 ? +((cashFlow / cashIn) * 100).toFixed(1) : null,
    balloon: st.balloon || null,
    notes: st.notes || [],
  };
}

function balloonTest(d, loanPrincipal, rate, amortYears, balloonYears, io) {
  if (!balloonYears) return null;
  const owed = balance(loanPrincipal, rate, amortYears, balloonYears * 12, io);
  // 0% appreciation: value stays at ARV/price; refi at LTV; also needs NOI/DSCR on new loan
  const value = num(d.arv) || num(d.price);
  const ltv = num(d.refi_ltv_pct, 70) / 100;
  const newLoan = value * ltv;
  const refiOk = newLoan >= owed;
  return { year: balloonYears, balance_due: Math.round(owed), refi_capacity_at_0pct_appreciation: Math.round(newLoan), passes: refiOk, shortfall: refiOk ? 0 : Math.round(owed - newLoan) };
}

/** Main entry. d = deal inputs. Returns structures + flags. */
function underwrite(d) {
  const price = num(d.price);
  const base = noiOf(d, 1);
  const stress = noiOf(d, 0.75);
  const out = { lane: d.lane, price, noi: Math.round(base.noi), egi: Math.round(base.egi), opex: Math.round(base.opex), flags: [], structures: {}, assumptions: { ...base.assumptions, refi_ltv_pct: num(d.refi_ltv_pct, 70), appreciation_pct: 0, balloon_test: 'refi at that LTV of value, 0 percent appreciation', stress: 'income cut 25 percent', closing_costs: d.closing_costs !== undefined && d.closing_costs !== '' ? 'explicit ' + num(d.closing_costs) : 'default 3 percent of price' } };
  if (base.assumptions.stacked_warning) out.flags.push('OPEX_STACKED: ' + base.assumptions.stacked_warning);

  const units = num(d.units, 0);
  out.cap_rate_pct = price > 0 ? +((base.noi / price) * 100).toFixed(2) : null;
  out.price_per_door = units > 0 ? Math.round(price / units) : null;
  out.grm = base.egi > 0 ? +(price / base.egi).toFixed(2) : null;

  // 1. Cash
  const cashIn = price;
  out.structures.cash = structureMetrics('cash', d, { cash_in: cashIn, annual_debt_service: 0 }, base, price);

  // 2. Seller finance
  const sf = d.sf || {};
  if (sf.down_pct !== undefined || sf.note_amount !== undefined || sf.down_amount !== undefined) {
    const down = sf.down_amount !== undefined ? num(sf.down_amount) : price * num(sf.down_pct, 10) / 100;
    const note = sf.note_amount !== undefined ? num(sf.note_amount) : price - down;
    const io = !!sf.interest_only;
    const fixed = num(sf.payment_monthly) > 0; // a payment stated in the contract wins over amortizing
    const pmt = fixed ? num(sf.payment_monthly) : payment(note, sf.rate_pct, sf.amort_years ?? 30, io);
    const m = structureMetrics('seller_finance', d, { cash_in: down, annual_debt_service: pmt * 12, balloon: null }, base, price);
    m.note = Math.round(note); m.monthly_payment = Math.round(pmt);
    m.balloon = balloonTest(d, note, sf.rate_pct, sf.amort_years ?? 30, num(sf.balloon_years), io);
    if (m.balloon && num(sf.balloon_amount) > 0) { // contract states the balloon: use it
      const owed = num(sf.balloon_amount), nl = m.balloon.refi_capacity_at_0pct_appreciation, ok = nl >= owed;
      m.balloon = { ...m.balloon, balance_due: Math.round(owed), passes: ok, shortfall: ok ? 0 : Math.round(owed - nl) };
    } else if (m.balloon && fixed && num(sf.rate_pct) === 0 && !io) {
      const owed = Math.max(0, note - pmt * num(sf.balloon_years) * 12), nl = m.balloon.refi_capacity_at_0pct_appreciation, ok = nl >= owed;
      m.balloon = { ...m.balloon, balance_due: Math.round(owed), passes: ok, shortfall: ok ? 0 : Math.round(owed - nl) };
    }
    const s = structureMetrics('sf_stress', d, { cash_in: down, annual_debt_service: pmt * 12 }, stress, price);
    m.stress_25 = { noi: s.noi, cash_flow_monthly: s.cash_flow_monthly, dscr: s.dscr, survives: s.cash_flow_annual >= 0 };
    out.structures.seller_finance = m;
  }

  // 3. Subject-to
  const sub = d.subto || {};
  if (num(sub.existing_balance) > 0) {
    const bal = num(sub.existing_balance);
    const pi = sub.monthly_pi !== undefined ? num(sub.monthly_pi) : payment(bal, sub.rate_pct, sub.years_left ?? 25);
    const second = num(sub.second_lien_monthly);
    const equityGap = Math.max(0, price - bal); // paid to seller as cash / second note
    const cashToSeller = sub.cash_to_seller !== undefined ? num(sub.cash_to_seller) : 0;
    const ds = (pi + second) * 12;
    const m = structureMetrics('subject_to', d, { cash_in: cashToSeller + num(sub.fee_to_us), annual_debt_service: ds }, base, price);
    m.loan_balance = bal; m.monthly_loan_payment = Math.round(pi + second); m.equity_gap = Math.round(equityGap);
    const s = structureMetrics('subto_stress', d, { cash_in: cashToSeller, annual_debt_service: ds }, stress, price);
    m.stress_25 = { noi: s.noi, cash_flow_monthly: s.cash_flow_monthly, dscr: s.dscr, survives: s.cash_flow_annual >= 0 };
    m.risk_flags = ['due_on_sale'];
    const commercial = units >= 5 || ['rv_park', 'mhp', 'storage', 'lodge_business'].includes(d.lane);
    if (commercial) m.risk_flags.push('personal_guarantee_possible', 'commercial_loan_due_on_sale_enforced_more_often');
    out.structures.subject_to = m;
    out.flags.push(...m.risk_flags.map(f => 'SUBTO: ' + f));
  }

  // Best structure by cash flow monthly, then CoC
  const cands = Object.values(out.structures).filter(s => s.name !== 'cash');
  cands.sort((a, b) => (b.cash_flow_monthly - a.cash_flow_monthly));
  out.best_structure = cands.length ? cands[0].name : 'cash';
  const best = out.structures[out.best_structure];

  // Why still for sale
  const dom = num(d.days_on_market);
  if (dom > 180) out.flags.push(`WHY_STILL_FOR_SALE: ${dom} days on market`);
  if (num(d.price_cuts) >= 2) out.flags.push('WHY_STILL_FOR_SALE: multiple price cuts');
  if (out.cap_rate_pct !== null && out.cap_rate_pct < 6 && d.lane !== 'land' && d.lane !== 'sfr') out.flags.push('LOW_CAP: under 6%');
  if (best && best.balloon && !best.balloon.passes) out.flags.push('BALLOON_FAILS_AT_0PCT_APPRECIATION');
  if (best && best.stress_25 && !best.stress_25.survives) out.flags.push('FAILS_25PCT_INCOME_STRESS');

  out.can_cash_flow = !!(best && best.cash_flow_monthly > 0 && (!best.stress_25 || best.stress_25.survives));
  // Fee and speed-to-fee
  const fee = num(d.expected_fee);
  out.expected_fee = fee;
  const speedDays = num(d.est_days_to_close, 45);
  out.speed_to_fee = fee > 0 ? Math.round(fee / Math.max(7, speedDays)) : 0; // $ of fee per day to close
  out.score = scoreOf(out, best);
  return out;
}

function scoreOf(o, best) {
  let s = 0;
  if (o.can_cash_flow) s += 50;
  s += Math.min(25, (o.speed_to_fee || 0) / 40);
  if (best && best.dscr) s += Math.min(15, (best.dscr - 1) * 15);
  s -= o.flags.filter(f => !f.startsWith('SUBTO')).length * 5;
  return Math.round(s * 10) / 10;
}

/** Investor hold view for the "keep for myself" shortlist. */
function investorView(d, uw) {
  const s = uw.structures[uw.best_structure] || uw.structures.cash;
  const value = num(d.arv) || num(d.price);
  const debt = (uw.best_structure === 'seller_finance' ? s.note : uw.best_structure === 'subject_to' ? s.loan_balance : 0) || 0;
  return { cap_rate_pct: uw.cap_rate_pct, coc_pct: s.coc_pct, dscr: s.dscr, equity: Math.round(value - debt), cash_needed: s.cash_in, monthly_cash_flow: s.cash_flow_monthly };
}

module.exports = { payment, balance, underwrite, investorView, noiOf, LANES };
