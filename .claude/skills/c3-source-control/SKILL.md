---
name: c3-source-control
description: |
  Integrate with Git providers (GitHub, GitLab, BitBucket, Azure DevOps) using C3 AI SourceControlRestApi. Use when Claude needs to: (1) Create or manage branches via API, (2) Create pull requests programmatically, (3) Read file content from repositories, (4) Compare commits or branches, (5) Get commit history and status, (6) Merge branches or PRs, (7) Configure source control REST connections for C3 environments.
metadata:
  group:
    - common
---

# C3 AI Source Control Integration

C3 provides a unified `SourceControlRestApi` abstraction for interacting with Git providers (GitHub, GitLab, BitBucket, Azure DevOps) via REST APIs. All operations return consistent value types regardless of the underlying provider.

## Quick Reference

| Operation        | Code                                                            |
| ---------------- | --------------------------------------------------------------- |
| Get branches     | `api.branches()`                                                |
| Create branch    | `api.createBranchFromSrcBranch(name, srcBranch)`                |
| Get commits      | `api.getCommits(branch, path, onlyCurrentUser)`                 |
| Compare branches | `api.compare(head, base)`                                       |
| Create PR        | `api.createPullRequest(head, base, title, body, isReleaseNote)` |
| Get file content | `api.getFileContent(path, ref)`                                 |
| Merge            | `api.merge(base, head)`                                         |

## Supported Providers

| Provider     | Type                 | Configuration               |
| ------------ | -------------------- | --------------------------- |
| GitHub       | `GitHubRestApi`      | Org name, repo name, token  |
| GitLab       | `GitLabRestApi`      | Project ID, token           |
| BitBucket    | `BitBucketRestApi`   | Workspace, repo slug, token |
| Azure DevOps | `AzureDevOpsRestApi` | Org, project, repo, token   |

## Key Types

| Type                         | Purpose                           |
| ---------------------------- | --------------------------------- |
| `SourceControlRestApi`       | Abstract base (30+ methods)       |
| `SourceControlBranch`        | Branch info (name, sha)           |
| `SourceControlCommit`        | Commit info (sha, files, message) |
| `SourceControlPullRequest`   | PR info (status, number, url)     |
| `SourceControlCompareResult` | Branch comparison                 |
| `SourceControlMergeResult`   | Merge outcome                     |
| `SourceControlCommitStatus`  | CI/CD status                      |

## Branch Operations

### List Branches

```javascript
var branches = api.branches();
branches.each(function (b) {
  Logger.info(b.name + ' @ ' + b.sha);
});
```

### Get Specific Branch

```javascript
var branch = api.branch('main');
branch.name; // 'main'
branch.sha; // commit SHA
```

### Create Branch

```javascript
var srcBranch = api.branch('main');
api.createBranchFromSrcBranch('feature/my-feature', srcBranch);
```

### Reset Branch

```javascript
api.reset('branch-name', 'source-branch-name'); // resets branch to source branch head
api.reset('branch-name', 'source-branch-name', true); // force reset
```

## Commit Operations

### Get Commits

```javascript
var commits = api.getCommits('main', 'src/', false);

commits.each(function (c) {
  Logger.info(c.sha + ': ' + c.commitInfo.message);
});
```

### Get Commit Details

```javascript
var commit = api.getCommitDetails('abc123');
commit.sha;
commit.commitInfo.message;
commit.commitInfo.author.name;
commit.files; // changed files
```

### Commit Status (CI/CD)

This is GitHub-specific (`GitHubRestApi`):

```javascript
var statuses = github.commitStatuses('abc123');
statuses.each(function (s) {
  Logger.info(s.name + ': ' + s.state); // PENDING, SUCCESS, FAILURE, ERROR
});
```

## Compare Branches

```javascript
var result = api.compare('feature/my-branch', 'main');
result.commitsAheadBy;
result.commits; // array of SourceControlCommit
```

## Pull Request Operations

### Create PR

```javascript
var pr = api.createPullRequest(
  'feature/my-branch', // head branch
  'main', // base branch
  'Add new feature', // title
  'Description of changes', // body
  false // isReleaseNote
);
pr.number;
pr.url;
```

### Merge PR

```javascript
var result = api.merge('main', 'feature/my-branch');
result.status; // SUCCESS, FAIL, CONFLICT
result.prNumber;
```

### Pull Request Status

```javascript
// SourceControlPullRequestStatus enum
// OPEN, CLOSED
```

## File Content Operations

### Read File

```javascript
var content = api.getFileContent('src/main.js', 'main');
```

### Create File

```javascript
api.createContent('path/to/new-file.txt', 'commit message', 'file content', 'main');
```

### Update File

```javascript
api.updateContent('path/to/file.txt', 'commit message', 'updated content', 'main');
```

### Download Repository

```javascript
var dest = FileUrl.make({ url: '/tmp/repo.tar.gz' });
api.downloadRepository(dest, 'main');
```

## GitHub-Specific Features

`GitHubRestApi` adds:

```javascript
var github = GitHubRestApi.make({
  organizationName: 'my-org',
  sourceControlRepoName: 'my-repo',
});

// Full org/repo path
github.orgWithSrcCtrlRepoName; // 'my-org/my-repo'

// Commit statuses with external links
var statuses = github.commitStatuses('sha');
statuses.each(function (s) {
  s.externalLink; // CI/CD URL
});
```

## Environment Configuration

```javascript
// Configure source control for an environment
EnvSourceControlUtils.configureRestApi(type, config);
```

## Value Types Reference

### SourceControlCommit

| Field        | Type                      | Description                |
| ------------ | ------------------------- | -------------------------- |
| `sha`        | string                    | Commit SHA                 |
| `ref`        | string                    | Reference                  |
| `files`      | [SourceControlCommitFile] | Changed files              |
| `commitInfo` | SourceControlCommitInfo   | Message, author, committer |
| `url`        | string                    | Commit URL                 |

### SourceControlCommitFile

| Field       | Type   | Description            |
| ----------- | ------ | ---------------------- |
| `filename`  | string | File path              |
| `status`    | string | added/modified/removed |
| `additions` | int    | Lines added            |
| `deletions` | int    | Lines removed          |
| `changes`   | int    | Total changes          |
| `patch`     | string | Diff patch             |

### SourceControlMergeResult

| Status     | Description     |
| ---------- | --------------- |
| `SUCCESS`  | Merge completed |
| `FAIL`     | Merge failed    |
| `CONFLICT` | Merge conflicts |

## Best Practices

- Use the abstract `SourceControlRestApi` type for provider-agnostic code
- Store API tokens as secrets, never in config files
- Use `compare()` before merging to check for conflicts
- Check CI status before merging to ensure CI passes
- Handle `CONFLICT` merge results gracefully

## Common Anti-Patterns

1. **Provider-specific code** - use the abstract API for portability
2. **Tokens in config** - always use secrets
3. **Merging without checking status** - check CI status first
4. **Not handling conflicts** - always check merge result status
