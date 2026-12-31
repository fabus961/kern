# Research and study design

[All Roles](../README.md) · [Roadmap](../../../ROADMAP.md) · [Experiment Plan](../../decisions/ADR-004-evaluation.md)

You verify whether a model with Kern handles a specific task more reliably or with less context. Define before the experiment what constitutes success and what information the model receives in each run. The [Latency Rule](../../../examples/latency.kern.json) serves as an entry point for correctness verification.

```sh
node --test test/generation.test.mjs test/properties.test.mjs
```

The [Reference Test](../../../test/generation.test.mjs) checks a generated program against 1,024 computed inputs. Here, the number of separately generated programs is one, from which no general hit rate can be derived.

## Assignment after 1.2.0

**[R-06, R-09, R-10, R-13](../../../ROADMAP.md#work-plan-after-120) · Versioned Comparison and Error Report**

Write the falsifiable question and primary comparison in advance. Version the follow-up check separately from S1. Separate language changes, answer format, context size, and paid search. Log hits, invalid answers, and damages per model and family.

**Handover** · Let domain review and method review submit their proofs separately. Only synthetically check for gaps. Hand over the product all results including negative findings, intervals, and full costs. R-10 remains a preliminary study.

[Checklists and Decision Rules](../../decisions/research-plan.md) · [Further Assignments](../README.md#responsibilities-and-handoffs)

## Prepare Main Study

For new change comparisons, first check the [S2 Controls](../../decisions/study-s2.md). Compare their regression numbers only under identical contracts. The different protocols count follow errors differently.

The [S1 Flow](../../decisions/study.md) describes reference checking, separate datasets, flow during interruptions, and group evaluation. Test it with `node tools/study/verify.mjs` after the [Installation of Isolation](../../decisions/ADR-007-isolation.md). The synthetic probe must not extend the [Pilot Measurement](../../decisions/pilot-results.md).

## Experiment Task for Context Needs

Compare complete programs and targeted excerpts for the same withheld tasks. Keep model version, instruction, output format, budget, number of experiments, and tool access constant. Vary in a further comparison the output as a patch. Check for each variant the complete program with independent cases, including other outputs and follow states.

An evaluable report contains first hits, regressions, measured input and output tokens, runtimes, sample size, and uncertainty. When token measurements are made, name the counting method. UTF-8 bytes and the size of a binary file are separate metrics.

Verify hidden cases with [QA](../qa/README.md). Document method changes before the next measurement. Provide only statements to [Product](../product/README.md) that the experiment setup supports.

## Current responsibilities

**R-06, R-09, R-10, R-13, R-18, R-20** · Freeze tasks, budgets and comparisons before collecting results. Separate preparation and scoring. Give Methods the frozen protocol, complete denominator and exclusions. Do not approve your own replication.
