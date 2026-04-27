import React, { useState, useEffect, useCallback } from 'react';
import { ScrollText, RefreshCw, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { c3Action } from '@/c3Action';
import { AuditLogEntry } from '@/Interfaces';

const ACTION_STYLES: Record<string, string> = {
  CREATE: 'bg-success/10 text-success border-success/30',
  UPDATE: 'bg-accent/10 text-accent border-accent/30',
  DELETE: 'bg-danger/10 text-danger border-danger/30',
};

const ENTITY_TYPES = ['All', 'Project', 'Meeting', 'MeetingNote', 'ActionItem', 'WeeklySummary', 'ExecutiveMemo'];
const ACTION_TYPES = ['All', 'CREATE', 'UPDATE', 'DELETE'];

function DetailsCell({ details }: { details?: Record<string, unknown> }) {
  const [open, setOpen] = useState(false);
  if (!details || Object.keys(details).length === 0) return <span className="text-secondary text-xs">—</span>;

  return (
    <div>
      <button
        type="button"
        className="flex items-center gap-1 text-xs text-secondary hover:text-primary"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        {open ? 'Hide' : 'Show'}
      </button>
      {open && (
        <pre className="mt-1 text-xs bg-secondary rounded p-2 border border-weak max-w-xs overflow-x-auto text-primary">
          {JSON.stringify(details, null, 2)}
        </pre>
      )}
    </div>
  );
}

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [entityTypeFilter, setEntityTypeFilter] = useState('All');
  const [actionFilter, setActionFilter] = useState('All');
  const [pageSize] = useState(25);
  const [offset, setOffset] = useState(0);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await c3Action('AuditLog', 'getAllLogs', [pageSize, offset]);
      setLogs(result?.objs ?? []);
      setTotal(result?.count ?? 0);
    } catch {
      setError('Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  }, [pageSize, offset]);

  useEffect(() => {
    setOffset(0);
  }, [entityTypeFilter, actionFilter]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const filteredLogs = logs.filter((log) => {
    if (entityTypeFilter !== 'All' && log.entityType !== entityTypeFilter) return false;
    if (actionFilter !== 'All' && log.action !== actionFilter) return false;
    return true;
  });

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <ScrollText className="w-5 h-5 text-secondary" />
          <h1 className="text-xl font-semibold text-primary">Audit Log</h1>
          <span className="text-sm text-secondary">({total})</span>
        </div>
        <button
          type="button"
          onClick={loadLogs}
          disabled={loading}
          className="p-1.5 text-secondary hover:text-primary border border-weak rounded"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xs text-secondary">Entity:</span>
          <div className="flex gap-1 flex-wrap">
            {ENTITY_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setEntityTypeFilter(t)}
                className={`px-2 py-1 text-xs rounded transition-colors ${entityTypeFilter === t ? 'bg-accent text-white' : 'border border-weak text-secondary hover:text-primary'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-secondary">Action:</span>
          <div className="flex gap-1">
            {ACTION_TYPES.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setActionFilter(a)}
                className={`px-2 py-1 text-xs rounded transition-colors ${actionFilter === a ? 'bg-accent text-white' : 'border border-weak text-secondary hover:text-primary'}`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 px-4 py-2 bg-danger/10 border border-danger/30 rounded text-danger text-sm">{error}</div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-secondary" />
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="text-center py-16 text-secondary">
          <ScrollText className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p>No audit logs found.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-weak">
          <table className="w-full text-sm">
            <thead className="bg-secondary border-b border-weak">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-secondary">Entity Type</th>
                <th className="px-4 py-3 text-left font-medium text-secondary">Entity ID</th>
                <th className="px-4 py-3 text-left font-medium text-secondary">Action</th>
                <th className="px-4 py-3 text-left font-medium text-secondary">Performed By</th>
                <th className="px-4 py-3 text-left font-medium text-secondary">Performed At</th>
                <th className="px-4 py-3 text-left font-medium text-secondary">Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => (
                <tr key={log.id} className="border-b border-weak last:border-0 hover:bg-secondary/50">
                  <td className="px-4 py-3 font-medium text-primary">{log.entityType}</td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs text-secondary">{log.entityId.slice(0, 12)}…</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs border ${ACTION_STYLES[log.action] ?? 'bg-base text-secondary border-weak'}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-secondary text-xs">{log.performedBy}</td>
                  <td className="px-4 py-3 text-secondary text-xs whitespace-nowrap">
                    {new Date(log.performedAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <DetailsCell details={log.details} />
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
