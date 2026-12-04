<!--
For more info on the Neurobagel contributing guidelines, see https://neurobagel.org/contributing/CONTRIBUTING/.
-->

<!--
PR title: use a conventional commit, and ensure it is also used as the squash commit message (for release-please): 
  <type>[(<scope>)][!]: <description>
  - releasing types: feat, patch, fix, perf, revert
  - non-releasing types: docs, deps, test, style, chore, refactor, build, ci
  - scope (optional): api, federation-api, query-tool, configure-nb, recipes, examples
  - "!" marks a breaking change.

A PR that changes more than one tool and should release several of them: use a
non-releasing title (chore:, ci:, ...), make one conventional commit per tool (each
touching only that tool), and merge with a MERGE COMMIT. See DEVELOPING.md.
Never write the release-please override marker literally in this description; escape it as
BEGIN\_COMMIT\_OVERRIDE when you mention it.
-->

<!--
Specify the issue(s) you're closing with this PR by putting the issue number after the # like so:
- Closes #123
If the PR closes multiple issues, include "closes" before each one is listed.

https://help.github.com/articles/closing-issues-using-keywords
-->
- Closes #


<!-- 
Provide a brief overview of what has changed or been added in the PR.
This can include anything specific the maintainers should pay attention to during their review.
-->
Changes proposed in this pull request:

-

<!-- For reviewer use only -->
## Checklist
_This section is for the PR reviewer_

- [ ] PR title is a conventional commit with an appropriate type, and `!` if it is a breaking change
  - For a multi-tool PR to be released: one conventional commit per tool, non-releasing title
- [ ] PR links to a GitHub issue with `Closes #XXXX`
- [ ] PR description clearly explains what changed and why
- [ ] PR matches the original issue context

- [ ] Tests have been added (for a new feature or bug fix) or updated

- [ ] All CI checks pass
