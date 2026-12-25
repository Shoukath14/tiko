import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import {
  createCategory,
  deleteCategory,
  restoreCategory,
  updateCategory,
} from '../../core/actions';
import { db } from '../../core/db';
import type { CategoryRecord } from '../../core/schema';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { ModalShell } from '../../ui/ModalShell';
import { useToast } from '../../ui/Toast';

interface CategoryManagerModalProps {
  open: boolean;
  onClose: () => void;
}

export function CategoryManagerModal({ open, onClose }: CategoryManagerModalProps) {
  const { showToast } = useToast();
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const categories = useLiveQuery(
    () => db.categories.filter((c) => c.deleted_at === null).sortBy('sort'),
    [],
  );

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const nextSort = categories ? categories.length : 0;
    await createCategory({ name: trimmed, icon: 'folder', sort: nextSort });
    setNewName('');
    showToast({ message: `Created category "${trimmed}"` });
  };

  const handleRename = async (cat: CategoryRecord) => {
    const trimmed = editingName.trim();
    if (trimmed && trimmed !== cat.name) {
      await updateCategory(cat.id, { name: trimmed });
      showToast({ message: `Renamed to "${trimmed}"` });
    }
    setEditingId(null);
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    if (!categories) return;
    const targetIdx = index + delta;
    const current = categories[index];
    const swap = categories[targetIdx];
    if (!current || !swap) return;
    await Promise.all([
      updateCategory(current.id, { sort: swap.sort }),
      updateCategory(swap.id, { sort: current.sort }),
    ]);
  };

  const handleDelete = async (cat: CategoryRecord) => {
    await deleteCategory(cat.id);
    showToast({
      message: `Deleted "${cat.name}"`,
      onUndo: async () => {
        await restoreCategory(cat.id);
      },
    });
  };

  return (
    <ModalShell open={open} onClose={onClose} title="Manage Categories">
      <div className="space-y-4">
        <form onSubmit={(e) => void handleCreate(e)} className="flex gap-2">
          <div className="flex-1">
            <Input
              aria-label="New category name"
              placeholder="New category name..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={!newName.trim()}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add</span>
          </Button>
        </form>

        <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
          {(categories ?? []).map((cat, idx) => (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-bg px-3 py-2"
            >
              {editingId === cat.id ? (
                <div className="flex flex-1 gap-2">
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleRename(cat);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    className="min-h-9 flex-1 rounded-lg border border-accent bg-surface px-2 text-sm text-text focus:outline-none"
                    autoFocus
                  />
                  <Button variant="primary" onClick={() => void handleRename(cat)} className="min-h-9 px-3 text-xs">
                    Save
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(cat.id);
                    setEditingName(cat.name);
                  }}
                  className={`flex-1 text-left text-sm font-medium cursor-pointer ${
                    cat.hidden ? 'text-muted line-through' : 'text-text'
                  }`}
                >
                  {cat.name}
                </button>
              )}

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => void handleMove(idx, -1)}
                  disabled={idx === 0}
                  aria-label={`Move ${cat.name} up`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-text disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleMove(idx, 1)}
                  disabled={!categories || idx === categories.length - 1}
                  aria-label={`Move ${cat.name} down`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-text disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => void updateCategory(cat.id, { hidden: !cat.hidden })}
                  aria-label={cat.hidden ? `Show ${cat.name}` : `Hide ${cat.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-text cursor-pointer"
                >
                  {cat.hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(cat)}
                  aria-label={`Delete ${cat.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-danger/15 hover:text-danger cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ModalShell>
  );
}
