// Professional Compatibility Profile: question bank and scoring (WP-v1.6-draft)
// Copied unchanged from the team-approved sandbox. Do not edit wording or numbers here.
// @ts-nocheck
const VERSION = "WP-v1.6-draft";
const METRICS = [{"id": "AUT", "name": "Autonomy", "left": "Guided", "right": "Independent"}, {"id": "STR", "name": "Structure preference", "left": "Established systems", "right": "Flexible systems"}, {"id": "ADA", "name": "Adaptability", "left": "Stable priorities", "right": "Changing priorities"}, {"id": "COM", "name": "Communication style", "left": "Considered", "right": "Direct"}, {"id": "DEC", "name": "Decision-making", "left": "Deliberate", "right": "Act and refine"}, {"id": "PRB", "name": "Problem solving", "left": "Collaborative", "right": "Independent"}, {"id": "TSK", "name": "Work style", "left": "Single focus", "right": "Multi-task"}, {"id": "FBK", "name": "Feedback preference", "left": "Detailed", "right": "Concise"}, {"id": "INI", "name": "Initiative style", "left": "Depth", "right": "Breadth"}, {"id": "LRN", "name": "Learning preference", "left": "Structured", "right": "Hands-on"}];
const ITEMS = [{"id": "A1", "sec": "A", "metric": "AUT", "key": "Direct", "q": "When starting a new assignment, which approach feels more natural to you?", "a": "Discuss the approach before starting.", "b": "Develop my own approach first."}, {"id": "A2", "sec": "A", "metric": "STR", "key": "Direct", "q": "When learning how a business operates, which environment would you prefer?", "a": "Work with established procedures.", "b": "Develop procedures as work evolves."}, {"id": "A3", "sec": "A", "metric": "ADA", "key": "Direct", "q": "When managing your responsibilities throughout the week, which do you prefer?", "a": "Maintain consistent priorities.", "b": "Adjust priorities as new needs arise."}, {"id": "A4", "sec": "A", "metric": "COM", "key": "Direct", "q": "During professional discussions, how do you typically prefer to communicate?", "a": "Think through my response before speaking.", "b": "Talk through my thoughts in real time."}, {"id": "A5", "sec": "A", "metric": "DEC", "key": "Direct", "q": "When making a routine decision with manageable risks, which approach do you prefer?", "a": "Gather information before deciding.", "b": "Make an initial decision and refine it as needed."}, {"id": "A6", "sec": "A", "metric": "TSK", "key": "Direct", "q": "When handling multiple responsibilities, which working style feels more natural?", "a": "Focus on one assignment at a time.", "b": "Alternate between several assignments."}, {"id": "A7", "sec": "A", "metric": "FBK", "key": "Direct", "q": "When receiving feedback about your work, which approach is more helpful to you?", "a": "Feedback with context and examples.", "b": "Concise, straightforward feedback."}, {"id": "A8", "sec": "A", "metric": "INI", "key": "Direct", "q": "When you become comfortable with your responsibilities, what would you naturally focus on?", "a": "Improving my assigned responsibilities.", "b": "Exploring additional areas where I can contribute."}, {"id": "A9", "sec": "A", "metric": "AUT", "key": "Reversed", "q": "When organizing your daily responsibilities, which approach do you prefer?", "a": "Organize my own daily workflow.", "b": "Align my priorities and progress regularly with my manager."}, {"id": "A10", "sec": "A", "metric": "STR", "key": "Reversed", "q": "When organizing recurring assignments, which approach feels more natural?", "a": "Adjust my working system as needed.", "b": "Follow a consistent working system."}, {"id": "A11", "sec": "A", "metric": "ADA", "key": "Reversed", "q": "Which type of assignment would keep you more engaged over time?", "a": "Assignments that frequently evolve.", "b": "Assignments with clearly defined instructions and expectations."}, {"id": "A12", "sec": "A", "metric": "COM", "key": "Reversed", "q": "When communicating a different perspective, which approach feels more natural?", "a": "State my perspective directly.", "b": "Consider how to frame my perspective before sharing it."}, {"id": "A13", "sec": "A", "metric": "PRB", "key": "Reversed", "q": "When facing an unfamiliar problem, which approach would you naturally take?", "a": "Form an initial solution independently.", "b": "Explore possible solutions with others."}, {"id": "A14", "sec": "A", "metric": "PRB", "key": "Direct", "q": "Which type of workday would you naturally enjoy more?", "a": "A day with variety and different activities.", "b": "A day with uninterrupted periods of focused work."}, {"id": "A15", "sec": "A", "metric": "FBK", "key": "Reversed", "q": "When discussing your performance, which format would you prefer?", "a": "Brief feedback with actionable points.", "b": "A more detailed discussion about my performance."}, {"id": "A16", "sec": "A", "metric": "INI", "key": "Reversed", "q": "When looking for ways to add value to a business, which approach appeals to you more?", "a": "Identify new opportunities for improvement.", "b": "Refine the quality of existing responsibilities."}, {"id": "A17", "sec": "A", "metric": "LRN", "key": "Direct", "q": "When learning something new, which approach feels more natural to you?", "a": "Follow structured guidance or step-by-step instructions.", "b": "Explore and learn through hands-on experimentation."}, {"id": "B1", "sec": "B", "metric": "AUT", "key": "Scenario", "q": "You receive a new assignment and understand the desired outcome, but the process has not been established. What would you naturally do first?", "opts": {"A": "Schedule a short discussion to align on the approach.", "B": "Find relevant examples and develop an initial approach.", "C": "Outline a possible approach and request confirmation.", "D": "Begin developing a solution independently and share progress at an agreed checkpoint."}, "pos": [1, 4, 2, 5]}, {"id": "B2", "sec": "B", "metric": "STR", "key": "Scenario", "q": "You join a company that is still developing its internal processes. Which approach would you gravitate toward?", "opts": {"A": "Establish a consistent workflow early.", "B": "Work flexibly as the business evolves.", "C": "Create structure around recurring tasks while keeping other tasks flexible.", "D": "Observe how the business operates before introducing structure."}, "pos": [1, 5, 2, 4]}, {"id": "B3", "sec": "B", "metric": "ADA", "key": "Scenario", "q": "Your manager announces that the team's priorities will change for the next few weeks. What would help you adjust most comfortably?", "opts": {"A": "A transition plan with revised expectations and timelines (if needed).", "B": "An opportunity to immediately explore the new priorities.", "C": "A brief explanation followed by time to reorganize the responsibilities independently.", "D": "Regular updates as the new direction develops."}, "pos": [1, 5, 2, 4]}, {"id": "B4", "sec": "B", "metric": "COM", "key": "Scenario", "q": "During a virtual meeting, you have a different perspective from your manager. How would you naturally communicate it?", "opts": {"A": "Share my perspective during the discussion.", "B": "Frame my perspective through thoughtful questions.", "C": "Reflect on the discussion and send a message afterward.", "D": "Arrange a short private conversation."}, "pos": [5, 3, 1, 2]}, {"id": "B5", "sec": "B", "metric": "DEC", "key": "Scenario", "q": "You encounter a routine work-related problem with several reasonable solutions. How would you approach it?", "opts": {"A": "Review the available options before selecting one.", "B": "Choose a reasonable option and refine it as needed.", "C": "Discuss the alternatives with someone familiar with the work.", "D": "Identify my preferred solution and seek a second perspective."}, "pos": [1, 5, 2, 4]}, {"id": "B6", "sec": "B", "metric": "TSK", "key": "Scenario", "q": "You have several assignments with similar deadlines. Which approach feels most natural?", "opts": {"A": "Work through each assignment in sequence.", "B": "Alternate between assignments as momentum changes.", "C": "Group similar tasks and handle them together.", "D": "Complete portions of each assignment according to a schedule."}, "pos": [1, 5, 2, 4]}, {"id": "B7", "sec": "B", "metric": "FBK", "key": "Scenario", "q": "Your manager wants to discuss an area of your work that could improve. Which feedback format would be most useful to you?", "opts": {"A": "A brief explanation with specific action points.", "B": "A conversation with examples and supporting context.", "C": "Written feedback that I can review independently.", "D": "A combination of brief action points and a follow-up discussion for clarity and alignment."}, "pos": [5, 1, 3, 3]}, {"id": "B8", "sec": "B", "metric": "INI", "key": "Scenario", "q": "You have completed your scheduled responsibilities earlier than expected. Which activity would you naturally gravitate toward?", "opts": {"A": "Review the quality and accuracy of my completed work.", "B": "Identify other authorized areas where I could contribute.", "C": "Prepare for upcoming assignments.", "D": "Explore possible improvements to existing processes."}, "pos": [1, 5, 2, 4]}, {"id": "B9", "sec": "B", "metric": "COL", "key": "Category", "q": "You are working with a colleague who has a different opinion about how a shared assignment should be completed. How would you naturally approach the situation?", "opts": {"A": "Discuss both perspectives and work toward a shared approach.", "B": "Explain my reasoning and suggest the approach I believe would work best.", "C": "Explore a compromise that incorporates elements of both perspectives.", "D": "Seek input from a manager or another team member to help clarify the best direction."}}, {"id": "C1", "sec": "C", "metric": "AUT", "key": "Direct", "q": "Which management environment would you prefer?", "a": "A manager who works closely with me.", "b": "A manager who gives me considerable autonomy and allows me to take ownership of my responsibilities."}, {"id": "C2", "sec": "C", "metric": "STR", "key": "Direct", "q": "Which type of business environment appeals to you more?", "a": "A business with documented systems.", "b": "A business where systems are still developing."}, {"id": "C3", "sec": "C", "metric": "ADA", "key": "Reversed", "q": "Assuming compensation remains the same, which role would you prefer over the long term?", "a": "A role that changes as the business grows.", "b": "A role with consistent responsibilities."}, {"id": "C4", "sec": "C", "metric": "COM", "key": "Reversed", "q": "Assuming both managers communicate respectfully, which communication style would you prefer?", "a": "A manager who communicates directly.", "b": "A manager who communicates diplomatically."}, {"id": "C5", "sec": "C", "metric": "DEC", "key": "Direct", "q": "Which decision-making environment would you prefer?", "a": "A role where decisions are discussed collaboratively.", "b": "A role where I make routine decisions independently."}, {"id": "C6", "sec": "C", "metric": "TSK", "key": "Reversed", "q": "Which type of workday would you prefer?", "a": "A workday with frequent interactions and changing tasks.", "b": "A workday with dedicated focus periods."}, {"id": "C7", "sec": "C", "metric": "FBK", "key": "Direct", "q": "Which type of performance management would you prefer?", "a": "A manager who provides developmental conversations.", "b": "A manager who provides brief, actionable performance feedback."}, {"id": "C8", "sec": "C", "metric": "INI", "key": "Direct", "q": "Which type of professional responsibility would you prefer?", "a": "A clearly defined area of responsibility.", "b": "A role with opportunities to contribute beyond my primary responsibilities."}];
const COLLAB = { A: "Collaborate", B: "Advocate", C: "Compromise", D: "Seek input" };
const COLLAB_TEXT = { Collaborate: "Talks it through and works toward a shared approach.", Advocate: "Explains their reasoning and proposes the approach they believe works best.",
  Compromise: "Looks for a middle ground that combines both views.", "Seek input": "Brings in a manager or teammate to help decide the direction." };
