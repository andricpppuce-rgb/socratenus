import React, { useState } from 'react';
import {
  Check,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { TileTint, TileType, WorkspaceTile } from '../types/study';
import { getDaysRemaining, getExamProgress } from '../utils/studyHelpers';

const TINT_CLASSES: Record<TileTint, string> = {
  white: 'bg-[var(--bg-surface)] border-[var(--border-hairline)]',
  lavender:
    'bg-[#F5F3FE] dark:bg-[#232038] border-[#E3DDFB] dark:border-[#363156]',
  blue: 'bg-[#F1F6FB] dark:bg-[#1D2835] border-[#DCE7F3] dark:border-[#2E3F54]',
  warm: 'bg-[#F8F5EE] dark:bg-[#26231D] border-[#EAE3D5] dark:border-[#3A352B]',
};

export function WorkspaceView() {
  const {
    tiles,
    exams,
    addTile,
    updateTileContent,
    updateTileTitle,
    toggleTileItem,
    addTileItem,
    moveTile,
    deleteTile,
    openExamWorkspace,
  } = useStudy();

  const [draggedTileId, setDraggedTileId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<0 | 1 | 2 | null>(null);
  const [creatingTile, setCreatingTile] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<TileType>('note');
  const [newTint, setNewTint] = useState<TileTint>('white');
  const [newColumn, setNewColumn] = useState<0 | 1 | 2>(0);
  const [newContent, setNewContent] = useState('');
  const [tileItemInputs, setTileItemInputs] = useState<Record<string, string>>({});

  const columns: (0 | 1 | 2)[] = [0, 1, 2];

  const handleCreateTile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addTile({
      title: newTitle.trim(),
      type: newType,
      tint: newTint,
      column: newColumn,
      content: newContent.trim() || 'Write your study notes here...',
      items:
        newType === 'checklist'
          ? newContent
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined,
    });
    setNewTitle('');
    setNewContent('');
    setCreatingTile(false);
  };

  const renderTile = (tile: WorkspaceTile) => {
    const linkedExam = tile.examId
      ? exams.find((e) => e.id === tile.examId)
      : undefined;

    return (
      <div
        key={tile.id}
        draggable
        onDragStart={(e) => {
          setDraggedTileId(tile.id);
          e.dataTransfer.effectAllowed = 'move';
        }}
        onDragEnd={() => {
          setDraggedTileId(null);
          setDragOverCol(null);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (draggedTileId && draggedTileId !== tile.id) {
            moveTile(draggedTileId, tile.column, tile.order);
          }
          setDraggedTileId(null);
          setDragOverCol(null);
        }}
        className={`rounded-2xl border p-4 transition-all duration-150 ${TINT_CLASSES[tile.tint]} ${
          draggedTileId === tile.id ? 'opacity-50 scale-[0.98]' : 'shadow-[0_1px_2px_rgba(24,24,27,0.03)]'
        }`}
      >
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <span
              className="cursor-grab active:cursor-grabbing text-[var(--ink-muted)] hover:text-[var(--ink-primary)] shrink-0"
              title="Drag to reorder or move across columns"
            >
              <GripVertical className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={tile.title}
              onChange={(e) => updateTileTitle(tile.id, e.target.value)}
              aria-label="Tile title"
              className="w-full bg-transparent font-display font-semibold text-[15px] text-[var(--ink-primary)] focus:outline-none truncate"
            />
          </div>
          <button
            onClick={() => deleteTile(tile.id)}
            aria-label="Delete tile"
            className="p-1 rounded-md text-[var(--ink-muted)] hover:text-rose-600 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {tile.type === 'note' && (
          <textarea
            value={tile.content}
            onChange={(e) => updateTileContent(tile.id, e.target.value)}
            rows={5}
            className="w-full bg-transparent text-[13.5px] leading-relaxed text-[var(--ink-secondary)] focus:outline-none resize-y"
          />
        )}

        {tile.type === 'checklist' && (
          <div className="space-y-2">
            {tile.content && (
              <p className="text-[12px] text-[var(--ink-muted)]">{tile.content}</p>
            )}
            <div className="space-y-1.5">
              {(tile.items ?? []).map((item) => (
                <button
                  key={item.id}
                  onClick={() => toggleTileItem(tile.id, item.id)}
                  className="w-full flex items-start gap-2.5 text-left py-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 px-1 transition-colors"
                >
                  <span
                    className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      item.done
                        ? 'bg-[var(--accent-lavender)] border-[var(--accent-lavender)] text-white'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    {item.done && <Check className="w-3 h-3 stroke-[2.5]" />}
                  </span>
                  <span
                    className={`text-[13px] leading-snug ${
                      item.done
                        ? 'line-through text-[var(--ink-muted)]'
                        : 'text-[var(--ink-primary)]'
                    }`}
                  >
                    {item.text}
                  </span>
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addTileItem(tile.id, tileItemInputs[tile.id] ?? '');
                setTileItemInputs((prev) => ({ ...prev, [tile.id]: '' }));
              }}
              className="flex gap-1.5 pt-1"
            >
              <input
                type="text"
                value={tileItemInputs[tile.id] ?? ''}
                onChange={(e) =>
                  setTileItemInputs((prev) => ({ ...prev, [tile.id]: e.target.value }))
                }
                placeholder="Add item..."
                className="flex-1 h-8 px-2.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12.5px] text-[var(--ink-primary)] focus:outline-none"
              />
              <button
                type="submit"
                className="px-2.5 h-8 rounded-md text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-black/5"
              >
                Add
              </button>
            </form>
          </div>
        )}

        {tile.type === 'countdown' && linkedExam && (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                {linkedExam.name}
              </span>
              <span className="font-mono-tabular text-[16px] font-semibold text-[var(--accent-lavender)]">
                {getDaysRemaining(linkedExam.date)}d
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent-lavender)]"
                style={{ width: `${getExamProgress(linkedExam).percent}%` }}
              />
            </div>
            <button
              onClick={() => openExamWorkspace(linkedExam.id)}
              className="text-[12.5px] font-medium text-[var(--accent-lavender)] hover:underline"
            >
              Open exam workspace →
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-[1220px] mx-auto px-6 py-6 space-y-6">
      {/* Cover Banner */}
      <div className="relative h-40 rounded-2xl overflow-hidden border border-[var(--border-hairline)]">
        <img
          src="/src/assets/images/workspace_cover_study_1796136986241.jpg"
          alt="Academic study desk"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent flex items-end justify-between p-6">
          <div>
            <p className="text-[12px] text-white/80 font-mono-tabular">
              Visual Study Board · Drag cards across columns
            </p>
            <h1 className="font-display text-[24px] font-semibold text-white tracking-tight">
              My Workspace
            </h1>
          </div>
          <button
            onClick={() => setCreatingTile((v) => !v)}
            className="h-9 px-3.5 rounded-lg bg-white text-zinc-900 text-[13px] font-medium hover:bg-zinc-100 transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add tile
          </button>
        </div>
      </div>

      {/* Inline Tile Creator */}
      {creatingTile && (
        <form
          onSubmit={handleCreateTile}
          className="card-surface rounded-2xl p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              required
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Tile title..."
              className="sm:col-span-2 h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none"
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as TileType)}
              className="h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px] text-[var(--ink-primary)]"
            >
              <option value="note">Note Card</option>
              <option value="checklist">Checklist Card</option>
            </select>
            <select
              value={newTint}
              onChange={(e) => setNewTint(e.target.value as TileTint)}
              className="h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px] text-[var(--ink-primary)]"
            >
              <option value="white">White Surface</option>
              <option value="lavender">Soft Lavender</option>
              <option value="blue">Muted Blue</option>
              <option value="warm">Warm Paper</option>
            </select>
          </div>
          <textarea
            rows={2}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder={
              newType === 'checklist'
                ? 'Enter one checklist item per line...'
                : 'Write note content...'
            }
            className="w-full p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px] text-[var(--ink-primary)] focus:outline-none"
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[12.5px] text-[var(--ink-secondary)]">
              <span>Column:</span>
              {([0, 1, 2] as const).map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setNewColumn(col)}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium ${
                    newColumn === col
                      ? 'bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)]'
                      : 'hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  Col {col + 1}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCreatingTile(false)}
                className="px-3.5 py-1.5 rounded-lg text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium"
              >
                Create tile
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 3-Column xTiles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
        {columns.map((colIdx) => {
          const colTiles = tiles
            .filter((t) => t.column === colIdx)
            .sort((a, b) => a.order - b.order);

          return (
            <div
              key={colIdx}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverCol(colIdx);
              }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => {
                e.preventDefault();
                if (draggedTileId) {
                  moveTile(draggedTileId, colIdx);
                }
                setDraggedTileId(null);
                setDragOverCol(null);
              }}
              className={`min-h-[340px] space-y-4 rounded-2xl p-2 transition-colors ${
                dragOverCol === colIdx
                  ? 'bg-[var(--accent-lavender-soft)]/50'
                  : ''
              }`}
            >
              {colTiles.map(renderTile)}
              {colTiles.length === 0 && (
                <div className="border border-dashed border-[var(--border-hairline)] rounded-2xl py-12 text-center text-[13px] text-[var(--ink-muted)]">
                  Drop a tile here
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
