import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { FileText, ChevronLeft, ChevronRight, Wand2, Edit3, Copy, Check, RefreshCw, Loader2 } from 'lucide-react';
import { useProject } from '@/contexts/ProjectContext';
import { c3Action } from '@/c3Action';
import { WeeklySummary } from '@/Interfaces';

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

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function WeeklySummaryPage() {
  const { summaryId } = useParams<{ summaryId?: string }>();
  const { activeProject } = useProject();
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [summary, setSummary] = useState<WeeklySummary | null>(null);
  const [editedContent, setEditedContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const weekEnd = addDays(weekStart, 6);

  const loadSummary = useCallback(async () => {
    if (!activeProject) return;
    setLoading(true);
    setError('');
    try {
      if (summaryId) {
        const s = await c3Action('WeeklySummary', 'getSummaryById', [summaryId]);
        setSummary(s);
        setEditedContent(s?.editedSummary ?? s?.aiSummary ?? '');
      } else {
        const result = await c3Action('WeeklySummary', 'getSummariesForProject', [
          activeProject.id, 1, 0
        ]);
        const summaries = result?.objs ?? [];
        const found = summaries.find((s: WeeklySummary) => {
          const ws = new Date(s.weekStart).toISOString().split('T')[0];
          return ws === weekStart.toISOString().split('T')[0];
        });
        setSummary(found ?? null);
        setEditedContent(found?.editedSummary ?? found?.aiSummary ?? '');
      }
    } catch {
      setError('Failed to load summary.');
    } finally {
      setLoading(false);
    }
  }, [activeProject, summaryId, weekStart]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleGenerate = async () => {
    if (!activeProject) return;
    setGenerating(true);
    setError('');
    try {
      const s = await c3Action('WeeklySummary', 'createSummary', [
        activeProject.id,
        weekStart.toISOString(),
        weekEnd.toISOString(),
        'current-user',
      ]);
      setSummary(s);
      setEditedContent(s?.editedSummary ?? s?.aiSummary ?? '');
    } catch (e: unknown) {
      setError(typeof e === 'string' ? e : 'Failed to generate summary.');
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerate = async () => {
    if (!summary) return;
    setGenerating(true);
    try {
      const s = await c3Action('WeeklySummary', 'triggerAIGeneration', [summary.id]);
      setSummary(s);
      setEditedContent(s?.editedSummary ?? s?.aiSummary ?? '');
    } catch {
      setError('Failed to regenerate.');
    } finally {
      setGenerating(false);
    }
  };

  const handleEditChange = (value: string) => {
    setEditedContent(value);
    if (!summary) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setSaving(true);
      try {
        await c3Action('WeeklySummary', 'updateEditedSummary', [summary.id, value, 'current-user']);
      } finally {
        setSaving(false);
      }
    }, 2000);
  };

  const handleCopy = async () => {
    const text = editedContent || summary?.aiSummary || '';
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!activeProject) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20 text-secondary">
        <FileText className="w-12 h-12 mb-3 opacity-30" />
        <p className="font-medium">No project selected</p>
      </div>
    );
  }

  const displayContent = editedContent || summary?.aiSummary || '';

  return (
    <div className="p-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-secondary" />
          <h1 className="text-xl font-semibold text-primary">Weekly Summary</h1>
          <span className="text-sm text-secondary">— {activeProject.name}</span>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setWeekStart((w) => addDays(w, -7))} className="p-1.5 text-secondary hover:text-primary border border-weak rounded">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium text-primary whitespace-nowrap">
            {formatDate(weekStart)} – {formatDate(weekEnd)}
          </span>
          <button type="button" onClick={() => setWeekStart((w) => addDays(w, 7))} className="p-1.5 text-secondary hover:text-primary border border-weak rounded">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 px-4 py-2 bg-danger/10 border border-danger/30 rounded text-danger text-sm">{error}</div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-secondary" />
        </div>
      ) : !summary ? (
        <div className="text-center py-16 bg-secondary rounded-xl border border-weak">
          <FileText className="w-10 h-10 mx-auto mb-3 opacity-30 text-secondary" />
          <p className="text-primary font-medium mb-1">No summary yet for this week</p>
          <p className="text-sm text-secondary mb-4">Click Generate to aggregate meeting notes and create an AI summary.</p>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-md hover:bg-accent/90 disabled:opacity-50 mx-auto"
          >
            <Wand2 className={`w-4 h-4 ${generating ? 'animate-pulse' : ''}`} />
            {generating ? 'Generating...' : 'Generate Summary'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="flex items-center gap-1 px-3 py-1.5 text-sm bg-accent text-white rounded-md hover:bg-accent/90 disabled:opacity-50"
            >
              <Wand2 className={`w-4 h-4 ${generating ? 'animate-pulse' : ''}`} />
              {generating ? 'Generating...' : 'Regenerate'}
            </button>
            {summary.aiSummary && (
              <button
                type="button"
                onClick={handleRegenerate}
                disabled={generating}
                className="flex items-center gap-1 px-3 py-1.5 text-sm border border-weak text-secondary hover:text-primary rounded-md disabled:opacity-50"
              >
                <RefreshCw className="w-4 h-4" /> Refresh AI
              </button>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1 px-3 py-1.5 text-sm border border-weak text-secondary hover:text-primary rounded-md ml-auto"
            >
              {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
            {saving && <span className="text-xs text-secondary">Saving...</span>}
          </div>

          {summary.aiSummary && (
            <div>
              <p className="text-xs font-medium text-secondary uppercase tracking-wide mb-2 flex items-center gap-1">
                <Wand2 className="w-3 h-3" /> AI Draft
                {summary.generatedAt && (
                  <span className="ml-2 text-secondary font-normal normal-case">
                    Generated {new Date(summary.generatedAt).toLocaleString()}
                  </span>
                )}
              </p>
              <div className="bg-secondary border border-weak rounded-lg p-4 text-sm text-primary whitespace-pre-wrap">
                {summary.aiSummary}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-medium text-secondary uppercase tracking-wide mb-2 flex items-center gap-1">
              <Edit3 className="w-3 h-3" /> Your Edited Version
            </p>
            <textarea
              className="w-full h-64 px-3 py-2 bg-base border border-weak rounded-lg text-primary text-sm resize-y focus:outline-none focus:ring-1 focus:ring-accent"
              placeholder="Edit the AI summary here... Changes auto-save after 2 seconds."
              value={displayContent}
              onChange={(e) => handleEditChange(e.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