// Working-style archetypes (team's table). Each tendency maps to one end of a metric: "L" = left pole, "R" = right pole.
// Descriptive only: never assigned automatically, never used to infer job competence.
const ARCHETYPES = [
  { name: "Independent Innovator", tendencies: "Autonomous, proactive, adaptable", env: "Growing businesses",
    traits: [["AUT", "R", "Autonomous"], ["INI", "R", "Proactive"], ["ADA", "R", "Adaptable"]] },
  { name: "Structured Executor", tendencies: "Methodical, consistent, focused", env: "Process-driven teams",
    traits: [["STR", "L", "Methodical"], ["ADA", "L", "Consistent"], ["TSK", "L", "Focused"]] },
  { name: "Agile Operator", tendencies: "Flexible, concurrent", env: "Dynamic operations",
    traits: [["STR", "R", "Flexible"], ["TSK", "R", "Concurrent"]] },
  { name: "Thoughtful Analyst", tendencies: "Deliberate, reflective", env: "Analytical environments",
    traits: [["DEC", "L", "Deliberate"], ["COM", "L", "Reflective"]] },
  { name: "Collaborative Partner", tendencies: "Consultative, diplomatic", env: "Collaborative teams",
    traits: [["PRB", "L", "Consultative"], ["COM", "L", "Diplomatic"]] },
  { name: "Process Architect", tendencies: "Structured, autonomous, improvement-oriented", env: "Developing systems",
    traits: [["STR", "L", "Structured"], ["AUT", "R", "Autonomous"], ["INI", "R", "Improvement-oriented"]] },
  { name: "Direct Driver", tendencies: "Decisive, expressive", env: "Results-oriented environments",
    traits: [["DEC", "R", "Decisive"], ["COM", "R", "Expressive"]] },
  { name: "Consistent Specialist", tendencies: "Focused, stable", env: "Defined responsibilities",
    traits: [["TSK", "L", "Focused"], ["ADA", "L", "Stable"], ["INI", "L", "Defined responsibilities"]] },
];
const ARCH_CLEAR_MIN = 70, ARCH_CLEAR_LEAD = 10; // provisional cut-offs until calibrated
const SCALE = ["Strongly prefer A", "Slightly prefer A", "Equally comfortable", "Slightly prefer B", "Strongly prefer B"];

