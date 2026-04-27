---
name: c3-agent
description: |
  Author and deploy C3 AI agents. Use when the agent needs to: (1) Instantiate an agent, (2) Define a new GenaiCore.Agent subtype, (3) Implement doRun or doStream for agent logic, (4) Configure tools (GenaiCore.Tool), (5) Deploy an agent, (6) Use the FunctionCalling agent pattern with tools.
metadata:
  group:
    - common
---

# C3 AI Agent Framework

The C3 AI Platform provides a framework for authoring, deploying, and monitoring AI agents. Agents are entity types that process queries, optionally use tools, and return responses. The framework supports streaming, function calling, and LangGraph workflows.

## Quick Reference

| Operation                  | How                                                           |
| -------------------------- | ------------------------------------------------------------- |
| Define an agent type       | `entity type MyAgent extends GenaiCore.Agent.FunctionCalling` |
| Implement blocking logic   | Override `doRun(query, kwargs, spec)` in Python               |
| Implement streaming logic  | Override `doStream(query, kwargs, spec)` in Python            |
| Run an agent               | `agent.run(query)`                                            |
| Deploy an agent            | `agent.deploy(spec)`                                          |
| Run or stream a deployment | `deployment.run(query)` or `deployment.stream(query)`         |
| Define a tool              | Create type extending `GenaiCore.Tool`                        |
| Publish to package         | `agent.publishAgent()`                                        |

## Core Types

### GenaiCore.Agent (abstract, extendable entity)

Base type for all agents. Mixes `SeedData`, `BaseFields`, `RunIface`, `Previewable`.

```c3typ
@db(createOnly=true, unique=['name, ver'], index+=['category'])
abstract extendable entity type GenaiCore.Agent
    mixes SeedData, GenaiCore.Agent.BaseFields, GenaiCore.Agent.RunIface, GenaiCore.Agent.Previewable {

  ver: !int = 1
  transient: boolean
  description: string

  doStream: member function(query: any, kwargs: map<string, any>,
                            spec: GenaiCore.Agent.RunSpec) py-opentelemetry_312
  doRun: member function(query: any, kwargs: map<string, any>,
                         spec: GenaiCore.Agent.RunSpec): any py-opentelemetry_312

  run: ~ py-opentelemetry_312  // overrides RunIface, returns !GenaiCore.Agent.Run
  deploy: member function(spec: GenaiCore.Agent.DeploySpec): !GenaiCore.Agent.Deployment py
  initialize: inline member function(force: boolean) py
  publishAgent: member function(): !mixing GenaiCore.Agent py
}
```

You **must** override either `doRun` or `doStream`. If both are overridden, `doStream` takes precedence for both `run` and `stream` calls.

Built-in subtypes:

- **`GenaiCore.Agent.LangChain`** — LangChain-based agent with checkpointing

### GenaiCore.Agent.BaseFields

Common fields shared across Agent and Agent.Deployment:

| Field           | Type     | Description            |
| --------------- | -------- | ---------------------- |
| `description`   | `string` | Agent description      |
| `documentation` | `string` | Markdown documentation |
| `category`      | `string` | Agent category         |

### GenaiCore.Tool (abstract, extendable entity)

Base type for tools that agents can invoke:

```c3typ
@seed(userUpdatable=true)
@db(index+=["name", "displayName", "description"])
abstract extendable entity type GenaiCore.Tool mixes WithName, SeedData, GenaiCore.Tool.BaseFields {
  call: inline member function(c3Inputs: native ...): native py
  func: cached property(): !native py
  argsSchemaPydanticModel: abstract inline cached property(): !native py-pydantic_312
  initialize: optional inline member function(force: boolean)
}
```

Built-in tool types:

| Type                            | Description                       |
| ------------------------------- | --------------------------------- |
| `GenaiCore.Tool.C3Method`       | Wraps a C3 type method as a tool  |
| `GenaiCore.Tool.NativePy`       | Wraps a Python function as a tool |
| `GenaiCore.Tool.SemanticSearch` | Vector store semantic search      |
| `GenaiCore.Tool.WebSearch`      | Web search via LLM                |

### GenaiCore.Toolkit

Logical grouping of tools (can nest other toolkits):

