function getMemosForProject(projectId, limit, offset) {
  var result = ExecutiveMemo.fetch({
    filter: Filter.eq('project', projectId),
    include: 'this, project.this',
    order: 'descending(createdAt)',
    limit: limit || 20,
    offset: offset || 0
  });
  return { objs: result.objs, count: result.count };
}

function getMemoById(memoId) {
  return ExecutiveMemo.forId(memoId).get('this, project.this');
}

function updateMemo(memoId, content, performedBy) {
  var memo = ExecutiveMemo.forId(memoId).get('this, project.this');
  if (!memo) {
    throw new Error('ExecutiveMemo not found: ' + memoId);
  }

  if (memo.status === 'Finalized') {
    throw new Error('Cannot edit a finalized memo.');
  }

  var updated = memo
    .withField('content', content)
    .withField('updatedAt', DateTime.now())
    .merge();

  AuditLog.logAction('ExecutiveMemo', memoId, 'UPDATE', performedBy, { field: 'content' });

  return updated;
}

function finalizeMemo(memoId, performedBy) {
  var memo = ExecutiveMemo.forId(memoId).get('this, project.this');
  if (!memo) {
    throw new Error('ExecutiveMemo not found: ' + memoId);
  }

  var updated = memo
    .withField('status', 'Finalized')
    .withField('updatedAt', DateTime.now())
    .merge();

  AuditLog.logAction('ExecutiveMemo', memoId, 'UPDATE', performedBy, { finalized: true });

  return updated;
}
