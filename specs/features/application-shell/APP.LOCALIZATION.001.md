# Spec: `APP.LOCALIZATION.001`

## Metadata
- **Title**: Application Localization and Language Selection
- **Version**: `v0.4`
- **Status**: Approved
- **Context/View**: Application Shell
- **Priority**: High

## Purpose
Provide multi-language UI and dictionary behavior with system-locale defaults.

## Preconditions
- Application shell is available.

## Trigger
- App startup or user language change from menu/settings controls.

## Requirements
- `APP.LOCALIZATION.001-R0`: The system shall support at least `English` and `Spanish` as selectable app languages.
- `APP.LOCALIZATION.001-R1`: The default value of the app language shall be the device/system language (locale).
- `APP.LOCALIZATION.001-R2`: The user shall be able to manually change app language in settings.
- `APP.LOCALIZATION.001-R3`: All user-facing UI strings shall be externalized into localization resource files.
- `APP.LOCALIZATION.001-R4`: Fuzzy/synonym dictionaries used by `OFFERS.SEARCH.SMART.001` and `ADD.OFFER.TAGS.SUGGESTIONS.001` shall load by selected language.
- `APP.LOCALIZATION.001-R5`: Missing translation keys shall fall back to a configured default language.
- `APP.LOCALIZATION.001-R6`: Missing language dictionaries for smart matching or suggestion expansion shall fall back without blocking feature usage.
- `APP.LOCALIZATION.001-R7`: The My Account view shall include a language-change control.
- `APP.LOCALIZATION.001-R8`: When the user changes language from the My Account control, UI strings and language-dependent dictionaries shall update instantly in the current view without requiring app restart.
- `APP.LOCALIZATION.001-R9`: The settings language control shall present English and Spanish together, with the active language marked as selected, and selecting either shall apply it immediately.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Default language value is the system language
  Given no manual language override exists
  And device locale is set to Spanish
  When the app starts
  Then app language shall initialize to Spanish

Scenario: User changes language from settings
  Given the app is currently in English
  When the user selects Spanish in settings
  Then UI strings shall be rendered from Spanish localization resources
  And search/tag dictionaries shall switch to Spanish resources

Scenario: User changes language from My Account
  Given the app is currently in English
  When the user selects Spanish from the My Account language control
  Then visible UI strings in the current view shall update to Spanish immediately
  And search/tag dictionaries shall switch to Spanish resources immediately

Scenario: Language control offers both languages as one choice
  Given the user is on the settings screen
  Then the language control shall offer English and Spanish
  And the active language shall be marked as selected
  When the user selects Spanish
  Then visible UI strings shall update to Spanish immediately
  And Spanish shall stay marked as selected
  When the user selects English
  Then visible UI strings shall update to English immediately
  And English shall stay marked as selected

Scenario: Missing translation key falls back
  Given selected language resources are missing a UI key
  When that UI element is rendered
  Then the system shall show the fallback language string
```

## Example Inputs/Outputs
- Example input: System locale `es-AR`, no override.
- Expected output: App UI defaults to Spanish resources.

## Edge Cases
- Unsupported system locale falls back to default supported language.
- Language change during active search re-runs dictionary loading for selected language.

## Non-Functional Constraints
- Language switching should complete without app restart when supported by runtime.

## Related Specs
- `OFFERS.SEARCH.RECENTS.001`
- `APP.HELP.CONTEXTUAL.001`
- `OFFERS.EMPTY.001`
- `OFFERS.GUEST.001`
- `APP.SHELL.001`
- `OFFERS.SEARCH.SMART.001`
- `ADD.OFFER.TAGS.SUGGESTIONS.001`
- `OFFERS.FEED.RESPONSIVE.001`
- `APP.ACCESSIBILITY.UX.002`
- `APP.LOCATION.FALLBACK.001`
- `APP.ONBOARD.001`