/* ===================== SCORING (mirrors sheets 07 and 08) ===================== */
/* SCORING-START */
const round2 = x => Math.round((x + 1e-9) * 100) / 100;
function itemScore(it, a) {
  if (a == null) return null;
  if (it.key === "Direct") return a;
  if (it.key === "Reversed") return 6 - a;
  if (it.key === "Scenario") return it.pos["ABCD".indexOf(a)];
  return null;
}
function scoreAll(ans, timing) {
  const metrics = METRICS.map(m => {
    const its = ITEMS.filter(i => i.metric === m.id);
    const sc = its.map(i => ({ sec: i.sec, s: itemScore(i, ans[i.id]) }));
    const done = sc.filter(x => x.s != null);
    const out = { id: m.id, name: m.name, left: m.left, right: m.right, questions: its.length, answered: done.length };
    if (done.length < its.length) return { ...out, complete: false };
    const vals = done.map(x => x.s);
    const avg = a => a.reduce((p, c) => p + c, 0) / a.length;
    const nat = done.filter(x => x.sec !== "C").map(x => x.s), env = done.filter(x => x.sec === "C").map(x => x.s);
    const score = avg(vals);
    const spread = its.length >= 2 ? Math.max(...vals) - Math.min(...vals) : null;
    const r = round2(score);
    let label, side = null;
    if (r <= 1.75) { label = "Strong: " + m.left; side = "L"; }
    else if (r < 2.5) { label = "Leans: " + m.left; side = "L"; }
    else if (r <= 3.5) label = spread != null && spread >= 3 ? "Depends on the situation" : "Flexible";
    else if (r < 4.25) { label = "Leans: " + m.right; side = "R"; }
    else { label = "Strong: " + m.right; side = "R"; }
    const natS = nat.length ? avg(nat) : null, envS = env.length ? avg(env) : null;
    const ratedA = done.filter(x => x.sec === "A").map(x => x.s), scen = done.filter(x => x.sec === "B").map(x => x.s);
    return { ...out, complete: true, score, pct: (score - 1) / 4, label, side, spread,
      strong: label.startsWith("Strong"), flexible: label === "Flexible" || label === "Depends on the situation",
      rated: ratedA.length ? avg(ratedA) : null, scenario: scen.length ? avg(scen) : null,
      consistency: spread == null ? null : spread >= 3 ? "Mixed answers" : "Consistent",
      natural: natS, environment: envS,
      gap: natS != null && envS != null ? (Math.abs(natS - envS) >= 2 ? "Gap: prefers a different environment" : "In line") : null,
      strength: its.length >= 4 ? "full" : its.length === 3 ? "fair" : its.length === 2 ? "indicative" : "single" };
  });
  const rating = ITEMS.filter(i => (i.key === "Direct" || i.key === "Reversed") && ans[i.id] != null).map(i => ans[i.id]);
  const neutralPct = rating.length ? rating.filter(v => v === 3).length / rating.length : 0;
  const samePct = rating.length ? Math.max(...[1, 2, 3, 4, 5].map(v => rating.filter(x => x === v).length)) / rating.length : 0;
  const mixedCount = metrics.filter(m => m.complete && m.questions >= 3 && m.consistency === "Mixed answers").length;
  const answered = ITEMS.filter(i => ans[i.id] != null).length;
  const secs = timing && timing.first && timing.last && answered > 1 ? (timing.last - timing.first) / 1000 / (answered - 1) : null;
  const flags = [];
  if (neutralPct >= 0.5) flags.push({ level: "warn", code: "neutral", text: `${Math.round(neutralPct * 100)}% of ratings were “Equally comfortable”. They may be avoiding choices.` });
  if (samePct >= 0.85) flags.push({ level: "warn", code: "same", text: "The same rating on almost every question." });
  if (mixedCount >= 3) flags.push({ level: "warn", code: "mixed", text: `Answers pointed both ways in ${mixedCount} areas. Review before sharing.` });
  if (secs != null && secs < 3) flags.push({ level: "warn", code: "fast", text: `Answered very fast (about ${secs.toFixed(1)} seconds per question).` });
  const gaps = metrics.filter(m => m.gap && m.gap.startsWith("Gap"));
  const lean = (v, m) => v < 3 ? "leans " + m.left : v > 3 ? "leans " + m.right : "sits in the middle";
  // natural-vs-environment gaps are shown under "What they're looking for", not as response checks
  const collab = ans.B9 ? COLLAB[ans.B9] : null;
  return { metrics, collab, answered, total: ITEMS.length, neutralPct, samePct, mixedCount, secsPerQuestion: secs, flags, archetypes: scoreArchetypes(metrics), working: workingWith(metrics) };
}
// ---- "Working with this person": plain-language summary built from existing metrics ----
const WW = {
  manage: { AUT: ["regular check-ins and agreed direction before starting", "room to work independently, with agreed checkpoints", "either close or light-touch management"],
            FBK: ["feedback with context and examples, ideally in a conversation", "brief, actionable feedback", "either detailed or brief feedback"],
            STR: ["clear, documented processes", "freedom to shape processes as the work evolves", "set or flexible processes"] },
  communicate: { COM: ["Give them time to think before expecting a response; they tend to word their views carefully.", "Expect them to raise views in the moment and say things plainly.", "Adapts how they communicate to the situation."],
                 DEC: ["Share information early so they can weigh the options before deciding.", "They'll make a call quickly and refine it, so agree when to check in.", null] },
  onboard: { LRN: ["step-by-step guides and walkthroughs", "hands-on practice early, with help on hand", "a mix of guides and hands-on practice"],
             STR: ["a clear first-week plan", "an overview of the goals, then room to work out the details", "a simple first-week plan they can adjust"],
             AUT: ["frequent check-ins in the first weeks", "independence once the basics are set", "regular check-ins that taper off"] },
};
const leanIdx = m => m.side === "L" ? 0 : m.side === "R" ? 1 : 2;
function workingWith(metrics) {
  const M = Object.fromEntries(metrics.map(m => [m.id, m]));
  const ok = ids => ids.every(id => M[id] && M[id].complete);
  const out = {};
  if (ok(["AUT", "FBK", "STR"])) out.manage = "Works best with " + ["AUT", "FBK", "STR"].map(id => WW.manage[id][leanIdx(M[id])]).join("; ") + ".";
  if (ok(["COM", "DEC"])) out.communicate = ["COM", "DEC"].map(id => WW.communicate[id][leanIdx(M[id])]).filter(Boolean).join(" ");
  if (ok(["LRN", "STR", "AUT"])) out.onboard = "Onboard with " + ["LRN", "STR", "AUT"].map(id => WW.onboard[id][leanIdx(M[id])]).join(", ") + ".";
  if (ok(["ADA", "STR", "TSK"])) {
    const c = (M.ADA.pct + M.STR.pct + M.TSK.pct) / 3;
    out.changeLevel = c >= 0.6 - 1e-9 ? "high" : c <= 0.4 + 1e-9 ? "low" : "mid";
    out.change = { high: "Comfortable in fast-moving, evolving setups.", low: "Thrives with stable priorities and established processes.", mid: "Comfortable with some change, best with a steady core." }[out.changeLevel];
    out.changePct = c;
  }
  const lean = (v, m) => v < 3 ? "leans " + m.left : v > 3 ? "leans " + m.right : "sits in the middle";
  out.seeking = metrics.filter(m => m.complete && m.gap && m.gap.startsWith("Gap")).map(m => `${m.name}: naturally ${lean(m.natural, m)}, but wants an environment that ${lean(m.environment, m)}.`);
  const big = metrics.filter(m => m.complete && m.questions >= 3);
  const strong = big.filter(m => m.strong).length, flex = big.filter(m => m.flexible).length;
  out.clarityLevel = strong >= 4 ? "clear" : flex >= 5 ? "flexible" : "mixed";
  out.clarity = { clear: "Clear preferences in most areas, so match carefully.", flexible: "Adapts to most setups, so placement is easier.", mixed: "A mix of clear preferences and flexibility." }[out.clarityLevel];
  out.strongCount = strong; out.flexibleCount = flex;
  out.selfVsScenario = metrics.filter(m => m.complete && m.rated != null && m.scenario != null && Math.abs(m.rated - m.scenario) >= 3)
    .map(m => `${m.name}: rates themselves as leaning ${m.rated < 3 ? m.left : m.right}, but chose a response that leans ${m.scenario < 3 ? m.left : m.right} in the scenario. Worth asking about.`);
  return out;
}

