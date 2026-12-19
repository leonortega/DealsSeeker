# Spec: `APP.HELP.001`

## Metadata
- **Title**: Task-focused, searchable in-product help surface
- **Version**: `v1.10`
- **Status**: Approved
- **Context/View**: Offers View (standard and immersive presentations), application-shell entry points
- **Priority**: Low

## Purpose
Give first-time users a short, task-focused explanation of the essential flows where they need it, organised by what the user wants to do and searchable in place, without leaving the view they are in.

## Preconditions
- For the Offers help control, the user is authenticated and in the Offers section.
- For a contextual entry point, the user is in the context defined in `APP.HELP.CONTEXTUAL.001` and may be unauthenticated.
- Help content is available in the active language.

## Trigger
- User selects the help control in the Offers header, or selects a contextual help affordance at an entry point defined in `APP.HELP.CONTEXTUAL.001`.

## Requirements
- `APP.HELP.001-R1`: The Offers view shall present a labelled help control in its header in both the standard and immersive presentations, presented as a filled circular chip in the header action slot as defined by `APP.M3E.001-R11`, and the same help surface shall also be reachable contextually as defined in `APP.HELP.CONTEXTUAL.001`.
- `APP.HELP.001-R2`: Selecting the help control or a contextual help affordance shall open one dismissible help surface without navigating away from the invoking view. The surface shall present on the shared rising panel used by the other sheets (such as suggestions and search), with its topic list scrolling inside the panel so every topic stays reachable.
- `APP.HELP.001-R3`: The help surface shall present only the essential topics, grouped by view, Account first: in Account — why an account is needed (including what a guest can do without one), settings, and sending a suggestion; in Offers — finding deals, switching between Feed and Map, updating the offers by holding in the top middle and pulling down, filtering by distance and saved offers, browsing the Feed, seeing an offer in detail, reading and writing comments, and reporting an offer; in Search — recent searches, saved filters and the visibility filters; in Favorites — saving favorites and managing the saved list (viewing detail, directions, selecting several offers to remove them); and in Add Offer — contributing an offer and adding one step by step; when opened contextually, it shall show the relevant topic first without adding or removing topics.
- `APP.HELP.001-R10`: Topics shall be grouped under per-view category headings (Account, Offers, Search, Favorites, Add Offer); a contextually opened topic shall appear first in its category, with that category shown first.
- `APP.HELP.001-R4`: The help surface shall be dismissed by an explicit close control and by the system back action.
- `APP.HELP.001-R5`: The help control, surface and content shall follow the active theme and localization.
- `APP.HELP.001-R6`: The help control and close control shall expose accessible names and meet the touch-target floors of `APP.ACCESSIBILITY.UX.001`.
- `APP.HELP.001-R7`: The help surface shall organise its topics by the user task each supports, under task-oriented headings rather than by app feature or screen name.
- `APP.HELP.001-R8`: The help surface shall not present a search entry point or topic filtering; every topic is reached by scrolling the panel list (`APP.HELP.SEARCH.001` is deprecated).
- `APP.HELP.001-R9`: Contextual ordering shall not add, remove or rename the sixteen essential topics; a contextually opened surface shall keep the relevant topic first.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Help is reachable from the standard Offers header
  Given the standard Offers view is displayed
  When the user views the header
  Then a labelled help control is available

Scenario: Help is reachable from the immersive feed
  Given the immersive offers feed is displayed
  When the user views the top bar
  Then a labelled help control is available

Scenario: Help opens without leaving Offers and lists the essential topics
  Given the user is on the Offers view
  When the user selects the help control
  Then a help surface is displayed over the current view
  And it lists the sixteen topics grouped by view, Account first, from why an account is needed to sending a suggestion
  And the Favorites topics cover viewing detail with the eye button and selecting several offers to remove them
  And the Offers view remains mounted underneath

Scenario: The offers update topic explains the pull gesture
  Given the help surface is displayed
  When the user reads the Offers topics
  Then a topic shall explain holding in the top middle and pulling down to update the offers in Feed and Map
  And it shall state that releasing early returns without refreshing

Scenario: Help can be closed
  Given the help surface is displayed
  When the user selects the close control
  Then the help surface is dismissed
  And the user remains on the Offers view

Scenario: Help follows theme and localization
  Given the dark theme and Spanish language are active
  When the help surface is displayed
  Then its content uses the dark theme colors and Spanish strings

Scenario: Contextual entry opens the same surface with a topic first
  Given the user selects a contextual help affordance at an entry point defined in APP.HELP.CONTEXTUAL.001
  When the help surface opens
  Then the same single dismissible surface is used
  And the relevant topic is shown first
  And the sixteen essential topics remain listed
  And the user has not navigated away

Scenario: Dismissed contextual help returns focus to the invoking control
  Given contextual help was opened from an entry point defined in APP.HELP.CONTEXTUAL.001
  When the user dismisses the help surface
  Then focus returns to the control that opened it
  And the invoking context is unchanged

Scenario: Help topics are organised by task
  Given the help surface is displayed
  When the user reviews its headings
  Then topics are grouped by what the user wants to do
  And no heading names an app feature or screen instead of a task

Scenario: Help surface has no search entry point
  Given the help surface is displayed
  When the user views its top area
  Then no search entry point is available
  And every topic is reachable by scrolling the panel list
  And the underlying view stays mounted

Scenario: Contextual ordering does not change the topic set
  Given contextual help was opened with a relevant topic first
  Then the same sixteen topics are listed
  And the relevant topic is shown first
  And no topic was added or renamed
```

## Example Inputs/Outputs
- Example input: user taps the help button in the Offers header.
- Expected output: a titled sheet with sixteen concise topics grouped by view, in a scrolling list, and a close button.
- Example input: user selects a contextual help affordance from the no-position state.
- Expected output: the same sheet opens with finding deals first, and focus returns to the affordance on dismissal.

## Edge Cases
- Opening help while a search is in flight.
- Long localized help text wrapping without clipping.
- Help open when the presentation mode changes underneath.
- Large text size.
- Contextual help opened from a context whose draft or prompt is still active.
- A search entered while help was opened contextually — matches take precedence while the term is present, and the relevant-topic-first order returns when it is cleared.
- Long localized task headings that wrap at 200 percent text size.

## Non-Functional Constraints
- The help surface shall not block access to the underlying view after dismissal.
- Reorganising topics by task shall preserve the sixteen essential topics and their contextual ordering rule.

## Related Specs
- `APP.TYPOGRAPHY.001`
- `APP.POLISH.UX.001`
- `APP.HELP.SEARCH.001`
- `APP.SHELL.001`
- `APP.SHELL.005`
- `APP.THEME.001`
- `APP.LOCALIZATION.001`
- `APP.ACCESSIBILITY.UX.001`
- `OFFERS.MODE.SWITCH.001`
- `APP.ACCESSIBILITY.UX.003`
- `APP.BOTTOM_SHEET.001`
- `APP.HELP.CONTEXTUAL.001`
- `REPORTS.SHEET.001`
- `ADD.OFFER.LAYOUT.001`
- `ACCOUNT.AUTH.LOGIN.001`
