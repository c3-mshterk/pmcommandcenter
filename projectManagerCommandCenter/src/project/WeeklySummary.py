def createSummary(cls, projectId, weekStart, weekEnd, performedBy):
    meetings = c3.Meeting.fetch({
        "filter": c3.Filter.eq("project", projectId)
            .and_(c3.Filter.ge("startTime", weekStart))
            .and_(c3.Filter.le("startTime", weekEnd)),
        "include": "this",
        "limit": -1
    }).objs

    raw_parts = []
    for meeting in meetings:
        latest_notes = c3.MeetingNote.fetch({
            "filter": c3.Filter.eq("meeting", meeting.id),
            "include": "this",
            "order": "descending(versionNumber)",
            "limit": 1
        }).objs
        if latest_notes and latest_notes[0].content:
            raw_parts.append("## {}\n{}".format(meeting.title, latest_notes[0].content))

    raw_notes = "\n\n".join(raw_parts) if raw_parts else ""

    summary = c3.WeeklySummary.make({
        "weekStart": weekStart,
        "weekEnd": weekEnd,
        "project": c3.Project.make({"id": projectId}),
        "rawNotes": raw_notes
    }).create()

    c3.AuditLog.logAction("WeeklySummary", summary.id, "CREATE", performedBy, {
        "projectId": projectId,
        "meetingCount": len(meetings)
    })

    if raw_notes:
        summary = c3.AIService.generateWeeklySummary(summary.id)

    return summary


def triggerAIGeneration(cls, summaryId):
    return c3.AIService.generateWeeklySummary(summaryId)
