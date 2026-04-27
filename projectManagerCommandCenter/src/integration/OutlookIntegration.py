def syncCalendarEvents(cls, projectId, events):
    project = c3.Project.forId(projectId).get("this")
    if not project:
        raise ValueError("Project not found: " + projectId)

    calendar_tag = project.calendarTag or ""
    meetings = []

    for evt in (events or []):
        subject = evt.get("subject", "")
        if calendar_tag and calendar_tag.lower() not in subject.lower():
            continue

        outlook_id = evt.get("id", "")
        start_obj = evt.get("start") or {}
        end_obj = evt.get("end") or {}
        start_str = start_obj.get("dateTime", "") if isinstance(start_obj, dict) else str(start_obj)
        end_str = end_obj.get("dateTime", "") if isinstance(end_obj, dict) else str(end_obj)

        attendees_raw = evt.get("attendees") or []
        attendees = []
        for a in attendees_raw:
            if isinstance(a, dict):
                ea = a.get("emailAddress") or {}
                attendees.append({
                    "name": ea.get("name", "") if isinstance(ea, dict) else "",
                    "email": ea.get("address", "") if isinstance(ea, dict) else "",
                    "role": a.get("type", "required")
                })

        body_obj = evt.get("body") or {}
        agenda = body_obj.get("content", "") if isinstance(body_obj, dict) else str(body_obj)

        existing = c3.Meeting.fetch({
            "filter": c3.Filter.eq("outlookEventId", outlook_id),
            "limit": 1
        }).objs if outlook_id else []

        if existing:
            meeting = existing[0] \
                .withField("title", subject) \
                .withField("startTime", c3.DateTime.fromString(start_str)) \
                .withField("endTime", c3.DateTime.fromString(end_str)) \
                .withField("attendees", attendees) \
                .withField("agenda", agenda) \
                .merge()
        else:
            meeting = c3.Meeting.make({
                "title": subject,
                "startTime": c3.DateTime.fromString(start_str),
                "endTime": c3.DateTime.fromString(end_str),
                "attendees": attendees,
                "agenda": agenda,
                "outlookEventId": outlook_id,
                "project": c3.Project.make({"id": projectId})
            }).create()
            c3.AuditLog.logAction("Meeting", meeting.id, "CREATE", "OutlookMcpSync", {
                "outlookEventId": outlook_id,
                "projectId": projectId
            })

        meetings.append(meeting)

    return meetings


def fetchCalendarEvents(cls, projectId, weekStart, weekEnd):
    import requests

    config = c3.AppConfig.inst()
    access_token = config.msGraphAccessToken
    refresh_token = config.msGraphRefreshToken

    project = c3.Project.forId(projectId).get("this")
    if not project:
        raise ValueError("Project not found: " + projectId)

    calendar_tag = project.calendarTag or ""

    def _do_request(token):
        url = "https://graph.microsoft.com/v1.0/me/calendarView"
        headers = {"Authorization": "Bearer " + token, "Content-Type": "application/json"}
        params = {
            "startDateTime": weekStart.toISOString(),
            "endDateTime": weekEnd.toISOString(),
            "$select": "id,subject,body,start,end,attendees",
            "$top": "100"
        }
        return requests.get(url, headers=headers, params=params)

    resp = _do_request(access_token)

    if resp.status_code == 401 and refresh_token:
        token_url = "https://login.microsoftonline.com/common/oauth2/v2.0/token"
        payload = {
            "grant_type": "refresh_token",
            "refresh_token": refresh_token,
            "scope": "https://graph.microsoft.com/Calendars.Read offline_access"
        }
        token_resp = requests.post(token_url, data=payload)
        if token_resp.status_code == 200:
            new_token = token_resp.json().get("access_token", "")
            access_token = new_token
            resp = _do_request(access_token)

    resp.raise_for_status()
    events = resp.json().get("value", [])

    meetings = []
    for evt in events:
        subject = evt.get("subject", "")
        if calendar_tag and calendar_tag.lower() not in subject.lower():
            continue

        outlook_id = evt.get("id", "")
        start_str = evt.get("start", {}).get("dateTime", "")
        end_str = evt.get("end", {}).get("dateTime", "")
        attendees_raw = evt.get("attendees", [])
        attendees = [
            {
                "name": a.get("emailAddress", {}).get("name", ""),
                "email": a.get("emailAddress", {}).get("address", ""),
                "role": a.get("type", "required")
            }
            for a in attendees_raw
        ]
        agenda = evt.get("body", {}).get("content", "")

        existing = c3.Meeting.fetch({
            "filter": c3.Filter.eq("outlookEventId", outlook_id),
            "limit": 1
        }).objs

        if existing:
            meeting = existing[0] \
                .withField("title", subject) \
                .withField("startTime", c3.DateTime.fromString(start_str)) \
                .withField("endTime", c3.DateTime.fromString(end_str)) \
                .withField("attendees", attendees) \
                .withField("agenda", agenda) \
                .merge()
        else:
            meeting = c3.Meeting.make({
                "title": subject,
                "startTime": c3.DateTime.fromString(start_str),
                "endTime": c3.DateTime.fromString(end_str),
                "attendees": attendees,
                "agenda": agenda,
                "outlookEventId": outlook_id,
                "project": c3.Project.make({"id": projectId})
            }).create()
            c3.AuditLog.logAction("Meeting", meeting.id, "CREATE", "OutlookSync", {
                "outlookEventId": outlook_id,
                "projectId": projectId
            })

        meetings.append(meeting)

    return meetings
