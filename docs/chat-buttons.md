# Chat button styling

Standard Combat Tools chat buttons use Foundry v13 and Cyberpunk RED sizing, typography, alignment, and focus. Card layout still positions actions beside their targets and keeps compact effect slots.

- `.pneuma-chat-button` identifies Combat Tools controls for decoration and skinning.
- `[data-chat-role="gm"]` adds a GM badge and border with a light or dark theme accent. Existing workflow code controls visibility.
- `[data-chat-kind="action|toggle|recovery|cancel"]` describes the action. Toggles retain `aria-pressed` and a checkbox glyph.
- `.pneuma-chat-icon` identifies icon-only actions. Ordinary icon-only buttons use Foundry’s `.icon` class.
- `.pneuma-chat-busy[aria-busy="true"]` shows a spinner. `.pneuma-chat-complete` marks a finished application.
- `.pneuma-result-gm-actions` groups the resolved attack’s GM overrides beneath the evasion note and wraps them in narrow chat.

The decorator handles buttons added after rendering and preserves existing handlers. Native roll expansion and undo controls retain their markup.

Visual Tools can supply a palette through the shared `--pneuma-chat-button-*` color tokens. Selected, spinner, and completion tokens remain available. The former shared sizing, spacing, and focus tokens no longer set native button metrics. Links and compact target tracks have their own geometry.

See [chat-buttons.ts](../src/scripts/chat-buttons.ts) and [pneuma-combattools.css](../src/styles/pneuma-combattools.css).