// Resemblance = average of how far the person sits toward each trait's metric end (0–100%).
function scoreArchetypes(metrics) {
  const byId = Object.fromEntries(metrics.map(m => [m.id, m]));
  const ranked = ARCHETYPES.map(a => {
    const parts = a.traits.map(([mid, side]) => { const m = byId[mid]; return m && m.complete ? (side === "R" ? m.pct : 1 - m.pct) : null; });
    const resemblance = parts.some(v => v == null) ? null : parts.reduce((p, c) => p + c, 0) / parts.length * 100;
    // Evidence behind each tendency: which metric, how far toward that end, and whether its answers were mixed.
    const why = a.traits.map(([mid, side, label], k) => { const m = byId[mid];
      return { tendency: label, metric: m ? m.name : mid, pole: m ? (side === "R" ? m.right : m.left) : null,
               toward_pct: parts[k] == null ? null : parts[k] * 100, mixed: !!(m && m.consistency === "Mixed answers") }; });
    const lowConfidence = why.some(w => w.mixed);
    return { name: a.name, tendencies: a.tendencies, env: a.env, resemblance, why, lowConfidence };
  }).filter(a => a.resemblance != null).sort((x, y) => y.resemblance - x.resemblance || ARCHETYPES.findIndex(a => a.name === x.name) - ARCHETYPES.findIndex(a => a.name === y.name));
  const top = ranked[0], second = ranked[1];
  const clear = top && top.resemblance >= ARCH_CLEAR_MIN && (!second || top.resemblance - second.resemblance >= ARCH_CLEAR_LEAD) ? top.name : null;
  const shown = clear ? ranked.slice(0, 1) : ranked.slice(0, 2);
  return { ranked, clear, blend: clear ? null : ranked.slice(0, 2).map(a => a.name), headlineLowConfidence: shown.some(a => a.lowConfidence) };
}
/* SCORING-END */
const SECTIONS = {
  A: { title: "Natural work tendencies", eyebrow: "Part 1 of 3", lines: ["Each question shows two approaches. Both are valid ways of working.", "Choose how strongly you prefer one or the other, or pick the middle if you're equally comfortable with both.", "Answer with your natural preference, not what you think an employer expects."] },
  B: { title: "Workplace scenarios", eyebrow: "Part 2 of 3", lines: ["Each question describes a common work situation with four possible responses.", "Choose the one response that most closely reflects what you would naturally do.", "Every option is a reasonable way to handle it. There's no trick answer."] },
  C: { title: "Environment preferences", eyebrow: "Part 3 of 3", lines: ["These questions are about the kind of manager, role and workplace you'd prefer.", "Both options are valid. Assume pay, job security and growth are the same for both.", "Use the same scale as Part 1."] },
};

