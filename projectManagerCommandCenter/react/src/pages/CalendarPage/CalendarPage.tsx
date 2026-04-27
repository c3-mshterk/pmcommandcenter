import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, RefreshCw, ChevronLeft, ChevronRight, Clock, Users } from 'lucide-react';
import { useProject } from '@/contexts/ProjectContext';
import { c3Action } from '@/c3Action';
import { Meeting } from '@/Interfaces';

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
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export default function CalendarPage() {
  const { activeProject } = useProject();
  const navigate = useNavigate();
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  const weekEnd = addDays(weekStart, 6);
  const weekLabel = `${formatDate(weekStart)} – ${formatDate(weekEnd)}`;

  const fetchMeetings = useCallback(async () => {
    if (!activeProject) return;
    setLoading(true);
    setError('');
    try {
      const result = await c3Action('Meeting', 'getMeetingsInRange', [
        activeProject.id,
        weekStart.toISOString(),
        weekEnd.toISOString(),
      ]);
      setMeetings(Array.isArray(result) ? result : result?.objs ?? []);
    } catch (e: unknown) {
      setError(typeof e === 'string' ? e : 'Failed to load meetings.');
    } finally {
      setLoading(false);
    }
  }, [activeProject, weekStart]);

  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  const handleSyncOutlook = async () => {
    if (!activeProject) return;
    setSyncing(true);
    setError('');
    try {
      await c3Action('OutlookIntegration', 'fetchCalendarEvents', [
        activeProject.id,
        weekStart.toISOString(),
        weekEnd.toISOString(),
      ]);
      await fetchMeetings();
    } catch {
      setError(
        'Outlook sync via Graph API failed. You can also ask Claude to sync your calendar using the Microsoft 365 MCP — it will fetch events and call syncCalendarEvents automatically.',
      );
    } finally {
      setSyncing(false);
    }
  };

  const getMeetingsForDay = (dayIndex: number): Meeting[] => {
    const day = addDays(weekStart, dayIndex);
    const dayStr = day.toISOString().split('T')[0];
    return meetings.filter((m) => m.startTime.startsWith(dayStr));
  };

  if (!activeProject) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20 text-secondary">
        <Calendar className="w-12 h-12 mb-3 opacity-30" />
        <p className="font-medium">No project selected</p>
        <p className="text-sm mt-1">Select a project from the Dashboard or Projects page.</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-secondary" />
          <h1 className="text-xl font-semibold text-primary">Calendar</h1>
          <span className="text-sm text-secondary">— {activeProject.name}</span>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setWeekStart((w) => addDays(w, -7))} className="p-1.5 text-secondary hover:text-primary border border-weak rounded">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium text-primary min-w-[160px] text-center">{weekLabel}</span>
          <button type="button" onClick={() => setWeekStart((w) => addDays(w, 7))} className="p-1.5 text-secondary hover:text-primary border border-weak rounded">
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setWeekStart(getWeekStart(new Date()))}
            className="px-2.5 py-1.5 text-xs text-secondary border border-weak rounded hover:text-primary"
          >
            Today
          </button>
          <button
            type="button"
            onClick={handleSyncOutlook}
            disabled={syncing}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-accent text-white rounded-md hover:bg-accent/90 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync Outlook'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 px-4 py-2 bg-danger/10 border border-danger/30 rounded text-danger text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-5 gap-3">
        {DAYS.map((dayName, idx) => {
          const day = addDays(weekStart, idx);
          const isToday = day.toDateString() === new Date().toDateString();
          const dayMeetings = getMeetingsForDay(idx);

          return (
            <div key={dayName} className="flex flex-col">
              <div className={`text-center py-2 rounded-t-lg border-b border-weak ${isToday ? 'bg-accent/10' : 'bg-secondary'}`}>
                <p className={`text-xs font-medium ${isToday ? 'text-accent' : 'text-secondary'}`}>{dayName}</p>
                <p className={`text-base font-semibold ${isToday ? 'text-accent' : 'text-primary'}`}>
                  {day.getDate()}
                </p>
              </div>

              <div className="flex-1 min-h-[320px] bg-secondary rounded-b-lg p-2 space-y-2">
                {loading ? (
                  <div className="space-y-2">
                    <div className="h-16 rounded bg-base animate-pulse" />
                    <div className="h-12 rounded bg-base animate-pulse" />
                  </div>
                ) : dayMeetings.length === 0 ? (
                  <div className="flex items-center justify-center h-20 text-xs text-secondary/50">No meetings</div>
                ) : (
                  dayMeetings.map((meeting) => (
                    <button
                      key={meeting.id}
                      type="button"
                      onClick={() => navigate(`/meetings/${meeting.id}`)}
                      className="w-full text-left p-2 rounded-md bg-accent/10 border border-accent/20 hover:bg-accent/20 transition-colors"
                    >
                      <p className="text-xs font-medium text-primary leading-tight line-clamp-2">{meeting.title}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <Clock className="w-3 h-3 text-secondary" />
                        <span className="text-xs text-secondary">{formatTime(meeting.startTime)}</span>
                      </div>
                      {meeting.attendees && meeting.attendees.length > 0 && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <Users className="w-3 h-3 text-secondary" />
                          <span className="text-xs text-secondary">{meeting.attendees.length} attendees</span>
                        </div>
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
