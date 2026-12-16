import React, { useEffect, useState } from 'react';
import { StickyNote, Trash2, X } from 'lucide-react';
import { STICKY_NOTE_TAGS } from '../../lib/rolesMeta';

export default function StickyNoteModal({ target, existingNote, onSave, onClose }) {
  const [tag, setTag] = useState(existingNote?.tag || STICKY_NOTE_TAGS[0]);
  const [text, setText] = useState(existingNote?.text || '');

  useEffect(() => {
    setTag(existingNote?.tag || STICKY_NOTE_TAGS[0]);
    setText(existingNote?.text || '');
  }, [target?.id, existingNote]);

  if (!target) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ targetId: target.id, tag, text });
    onClose();
  };

  const handleClear = () => {
    onSave({ targetId: target.id, tag: '', text: '' });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border-2 border-amber-400 bg-amber-50 text-slate-900 shadow-2xl overflow-hidden animate-slide-down"
      >
        <div className="px-4 py-3 bg-amber-300/80 border-b border-amber-400 flex items-center justify-between">
          <div className="flex items-center gap-2 font-extrabold text-sm">
            <StickyNote className="w-4 h-4" />
            Sticky Note Pribadi: {target.name}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-amber-400/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-[11px] font-semibold text-amber-950/80">
            Catatan ini 100% rahasia dan hanya tampil di ID Card pada layarmu sendiri.
          </p>

          <div className="flex flex-wrap gap-1.5">
            {STICKY_NOTE_TAGS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTag(t)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                  tag === t
                    ? 'bg-slate-900 text-amber-300 border-slate-900 shadow'
                    : 'bg-white text-slate-800 border-amber-300 hover:bg-amber-100'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-amber-950 mb-1">
              Catatan Tambahan (Opsional)
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={80}
              placeholder="Misal: Tadi buru-buru nuduh Budi..."
              className="w-full px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {existingNote ? (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" /> Hapus Note
              </button>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-extrabold bg-slate-900 hover:bg-slate-800 text-amber-300 shadow transition-colors"
            >
              Tempel Sticky Note
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
