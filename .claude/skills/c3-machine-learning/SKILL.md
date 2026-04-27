---
name: c3-machine-learning
description: |
  Build, train, evaluate, deploy, and operate Machine Learning in C3 AI Platform. Use when: (1) Authoring ML pipelines (MlPipe/MlPipeline) and running train/process/score/interpret, (2) Converting native models to MlPipes or custom pipes, (3) Deploying ML models (MlModel, MlProject) and linking to application data for predictions, (4) Running ML jobs (train job, process job, interpret job) at scale, (5) Managing deployment lifecycle (promote champion, retire models). See references/ml-pipeline.md and references/ml-model.md.
metadata:
  group:
    - common
---

# C3 AI Machine Learning

**Pipelines:** DAG-based `MlPipe`/`MlPipeline` — author in Python, then train, process, score, interpret. **Deployment:** `MlModel` wraps a pipeline with Feature.Set(s) and is deployed per subject group; jobs run train/predict at scale; route status (CANDIDATE → CHAMPION / RETIRED) controls which model serves predictions.

## Reference

| Reference                   | When to Load                                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `references/ml-pipeline.md` | Pipeline lifecycle: authoring, convert/custom pipes, train, process, score, interpret, hyperparams, freeze/unfreeze             |
| `references/ml-model.md`    | Deploy models (MlProject, MlModel, deploy), ML jobs (Train.Job, ProcessJob, InterpretJob), lifecycle (promote champion, retire) |

## Quick Reference

**Pipeline (see ml-pipeline.md):**

| Operation            | Code                                                                                                                        |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Train pipeline       | `pipeline.train(x=..., y=...).result()`                                                                                     |
| Process pipeline     | `trained.process(x=...).result()`                                                                                           |
| Score / Interpret    | `trained.score(...)` / `trained.interpret(...)`                                                                             |
| Hyperparams / Freeze | `pipe.hyperparams()`, `pipe.withHyperparams({...})`, `pipe.freeze()` / `pipeline.freeze([...])`, `pipeline.unfreeze([...])` |

**Model deployment & jobs (see ml-model.md):**

| Operation         | Code                                                                                                      |
| ----------------- | --------------------------------------------------------------------------------------------------------- |
| Create model      | `MlModel(...).create()` **create-only, never upsert**                                                     |
| Deploy model      | `model.deploy(subjectFilter=..., outputHandlers=[...])`                                                   |
| Train many models | `MlModel.Train.Job(groups=[...]).upsert().start().result()` **upsert before start**                       |
| Predict at scale  | `MlSubject.ProcessJob(project=...).upsert().start(OperationJobSpec(project=...))` **project on spec too** |
| Promote / Retire  | `route.updateStatus("CHAMPION")`, `route.updateStatus("RETIRED")`                                         |

## Key Types

| Type                    | Purpose                                                              |
| ----------------------- | -------------------------------------------------------------------- |
| `MlPipe` / `MlPipeline` | Pipeline DAG; train, process, score, interpret                       |
| `MlModel`               | Deployable unit: pipeline + Feature.Set(s); train/process by subject |
| `MlProject`             | Use case: subject type, router; groups models and routes             |
| `MlModel.Route`         | Deployed model on a subject group; status CANDIDATE/CHAMPION/RETIRED |

## Architecture Overview

```
MlPipeline (DAG of pipes)
  ├─ MlAtomicPipe (e.g. Sklearn, XGBoost, Keras via convert)
  ├─ MlAtomicPipe (feature transform)
  └─ MlAtomicPipe (post-processing)
```

## Quick Start

See `references/ml-pipeline.md` for the full lifecycle. Minimal authoring example:

```python
from sklearn import linear_model

lr = c3.MlPipe.convert(linear_model.LinearRegression())
mla = c3.MlPipeline.Authoring

x = mla.var()
y = mla.var()
y_pred = lr(x, y)

pipeline = mla.pipeline(
    x={'features': x},
    y={'target': y},
    out={'prediction': y_pred}
)

# Train, then process/score/interpret
trained = pipeline.train(x={'features': X_train}, y={'target': y_train}).result()
trained.process(x={'features': X_test}).result()
```

## Critical Gotchas

These are the most common causes of hard-to-debug failures. **Read before writing any ML code.**

| #   | Gotcha                                                 | What goes wrong                                                              | Fix                                                                                                                                                                                         |
| --- | ------------------------------------------------------ | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Runtime action claims for sklearn**                  | `ModuleNotFoundError: No module named 'sklearn'` at runtime                  | Methods importing sklearn need `py-sklearn_312` in the `.c3typ` action claim, not just `py`. The default `py` maps to `py-data_312` (pandas/numpy only). See ml-pipeline.md §1 for details. |
| 2   | **MlModel is create-only**                             | `Cannot update object for create only type 'MlModel'`                        | Never use `.upsert()` or `.update()` on MlModel. Use `.create()`. To recreate, `.remove()` the existing one first.                                                                          |
| 3   | **Subject must mix MlSubject**                         | `Validation error: Change the type definition to include "mixes MlSubject"`  | The subject type in your `.c3typ` must `mixes MlSubject`, not just `FeatureEvaluatable`. `MlSubject` extends `FeatureEvaluatable`.                                                          |
| 4   | **MlProject.targetTypes required for DbOutputHandler** | `RouteRiskPrediction not in target types of project` when running ProcessJob | When using `MlModel.DbOutputHandler`, the MlProject must declare `targetTypes=[YourTargetType]`.                                                                                            |
| 5   | **Train.Job must be persisted before start()**         | `Required field MlModel.Train.JobRun.trainJob not set`                       | Always `.upsert()` the `MlModel.Train.Job` before calling `.start()`. The resulting JobRun needs a back-reference.                                                                          |
| 6   | **OperationJobSpec needs project**                     | `MlSubject$OperationJobSpec.project() is null`                               | The `OperationJobSpec` passed to `ProcessJob.start(jobSpec)` must include a `project` field, even though the ProcessJob itself has a project.                                               |
| 7   | **JobRun.errors() returns a Map**                      | Comparing `errors.count` (a function) to a number silently passes            | Use `errors.count()` (call as function), not `errors.count` (property access).                                                                                                              |

## Best Practices

- Start simple with `MlAtomicPipe`, compose into `MlPipeline` as complexity grows
- Use `freeze()`/`unfreeze()` to control which pipes retrain
- Always score the pipeline before relying on outputs for downstream use
- **ML lifecycle tests are slow** (~30-60s for training). Split into separate test files: one for data/features, one for training+deployment. Avoid combining ProcessJob and Train.Job in the same test file.

## Common Anti-Patterns

1. **Training without scoring** — evaluate the pipeline before using it
2. **Not freezing stable pipes** — unnecessary retraining of data transformations
3. **Using `.upsert()` on MlModel** — it is create-only; use `.create()` with pre-cleanup
4. **Using `py` action claim for sklearn methods** — use `py-sklearn_312` for any method that imports sklearn
5. **Omitting `targetTypes` from MlProject** — required for DbOutputHandler to persist predictions
6. **Forgetting to persist Train.Job before start()** — `.upsert()` before `.start()`
