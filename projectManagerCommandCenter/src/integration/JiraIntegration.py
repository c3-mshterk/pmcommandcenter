def fetchSprintTickets(cls, projectId):
    import requests
    from requests.auth import HTTPBasicAuth

    config = c3.AppConfig.inst()
    jira_domain = config.jiraDomain
    jira_email = config.jiraEmail
    jira_api_token = config.jiraApiToken
    auth = HTTPBasicAuth(jira_email, jira_api_token)
    base_url = "https://{}".format(jira_domain)

    project = c3.Project.forId(projectId).get("this")
    if not project:
        raise ValueError("Project not found: " + projectId)

    jira_project_key = project.jiraProjectKey
    board_id = project.jiraBoardId

    if not board_id:
        boards_resp = requests.get(
            "{}/rest/agile/1.0/board".format(base_url),
            params={"projectKeyOrId": jira_project_key},
            auth=auth
        )
        boards_resp.raise_for_status()
        boards = boards_resp.json().get("values", [])
        if not boards:
            raise ValueError("No Jira board found for project: " + jira_project_key)
        board_id = str(boards[0]["id"])
        project.withField("jiraBoardId", board_id).merge()

    sprints_resp = requests.get(
        "{}/rest/agile/1.0/board/{}/sprint".format(base_url, board_id),
        params={"state": "active"},
        auth=auth
    )
    sprints_resp.raise_for_status()
    sprints = sprints_resp.json().get("values", [])
    if not sprints:
        return {"sprintName": None, "sprintId": None, "issues": []}

    active_sprint = sprints[0]
    sprint_id = active_sprint["id"]
    sprint_name = active_sprint["name"]

    issues_resp = requests.get(
        "{}/rest/agile/1.0/sprint/{}/issue".format(base_url, sprint_id),
        params={"maxResults": 100},
        auth=auth
    )
    issues_resp.raise_for_status()
    raw_issues = issues_resp.json().get("issues", [])

    issues = []
    for issue in raw_issues:
        fields = issue.get("fields", {})
        assignee = fields.get("assignee") or {}
        priority = fields.get("priority") or {}
        status = fields.get("status") or {}
        issues.append({
            "key": issue.get("key", ""),
            "summary": fields.get("summary", ""),
            "status": status.get("name", ""),
            "priority": priority.get("name", ""),
            "storyPoints": fields.get("story_points") or fields.get("customfield_10016"),
            "assignee": assignee.get("displayName", "Unassigned"),
            "assigneeEmail": assignee.get("emailAddress", "")
        })

    return {
        "sprintName": sprint_name,
        "sprintId": sprint_id,
        "issues": issues
    }


def createTicket(cls, actionItemId):
    import requests
    from requests.auth import HTTPBasicAuth

    config = c3.AppConfig.inst()
    jira_domain = config.jiraDomain
    jira_email = config.jiraEmail
    jira_api_token = config.jiraApiToken
    auth = HTTPBasicAuth(jira_email, jira_api_token)
    base_url = "https://{}".format(jira_domain)

    action_item = c3.ActionItem.fetch({
        "filter": c3.Filter.eq("id", actionItemId),
        "include": "this, project.this",
        "limit": 1
    }).objs
    if not action_item:
        raise ValueError("ActionItem not found: " + actionItemId)
    action_item = action_item[0]

    description_text = action_item.description or action_item.title
    payload = {
        "fields": {
            "project": {"key": action_item.project.jiraProjectKey},
            "summary": action_item.title,
            "description": {
                "type": "doc",
                "version": 1,
                "content": [
                    {
                        "type": "paragraph",
                        "content": [{"type": "text", "text": description_text}]
                    }
                ]
            },
            "issuetype": {"name": "Story"}
        }
    }

    resp = requests.post(
        "{}/rest/api/3/issue".format(base_url),
        json=payload,
        auth=auth
    )
    resp.raise_for_status()
    issue = resp.json()

    return {
        "key": issue.get("key", ""),
        "url": "{}/browse/{}".format(base_url, issue.get("key", ""))
    }
