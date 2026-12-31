# Accessibility

[All roles](../README.md) · [Roadmap](../../../ROADMAP.md) · [Governance](../../../GOVERNANCE.md)

**R-08, R-17, R-22** · Check real tasks with keyboard, zoom, reduced motion and assistive technology in each language.

## Acceptance procedure

Test the [editor](../../users/editor.md), [website controls](https://github.com/fabus961/kern-website/blob/main/docs/brand/accessibility.md) and the [research preview](https://kern-artificial.dev/en/research/) in German and English. Use synthetic data.

1. With the keyboard only, start a task, change an input, inspect an error, dismiss a dialog, and confirm the focus returns. Repeat after a language switch, at 320 CSS pixels, with 200% zoom and with reduced motion.
2. Review names, roles, state, reading order, visible focus, contrast and live feedback. Listen for missing or duplicate announcements with a native screen reader. Record the OS, browser, assistive technology, language and exact operation. Report automated accessibility-tree tests separately.
3. For timed exercises check practice separation, stopping, withdrawal, error recovery and accessible alternatives before recruiting. Send observed barriers to Design, Frontend and Methods. Block the affected path if a person cannot understand or reverse a decision. A synthetic rehearsal provides no usability finding.

**Handoff** · Give Frontend a reproduction and the retest outcome. Distinguish automated coverage from human observations.
