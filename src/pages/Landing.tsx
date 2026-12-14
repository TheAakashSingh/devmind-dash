import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import '../landing.css';

const OPEN_VSX = 'https://open-vsx.org/extension/DevmindAi/devmind-ai';
const VS_MARKETPLACE = 'https://marketplace.visualstudio.com/items?itemName=DevmindAi.devmind-ai';

const STEPS = [
  { t: 'Search "login"', d: '3 matches in 2 files' },
  { t: 'Read src/routes/auth.ts', d: 'lines 1-84' },
  { t: 'Create src/middleware/loginLimit.ts', d: '' },
  { t: 'Edit src/routes/auth.ts', d: '' },
  { t: 'Run npm test', d: 'exit 0, 42 passed' },
];

const DIFF: Array<[' ' | '+' | '-', string]> = [
  [' ', "import { Router } from 'express';"],
  ['+', "import { loginLimit } from '../middleware/loginLimit';"],
  [' ', ''],
  [' ', 'export const auth = Router();'],
  ['-', "auth.post('/login', login);"],
  ['+', "auth.post('/login', loginLimit({ max: 5, windowMs: 60_000 }), login);"],
];

const CAPABILITIES = [
  { name: 'Reads before it writes', tools: 'search_code, read_file, list_dir', text: 'Searches your project and reads the real files before proposing anything, so changes fit the code you already have.' },
  { name: 'Edits across files', tools: 'edit_file, write_file, delete_file', text: 'One request can touch a route, its middleware, its types and its tests. No copy-pasting snippets between chat and editor.' },
  { name: 'Runs your checks', tools: 'run_command', text: 'Builds, type-checks and tests after editing, then fixes what failed. You approve each command, or allow them once in settings.' },
  { name: 'You stay in control', tools: 'Diff, Keep, Undo', text: 'Every changed file is listed with lines added and removed. Open the diff, keep it, or undo it back to the exact original.' },
  { name: 'Ask without changing anything', tools: 'Ask mode', text: 'Switch to Ask for explanations, reviews and planning. Nothing on disk is touched.' },
  { name: 'Completes as you type', tools: 'Inline autocomplete', text: 'Context-aware suggestions in the editor, using the files around your cursor.' },
];

const PLANS = [
  { id: 'free', name: 'Free', price: '₹0', usd: '$0', limit: '20 requests a day', note: 'Try the agent on a real project.' },
  { id: 'solo', name: 'Solo', price: '₹199', usd: '$3.99', limit: '100 requests a day', note: 'For one developer shipping every day.' },
  { id: 'pro', name: 'Pro', price: '₹449', usd: '$8.99', limit: '500 requests a day', note: 'Heavy agent use across large codebases.', featured: true },
  { id: 'team', name: 'Team', price: '₹349', usd: '$6.99', limit: '2,000 requests a day', note: 'Shared team policies and admin console.' },
];

