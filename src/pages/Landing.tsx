import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import '../landing.css';

const OPEN_VSX = 'https://open-vsx.org/extension/singhji-tech/devmind-agent';
const VS_MARKETPLACE = 'https://marketplace.visualstudio.com/items?itemName=singhji-tech.devmind-agent';
const SINGHJI = 'https://singhjitech.com';

const STEPS = [
  { t: 'Search "login"', d: '3 matches, 2 files' },
  { t: 'Read src/routes/auth.ts', d: 'lines 1-84' },
  { t: 'Create src/middleware/rateLimit.ts', d: '+21' },
  { t: 'Edit src/routes/auth.ts', d: '+2 −1' },
  { t: 'Run npm test', d: 'approved' },
];

const CODE: Array<[' ' | '+' | '-', string]> = [
  [' ', "import { Router } from 'express';"],
  [' ', "import { login, logout } from '../controllers/auth';"],
  ['+', "import { rateLimit } from '../middleware/rateLimit';"],
  [' ', ''],
  [' ', 'export const auth = Router();'],
  [' ', ''],
  ['-', "auth.post('/login', login);"],
  ['+', "auth.post('/login', rateLimit({ max: 5, per: '1m' }), login);"],
  [' ', "auth.post('/logout', logout);"],
];

const TERMINAL = [
  '$ npm test',
  '',
  ' PASS  test/auth.test.ts',
  '   ✓ logs in with valid credentials (41 ms)',
  '   ✓ blocks the 6th attempt within a minute (12 ms)',
  '',
  ' Tests: 42 passed, 42 total',
];

const TREE = ['src', '  controllers', '  middleware', '    rateLimit.ts', '  routes', '    auth.ts', 'test', '  auth.test.ts', 'package.json'];

const DELAYS = [900, 650, 650, 700, 700, 500, 260, 260, 260, 260, 260, 260, 400];

function useSequence(total: number) {
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [stage, setStage] = useState(reduced ? total : 0);
  useEffect(() => {
    if (reduced || stage >= total) return;
    const t = setTimeout(() => setStage((s) => s + 1), DELAYS[stage] ?? 600);
    return () => clearTimeout(t);
  }, [stage, reduced, total]);
  return { stage, reduced };
}

