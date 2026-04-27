function getAllProjects(limit, offset) {
  var result = Project.fetch({
    filter: Filter.ne('status', 'Deleted'),
    include: 'this',
    order: 'descending(createdAt)',
    limit: limit || 50,
    offset: offset || 0
  });
  return { objs: result.objs, count: result.count };
}

function getProjectById(projectId) {
  return Project.forId(projectId).get('this');
}

function createProject(name, customerName, sharePointUrl, jiraProjectKey, jiraUrl, calendarTag, createdBy) {
  var project = Project.make({
    name: name,
    customerName: customerName,
    sharePointUrl: sharePointUrl || '',
    jiraProjectKey: jiraProjectKey || '',
    jiraUrl: jiraUrl || '',
    calendarTag: calendarTag || '',
    createdBy: createdBy || 'system',
    createdAt: DateTime.now(),
    status: 'Active'
  }).create();

  AuditLog.logAction('Project', project.id, 'CREATE', createdBy, {
    name: name,
    customerName: customerName,
    jiraProjectKey: jiraProjectKey
  });

  return project;
}

function updateProject(projectId, updates, performedBy) {
  var project = Project.forId(projectId).get('this');
  if (!project) {
    throw new Error('Project not found: ' + projectId);
  }

  var updated = project;
  if (updates.name !== undefined) updated = updated.withField('name', updates.name);
  if (updates.customerName !== undefined) updated = updated.withField('customerName', updates.customerName);
  if (updates.sharePointUrl !== undefined) updated = updated.withField('sharePointUrl', updates.sharePointUrl);
  if (updates.jiraProjectKey !== undefined) updated = updated.withField('jiraProjectKey', updates.jiraProjectKey);
  if (updates.jiraUrl !== undefined) updated = updated.withField('jiraUrl', updates.jiraUrl);
  if (updates.calendarTag !== undefined) updated = updated.withField('calendarTag', updates.calendarTag);
  if (updates.jiraBoardId !== undefined) updated = updated.withField('jiraBoardId', updates.jiraBoardId);
  if (updates.status !== undefined) updated = updated.withField('status', updates.status);

  updated.merge();

  AuditLog.logAction('Project', projectId, 'UPDATE', performedBy, { updates: updates });

  return updated;
}

function deleteProject(projectId, performedBy) {
  var project = Project.forId(projectId).get('this');
  if (!project) {
    throw new Error('Project not found: ' + projectId);
  }

  project.withField('status', 'Deleted').merge();

  AuditLog.logAction('Project', projectId, 'DELETE', performedBy, {});

  return true;
}

function getProjectStats(projectId) {
  var meetingCount = Meeting.fetchCount({
    filter: Filter.eq('project', projectId)
  });

  var pendingActionItems = ActionItem.fetchCount({
    filter: Filter.eq('project', projectId).and().eq('status', 'Pending')
  });

  var pushedActionItems = ActionItem.fetchCount({
    filter: Filter.eq('project', projectId).and().eq('status', 'Pushed')
  });

  var lastSummaryResult = WeeklySummary.fetch({
    filter: Filter.eq('project', projectId),
    order: 'descending(weekStart)',
    limit: 1,
    include: 'weekStart, weekEnd, generatedAt'
  });

  return {
    meetingCount: meetingCount,
    pendingActionItems: pendingActionItems,
    pushedActionItems: pushedActionItems,
    lastSummary: lastSummaryResult.count > 0 ? lastSummaryResult.objs[0] : null
  };
}
