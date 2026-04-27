def createMemo(cls, projectId, title, weekStart, weekEnd, createdBy):
    memo = c3.ExecutiveMemo.make({
        "title": title,
        "weekStart": weekStart,
        "weekEnd": weekEnd,
        "project": c3.Project.make({"id": projectId}),
        "status": "Draft",
        "createdBy": createdBy,
        "createdAt": c3.DateTime.now(),
        "updatedAt": c3.DateTime.now()
    }).create()

    c3.AuditLog.logAction("ExecutiveMemo", memo.id, "CREATE", createdBy, {
        "title": title,
        "projectId": projectId
    })

    memo = c3.AIService.generateMemo(memo.id)

    return memo


def generateAIDraft(cls, memoId):
    return c3.AIService.generateMemo(memoId)