function IdeDemo() {
  const total = DELAYS.length;
  const { stage, reduced } = useSequence(total);
  const stepsShown = Math.min(stage, STEPS.length);
  const editorOn = stage >= 4;
  const termLines = Math.max(0, Math.min(TERMINAL.length, stage - 5));
  const done = stage >= total;

  return (
    <div className="ide" aria-label="DevMind adding rate limiting to a login route inside the editor">
      <div className="ide-top">
        <span className="ide-dots"><i /><i /><i /></span>
        <span className="ide-title">my-api: auth.ts</span>
      </div>
      <div className="ide-body">
        <aside className="ide-tree" aria-hidden>
          <div className="ide-pane-h">Explorer</div>
          {TREE.map((f) => {
            const name = f.trim();
            const changed = editorOn && (name === 'auth.ts' || name === 'rateLimit.ts');
            return <div key={f} className={`tree-row${changed ? ' changed' : ''}`} style={{ paddingLeft: 10 + (f.length - name.length) * 5 }}>{name}{changed && <b>M</b>}</div>;
          })}
        </aside>

        <section className="ide-editor">
          <div className="ide-tabs"><span className="on">auth.ts</span><span>rateLimit.ts</span></div>
          {editorOn && <div className="lens">✓ Keep DevMind changes &nbsp; ↺ Undo &nbsp; Diff</div>}
          <pre className="code">
            {CODE.map(([k, line], i) => {
              if (!editorOn && k === '+') return null;
              if (editorOn && k === '-') return <div key={i} className="code-row del-note"><span className="ln" />− 1 line removed: {line}</div>;
              const cls = editorOn && k === '+' ? 'add' : '';
              return <div key={i} className={`code-row ${cls}`}><span className="ln">{i + 1}</span>{line || ' '}</div>;
            })}
          </pre>
          <div className="term">
            <div className="ide-pane-h">Terminal</div>
            <pre>
              {TERMINAL.slice(0, termLines).map((l, i) => <div key={i} className={l.includes('✓') || l.includes('passed') ? 'ok' : ''}>{l || ' '}</div>)}
              {!done && termLines > 0 && !reduced && <span className="caret" />}
            </pre>
          </div>
        </section>

        <section className="ide-agent">
          <div className="ide-pane-h">DevMind <span className="mode">Agent</span></div>
          <div className="agent-scroll">
            <div className="u-msg">
              Add rate limiting to the login route and make sure tests still pass
              <span className="cp">↺ Restore checkpoint</span>
            </div>
            <div className="a-steps">
              {STEPS.slice(0, stepsShown).map((s, i) => {
                const running = !reduced && i === stepsShown - 1 && stage <= STEPS.length;
                return (
                  <div className="a-step" key={s.t}>
                    <span className={running ? 'spin' : 'tick'} aria-hidden />
                    <span className="a-t">{s.t}</span>
                    {!running && <span className="a-d">{s.d}</span>}
                  </div>
                );
              })}
              {stage === 5 && !reduced && (
                <div className="approve"><div>Run this command?</div><code>npm test</code><div className="lp-row"><span className="btn pri">Run</span><span className="btn">Skip</span></div></div>
              )}
            </div>
            {done && <div className="a-final">Added a per-IP limit of 5 login attempts a minute and a test for the 6th attempt. All 42 tests pass.</div>}
          </div>
          {done && (
            <div className="review">
              <span>2 files <b className="plus">+23</b> <b className="minus">−1</b></span>
              <span><span className="btn">Undo all</span> <span className="btn pri">Keep all</span></span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

const LOOP = [
  { k: 'Understand', d: 'Searches the codebase and reads the files that matter before touching anything.' },
  { k: 'Change', d: 'Edits as many files as the task needs, following your project rules.' },
  { k: 'Verify', d: 'Runs your build, type-check and tests, and fixes what fails.' },
  { k: 'Hand over', d: 'Every change waits for you as a diff: keep it, undo it, or restore a checkpoint.' },
];

const NEW = [
  { t: 'Tests in a live browser', d: 'Opens your app in a tab inside VS Code, clicks through it, reads console errors and fixes what breaks.' },
  { t: 'Thinks, then plans', d: 'Reasons before each step and keeps a live plan you can watch tick off.' },
  { t: 'Paste a screenshot', d: 'Drop in a design or a bug screenshot and it works from what it sees.' },
  { t: 'Voice in VS Code', d: 'Press the mic and speak your task in English, Hindi or Hinglish.' },
  { t: 'MCP tools', d: 'Connect GitHub, Postgres, Jira and more. Same config files as Cursor.' },
  { t: 'You decide what runs', d: 'Ask every time, allow tests and builds, or always allow. Per command and per tool.' },
  { t: 'Deep mode', d: "One tap switches hard problems to DeepSeek's bigger model." },
  { t: 'Finds the right code fast', d: 'A local index of your project points the agent at the right files in milliseconds.' },
  { t: 'Sharper autocomplete', d: '60% more suggestions exactly right in our tests, and they no longer use your daily requests.' },
];

const COMPARE: Array<[string, boolean, boolean]> = [
  ['Reads your whole project on its own', true, false],
  ['Edits many files in one request', true, false],
  ['Runs builds and tests, then fixes failures', true, false],
  ['Inline diffs with Keep and Undo per file', true, false],
  ['Checkpoint on every message', true, false],
  ['Project rules and memory', true, false],
  ['Client brief to priced proposal and task list', true, false],
  ['Opens your app in a browser and fixes what breaks', true, false],
  ['Connects to MCP tools like GitHub and databases', true, false],
  ['Reads pasted screenshots and designs', true, true],
  ['Replies in Hindi or Hinglish, takes voice input', true, false],
  ['Answers questions about code', true, true],
];

const PLANS = [
  { id: 'free', name: 'Free', price: '₹0', usd: '$0', limit: '20 requests a day', note: 'Try the agent on a real project.' },
  { id: 'solo', name: 'Solo', price: '₹799', usd: '$9.99', limit: '100 requests a day', note: 'For one developer shipping every day.' },
  { id: 'pro', name: 'Pro', price: '₹1,699', usd: '$19.99', limit: '500 requests a day', note: 'Heavy agent use across large codebases.', featured: true },
  { id: 'team', name: 'Team', price: '₹1,399', usd: '$15.99', limit: '2,000 requests a day', note: 'For teams, priced per seat.' },
];

const FAQ = [
  { q: 'Which editors does it work in?', a: 'VS Code, Cursor, Windsurf and VSCodium. Install from the VS Code Marketplace or Open VSX.' },
  { q: 'Does it change my files without asking?', a: 'It writes changes so your build and tests can run, but every changed file stays pending until you keep it. Undo restores the exact original, and any message can be rolled back with its checkpoint. Terminal commands need your approval unless you turn that off.' },
  { q: 'What counts as one request?', a: 'One thing you ask for. However many files the agent reads, edits or tests for that request, it counts once against your daily limit.' },
  { q: 'Where are my rules and memories kept?', a: 'Rules live in your repo (.devmind/rules.md, AGENTS.md or .cursorrules). Memories are stored locally in your editor and are sent only as context on your own requests.' },
  { q: 'Is there any other limit?', a: 'Each paid plan includes a fair-use monthly AI allowance alongside the daily request count. Normal daily coding stays well inside it; it only stops runaway automated use. Your usage page shows how much is left.' },
  { q: 'Can I write to it in Hindi?', a: 'Yes. Set the reply language to Hindi or Hinglish in settings, or speak your task on the Voice input page. Code, file names and commands stay in English.' },
  { q: 'Can it test my web app?', a: 'Yes. The agent opens your app in a live browser tab inside VS Code (using Chrome, Edge or Chromium already on your computer), clicks through it, reads console errors and failed requests, and fixes what it finds. It asks before opening a site unless you allow it.' },
  { q: 'Does it work with MCP servers?', a: 'Yes. Add servers in .devmind/mcp.json, or DevMind picks up the ones in .cursor/mcp.json and .vscode/mcp.json. Servers that come with a project start only after you approve them.' },
  { q: 'Is my code stored on your servers?', a: 'No. Code is sent to the model only to answer the request you made, and the agent runs inside your editor.' },
];

export default function Landing() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="lp">
      <div className="lp-glow" aria-hidden />
      <header className="lp-nav">
        <Link to="/" className="lp-brand" aria-label="DevMind by SinghJi Tech"><img className="lp-logo" src="/logo.svg" alt="" width="28" height="28" /><span>DevMind<small>by SinghJi Tech</small></span></Link>
        <nav>
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="#pricing">Pricing</a>
          <Link to="/login">Sign in</Link>
          <a className="lp-cta-sm" href={VS_MARKETPLACE} target="_blank" rel="noreferrer">Install free</a>
        </nav>
      </header>

      <section className="lp-hero">
        <div className="lp-chip"><span className="dot" /><a href="#new">New in DevMind 1.5: browser testing, MCP tools and Deep mode</a></div>
        <h1>The coding agent that finishes the job.</h1>
        <p className="lp-sub">
          Describe a feature or a bug. DevMind explores your codebase, edits every file it needs, runs your tests,
          and hands you clean diffs to keep or undo. Right inside VS Code, Cursor and Windsurf.
        </p>
        <div className="lp-actions">
          <a className="primary-button btn-lg" href={VS_MARKETPLACE} target="_blank" rel="noreferrer">Install for VS Code</a>
          <a className="secondary-button btn-lg" href={OPEN_VSX} target="_blank" rel="noreferrer">Cursor and Windsurf</a>
          <a className="ghost-button btn-lg" href="#new">See what's new</a>
        </div>
        <IdeDemo />
      </section>

      <section className="lp-sec" id="new">
        <h2>New in DevMind 1.5.</h2>
        <p className="lp-lead">The biggest update since launch. Update the extension and it's all there, on every plan.</p>
        <div className="new-grid">
          {NEW.map((f) => <div className="new-item" key={f.t}><h3>{f.t}</h3><p>{f.d}</p></div>)}
        </div>
      </section>

      <section className="lp-sec" id="how">
        <h2>Give it the task, not the steps.</h2>
        <p className="lp-lead">The loop a senior engineer runs, without copying code between a chat window and your editor.</p>
        <ol className="loop">
          {LOOP.map((l) => <li key={l.k}><h3>{l.k}</h3><p>{l.d}</p></li>)}
        </ol>
      </section>

      <section className="lp-sec" id="product">
        <h2>The real product, not a mock-up.</h2>
        <p className="lp-lead">Screenshots from the DevMind extension and your DevMind dashboard.</p>
        <div className="shots">
          <figure className="shot"><img src="/shots/agent-panel.png" alt="DevMind agent panel in VS Code: search, read, create and edit steps, a passing test run, and Keep or Undo for two changed files" loading="lazy" width="430" height="860" /><figcaption>The agent panel after a request: every step, and each changed file to keep or undo.</figcaption></figure>
          <figure className="shot"><img src="/shots/dashboard.png" alt="DevMind dashboard showing plan usage, editor connection, product shortcuts and a year of activity" loading="lazy" width="1366" height="768" /><figcaption>Your dashboard: plan usage, editor connection and a year of agent and Tab activity.</figcaption></figure>
        </div>
      </section>

      <section className="lp-sec" id="features">
        <div className="feat">
          <div className="feat-copy">
            <h2>Every change is a diff you control.</h2>
            <p>Added lines light up in the editor and removed ones are marked where they were. Keep or undo each file from the top of the editor or the review bar, and open a side-by-side diff in one click.</p>
          </div>
          <div className="feat-vis">
            <div className="mini-lens">✓ Keep &nbsp; ↺ Undo &nbsp; Diff</div>
            <pre className="mini-code">
              <div>{'export function total(items: Item[]) {'}</div>
              <div className="del-note">− 1 line removed: let sum = 0; for (…) sum += i.price;</div>
              <div className="add">{'  return items.reduce((s, i) => s + i.price * i.qty, 0);'}</div>
              <div>{'}'}</div>
            </pre>
          </div>
        </div>

        <div className="feat">
          <div className="feat-copy">
            <h2>From client brief to shipped code.</h2>
            <p>Drop in a client's requirement as PDF, Word or an email. DevMind writes a scoped plan with hour ranges, a priced proposal in Word, and a task list it can build one task at a time. Change requests get re-estimated, and a weekly client update writes itself from your commits.</p>
          </div>
          <div className="feat-vis">
            <div className="file-h">.devmind/tasks.md</div>
            <pre className="mini-code plain">{'- [x] T1 Booking form (Frontend, 6–10 h)\n- [x] T2 Slots API (Backend, 8–12 h)\n- [ ] T3 SMS reminders (Backend, 4–8 h)\n- [ ] T4 Admin report (Full stack, 6–10 h)'}</pre>
            <div className="file-h">Proposal</div>
            <div className="mem"><span>estimate</span>213–400 h · ₹1,06,500 – ₹2,00,000</div>
          </div>
        </div>

        <div className="feat rev">
          <div className="feat-copy">
            <h2>Talk to it in Hindi or Hinglish.</h2>
            <p>Ask in the language you think in. Set replies to Hindi or Hinglish, or speak your task out loud and send the text to your editor. Code, file names and commands always stay in English.</p>
          </div>
          <div className="feat-vis">
            <div className="file-h">You</div>
            <div className="mem"><span>voice</span>login page pe OTP ka resend button add karo</div>
            <div className="file-h">DevMind</div>
            <div className="mem"><span>reply</span>Resend button add kar diya, 30 second ka timer ke saath.</div>
          </div>
        </div>

        <div className="feat rev">
          <div className="feat-copy">
            <h2>Rewind to any message.</h2>
            <p>DevMind takes a checkpoint before every request. Restore one and every file it touched afterwards goes back exactly as it was, along with the conversation.</p>
          </div>
          <div className="feat-vis timeline">
            {['Add rate limiting to login', 'Write tests for the limiter', 'Switch the store to Redis'].map((t, i) => (
              <div className={`tl-row${i === 2 ? ' dim' : ''}`} key={t}>
                <span className="tl-dot" />
                <span className="tl-t">{t}</span>
                <span className="tl-b">{i === 1 ? '↺ Restore checkpoint' : ''}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="feat">
          <div className="feat-copy">
            <h2>It learns how your team works.</h2>
            <p>Put conventions in <code>.devmind/rules.md</code>, <code>AGENTS.md</code> or <code>.cursorrules</code>. Tell the agent a preference once and it remembers it locally, for this project or for all of them.</p>
          </div>
          <div className="feat-vis">
            <div className="file-h">.devmind/rules.md</div>
            <pre className="mini-code plain">{'- Use pnpm, never npm\n- Strict TypeScript, no "any"\n- Every new endpoint gets a test'}</pre>
            <div className="file-h">Memory</div>
            <div className="mem"><span>project</span>{'API errors use the { code, message } shape'}</div>
            <div className="mem"><span>global</span>Prefer named exports</div>
          </div>
        </div>

        <div className="feat rev">
          <div className="feat-copy">
            <h2>Runs your checks. Asks first.</h2>
            <p>After editing, the agent builds, type-checks and tests, reads the output and fixes what broke. Each command shows up for approval, or you can allow them all in settings.</p>
          </div>
          <div className="feat-vis">
            <div className="appr-card"><div>Run this command?</div><code>pnpm tsc --noEmit &amp;&amp; pnpm test</code><div className="lp-row"><span className="btn pri">Run</span><span className="btn">Skip</span></div></div>
            <pre className="mini-code term-out">{'exit code: 0\nTests: 42 passed, 42 total'}</pre>
          </div>
        </div>
      </section>

      <section className="lp-sec">
        <h2>More than a chat window.</h2>
        <div className="compare" role="table">
          <div className="c-row c-head" role="row"><span role="columnheader" /><span role="columnheader">DevMind</span><span role="columnheader">Chat assistants</span></div>
          {COMPARE.map(([f, a, b]) => (
            <div className="c-row" role="row" key={f}>
              <span role="cell">{f}</span>
              <span role="cell" className={a ? 'yes' : 'no'}>{a ? 'Yes' : 'No'}</span>
              <span role="cell" className={b ? 'yes' : 'no'}>{b ? 'Yes' : 'No'}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-sec" id="pricing">
        <h2>Pricing</h2>
        <p className="lp-lead">One request is one thing you ask for, however many files it reads, edits or tests.</p>
        <div className="plans">
          {PLANS.map((p) => (
            <div className={`plan${p.featured ? ' featured' : ''}`} key={p.id}>
              <div className="plan-h"><h3>{p.name}</h3>{p.featured && <span className="badge">Most used</span>}</div>
              <div className="price">{p.price}<span>/month ({p.usd})</span></div>
              <div className="limit">{p.limit}</div>
              <p>{p.note}</p>
              <Link className={p.featured ? 'primary-button' : 'secondary-button'} to="/login">{p.id === 'free' ? 'Start free' : `Choose ${p.name}`}</Link>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-sec">
        <h2>Questions</h2>
        <div className="faq">
          {FAQ.map((f, i) => (
            <div className={`faq-item${open === i ? ' open' : ''}`} key={f.q}>
              <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>{f.q}<span>{open === i ? '−' : '+'}</span></button>
              {open === i && <p>{f.a}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="lp-final">
        <h2>Ship the next feature with an agent.</h2>
        <div className="lp-actions">
          <a className="primary-button btn-lg" href={VS_MARKETPLACE} target="_blank" rel="noreferrer">Install for VS Code</a>
          <Link className="secondary-button btn-lg" to="/login">Create free account</Link>
        </div>
      </section>

      <footer className="lp-foot">
        <span>© {new Date().getFullYear()} <a href={SINGHJI}>SinghJi Tech</a>. DevMind is a product of SinghJi Tech.</span>
        <span className="lp-org"><a href={SINGHJI}>singhjitech.com</a><a href="mailto:official@singhjitech.com">official@singhjitech.com</a><a href={VS_MARKETPLACE} target="_blank" rel="noreferrer">VS Code Marketplace</a><a href={OPEN_VSX} target="_blank" rel="noreferrer">Open VSX</a></span>
      </footer>
    </div>
  );
}
