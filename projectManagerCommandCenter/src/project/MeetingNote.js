function getNoteForMeeting(meetingId) {
  var result = MeetingNote.fetch({
    filter: Filter.eq('meeting', meetingId),
    include: 'this, meeting.this',
    order: 'descending(versionNumber)',
    limit: 1
  });
  return result.objs.length > 0 ? result.objs[0] : null;
}

function saveNote(meetingId, content, createdBy) {
  var latestResult = MeetingNote.fetch({
    filter: Filter.eq('meeting', meetingId),
    include: 'versionNumber',
    order: 'descending(versionNumber)',
    limit: 1
  });

  var nextVersion = latestResult.objs.length > 0 ? (latestResult.objs[0].versionNumber || 0) + 1 : 1;

  var note = MeetingNote.make({
    content: content,
    meeting: Meeting.make({ id: meetingId }),
    createdBy: createdBy || 'system',
    updatedAt: DateTime.now(),
    versionNumber: nextVersion
  }).create();

  AuditLog.logAction('MeetingNote', note.id, 'CREATE', createdBy, {
    meetingId: meetingId,
    versionNumber: nextVersion
  });

  return note;
}

function updateNote(noteId, content, performedBy) {
  var existingNote = MeetingNote.forId(noteId).get('this, meeting.this');
  if (!existingNote) {
    throw new Error('MeetingNote not found: ' + noteId);
  }

  var meetingId = existingNote.meeting.id;

  var latestResult = MeetingNote.fetch({
    filter: Filter.eq('meeting', meetingId),
    include: 'versionNumber',
    order: 'descending(versionNumber)',
    limit: 1
  });

  var nextVersion = latestResult.objs.length > 0 ? (latestResult.objs[0].versionNumber || 0) + 1 : 1;

  var newNote = MeetingNote.make({
    content: content,
    meeting: Meeting.make({ id: meetingId }),
    createdBy: performedBy || 'system',
    updatedAt: DateTime.now(),
    versionNumber: nextVersion
  }).create();

  AuditLog.logAction('MeetingNote', newNote.id, 'UPDATE', performedBy, {
    meetingId: meetingId,
    versionNumber: nextVersion,
    previousNoteId: noteId
  });

  return newNote;
}

function getNoteHistory(meetingId) {
  return MeetingNote.fetch({
    filter: Filter.eq('meeting', meetingId),
    include: 'this, meeting.this',
    order: 'descending(versionNumber)',
    limit: -1
  }).objs;
}