function AgentDemo() {
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const total = STEPS.length + 2;
  const [stage, setStage] = useState(reduced ? total : 0);
  useEffect(() => {
    if (reduced || stage >= total) return;
    const t = setTimeout(() => setStage((s) => s + 1), stage === 0 ? 700 : 620);
    return () => clearTimeout(t);
  }, [stage, reduced, total]);

  const stepsShown = Math.min(stage, STEPS.length);
  const showDiff = stage >= 4;
  const showReview = stage >= total;

  return (
    <div className="ld-demo" aria-label="Example of the DevMind agent adding rate limiting to a login route">
      <div className="ld-demo-bar">
        <span className="ld-dot" /><span className="ld-dot" /><span className="ld-dot" />
        <span className="ld-demo-title">auth.ts — my-api</span>
      </div>
      <div className="ld-demo-body">
        <div className="ld-chat">
          <div className="ld-prompt">Add rate limiting to the login route and make sure tests still pass</div>
          <div className="ld-steps">
            {STEPS.slice(0, stepsShown).map((s, i) => {
              const running = !reduced && i === stepsShown - 1 && stage <= STEPS.length;
              return (
                <div className="ld-step" key={s.t}>
                  <span className={running ? 'ld-spin' : 'ld-check'} aria-hidden />
                  <span className="ld-step-t">{s.t}</span>
                  {s.d && !running && <span className="ld-step-d">{s.d}</span>}
                </div>
              );
            })}
          </div>
          {showReview && (
            <div className="ld-review">
              <span>2 files changed <b className="add">+19</b> <b className="del">−1</b></span>
              <span className="ld-review-actions"><span className="ld-btn">Undo all</span><span className="ld-btn ld-btn-pri">Keep all</span></span>
            </div>
          )}
        </div>
        <div className={`ld-diff${showDiff ? ' on' : ''}`}>
          <div className="ld-diff-head">src/routes/auth.ts</div>
          <pre>
            {DIFF.map(([k, line], i) => (
              <div key={i} className={k === '+' ? 'add' : k === '-' ? 'del' : ''}>
                <span className="ld-gutter">{k === ' ' ? '' : k}</span>{line || ' '}
              </div>
            ))}
          </pre>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="ld">
      <header className="ld-nav">
        <Link to="/" className="ld-brand"><span className="ld-logo">dm</span>DevMind</Link>
        <nav>
          <a href="#how">How it works</a>
          <a href="#pricing">Pricing</a>
          <Link to="/login">Sign in</Link>
          <a className="ld-cta-sm" href={OPEN_VSX} target="_blank" rel="noreferrer">Install</a>
        </nav>
      </header>

      <section className="ld-hero">
        <h1>An AI engineer that works inside your editor.</h1>
        <p className="ld-sub">
          DevMind reads your codebase, edits across files, runs your tests, and shows every change as a diff you keep or undo.
          Built for VS Code, Cursor and Windsurf.
        </p>
        <div className="ld-actions">
          <a className="primary-button btn-lg" href={OPEN_VSX} target="_blank" rel="noreferrer">Install the extension</a>
          <Link className="secondary-button btn-lg" to="/login">Get your API key</Link>
        </div>
        <AgentDemo />
      </section>

      <section className="ld-section" id="how">
        <h2>What the agent does</h2>
        <p className="ld-lead">The same loop an engineer follows: look, change, check, hand over for review.</p>
        <div className="ld-caps">
          {CAPABILITIES.map((c) => (
            <div className="ld-cap" key={c.name}>
              <h3>{c.name}</h3>
              <code>{c.tools}</code>
              <p>{c.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="ld-section">
        <h2>Set up in two minutes</h2>
        <ol className="ld-setup">
          <li><span><b>Install DevMind</b> from <a href={OPEN_VSX} target="_blank" rel="noreferrer">Open VSX</a> (Cursor, Windsurf, VSCodium) or the <a href={VS_MARKETPLACE} target="_blank" rel="noreferrer">VS Code Marketplace</a>.</span></li>
          <li><span><b>Sign in here</b> with your Gmail and copy your API key.</span></li>
          <li><span><b>Run “DevMind: Set API Key”</b> from the command palette and paste it.</span></li>
          <li><span><b>Open the DevMind sidebar</b> and describe what you want built or fixed.</span></li>
        </ol>
      </section>

      <section className="ld-section" id="pricing">
        <h2>Pricing</h2>
        <p className="ld-lead">One agent request is one thing you ask for, however many files it reads or edits.</p>
        <div className="ld-plans">
          {PLANS.map((p) => (
            <div className={`ld-plan${p.featured ? ' featured' : ''}`} key={p.id}>
              <div className="ld-plan-head"><h3>{p.name}</h3>{p.featured && <span className="badge">Most used</span>}</div>
              <div className="ld-price">{p.price}<span>/month ({p.usd})</span></div>
              <div className="ld-limit">{p.limit}</div>
              <p>{p.note}</p>
              <Link className={p.featured ? 'primary-button' : 'secondary-button'} to="/login">{p.id === 'free' ? 'Start free' : `Choose ${p.name}`}</Link>
            </div>
          ))}
        </div>
      </section>

      <footer className="ld-foot">
        <span>© {new Date().getFullYear()} SinghJi Tech</span>
        <span><a href="mailto:support@singhjitech.com">support@singhjitech.com</a></span>
      </footer>
    </div>
  );
}
