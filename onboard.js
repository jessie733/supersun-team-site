// New Business Development Representative onboarding: one plan for the rep, Jessie and Jaydah,
// dated from the rep's start date in the cash plan (Team & hiring). Change that date and every
// task that isn't checked off moves with it. Leaders' browsers do the syncing; nobody else writes.
//
// Each item: [who, when, kind, text, extra]
//   who:  'rep' | 'Jessie' | 'Jaydah'
//   when: [week, day]  week 1 = the start week, -1 = the week before, -2 = two weeks before; day 1 = Monday ... 5 = Friday
//   kind: 'plan'  = a My Plan task for that week (due Friday)
//         'day'   = a daily-checklist item on that exact day
//         'rep'   = a repeating daily-checklist item: extra = {every: 'weekdays'|'weekly', until: [week, day]}
(() => {
  const KEY = 'bd', REP = 'New Business Development Rep', NOTE = 'New Business Development onboarding';
  const APP_VIDEO = 'https://www.loom.com/share/24d933ce3f9449c6b5f93b2380caf5dc';   // day 1 for every new hire
  const EVENTS = 'PT50, NARI, Women’s Council of Realtors (WCR) and WBRE';
  const T = [
    // ---------------- the rep: week by week (My Plan)
    ['rep', [1,5], 'plan', 'Week 1: learn who we are: website, reviews, Canva decks, GoHighLevel basics'],
    ['rep', [2,5], 'plan', 'Week 2: learn our partners: walk-throughs, top 20, referral data, intro approved'],
    ['rep', [2,5], 'plan', `Every ${EVENTS} event is on your calendar`],
    ['rep', [3,5], 'plan', 'Ride-along with Gabe done (Week 2 or 3)'],
    ['rep', [3,5], 'plan', 'Coffee with Jessie and Tori (PT50)'],
    ['rep', [3,5], 'plan', 'Learn the system: same-day logging in GoHighLevel, first A/B/C partner ranking with Jessie'],
    ['rep', [4,5], 'plan', 'Design draft: weekly activity targets (coffees, events, outreach)'],
    ['rep', [4,5], 'plan', 'Playbook outline with Jessie'],
    ['rep', [5,5], 'plan', 'Lead coffees with Jessie beside you; own the weekly scorecard'],
    ['rep', [6,5], 'plan', 'Networking pipeline: propose the stages and the metrics we track'],
    ['rep', [6,5], 'plan', 'Touch cadence: how often A, B and C partners hear from us, and how'],
    ['rep', [7,5], 'plan', 'Realtor relationships, the event calendar and coffees move to you'],
    ['rep', [8,5], 'plan', 'Co-lead a presentation with Gabe'],
    ['rep', [8,5], 'plan', 'Playbook v1 with Jessie'],
    ['rep', [8,5], 'plan', 'Drafts: gifting plan (holiday + quarterly) and A/B/C ranking rules'],
    ['rep', [9,5], 'plan', `${EVENTS} rooms move to you; start the GC track with Gabe`],
    ['rep', [10,5], 'plan', 'Running on your own. Drafts: 12-month hosted event program, presentation library (start from the Canva decks)'],
    ['rep', [11,5], 'plan', 'Own presentations, GC relationships and A/B/C ranking; present your rules and touch cadence'],
    ['rep', [12,5], 'plan', 'Partner-fit profile: what makes a great referral partner and where to find them'],
    ['rep', [12,5], 'plan', 'GC track playbook draft with Gabe'],
    ['rep', [13,5], 'plan', 'Day 90 review; final playbook; suggest changes to this plan for the next hire'],
    // ---------------- the rep: day by day, Weeks 1-2
    ['rep', [1,1], 'day', 'Paperwork and I-9'],
    ['rep', [1,1], 'day', 'Watch the Supersun Team app walkthrough video', {open: APP_VIDEO}],
    ['rep', [1,2], 'day', 'Read the Supersun playbook: who we are, what we do, how we do it and why'],
    ['rep', [1,3], 'day', 'First outreach on your own: one person new to Supersun (business you generate yourself earns commission from day one)'],
    ['rep', [1,1], 'day', 'Log in to Google, GoHighLevel and the phone; turn on 2-step verification'],
    ['rep', [1,1], 'day', 'Read and sign the handbook and How We Work Together'],
    ['rep', [1,1], 'day', 'Pick up the phone, laptop, fleet card and company card'],
    ['rep', [1,2], 'day', 'Read every service page and the About page on supersunelectric.com'],
    ['rep', [1,2], 'day', 'Write our story in your own words (one paragraph)'],
    ['rep', [1,2], 'day', 'Learn the $119 visit and why we’re the premium option'],
    ['rep', [1,3], 'day', 'Read the FAQ, EV and blog pages on our website'],
    ['rep', [1,3], 'day', 'Read our 30 most recent Google reviews and note what customers love'],
    ['rep', [1,3], 'day', 'List 3 things that make us different'],
    ['rep', [1,4], 'day', '1 hour with Jaydah and Jessie: getting around GoHighLevel and reaching out to clients'],
    ['rep', [1,4], 'day', 'Review every deck in Canva; note what’s worth keeping and what’s missing'],
    ['rep', [1,5], 'day', 'Look through our social pages and past posts'],
    ['rep', [1,5], 'day', 'Compare 3 competitors’ websites with ours'],
    ['rep', [1,5], 'day', 'Start your playbook notes'],
    ['rep', [1,5], 'day', `Start putting every ${EVENTS} event on your calendar`],
    ['rep', [2,1], 'day', 'Partner walk-through #1 with Jessie: realtors'],
    ['rep', [2,1], 'day', 'Read each realtor partner’s history in GoHighLevel'],
    ['rep', [2,2], 'day', 'Partner walk-through #2 with Jessie: GCs, designers, inspectors'],
    ['rep', [2,2], 'day', 'Look up each top-20 partner’s business (website, LinkedIn)'],
    ['rep', [2,3], 'day', 'Learn where our leads come from (referral data)'],
    ['rep', [2,3], 'day', 'Learn our membership offer'],
    ['rep', [2,3], 'day', 'Draft your 30-second intro'],
    ['rep', [2,4], 'day', 'Practice your intro with Jessie'],
    ['rep', [2,4], 'day', 'Find Chamber of Commerce events for the next 2 months'],
    ['rep', [2,5], 'day', 'Intro approved by Jessie'],
    ['rep', [2,5], 'day', 'Quiz yourself on the top 20 partners: name, business, why they refer'],
    ['rep', [2,5], 'day', 'Add this week’s lessons to your playbook notes'],
    // ---------------- the rep: every day / every week
    ['rep', [1,1], 'rep', 'End-of-day check-in with Jessie (30-60 min)', {every: 'weekdays', until: [13,5]}],
    ['rep', [2,1], 'rep', '1:1 with Jessie (weekly scorecard from Week 5)', {every: 'weekly', until: [13,5]}],
    ['rep', [3,1], 'rep', 'Morning follow-up block: log yesterday’s contacts, send follow-ups (30-60 min)', {every: 'weekdays', until: [13,5]}],
    ['rep', [3,1], 'rep', 'Add to your playbook notes', {every: 'weekdays', until: [13,5]}],
    ['rep', [3,1], 'rep', `Nothing on the calendar? 1) Go to a community event (${EVENTS}, Chamber of Commerce). 2) Reach out to an existing partner: coffee, presentation or a check-in`, {every: 'weekdays', until: [8,5]}],
    ['rep', [9,1], 'rep', `Nothing on the calendar? 1) Community event (${EVENTS}, Chamber). 2) Reach out to an existing partner. 3) Find new partner fits and where to find them`, {every: 'weekdays', until: [13,5]}],
    ['rep', [3,5], 'rep', 'Plan next week: coffees, events and outreach', {every: 'weekly', until: [13,5]}],
    ['rep', [5,4], 'rep', 'Sync with Jaydah (15 min): referral handoffs, GoHighLevel questions, upcoming bookings', {every: 'weekly', until: [13,5]}],

    // ---------------- Jessie: setup and support (My Plan)
    ['Jessie', [-2,5], 'plan', 'Position Agreement filled in (start date) and signed'],
    ['Jessie', [-1,5], 'plan', 'Supersun background playbook ready for the rep: who we are, what we do, how we do it and why'],
    ['Jessie', [13,5], 'plan', 'Day 90: commission on maintained relationships starts. From here the role must cover its own cost (check monthly)'],
    ['Jessie', [17,5], 'plan', 'Day 120 check: is the rep bringing in more than the role costs? If not, decide now'],
    ['Jessie', [-2,5], 'plan', 'Buy the rep’s phone and laptop'],
    ['Jessie', [-2,5], 'plan', 'Collect the rep’s driving record and proof of auto insurance'],
    ['Jessie', [-2,5], 'plan', 'Call the insurance agent: workers’ comp (outside-sales class code) and non-owned auto'],
    ['Jessie', [-2,5], 'plan', 'QuickBooks Payroll: add the rep, send the self-setup invite, add a commission pay type'],
    ['Jessie', [-2,5], 'plan', 'Send the rep the list of I-9 documents to bring on Day 1'],
    ['Jessie', [-2,5], 'plan', 'Ask Femke for the partner list for the walk-throughs'],
    ['Jessie', [-1,5], 'plan', 'Fleet card and company card issued, limits set'],
    ['Jessie', [-1,5], 'plan', 'Ask Bobbi Jo whether commute gas on the fleet card counts as taxable pay'],
    ['Jessie', [-1,5], 'plan', 'Order business cards, name badge and Supersun shirts'],
    ['Jessie', [-1,5], 'plan', 'Day 1 packet ready: handbook and How We Work Together, with sign-off pages'],
    ['Jessie', [-1,5], 'plan', 'Draft the intro email to your top ~10 partners'],
    ['Jessie', [1,5], 'plan', 'Set up the rep’s Canva and Wave accounts'],
    ['Jessie', [2,5], 'plan', 'Schedule the rep’s ride-along with Gabe (Week 2 or 3)'],
    ['Jessie', [2,5], 'plan', 'Schedule coffee with the rep and Tori (PT50)'],
    ['Jessie', [2,5], 'plan', 'Share the referral data with the rep'],
    ['Jessie', [2,5], 'plan', 'File the Texas new-hire report (within 20 days of hire)'],
    ['Jessie', [3,5], 'plan', 'Coffee with the rep and Tori (PT50)'],
    ['Jessie', [3,5], 'plan', 'Put the Day 30, 60 and 90 reviews on the calendar'],
    ['Jessie', [4,5], 'plan', 'Playbook outline with the rep'],
    ['Jessie', [4,5], 'plan', 'Ask Femke for the rep’s dashboard access'],
    ['Jessie', [5,5], 'plan', 'Day 30 review with the rep'],
    ['Jessie', [6,5], 'plan', 'Review the rep’s design drafts as they come in'],
    ['Jessie', [8,5], 'plan', 'Playbook v1 with the rep'],
    ['Jessie', [9,5], 'plan', `Step back from the ${EVENTS} rooms`],
    ['Jessie', [9,5], 'plan', 'Day 60 review with the rep'],
    ['Jessie', [10,5], 'plan', 'First commission run (by the 15th of the month after the first paid partner job)'],
    ['Jessie', [13,5], 'plan', 'Day 90 review: performance and pay; confirm benefits'],
    ['Jessie', [1,1], 'day', 'Rep’s Day 1: I-9 Section 1 done, W-4 and direct deposit in QuickBooks'],
    ['Jessie', [1,1], 'day', 'Walk the rep through the handbook and How We Work Together; collect the sign-offs'],
    ['Jessie', [1,1], 'day', 'Hand over the phone, laptop, fleet card and company card; emergency contact on file'],
    ['Jessie', [1,1], 'day', 'Send the partner intro email'],
    ['Jessie', [1,3], 'day', 'I-9 Section 2: check the rep’s original documents in person and file it'],
    ['Jessie', [1,3], 'day', 'Read the rep’s “our story” paragraph and give feedback'],
    ['Jessie', [1,4], 'day', 'GoHighLevel session with the rep and Jaydah (1 hour)'],
    ['Jessie', [2,1], 'day', 'Partner walk-through #1 with the rep: realtors'],
    ['Jessie', [2,2], 'day', 'Partner walk-through #2 with the rep: GCs, designers, inspectors'],
    ['Jessie', [2,5], 'day', 'Approve the rep’s 30-second intro'],
    ['Jessie', [1,1], 'rep', 'End-of-day check-in with the rep (30-60 min)', {every: 'weekdays', until: [13,5]}],
    ['Jessie', [2,1], 'rep', '1:1 with the rep', {every: 'weekly', until: [13,5]}],

    // ---------------- Jaydah
    ['Jaydah', [-1,1], 'plan', 'Put the daily end-of-day check-ins (Jessie + rep) on both calendars'],
    ['Jaydah', [-1,1], 'plan', 'Copy every business development event on Jessie’s calendar to the rep’s calendar'],
    ['Jaydah', [-1,5], 'plan', 'Google Workspace account and email signature for the rep'],
    ['Jaydah', [-1,5], 'plan', 'GoHighLevel user for the rep (contacts and conversations, no settings)'],
    ['Jaydah', [-1,5], 'plan', 'Enroll the rep’s phone and laptop in Mosyle before Day 1'],
    ['Jaydah', [1,5], 'plan', 'Sera view-only access for the rep'],
    ['Jaydah', [13,5], 'plan', 'Access check: remove anything the rep doesn’t use'],
    ['Jaydah', [1,1], 'day', 'Be on hand 30 minutes for the rep’s logins'],
    ['Jaydah', [1,4], 'day', 'GoHighLevel session with the rep and Jessie (1 hour): getting around, reaching out to clients'],
    ['Jaydah', [5,4], 'rep', 'Sync with the rep (15 min)', {every: 'weekly', until: [13,5]}],
  ];

  // Stable ids from the content, so editing or reordering the plan never mixes up finished items.
  const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const ids = T.map(t => t[0].toLowerCase().slice(0, 3) + '-' + hash(t[0] + '|' + t[2] + '|' + t[3]));
  const TPL = hash(T.map(t => JSON.stringify(t)).join('\n'));   // changes whenever the plan's items change
  const off = ([w, d]) => (w > 0 ? (w - 1) * 7 : w * 7) + (d - 1);
  const monday = t => { const wd = new Date(t).getUTCDay(); return t - ((wd + 6) % 7) * DAY; };
  const ownerOf = who => who === 'rep' ? REP : who;
  const emailOf = p => ((typeof MEMBERS !== 'undefined' ? MEMBERS : []).find(m => m.person === p && m.active) || {}).email || '';
  let busy = false, again = null;

  // start: 'YYYY-MM-DD' (any day of the start week) or null to take the plan off everyone's lists.
  async function sync(start){
    if (typeof EDIT === 'undefined' || !EDIT || !DB) return;
    if (!window.__tasksLoaded){ setTimeout(() => sync(start), 1500); return; }
    if (busy){ again = start; return; } busy = true;
    try {
      const s0 = start ? monday(D(start)) : null, now = new Date().toISOString(), today = ymd(Date.now());
      const have = {}; TASKS.filter(t => t.onb && t.onb.key === KEY).forEach(t => { have[t.id] = t; });
      const jobs = [];
      // A goal per person so it reads as one project on My Plan.
      ['rep', 'Jessie', 'Jaydah'].forEach(who => {
        const gid = `onb-${KEY}-${who.toLowerCase()}`;
        if (!s0){ jobs.push(() => DB.collection('goals').doc(gid).delete().catch(() => {})); return; }
        jobs.push(() => DB.collection('goals').doc(gid).set({text: who === 'rep' ? 'Your first 90 days as New Business Development Representative' : 'Onboard the New Business Development Representative',
          owner: ownerOf(who), area: 'Team', start: ymd(s0 + off(who === 'rep' ? [1,1] : [-2,1]) * DAY), end: ymd(s0 + off([13,5]) * DAY), status: 'Not started', progress: 0, onb: {key: KEY}}));
      });
      T.forEach(([who, when, kind, text, x], i) => {
        const id = `onb-${KEY}-${ids[i]}`, ex = have[id]; delete have[id];
        if (ex && (ex.done || isDone(ex))) return;                  // never touch finished work
        if (!s0){ if (ex) jobs.push(() => DB.collection('tasks').doc(id).delete()); return; }
        const due = ymd(s0 + off(when) * DAY), owner = ownerOf(who);
        const doc = {goal: `onb-${KEY}-${who.toLowerCase()}`, text, owner, toEmail: emailOf(owner), due, week: ymd(monday(D(due))), note: NOTE, done: false,
          by: '', byName: 'Onboarding plan', onb: {key: KEY, item: ids[i], kind}, onbDay: kind === 'day'};
        if (kind === 'rep'){ doc.repeat = x.every; doc.until = ymd(s0 + off(x.until) * DAY); }
        if (x && x.open) doc.open = x.open;
        if (!ex){ jobs.push(() => DB.collection('tasks').doc(id).set({...doc, assigned: today, created: now})); return; }
        if (ex.due !== doc.due || ex.text !== doc.text || ex.owner !== doc.owner || (ex.until || '') !== (doc.until || '') || (ex.repeat || '') !== (doc.repeat || '') || (!ex.toEmail && doc.toEmail) || (ex.open || '') !== (doc.open || ''))
          jobs.push(() => DB.collection('tasks').doc(id).update({due: doc.due, week: doc.week, text: doc.text, owner: doc.owner, toEmail: doc.toEmail || ex.toEmail || '', until: doc.until || null, repeat: doc.repeat || null, open: doc.open || null}));
      });
      Object.values(have).forEach(t => { if (!t.done && !isDone(t)) jobs.push(() => DB.collection('tasks').doc(t.id).delete()); });   // items taken out of the plan
      for (let i = 0; i < jobs.length; i += 8) await Promise.all(jobs.slice(i, i + 8).map(j => j().catch(() => {})));
      window.ssOnbStart = s0 ? ymd(s0) : null;
      await DB.doc('settings/onboard_bd').set({start: window.ssOnbStart, tpl: TPL, at: new Date().toISOString()}).catch(() => {});
    } finally { busy = false; if (again !== null){ const a = again; again = null; sync(a); } }
  }
  window.ssOnbSync = sync;

  // Follow the shared cash plan: whenever its New Business Development Rep start date differs from the date the
  // onboarding plan was last built on, re-date it. This runs for leaders on any device, so a change made anywhere sticks.
  (async () => {
    for (let i = 0; i < 60 && (typeof EDIT === 'undefined' || !DB || !window.__tasksLoaded); i++) await new Promise(r => setTimeout(r, 500));
    if (typeof EDIT === 'undefined' || !EDIT || !DB) return;
    let built, builtTpl;
    try { const b = await DB.doc('settings/onboard_bd').get(); built = b.exists ? (b.data().start || null) : undefined; builtTpl = b.exists ? b.data().tpl : undefined; } catch(e){ return; }
    const follow = snap => { if (!snap.exists) return;
      let people; try { people = JSON.parse(snap.data().json).people || []; } catch(e){ return; }
      const bd = people.find(p => /business development/i.test(p.name || '')); if (!bd) return;
      const want = bd.start ? ymd(monday(D(bd.start))) : null;
      if ((want !== built && want !== (window.ssOnbStart === undefined ? undefined : window.ssOnbStart)) || (want && builtTpl !== TPL)){ built = want; builtTpl = TPL; sync(want); } };
    DB.doc('exec/plan').onSnapshot(follow, () => {});
  })();
  window.ssOnbCount = T.length;
})();
