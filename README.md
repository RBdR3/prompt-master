# Prompt Master

Turns a rough prompt into a clear, well-structured one before you send it, the way a prompt engineer would write it.

- **Button:** click **✦ Prompt Master** beside the prompt box (desktop app and terminal) or above it (iPad, phone, VS Code). Your draft is rewritten in place.
- **Command:** send `/pm <rough prompt>` (or `/prompt-master`). This works everywhere, including the iPad app. `/pm` on its own rewrites the draft in the box.
- **Review bar:** after a rewrite, **Send** sends the improved prompt, **Undo** puts your original back, and **Dismiss** closes the bar.
- **Uses your conversation:** when a session already has a conversation, the rewrite reads it, so "fix that bug" becomes a prompt that names the actual bug and file.
- **Languages:** always British English or European Portuguese (pt-PT). A Portuguese prompt, Brazilian included, comes back in European Portuguese. Anything else comes back in British English.

The rewrite keeps your intent, details, code and links. It adds a clear goal, the context, specific requirements, what a good result looks like, and fixes typos. It never invents facts: where something essential is missing, it asks the assistant to ask you first.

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

### Cloud sessions (iPad, phone, claude.ai/code)

Each cloud session starts in a fresh container. To load Prompt Master in every one, add these lines to your cloud environment's setup script:

```
claude plugin marketplace add RBdR3/prompt-master || true
claude plugin install prompt-master@prompt-master --scope user || true
```
