import { useMemo, useState } from 'react';
import { ZoomIn, ZoomOut, FileText, Image as ImageIcon, FileSpreadsheet, FileType } from 'lucide-react';

function kindIcon(kind) {
  if (kind === 'image') return ImageIcon;
  if (kind === 'excel') return FileSpreadsheet;
  if (kind === 'pdf' || kind === 'word') return FileType;
  return FileText;
}

export default function DocumentViewer({ document, fileUrls = {} }) {
  const [zoom, setZoom] = useState(1);
  const [activeIndex, setActiveIndex] = useState(0);

  const panes = useMemo(() => {
    const files = (document?.files || []).map((f) => ({
      type: 'file',
      id: f._id,
      title: f.originalName,
      kind: f.kind,
      url: fileUrls[f._id] || f.url,
      mimetype: f.mimetype,
    }));
    const texts = (document?.textBoxes || []).map((t, i) => ({
      type: 'text',
      id: t._id || `text-${i}`,
      title: t.title || `Note ${i + 1}`,
      content: t.content,
    }));
    return [...files, ...texts];
  }, [document, fileUrls]);

  if (!document) return null;

  const active = panes[activeIndex];

  return (
    <div className="stack">
      <div className="row-between wrap">
        <div>
          <h2>{document.title}</h2>
          <p className="muted text-sm mt-1">{document.description || 'Secure document package'}</p>
        </div>
        <div className="row">
          <button className="btn btn-secondary" onClick={() => setZoom((z) => Math.max(0.6, z - 0.1))}>
            <ZoomOut size={16} />
          </button>
          <span className="mono text-sm">{Math.round(zoom * 100)}%</span>
          <button className="btn btn-secondary" onClick={() => setZoom((z) => Math.min(2, z + 0.1))}>
            <ZoomIn size={16} />
          </button>
        </div>
      </div>

      <div className="row wrap gap-1">
        {panes.map((p, i) => {
          const Icon = p.type === 'file' ? kindIcon(p.kind) : FileText;
          return (
            <button
              key={p.id}
              className={`btn ${i === activeIndex ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveIndex(i)}
            >
              <Icon size={15} /> {p.title}
            </button>
          );
        })}
      </div>

      <div className="viewer-grid">
        {active && (
          <div className="card viewer-pane" style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}>
            <div className="row-between">
              <strong>{active.title}</strong>
              <span className="badge badge-info">{active.type === 'text' ? 'Text' : active.kind}</span>
            </div>
            {active.type === 'text' && <pre>{active.content || 'Empty note'}</pre>}
            {active.type === 'file' && active.kind === 'image' && (
              <img src={active.url} alt={active.title} />
            )}
            {active.type === 'file' && active.kind === 'pdf' && (
              <iframe title={active.title} src={active.url} />
            )}
            {active.type === 'file' && active.kind === 'text' && (
              <iframe title={active.title} src={active.url} />
            )}
            {active.type === 'file' && !['image', 'pdf', 'text'].includes(active.kind) && (
              <div className="stack" style={{ placeItems: 'center', minHeight: 280 }}>
                <p className="muted">Inline preview is limited for this file type.</p>
                <a className="btn btn-primary" href={active.url} target="_blank" rel="noreferrer">
                  Open / Download
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
