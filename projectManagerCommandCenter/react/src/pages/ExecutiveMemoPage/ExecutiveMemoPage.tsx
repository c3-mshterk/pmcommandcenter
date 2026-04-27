import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import {
  FileEdit, Plus, Wand2, Lock, Copy, Check, ChevronDown, ChevronUp, History
} from 'lucide-react';
import { useProject } from '@/contexts/ProjectContext';
import { c3Action } from '@/c3Action';
import { ExecutiveMemo } from '@/Interfaces';

function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export default function ExecutiveMemoPage() {
  const { memoId } = useParams<{ memoId?: string }>();
  const { activeProject } = useProject();

  const [memos, setMemos] = useState<ExecutiveMemo[]>([]);
  const [activeMemo, setActiveMemo] = useState<ExecutiveMemo | null>(null);
  const [content, setContent] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const weekStart = getWeekStart(new Date());
  const weekEnd = addDays(weekStart, 6);

  const loadMemos = useCallback(async () => {
    if (!activeProject) return;
    setLoading(true);
    try {
      const result = await c3Action('ExecutiveMemo', 'getMemosForProject', [activeProject.id, 20, 0]);
      const list: ExecutiveMemo[] = result?.objs ?? [];
      setMemos(list);
      if (memoId) {
        const found = list.find((m) => m.id === memoId);
        if (found) { setActiveMemo(found); setContent(found.content ?? found.aiDraft ?? ''); }
      } else if (list.length > 0 && !activeMemo) {
        setActiveMemo(list[0]);
        setContent(list[0].content ?? list[0].aiDraft ?? '');
      }
    } catch {
      setError('Failed to load memos.');
    } finally {
      setLoading(false);
    }
  }, [activeProject, memoId]);

  useEffect(() => {
    loadMemos();
  }, [loadMemos]);

  const handleCreate = async () => {
    if (!activeProject || !newTitle.trim()) return;
    setCreating(true);
    setError('');
    try {
      const memo = await c3Action('ExecutiveMemo', 'createMemo', [
        activeProject.id,
        newTitle.trim(),
        weekStart.toISOString(),
        weekEnd.toISOString(),
        'current-user',
      ]);
      setNewTitle('');
      await loadMemos();
      setActiveMemo(memo);
      setContent(memo.content ?? memo.aiDraft ?? '');
    } catch (e: unknown) {
      setError(typeof e === 'string' ? e : 'Failed to create memo.');
    } finally {
      setCreating(false);
    }
  };

  const handleGenerateDraft = async () => {
    if (!activeMemo) return;
    setGenerating(true);
    setError('');
    try {
      const updated = await c3Action('ExecutiveMemo', 'generateAIDraft', [activeMemo.id]);
      setActiveMemo(updated);
      if (!content.trim()) setContent(updated.aiDraft ?? '');
    } catch (e: unknown) {
      setError(typeof e === 'string' ? e : 'Failed to generate AI draft.');
    } finally {
      setGenerating(false);
    }
  };

  const handleContentChange = (value: string) => {
    if (activeMemo?.status === 'Finalized') return;
    setContent(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!activeMemo) return;
    debounceRef.current = setTimeout(async () => {
      setSaving(true);
      try {
        const updated = await c3Action('ExecutiveMemo', 'updateMemo', [activeMemo.id, value, 'current-user']);
        setActiveMemo(updated);
      } finally {
        setSaving(false);
      }
    }, 2000);
  };

  const handleFinalize = async () => {
    if (!activeMemo || !window.confirm('Finalize this memo? It will be locked from further edits.')) return;
    setFinalizing(true);
    try {
      const updated = await c3Action('ExecutiveMemo', 'finalizeMemo', [activeMemo.id, 'current-user']);
      setActiveMemo(updated);
      await loadMemos();
    } catch {
      setError('Failed to finalize memo.');
    } finally {
      setFinalizing(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!activeProject) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20 text-secondary">
        <FileEdit className="w-12 h-12 mb-3 opacity-30" />
        <p className="font-medium">No project selected</p>
      </div>
    );
  }

  return (
    <div className="p-6 flex gap-5 h-[calc(100vh-0px)] max-h-full overflow-hidden">
      <div className="w-64 shrink-0 flex flex-col gap-3">
        <div className="flex items-center gap-2 mb-1">
          <FileEdit className="w-4 h-4 text-secondary" />
          <span className="font-semibold text-primary text-sm">Executive Memos</span>
        </div>

        <div className="flex gap-2">
          <input
            className="flex-1 min-w-0 px-2 py-1.5 text-xs border border-weak rounded bg-secondary text-primary focus:outline-none focus:ring-1 focus:ring-accent"
            placeholder="New memo title..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          />
          <button
            type="button"
            onClick={handleCreate}
            disabled={creating || !newTitle.trim()}
            className="p-1.5 bg-accent text-white rounded hover:bg-accent/90 disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1">
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => <div key={i} className="h-12 rounded bg-secondary animate-pulse" />)}
            </div>
          ) : memos.length === 0 ? (
            <p className="text-xs text-secondary text-center py-4">No memos yet</p>
          ) : (
            memos.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => { setActiveMemo(m); setContent(m.content ?? m.aiDraft ?? ''); }}
                className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                  activeMemo?.id === m.id ? 'border-accent bg-accent/10' : 'border-weak bg-secondary hover:bg-base'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="font-medium text-primary line-clamp-2 flex-1">{m.title}</span>
                  {m.status === 'Finalized' && <Lock className="w-3 h-3 text-secondary shrink-0 mt-0.5" />}
                </div>
                <span className={`inline-block mt-1 px-1.5 py-0.5 rounded-full text-xs ${m.status === 'Finalized' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>
                  {m.status}
                </span>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        {!activeMemo ? (
          <div className="flex flex-col items-center justify-center h-full text-secondary">
            <FileEdit className="w-10 h-10 mb-2 opacity-30" />
            <p className="text-sm">Select or create a memo to start editing.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-lg font-semibold text-primary">{activeMemo.title}</h2>
                <p className="text-xs text-secondary">
                  {activeMemo.createdBy ?? 'Unknown'} · {activeMemo.createdAt ? new Date(activeMemo.createdAt).toLocaleDateString() : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {activeMemo.status === 'Draft' && (
                  <button
                    type="button"
                    onClick={handleGenerateDraft}
                    disabled={generating}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm bg-accent text-white rounded-md hover:bg-accent/90 disabled:opacity-50"
                  >
                    <Wand2 className={`w-4 h-4 ${generating ? 'animate-pulse' : ''}`} />
                    {generating ? 'Generating...' : 'AI Draft'}
                  </button>
                )}
                {activeMemo.status === 'Draft' && (
                  <button
                    type="button"
                    onClick={handleFinalize}
                    disabled={finalizing}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm bg-success text-white rounded-md hover:bg-success/90 disabled:opacity-50"
                  >
                    <Lock className="w-4 h-4" />
                    {finalizing ? 'Finalizing...' : 'Finalize'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm border border-weak text-secondary hover:text-primary rounded-md"
                >
                  {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
                {saving && <span className="text-xs text-secondary">Saving...</span>}
              </div>
            </div>

            {error && (
              <div className="mb-3 px-3 py-2 bg-danger/10 border border-danger/30 rounded text-danger text-sm">{error}</div>
            )}

            {activeMemo.aiDraft && (
              <div className="mb-4">
                <button
                  type="button"
                  className="flex items-center gap-1 text-xs text-secondary hover:text-primary mb-2"
                  onClick={() => setShowHistory((s) => !s)}
                >
                  <History className="w-3 h-3" />
                  {showHistory ? 'Hide' : 'Show'} AI Draft
                  {showHistory ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
                {showHistory && (
                  <div className="bg-secondary border border-weak rounded-lg p-4 text-sm text-primary whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {activeMemo.aiDraft}
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 min-h-0">
              <textarea
                className={`w-full h-full min-h-[400px] px-4 py-3 bg-base border border-weak rounded-lg text-primary text-sm resize-none focus:outline-none focus:ring-1 focus:ring-accent ${activeMemo.status === 'Finalized' ? 'opacity-75 cursor-not-allowed' : ''}`}
                placeholder={activeMemo.status === 'Finalized' ? 'This memo is finalized.' : "Start editing the memo or generate an AI draft above..."}
                value={content}
                onChange={(e) => handleContentChange(e.target.value)}
                readOnly={activeMemo.status === 'Finalized'}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
