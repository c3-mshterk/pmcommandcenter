function getMeetingsForProject(projectId, limit, offset) {
  var result = Meeting.fetch({
    filter: Filter.eq('project', projectId),
    include: 'this, project.this',
    order: 'ascending(startTime)',
    limit: limit || 50,
    offset: offset || 0
  });
  return { objs: result.objs, count: result.count };
}

function getMeetingById(meetingId) {
  return Meeting.forId(meetingId).get('this, project.this');
}

function createMeeting(projectId, title, startTime, endTime, attendees, agenda, outlookEventId, performedBy) {
  var meeting = Meeting.make({
    title: title,
    startTime: startTime,
    endTime: endTime,
    attendees: attendees || [],
    agenda: agenda || '',
    outlookEventId: outlookEventId || '',
    project: Project.make({ id: projectId })
  }).create();

  AuditLog.logAction('Meeting', meeting.id, 'CREATE', performedBy, {
    title: title,
    projectId: projectId,
    outlookEventId: outlookEventId
  });

  return meeting;
}

function updateMeeting(meetingId, updates, performedBy) {
  var meeting = Meeting.forId(meetingId).get('this, project.this');
  if (!meeting) {
    throw new Error('Meeting not found: ' + meetingId);
  }

  var updated = meeting;
  if (updates.title !== undefined) updated = updated.withField('title', updates.title);
  if (updates.startTime !== undefined) updated = updated.withField('startTime', updates.startTime);
  if (updates.endTime !== undefined) updated = updated.withField('endTime', updates.endTime);
  if (updates.attendees !== undefined) updated = updated.withField('attendees', updates.attendees);
  if (updates.agenda !== undefined) updated = updated.withField('agenda', updates.agenda);

  updated.merge();

  AuditLog.logAction('Meeting', meetingId, 'UPDATE', performedBy, { updates: updates });

  return updated;
}

function deleteMeeting(meetingId, performedBy) {
  var meeting = Meeting.forId(meetingId).get('this');
  if (!meeting) {
    throw new Error('Meeting not found: ' + meetingId);
  }

  meeting.remove();

  AuditLog.logAction('Meeting', meetingId, 'DELETE', performedBy, {});

  return true;
}

function getMeetingsInRange(projectId, weekStart, weekEnd) {
  return Meeting.fetch({
    filter: Filter.eq('project', projectId)
      .and().ge('startTime', weekStart)
      .and().le('startTime', weekEnd),
    include: 'this, project.this',
    order: 'ascending(startTime)',
    limit: -1
  }).objs;
}
