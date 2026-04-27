function getActionItemsForProject(projectId, status, limit, offset) {
  var filter = Filter.eq('project', projectId);
  if (status && status !== 'All') {
    filter = filter.and().eq('status', status);
  }
  var result = ActionItem.fetch({
    filter: filter,
    include: 'this, meeting.this, project.this',
    order: 'descending(meta.created)',
    limit: limit || 50,
    offset: offset || 0
  });
  return { objs: result.objs, count: result.count };
}

function getActionItemsForMeeting(meetingId) {
  return ActionItem.fetch({
    filter: Filter.eq('meeting', meetingId),
    include: 'this, meeting.this',
    order: 'descending(meta.created)',
    limit: -1
  }).objs;
}

function createActionItem(meetingId, projectId, title, description, suggestedAssignee, createdBy) {
  var actionItem = ActionItem.make({
    title: title,
    description: description || '',
    status: 'Pending',
    suggestedAssignee: suggestedAssignee || '',
    createdBy: createdBy || 'system',
    meeting: Meeting.make({ id: meetingId }),
    project: Project.make({ id: projectId })
  }).create();

  AuditLog.logAction('ActionItem', actionItem.id, 'CREATE', createdBy, {
    title: title,
    meetingId: meetingId,
    projectId: projectId
  });

  return actionItem;
}

function updateStatus(actionItemId, status, performedBy) {
  var actionItem = ActionItem.forId(actionItemId).get('this, meeting.this, project.this');
  if (!actionItem) {
    throw new Error('ActionItem not found: ' + actionItemId);
  }

  var updated = actionItem.withField('status', status).merge();

  AuditLog.logAction('ActionItem', actionItemId, 'UPDATE', performedBy, {
    status: status
  });

  return updated;
}

function bulkUpdateStatus(actionItemIds, status, performedBy) {
  var toUpdate = [];
  for (var i = 0; i < actionItemIds.length; i++) {
    var item = ActionItem.forId(actionItemIds[i]).get('this');
    if (item) {
      toUpdate.push(item.withField('status', status));
    }
  }

  if (toUpdate.length > 0) {
    ActionItem.mergeBatch(toUpdate);
  }

  for (var j = 0; j < actionItemIds.length; j++) {
    AuditLog.logAction('ActionItem', actionItemIds[j], 'UPDATE', performedBy, { status: status });
  }

  return toUpdate;
}