```c3typ
@db(unique=['name'])
extendable entity type GenaiCore.Toolkit mixes SeedData {
  tools: [GenaiCore.Tool | GenaiCore.Toolkit]
  description: string
}
```

### GenaiCore.Agent.Task

Used within `doStream` to track progress and stream messages:

| Method                                | Description                                                                |
| ------------------------------------- | -------------------------------------------------------------------------- |
| `Task.start(name, runSpec, kind)`     | Start a new task (`kind` is `GenaiCore.Agent.Task.Kind`)                   |
| `task.addProgress(content)`           | Stream a progress message (`content` is `!GenaiCore.Agent.MessageContent`) |
| `task.addOutput(content, contentKey)` | Stream a final output message (optional `contentKey`)                      |
| `task.addError(content)`              | Stream an error message                                                    |
| `task.complete()`                     | Mark the task as complete                                                  |

### GenaiCore.Agent.Deployment

Running instance of an agent. Mixes `SeedData`, `AsyncRunIface`, `FeatureEvaluatable`.

Key methods: `run(query, kwargs, spec)` returns `!GenaiCore.Agent.Run` (spec is `RunSpec`), `stream(query, kwargs, spec)` returns `stream<GenaiCore.Agent.Message>` (spec is `StreamSpec`).

Key fields: `agent`, `ver`, `engineName`, `enabled`, `state`.

Deploy, enable/disable, or look up by name:

```javascript
var deployment = GenaiCore.Agent.Deployment.forName('my-agent');
deployment.enable();
deployment.disable();
```

## Authoring an Agent

### Simple Blocking Agent (doRun)

Type definition:

```c3typ
entity type MyEchoAgent extends GenaiCore.Agent type key 'MYECHO' {
  doRun: ~ py
}
```

Python implementation:

```python
def doRun(this, query=None, kwargs=None, spec=None):
    return f"Echo: {query}"
```

### Streaming Agent (doStream)

Type definition:

```c3typ
entity type MyStreamAgent extends GenaiCore.Agent type key 'MYSTRM' {
  doStream: ~ py
}
```

Python implementation:

```python
def doStream(this, query=None, kwargs=None, spec=None):
    MessageContent = c3.GenaiCore.Agent.MessageContent
    Task = c3.GenaiCore.Agent.Task

    task = Task.start(name="Processing", runSpec=spec)

    for i in range(5):
        task.addProgress(content=MessageContent.Text(value=f"Step {i+1}/5"))

    task.addOutput(content=MessageContent.Text(value=f"Result: {query}"))
    task.complete()
```

### Function Calling Agent (with Tools)

Type definition:

```c3typ
entity type MyAssistant extends GenaiCore.Agent.FunctionCalling type key 'MYASST' {
  doStream: ~ py
}
```

Seed data (JSON):

```json
{
  "name": "my-assistant",
  "ver": 1,
  "systemPrompt": "You are a helpful assistant that can search for information.",
  "llmClient": { "id": "my-llm-client" },
  "tools": [{ "id": "semantic-search-tool" }, { "id": "web-search-tool" }]
}
```

## Deploying and running an Agent

```javascript
// Deploy from an agent instance
var deployment = agent.deploy(
  GenaiCore.Agent.DeploySpec.make({
    autoSelectVersion: true,
  })
);

// Run via deployment
var response = deployment.run('What is the weather?');

// Stream via deployment
var messageStream = deployment.stream('Tell me about wind turbines');
```

## Best Practices

- Override `doStream` for interactive agents that need to show progress
- Override `doRun` for simple request-response agents
- Use `GenaiCore.Agent.LangChain`
- Use `GenaiCore.Tool.C3Method` to expose C3 type methods as tools without custom Python code
- Use `GenaiCore.Tool.NativePy` for custom Python tool logic
- Set `systemPrompt` to define agent behavior and constraints
- Use `shortTermMemoryStore` for conversation history across turns
- Use `publishAgent()` to export agent + dependencies to the package as seed data
- Agent and Agent Deployment names with versions must be unique (`@db(unique=['name, ver'])`)
- Agents and Agent Deployments are immutable once created (`@db(createOnly=true)`) — create new versions for changes