// Builds the saved result exactly like the sandbox did. `meta` replaces the sandbox's browser state.
// meta = { name, consent, finishedAt, timing: {first,last}, answers, optionOrder, recruiterArchetype }
function payload(r, meta) {
  const S = { name: meta.name, consent: meta.consent, finishedAt: meta.finishedAt, timing: meta.timing || {}, ans: meta.answers, optOrder: meta.optionOrder, recruiterArchetype: meta.recruiterArchetype || "" };
  const rd = x => x == null ? null : Math.round(x * 100) / 100;
  return {
    version: VERSION, candidate_name: S.name, consent: S.consent, completed_at: S.finishedAt,
    minutes_taken: S.timing.first && S.timing.last ? Math.round((S.timing.last - S.timing.first) / 60000) : null,
    use: "work_preferences_profile_no_total_score",
    metrics: Object.fromEntries(r.metrics.map(m => [m.name, { result: m.label, score_1_to_5: rd(m.score), toward_right_pole_pct: m.pct == null ? null : Math.round(m.pct * 100),
      left_pole: m.left, right_pole: m.right, natural: rd(m.natural), environment: rd(m.environment), spread: m.spread, consistency: m.consistency, natural_vs_environment: m.gap, measurement: m.strength }])),
    working_with: { manage: r.working.manage || null, communicate: r.working.communicate || null, onboard: r.working.onboard || null,
      comfort_with_change: r.working.change || null, looking_for: r.working.seeking, preferences: r.working.clarity, self_vs_scenario: r.working.selfVsScenario },
    collaboration_style_note: "Question B9 is still asked but not reported (single question).",
    archetypes: { status: "descriptive_only_not_assigned", note: "No automatic assignment until rules are calibrated. Never infer job competence from archetype.",
      provisional_ranking: r.archetypes.ranked.map(a => ({ name: a.name, resemblance_pct: Math.round(a.resemblance), low_confidence: a.lowConfidence,
        why: a.why.map(w => ({ tendency: w.tendency, metric: w.metric, toward: w.pole, toward_pct: w.toward_pct == null ? null : Math.round(w.toward_pct), mixed_answers: w.mixed })) })),
      headline_low_confidence: r.archetypes.headlineLowConfidence,
      provisional_clear_match: r.archetypes.clear, provisional_blend: r.archetypes.blend,
      recruiter_selected: S.recruiterArchetype || null },
    checks: { neutral_pct: Math.round(r.neutralPct * 100), same_answer_pct: Math.round(r.samePct * 100), mixed_areas: r.mixedCount, seconds_per_question: r.secsPerQuestion == null ? null : rd(r.secsPerQuestion) },
    flags: r.flags.map(f => f.text),
    raw_answers: S.ans, option_order: S.optOrder,
  };
}

export { VERSION, METRICS, ITEMS, COLLAB, COLLAB_TEXT, ARCHETYPES, ARCH_CLEAR_MIN, ARCH_CLEAR_LEAD, SCALE, SECTIONS, itemScore, scoreAll, workingWith, scoreArchetypes, payload };
