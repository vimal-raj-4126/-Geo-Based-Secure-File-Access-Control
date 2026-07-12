import { useRef, useState } from 'react';
import { UploadCloud, X } from 'lucide-react';

export default function FileDropzone({ files, setFiles, accept, multiple = true }) {
  const inputRef = useRef(null);
  const [active, setActive] = useState(false);

  const addFiles = (list) => {
    const next = Array.from(list || []);
    setFiles((prev) => (multiple ? [...prev, ...next] : next.slice(0, 1)));
  };

  const removeAt = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="stack">
      <div
        className={`dropzone ${active ? 'active' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setActive(true);
        }}
        onDragLeave={() => setActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setActive(false);
          addFiles(e.dataTransfer.files);
        }}
      >
        <UploadCloud size={28} color="#0b7a75" style={{ margin: '0 auto 0.6rem' }} />
        <strong>Drag & drop files here</strong>
        <p className="muted text-sm mt-1">PDF, Word, Excel, images, and text files</p>
        <input
          ref={inputRef}
          type="file"
          hidden
          multiple={multiple}
          accept={accept || '.pdf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.gif,.webp,.txt'}
          onChange={(e) => addFiles(e.target.files)}
        />
      </div>

      {files.length > 0 && (
        <div className="stack gap-1">
          {files.map((f, i) => (
            <div className="file-chip" key={`${f.name}-${i}`}>
              <div>
                <strong className="text-sm">{f.name}</strong>
                <div className="muted text-sm">{(f.size / 1024).toFixed(1)} KB</div>
                {f.type?.startsWith('image/') && (
                  <img
                    src={URL.createObjectURL(f)}
                    alt={f.name}
                    style={{ marginTop: 8, maxHeight: 72, borderRadius: 8 }}
                  />
                )}
              </div>
              <button className="btn btn-ghost" onClick={() => removeAt(i)} type="button">
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
