import React, { useState, useEffect, useCallback } from 'react';
import { CheckSquare, ExternalLink, Send, X, RefreshCw, Loader2 } from 'lucide-react';
import { useProject } from '@/contexts/ProjectContext';
import { c3Action } from '@/c3Action';
import { ActionItem } from '@/Interfaces';

type StatusFilter = 'All' | 'Pending' | 'Pushed' | 'Rejected';

const STATUS_STYLES: Record<string, string> = {
  Pending: 'bg-warning/10 text-warning border-warning/30',
  Pushed: 'bg-success/10 text-success border-success/30',
  Rejected: 'bg-base text-secondary border-weak',
};

export default function ActionItemsPage() {
  const { activeProject } = useProject();
  const [items, setItems] = useState<ActionItem[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Pending');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pushing, setPushing] = useState<Set<string>>(new Set());
  const [pageSize] = useState(20);
  const [offset, setOffset] = useState(0);

  const loadItems = useCallback(async () => {
    if (!activeProject) return;
    setLoading(true);
    setError('');
    try {
      const result = await c3Action('ActionItem', 'getActionItemsForProject', [
        activeProject.id,
        statusFilter === 'All' ? '' : statusFilter,
        pageSize,
        offset,
      ]);
      setItems(result?.objs ?? []);
      setTotal(result?.count ?? 0);
    } catch {
      setError('Failed to load action items.');
    } finally {
      setLoading(false);
    }
  }, [activeProject, statusFilter, pageSize, offset]);

  useEffect(() => {
    setOffset(0);
  }, [statusFilter]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handlePushToJira = async (itemId: string) => {
    setPushing((prev) => new Set(prev).add(itemId));
    setError('');
    try {
      await c3Action('ActionItem', 'pushToJira', [itemId]);
      await loadItems();
    } catch (e: unknown) {
      setError(typeof e === 'string' ? e : 'Failed to push to Jira. Check your Jira configuration.');
    } finally {
      setPushing((prev) => { const s = new Set(prev); s.delete(itemId); return s; });
    }
  };

  const handleReject = async (itemId: string) => {
    try {
      await c3Action('ActionItem', 'updateStatus', [itemId, 'Rejected', 'current-user']);
      await loadItems();
    } catch {
      setError('Failed to reject item.');
    }
  };

  const handleBulkPush = async () => {
    if (selected.size === 0) return;
    const ids = Array.from(selected);
    setError('');
    for (const id of ids) {
      await handlePushToJira(id);
    }
    setSelected(new Set());
  };

  const handleBulkReject = async () => {
    if (selected.size === 0) return;
    try {
      await c3Action('ActionItem', 'bulkUpdateStatus', [Array.from(selected), 'Rejected', 'current-user']);
      setSelected(new Set());
      await loadItems();
    } catch {
      setError('Failed to bulk reject items.');
    }
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });
  };

  if (!activeProject) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20 text-secondary">
        <CheckSquare className="w-12 h-12 mb-3 opacity-30" />
        <p className="font-medium">No project selected</p>
      </div>
    );
  }

  const filters: StatusFilter[] = ['Pending', 'Pushed', 'Rejected', 'All'];

  return (
    <div className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2">
          <CheckSquare className="w-5 h-5 text-secondary" />
          <h1 className="text-xl font-semibold text-primary">Action Items</h1>
          <span className="text-sm text-secondary">— {activeProject.name}</span>
          <span className="text-sm text-secondary">({total})</span>
        </div>
        <div className="flex items-center gap-2">
          {selected.size > 0 && (
            <>
              <button
                type="button"
                onClick={handleBulkPush}
                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-accent text-white rounded-md hover:bg-accent/90"
              >
                <Send className="w-4 h-4" /> Push {selected.size} to Jira
              </button>
              <button
                type="button"
                onClick={handleBulkReject}
                className="flex items-center gap-1 px-3 py-1.5 text-sm border border-weak text-secondary hover:text-primary rounded-md"
              >
                <X className="w-4 h-4" /> Reject {selected.size}
              </button>
            </>
          )}
          <button type="button" onClick={loadItems} className="p-1.5 text-secondary hover:text-primary border border-weak rounded">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="flex gap-1 mb-4">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setStatusFilter(f)}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              statusFilter === f ? 'bg-accent text-white' : 'text-secondary border border-weak hover:text-primary'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 px-4 py-2 bg-danger/10 border border-danger/30 rounded text-danger text-sm">{error}</div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-secondary" />
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-16 text-secondary">
          <CheckSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p>No {statusFilter !== 'All' ? statusFilter.toLowerCase() : ''} action items.</p>
          <p className="text-xs mt-1">Extract action items from meeting notes to see them here.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-weak">
          <table className="w-full text-sm">
            <thead className="bg-secondary border-b border-weak">
              <tr>
                <th className="px-3 py-3 text-left">
                  <input
                    type="checkbox"
                    onChange={(e) => {
                      if (e.target.checked) setSelected(new Set(items.filter(i => i.status === 'Pending').map(i => i.id)));
                      else setSelected(new Set());
                    }}
                    checked={selected.size === items.filter(i => i.status === 'Pending').length && items.filter(i => i.status === 'Pending').length > 0}
                    className="rounded"
                  />
                </th>
                <th className="px-4 py-3 text-left font-medium text-secondary">Title</th>
                <th className="px-4 py-3 text-left font-medium text-secondary">Assignee</th>
                <th className="px-4 py-3 text-left font-medium text-secondary">Status</th>
                <th className="px-4 py-3 text-left font-medium text-secondary">Meeting</th>
                <th className="px-4 py-3 text-left font-medium text-secondary">Jira Ticket</th>
                <th className="px-4 py-3 text-right font-medium text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-weak last:border-0 hover:bg-secondary/50">
                  <td className="px-3 py-3">
                    {item.status === 'Pending' && (
                      <input
                        type="checkbox"
                        checked={selected.has(item.id)}
                        onChange={() => toggleSelect(item.id)}
                        className="rounded"
                      />
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-primary">{item.title}</p>
                    {item.description && <p className="text-xs text-secondary mt-0.5 line-clamp-1">{item.description}</p>}
                  </td>
                  <td className="px-4 py-3 text-secondary text-xs">{item.suggestedAssignee || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs border ${STATUS_STYLES[item.status] ?? ''}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-secondary">
                    {item.meeting?.title ? (
                      <a href={`#/meetings/${item.meeting.id}`} className="hover:text-accent line-clamp-1">
                        {item.meeting.title}
                      </a>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    {item.jiraTicketKey ? (
                      <a
                        href={item.jiraTicketUrl ?? '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-accent hover:underline text-xs"
                      >
                        {item.jiraTicketKey}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {item.status === 'Pending' && (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handlePushToJira(item.id)}
                          disabled={pushing.has(item.id)}
                          className="flex items-center gap-1 px-2.5 py-1 text-xs bg-accent text-white rounded hover:bg-accent/90 disabled:opacity-50"
                        >
                          {pushing.has(item.id) ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                          Jira
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(item.id)}
                          className="p-1 text-secondary hover:text-danger"
                          title="Reject"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {total > pageSize && (
        <div className="flex items-center justify-between mt-4 text-sm text-secondary">
          <span>Showing {offset + 1}–{Math.min(offset + pageSize, total)} of {total}</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setOffset((o) => Math.max(0, o - pageSize))}
              disabled={offset === 0}
              className="px-3 py-1 border border-weak rounded disabled:opacity-50 hover:text-primary"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() => setOffset((o) => o + pageSize)}
              disabled={offset + pageSize >= total}
              className="px-3 py-1 border border-weak rounded disabled:opacity-50 hover:text-primary"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
