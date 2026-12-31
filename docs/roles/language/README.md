# Language design

[All Roles](../README.md) · [AI Reference](../../ai/README.md) · [Structure Schema](../../../kern.schema.json)

You define the meaning of expressions and diagnose invalid programs. Compare the JSON schema with `parse`, `analyze` and `signature` in the [Language Core](../../../src/kern.mjs). The schema checks the structure. Whether a reference exists and which types a call connects is decided by the Language Core.

## Assignment after 1.2.0

**[R-05](../../../ROADMAP.md#work-plan-after-120) · Technical Boundary Table**

Derive the allowable fractions from the rule and the declared number type. Fix for 0, 50, 50.25 and 51 MB mode and fraction count without interpreter. Distinguish an equivalent reformulation from a changed threshold.

**Handover** · Compare the table with QA and the runtime. If target values differ, clarify the technical rule with the product. Propose an operator only when a specific case is insufficiently solvable with existing means.

[Checklists and Decision Rules](../../decisions/research-plan.md) · [Further Tasks](../README.md#responsibilities-and-handoffs)

## Example for a Language Rule

Check `if` with a branch that divides by zero. A valid, unused branch is skipped at runtime. A branch with an incorrect type must fail during static inspection, even if the chosen input never reaches it. Add a case that actually requests division and expects `ZERO` at the affected node.

```sh
node cli.mjs ops
node --test test/runtime.test.mjs test/vm.test.mjs
```

Verify signature, operand count, allowed values and error paths for new operations. The order of operations determines the bytecode numbers. Confirm changes with the [Runtime](../runtime/README.md).

Adapt the schema when syntax changes. When semantics change, update [Template of Instruction Manual](../../ai/prompt.md), language examples and [Binary Reference](../../../BYTECODE.md) if encoding is affected. Submit an executable boundary case to [Quality Assurance](../qa/README.md).

## Current responsibilities

**R-05** · Define semantics, types and boundary cases before editing the catalog. Give Runtime and QA independent expected results and error cases. Preserve opcode order.
