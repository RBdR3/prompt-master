# Prompt Master

Turns a rough prompt into a clear, well-structured one before you send it, the way a prompt engineer would write it.

- **Button:** click **✦ Prompt Master** next to the prompt box. It rewrites your draft in place, so you can review it and press Enter.
- **Command:** `/prompt-master` rewrites the draft. `/prompt-master <text>` rewrites the text you give.
- **Languages:** always British English or European Portuguese (pt-PT). A Portuguese prompt, Brazilian included, comes back in European Portuguese. Anything else comes back in British English.

The rewrite keeps your intent, details, code, and links. It adds the goal, context, requirements, and expected output, and fixes typos.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install prompt-master --marketplace RBdR3/prompt-master
```

Answer `y` to add the marketplace, then choose the **user** scope so it loads in every session.

From a shell:

```
claude plugin install prompt-master --marketplace RBdR3/prompt-master
```

In the desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `RBdR3/prompt-master`, then **Add plugin**.

This repository is private, so your computer needs a git credential for github.com (an SSH key, or `gh auth login` then `gh auth setup-git`).
