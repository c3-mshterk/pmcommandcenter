def pushToJira(cls, actionItemId):
    action_item = c3.ActionItem.fetch({
        "filter": c3.Filter.eq("id", actionItemId),
        "include": "this, meeting.this, project.this",
        "limit": 1
    }).objs
    if not action_item:
        raise ValueError("ActionItem not found: " + actionItemId)
    action_item = action_item[0]

    issue = c3.JiraIntegration.createTicket(actionItemId)

    config = c3.AppConfig.inst()
    jira_domain = config.jiraDomain
    ticket_url = "https://{}/browse/{}".format(jira_domain, issue["key"])

    updated = action_item \
        .withField("jiraTicketKey", issue["key"]) \
        .withField("jiraTicketUrl", ticket_url) \
        .withField("status", "Pushed") \
        .withField("pushedAt", c3.DateTime.now()) \
        .merge()

    c3.AuditLog.logAction("ActionItem", actionItemId, "UPDATE", "system", {
        "jiraTicketKey": issue["key"],
        "status": "Pushed"
    })

    return updated
