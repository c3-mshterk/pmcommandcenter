import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Users, Clock, Wand2, Save, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { c3Action } from '@/c3Action';
import { Meeting, MeetingNote, ActionItem, Attendee } from '@/Interfaces';

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  });
}

function AttendeeChip({ attendee }: { attendee: Attendee }) {
  const initials = attendee.name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="flex items-center gap-2 px-2 py-1 bg-secondary rounded-full border border-weak" title={attendee.email}>
      <div className="w-6 h-6 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-medium">
        {initials}
      </div>
      <span className="text-xs text-primary">{attendee.name}</span>
    </div>
  );
}

export default function MeetingDetailPage() {
  const { meetingId } = useParams<{ meetingId: string }>();
  const navigate = useNavigate();

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [currentNote, setCurrentNote] = useState<MeetingNote | null>(null);
  const [noteContent, setNoteContent] = useState('');
  const [history, setHistory] = useState<MeetingNote[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [extractedItems, setExtractedItems] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState('');

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!meetingId) return;
    const load = async () => {
      setLoading(true);
      try {
        const [m, note] = await Promise.all([
          c3Action('Meeting', 'getMeetingById', [meetingId]),
          c3Action('MeetingNote', 'getNoteForMeeting', [meetingId]),
        ]);
        setMeeting(m);
        setCurrentNote(note);
        setNoteContent(note?.content ?? '');
      } catch {
        setError('Failed to load meeting.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [meetingId]);

  const saveNote = useCallback(async (content: string) => {
    if (!meetingId) return;
    setSaveStatus('saving');
    try {
      const saved = await c3Action('MeetingNote', 'saveNote', [meetingId, content, 'current-user']);
      setCurrentNote(saved);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch {
      setSaveStatus('idle');
    }
  }, [meetingId]);

  const handleNoteChange = (value: string) => {
    setNoteContent(value);
    setSaveStatus('saving');
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => saveNote(value), 2000);
  };

  const handleExtractActionItems = async () => {
    if (!currentNote) return;
    setExtracting(true);
    setError('');
    try {
      const items = await c3Action('AIService', 'extractActionItems', [currentNote.id]);
      setExtractedItems(Array.isArray(items) ? items : []);
    } catch (e: unknown) {
      setError(typeof e === 'string' ? e : 'Failed to extract action items.');
    } finally {
      setExtracting(false);
    }
  };

  const loadHistory = async () => {
    if (!meetingId) return;
    const hist = await c3Action('MeetingNote', 'getNoteHistory', [meetingId]);
    setHistory(Array.isArray(hist) ? hist : []);
    setShowHistory(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-6 h-6 animate-spin text-secondary" />
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="p-6 text-secondary">Meeting not found.</div>
    );
  }

  const attendees: Attendee[] = Array.isArray(meeting.attendees) ? meeting.attendees : [];

  return (
    <div className="p-6 max-w-4xl">
      <button
        type="button"
        onClick={() => navigate('/calendar')}
        className="flex items-center gap-1 text-sm text-secondary hover:text-primary mb-4"
      >
        <ChevronLeft className="w-4 h-4" /> Back to Calendar
      </button>

      <h1 className="text-xl font-semibold text-primary mb-1">{meeting.title}</h1>

      <div className="flex flex-wrap items-center gap-4 text-sm text-secondary mb-5">
        <div className="flex items-center gap-1">
          <Clock className="w-4 h-4" />
          <span>{formatDateTime(meeting.startTime)}</span>
          {meeting.endTime && <span>→ {formatDateTime(meeting.endTime)}</span>}
        </div>
        <div className="flex items-center gap-1">
          <Users className="w-4 h-4" />
          <span>{attendees.length} attendees</span>
        </div>
      </div>

      {attendees.length > 0 && (
        <div className="mb-5">
          <p className="text-xs font-medium text-secondary mb-2 uppercase tracking-wide">Attendees</p>
          <div className="flex flex-wrap gap-2">
            {attendees.map((a, i) => (
              <AttendeeChip key={i} attendee={a} />
            ))}
          </div>
        </div>
      )}

      {meeting.agenda && (
        <div className="mb-5">
          <p className="text-xs font-medium text-secondary mb-2 uppercase tracking-wide">Agenda</p>
          <div
            className="prose prose-sm max-w-none text-primary text-sm bg-secondary rounded-lg p-4 border border-weak"
            dangerouslySetInnerHTML={{ __html: meeting.agenda.replace(/\n/g, '<br>') }}
          />
        </div>
      )}

      <div className="mb-5">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-medium text-secondary uppercase tracking-wide">Meeting Notes</p>
          <div className="flex items-center gap-2">
            {saveStatus === 'saving' && (
              <span className="text-xs text-secondary flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" /> Saving...
              </span>
            )}
            {saveStatus === 'saved' && (
              <span className="text-xs text-success flex items-center gap-1">
                <Save className="w-3 h-3" /> Saved
              </span>
            )}
          </div>
        </div>
        <textarea
          className="w-full h-48 px-3 py-2 bg-base border border-weak rounded-lg text-primary text-sm resize-y focus:outline-none focus:ring-1 focus:ring-accent"
          placeholder="Start typing your meeting notes... They auto-save after 2 seconds."
          value={noteContent}
          onChange={(e) => handleNoteChange(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-5">
        <button
          type="button"
          onClick={handleExtractActionItems}
          disabled={extracting || !currentNote}
          className="flex items-center gap-1 px-3 py-1.5 text-sm bg-accent text-white rounded-md hover:bg-accent/90 disabled:opacity-50"
        >
          <Wand2 className={`w-4 h-4 ${extracting ? 'animate-pulse' : ''}`} />
          {extracting ? 'Extracting...' : 'Extract Action Items'}
        </button>

        <button
          type="button"
          onClick={() => (showHistory ? setShowHistory(false) : loadHistory())}
          className="flex items-center gap-1 px-3 py-1.5 text-sm border border-weak text-secondary hover:text-primary rounded-md"
        >
          {showHistory ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          Note History {currentNote ? `(v${currentNote.versionNumber})` : ''}
        </button>
      </div>

      {error && (
        <div className="mb-4 px-4 py-2 bg-danger/10 border border-danger/30 rounded text-danger text-sm">
          {error}
        </div>
      )}

      {extractedItems.length > 0 && (
        <div className="mb-5">
          <p className="text-xs font-medium text-secondary uppercase tracking-wide mb-2">
            Extracted Action Items ({extractedItems.length})
          </p>
          <div className="space-y-2">
            {extractedItems.map((item) => (
              <div key={item.id} className="px-3 py-2 bg-secondary border border-weak rounded-lg text-sm">
                <p className="font-medium text-primary">{item.title}</p>
                {item.description && <p className="text-secondary text-xs mt-0.5">{item.description}</p>}
                {item.suggestedAssignee && (
                  <p className="text-xs text-secondary mt-0.5">Assignee: {item.suggestedAssignee}</p>
                )}
                <span className="inline-block mt-1 px-2 py-0.5 bg-warning/10 text-warning text-xs rounded-full">Pending</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-secondary mt-2">
            Review these in the <a href="#/action-items" className="text-accent underline">Action Items</a> page to push to Jira.
          </p>
        </div>
      )}

      {showHistory && (
        <div>
          <p className="text-xs font-medium text-secondary uppercase tracking-wide mb-2">Version History</p>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {history.map((note) => (
              <div key={note.id} className="px-3 py-2 bg-secondary border border-weak rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-primary">Version {note.versionNumber}</span>
                  <span className="text-xs text-secondary">{note.updatedAt ? new Date(note.updatedAt).toLocaleString() : ''}</span>
                </div>
                <p className="text-xs text-secondary line-clamp-3">{note.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
