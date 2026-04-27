def generateWeeklySummary(cls, summaryId):
    import anthropic as anthropic_sdk
    import json

    summary = c3.WeeklySummary.forId(summaryId).get("this, project.this")
    if not summary:
        raise ValueError("WeeklySummary not found: " + summaryId)

    raw_notes = summary.rawNotes or ""
    if not raw_notes.strip():
        return summary

    config = c3.AppConfig.inst()
    api_key = config.anthropicApiKey

    client = anthropic_sdk.Anthropic(api_key=api_key)
    prompt = """You are a professional project management assistant. Analyze the following meeting notes from the week of {week_start} to {week_end} for project "{project_name}" and produce a concise, structured weekly summary.

Format your response with these exact sections:
## Key Decisions
[bullet points]

## Open Questions
[bullet points]

## Blockers
[bullet points]

## Highlights
[bullet points]

Meeting Notes:
{raw_notes}""".format(
        week_start=str(summary.weekStart),
        week_end=str(summary.weekEnd),
        project_name=summary.project.name if summary.project else "",
        raw_notes=raw_notes
    )

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=2048,
        messages=[{"role": "user", "content": prompt}]
    )
    ai_summary = response.content[0].text

    updated = summary \
        .withField("aiSummary", ai_summary) \
        .withField("generatedAt", c3.DateTime.now()) \
        .merge()

    c3.AuditLog.logAction("WeeklySummary", summaryId, "UPDATE", "AIService", {
        "action": "generateWeeklySummary"
    })

    return updated


def extractActionItems(cls, noteId):
    import anthropic as anthropic_sdk
    import json

    note = c3.MeetingNote.forId(noteId).get("this, meeting.this, meeting.project.this")
    if not note:
        raise ValueError("MeetingNote not found: " + noteId)

    content = note.content or ""
    if not content.strip():
        return []

    config = c3.AppConfig.inst()
    api_key = config.anthropicApiKey

    client = anthropic_sdk.Anthropic(api_key=api_key)
    prompt = """You are a project management assistant. Extract all action items from the following meeting notes.

Return ONLY a valid JSON array with no additional text. Each element should have:
- "title": short action item title (required)
- "description": more detail (optional, can be empty string)
- "suggestedAssignee": name or email if mentioned, otherwise empty string

Meeting Notes:
{content}

JSON Array:""".format(content=content)

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        messages=[{"role": "user", "content": prompt}]
    )

    raw_json = response.content[0].text.strip()
    if raw_json.startswith("```"):
        raw_json = raw_json.split("```")[1]
        if raw_json.startswith("json"):
            raw_json = raw_json[4:]
    raw_json = raw_json.strip()

    try:
        items_data = json.loads(raw_json)
    except Exception:
        return []

    created_items = []
    project_id = note.meeting.project.id if note.meeting and note.meeting.project else ""

    for item_data in items_data:
        if not item_data.get("title"):
            continue
        action_item = c3.ActionItem.make({
            "title": item_data.get("title", ""),
            "description": item_data.get("description", ""),
            "suggestedAssignee": item_data.get("suggestedAssignee", ""),
            "status": "Pending",
            "createdBy": "AIService",
            "meeting": c3.Meeting.make({"id": note.meeting.id}),
            "project": c3.Project.make({"id": project_id})
        }).create()

        c3.AuditLog.logAction("ActionItem", action_item.id, "CREATE", "AIService", {
            "noteId": noteId,
            "source": "extractActionItems"
        })

        created_items.append(action_item)

    return created_items


def generateMemo(cls, memoId):
    import anthropic as anthropic_sdk

    memo = c3.ExecutiveMemo.forId(memoId).get("this, project.this")
    if not memo:
        raise ValueError("ExecutiveMemo not found: " + memoId)

    summary_content = ""
    if memo.weekStart and memo.weekEnd:
        summaries = c3.WeeklySummary.fetch({
            "filter": c3.Filter.eq("project", memo.project.id)
                .and_(c3.Filter.ge("weekStart", memo.weekStart))
                .and_(c3.Filter.le("weekEnd", memo.weekEnd)),
            "include": "this",
            "order": "descending(weekStart)",
            "limit": 1
        }).objs
        if summaries:
            summary_content = summaries[0].editedSummary or summaries[0].aiSummary or ""

    config = c3.AppConfig.inst()
    api_key = config.anthropicApiKey

    client = anthropic_sdk.Anthropic(api_key=api_key)
    prompt = """You are an executive communications specialist. Generate a professional executive status memo for project "{project_name}" (Customer: {customer_name}).

Use this weekly summary as context:
{summary_content}

Produce a memo with these exact sections:
## Executive Summary
[2-3 sentence overview]

## Sprint Status
[Current sprint progress and highlights]

## Key Decisions
[Decisions made this week]

## Risks & Blockers
[Current risks and blocking issues]

## Next Steps
[Planned actions for next week]

Keep the tone professional and concise. Use bullet points within sections.""".format(
        project_name=memo.project.name if memo.project else "",
        customer_name=memo.project.customerName if memo.project else "",
        summary_content=summary_content or "No weekly summary available yet."
    )

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=2048,
        messages=[{"role": "user", "content": prompt}]
    )
    ai_draft = response.content[0].text

    updated = memo \
        .withField("aiDraft", ai_draft) \
        .withField("updatedAt", c3.DateTime.now()) \
        .merge()

    c3.AuditLog.logAction("ExecutiveMemo", memoId, "UPDATE", "AIService", {
        "action": "generateMemo"
    })

    return updated
