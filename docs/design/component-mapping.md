# Material 3 Expressive component mapping

| Existing RedactFirst component | New treatment                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------------- |
| App shell / header             | Adaptive M3 surface, bundled font, sticky top app bar, memory-only Auto/Light/Dark toggle         |
| Stepper                        | Tokenized responsive four-step indicator with completed/current states                            |
| InputStep                      | Large expressive text area surface, tonal sample action, outlined upload, filled detection action |
| ModelStatus                    | Status chip with distinct icon and semantic tone                                                  |
| ReviewStep original pane       | Surface-low pane with accessible highlights and category-specific underline patterns              |
| ReviewStep payload pane        | Emphasized surface-high pane, primary outline, monospaced text, exact token chips                 |
| ConsentGate                    | Large primary-container card with extra-extra-large corners, reviewed checkbox, XL filled action  |
| ReducedProtectionBanner        | Persistent warning container and warning symbol; never dismissible                                |
| RouteBadge                     | Device/cloud icon chip with SDK route explanation in tooltip                                      |
| FeedbackStep                   | Tokenized response surface, placeholder/restored button group, copy snackbar, clear action        |
| PrivacyDrawer                  | Responsive popover/sheet treatment with clear stays/sent/logged copy                              |
| Shared buttons and chips       | Custom React primitives in `src/ui/m3/`; native semantics and CSS token states                    |

## Gallery status

The previous version screenshots are retained in `docs/screens/`. The new layout was checked at 1280 px, but D7 requested eight new 1920×1080 captures. The browser session did not provide an export-to-workspace screenshot action, so those image files were not fabricated. Capture Input, Review, Consent, Feedback, cloud route, reduced-protection, Privacy, and dark theme from a desktop Chrome session. Route screenshots need a real Firebase response; do not simulate the route badge.

The bundled Material Symbols Rounded font currently adds a 5.44 MB asset. It is self-hosted and makes no third-party request, but should be subset to used glyphs if a permitted build-time font-subsetting tool is approved.
