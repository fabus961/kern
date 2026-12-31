# Kern documentation

[Project](../README.md) · [Changelog](../CHANGELOG.md) · [Help](../SUPPORT.md)

## Run a program

Begin with the [first run](users/README.md). Use the [editor](users/editor.md) for interactive work and the [CLI](users/cli.md) for scripts. The [language guide](users/language.md) covers types and operations. Read [services and state](users/services.md) before granting host access. See [troubleshooting](users/troubleshooting.md) for diagnostics.

## Work with a model

The [AI guide](ai/README.md) separates generation from changes to existing programs. Use the [copyable prompt](../AI.md), [context](ai/context.json), [schema](../kern.schema.json) and [reference](ai/reference.md). The [generator](../tools/docs.mjs) derives these outputs from the prompt template, runtime and examples.

## Maintain Kern

The [role directory](roles/README.md) connects tasks, tests and handoffs. Check the [roadmap](../ROADMAP.md) for open work and [decisions](decisions/README.md) for alternatives. Start with [contributing](../CONTRIBUTING.md), then read [release and recovery](maintainers/README.md). For dependencies see the [automation policy](../.github/DEPENDENCIES.md).

| Behavior | Source of truth |
| --- | --- |
| Execution | [Runtime](../src/kern.mjs) and [VM tests](../test/vm.test.mjs) |
| Binary format | [Specification](../BYTECODE.md) and [codec](../src/codec.mjs) |
| HTTP and persistence | [Host](../src/host.mjs) and [integration tests](../test/integration.test.mjs) |
| Model instructions | [Prompt template](ai/prompt.md) and [generator](../tools/docs.mjs) |
| Evidence and remaining work | [Research status](decisions/research-status.md) and [roadmap](../ROADMAP.md) |
