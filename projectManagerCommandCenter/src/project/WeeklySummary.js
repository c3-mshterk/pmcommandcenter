function getSummariesForProject(projectId, limit, offset) {
  var result = WeeklySummary.fetch({
    filter: Filter.eq('project', projectId),
    include: 'this, project.this',
    order: 'descending(weekStart)',
    limit: limit || 20,
    offset: offset || 0
  });
  return { objs: result.objs, count: result.count };
}

function getSummaryById(summaryId) {
  return WeeklySummary.forId(summaryId).get('this, project.this');
}

function updateEditedSummary(summaryId, editedSummary, editedBy) {
  var summary = WeeklySummary.forId(summaryId).get('this, project.this');
  if (!summary) {
    throw new Error('WeeklySummary not found: ' + summaryId);
  }

  var updated = summary
    .withField('editedSummary', editedSummary)
    .withField('editedBy', editedBy)
    .merge();

  AuditLog.logAction('WeeklySummary', summaryId, 'UPDATE', editedBy, {
    field: 'editedSummary'
  });

  return updated;
}
