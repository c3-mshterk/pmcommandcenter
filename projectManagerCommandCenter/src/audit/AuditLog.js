function logAction(entityType, entityId, action, performedBy, details) {
  return AuditLog.make({
    entityType: entityType,
    entityId: entityId,
    action: action,
    performedBy: performedBy || 'system',
    performedAt: DateTime.now(),
    details: details || {}
  }).create();
}

function getLogsForEntity(entityType, entityId, limit, offset) {
  var result = AuditLog.fetch({
    filter: Filter.eq('entityType', entityType).and().eq('entityId', entityId),
    include: 'this',
    order: 'descending(performedAt)',
    limit: limit || 50,
    offset: offset || 0
  });
  return { objs: result.objs, count: result.count };
}

function getAllLogs(limit, offset) {
  var result = AuditLog.fetch({
    include: 'this',
    order: 'descending(performedAt)',
    limit: limit || 50,
    offset: offset || 0
  });
  return { objs: result.objs, count: result.count };
}

function getLogsByUser(userId, limit, offset) {
  var result = AuditLog.fetch({
    filter: Filter.eq('performedBy', userId),
    include: 'this',
    order: 'descending(performedAt)',
    limit: limit || 50,
    offset: offset || 0
  });
  return { objs: result.objs, count: result.count };
}
