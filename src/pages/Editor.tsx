import { OPEN_VSX, VS_MARKETPLACE } from '../components/Layout';

const EDITORS = [
  { name: 'VS Code', where: 'VS Code Marketplace', href: VS_MARKETPLACE },
  { name: 'Cursor', where: 'Open VSX (built into Cursor)', href: OPEN_VSX },
  { name: 'Windsurf', where: 'Open VSX (built into Windsurf)', href: OPEN_VSX },
  { name: 'VSCodium', where: 'Open VSX', href: OPEN_VSX },
];

export default function Editor() {
  return (
    <>
      <div className="ws-title-row"><h1 className="ws-title">DevMind for editors</h1><a className="pill-btn" href={VS_MARKETPLACE} target="_blank" rel="noreferrer">Install for VS Code</a></div>
      <p className="ws-lead">One account works in every editor. Install, click Sign in, done.</p>

      <div className="ws-grid g4">
        {EDITORS.map((e) => (
          <a key={e.name} className="tile" href={e.href} target="_blank" rel="noreferrer"><b>{e.name}</b><span>{e.where}</span></a>
        ))}
      </div>

      <div className="card">
        <div className="card-h"><div className="t"><b>Connect in three steps</b></div></div>
        <div className="list">
          <div className="li" style={{ gridTemplateColumns: '28px minmax(0,1fr)' }}><span className="tag">1</span><span>Install DevMind from your editor’s Extensions view (search “DevMind”).</span></div>
          <div className="li" style={{ gridTemplateColumns: '28px minmax(0,1fr)' }}><span className="tag">2</span><span>Open the DevMind sidebar and click <b>Sign in</b>. Your browser opens this site.</span></div>
          <div className="li" style={{ gridTemplateColumns: '28px minmax(0,1fr)' }}><span className="tag">3</span><span>Approve in the browser. You’re sent back to your editor, already connected.</span></div>
        </div>
      </div>

      <div className="ws-grid g3">
        <div className="card"><div className="card-h"><div className="t"><b>Agent mode</b></div></div><p className="meta" style={{ marginTop: 8 }}>Reads your project, edits many files, runs your checks and hands back diffs to keep or undo. Every message gets a checkpoint you can restore.</p></div>
        <div className="card"><div className="card-h"><div className="t"><b>Tab completions</b></div></div><p className="meta" style={{ marginTop: 8 }}>Inline suggestions as you type, using the files around your cursor. Toggle with “DevMind: Toggle Inline”.</p></div>
        <div className="card"><div className="card-h"><div className="t"><b>Useful commands</b></div></div><p className="meta" style={{ marginTop: 8 }}>Keep All Agent Changes · Undo All Agent Changes · Manage Memories · Edit Project Rules</p></div>
      </div>
    </>
  );
}
