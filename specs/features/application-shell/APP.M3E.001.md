# Spec: `APP.M3E.001`

## Metadata
- **Title**: M3E Android Source-of-Truth Presentation
- **Version**: `v1.38`
- **Status**: Approved
- **Context/View**: Application Shell / all Android views
- **Priority**: High

## Purpose
One-line intent. Android views reproduce the approved M3E Canvas design in `m3e-build/design.json` exactly while preserving app functionality, privacy, localization, accessibility, and adaptive behavior.

## Preconditions
- `m3e-build/design.json` is the authoritative M3E Canvas design source generated from `m3e-build/build.mjs` and `m3e-build/screens-*.mjs`.
- The listed frame `id`, `name`, part order, labels, supporting text, icons, selected state, sizes, variants, snackbars, dialogs, sheets, navigation, and scenario states are part of the requested design.
- Approved behavioral requirements in related specs remain in force; exact presentation does not remove required functionality, privacy, localization, accessibility, keyboard, back, offline, or error behavior.

## Trigger
- A user opens, updates, or reviews any listed Android view or scenario.
- The app adapts a listed M3E Canvas frame to real app data and native Android behavior.

## Requirements
- `APP.M3E.001-R1`: On Android, each listed frame shall preserve the `m3e-build/design.json` frame `id`, `name`, structure, part order, visible labels, supporting text, icons, selected state, progress value, action order, action variant, navigation destinations, navigation selected destination, snackbar/action, dialog/sheet content, and scenario state; no extra invented content shall replace the listed design.
- `APP.M3E.001-R2`: Sizing and placement in `m3e-build/design.json` shall be treated as design intent for the 412×892 phone frame and adaptive tablet/landscape frames; controls shall remain usable at 48dp minimum and safe-area and keyboard safe.
- `APP.M3E.001-R3`: Functionality shall be adapted to the app: listed labels that are user-facing shall remain exactly as supplied in the default English presentation; localized presentations shall preserve meaning and structure through localization resources; real data shall replace placeholder text/images; native maps, camera, photos, favorites, votes, comments, reports, suggestions, drafts, settings, help, and navigation shall remain operable.
- `APP.M3E.001-R4`: Every listed loading, empty, filtered-empty, no-position, offline, error, reported, validation, undo, draft, confirmation, guest, help, photo, adaptive, and completion scenario shall be implemented as a user-visible state with recovery where applicable. Loading presentations shall reuse the loaded presentation's own frame and controls at their designed positions — header, Feed/Map switch, filter pills and create action are the real controls, in the same shapes as loaded — with only the content area in skeleton form (the full-bleed photo area, the action rail and the description lines in the feed; the map slot and list area in the map), never a separate set of approximated controls at shifted positions. The `st_loading_immersive` and `st_loading_map` frames remain in the design set as the skeleton content reference.
- `APP.M3E.001-R5`: No listed Android view shall expose raw `lat`/`lng`, raw coordinates, raw user identifiers, raw offer identifiers as input, secrets, or provider identifiers; location shall use resolved user-facing descriptions; coordinate privacy in `OFFERS.FEED.IMMERSIVE.001`, `ADD.OFFER.LOCATION.001`, and `ADD.OFFER.LOCATION.003` remains in force.
- `APP.M3E.001-R6`: System back, gesture back, sheet dismissal, dialog cancel, focus return, status announcements, TalkBack labels, roles, states, contrast, dark mode, dynamic color, Remove animations, and spring motion shall be preserved or improved; nothing in exact presentation may weaken an approved accessibility requirement.
- `APP.M3E.001-R7`: When older approved wording conflicts with `m3e-build/design.json`, `m3e-build/design.json` wins for Android presentation; related behavioral requirements remain unless superseded by an approved spec update.
- `APP.M3E.001-R8`: The 46 frames listed below are the complete Android M3E view set for this change; screens sharing a name are one responsive screen at multiple widths; adaptive phone landscape and tablet frames shall not create separate functionality. There is no guest-only offers frame: guests use the immersive feed and standard map frames with the guest indication of `OFFERS.GUEST.001-R8/R14`.
- `APP.M3E.001-R9`: Functionality that an approved behavioral requirement demands but the frame does not depict shall remain available on that frame's view; it shall be placed after the listed parts it belongs to, using the same Material 3 structure, and shall not insert, reorder, remove or rename a listed part. When the affordance's own approved requirement fixes its position, that position shall govern and no listed part shall be moved to accommodate it.
- `APP.M3E.001-R10`: The shared bottom navigation shall remain the app's own chrome: where a view already presents the app's shared footer, the matching frame's designed bottom navigation part shall not be drawn, and no view shall show two footers.
- `APP.M3E.001-R11`: The `ac_login` frame is the first approved reference view of the desired M3E UI/UX and its true design: its authored backdrop, reference lockup, filled fields, action order and fixed colors in `design.json` shall be preserved exactly on Login in the light appearance, and the same frame shall present the designed dark authored counterpart of `APP.THEME.001-R23` (deep charcoal surfaces, tonal fields, orange primary actions, dark green/mint accents, dark backdrop variant) in the dark appearance, as defined by `APP.THEME.001-R21` and `APP.BRAND.001-R11`; there is no separate login validation frame — a failed sign-in is presented in place on `ac_login` (`ACCOUNT.AUTH.LOGIN.001-R16`). The `of_map` frame adopts the same reference design for the standard Offers presentation (authored backdrop, filled filter pills, tinted offer cards with the existing position indicator and no favorite heart on the card, and the orange create action), with amp-stories/location-pin icons on the Feed/Map segments, no settings icon in the filter row, and the header help control in a filled circular chip. Promoted offers keep the first positions under the Promoted heading; their cards carry the same red pill marker as the feed frame, under the distance and availability line so the card's photo and layout stay intact, and their businesses' map pins are red. The immersive `of_feed` frame adopts the same reference controls over its full-bleed photo: the segmented switch, the pale-blue help chip, cream filter pills, the pale rail buttons and the orange create action. Its promoted marker is a red pill in the filter-pill design, sitting over the text overlay with a small gap above it. The `sh_fav_empty` frame adopts the same reference design over the Favorites panel: authored backdrop, heart and bag illustrations with sparkle marks, centered title/hint and encouragement texts, the keep-exploring divider and the orange browse action. The `sh_favorites` list adopts the same standard Offers card design with its scroll-edge indicator pills. The offer detail adopts the same reference design over its panel: authored backdrop colors, peach description and comments cards, mint availability card, peach favorite pill and the orange directions action; its promoted marker is the feed's red pill. The `ad_step_photo` frame adopts the same reference design over the Add Offer panel: authored backdrop, the rose back chip, the orange progress segment, the stacked-photo illustration placeholder with its camera badge and empty-state text, and the orange/mint photo actions. The `ad_step_place` and `ad_step_details` frames adopt the same reference design: rose back chip, orange progress segment, and the Back and primary actions side by side in one action row, and on Details the title field, description counter, tags, and the visible-to-others notice above the create action. The shared components first presented in these views are the final design app-wide: wherever the floating pill bottom menu (`APP.SHELL.001-R44`), the circular help chip, or the Feed/Map segmented switch appears, it shall use that same design. The circular buttons at the top of every window use the same alternating chip fills: the help control in pale blue and the back and close controls in rose. Every other view presents the same authored backdrop behind its canvas — the account, add-offer, search, comments, help-search, suggestions, reports and shared state views included — except the immersive feed frames (`of_feed`, `st_loading_immersive`), whose full-bleed offer photo is the background, and the scrim-overlay frames (`sh_help`, `sh_onboarding`, `of_sign_in_guard`, `ac_avatar_picker`), the status surfaces (`of_detail_status`, `of_undo_status`) and the views that already draw the authored backdrop themselves (`ac_login`, `ac_register`, `of_map`, `sh_favorites`, `sh_fav_empty`), which keep showing the view beneath or their own authored backdrop. The help surface presents on the shared rising panel like suggestions and search, with a scrollable topic list inside it; the `sh_help` and `sh_help_search` frames' content is carried into that panel rather than drawn as separate full-window surfaces, and the panel carries no search entry point.

- `APP.M3E.001-R12`: A frame shall be drawn at its settled geometry from its first presentation on a view: the host size and system insets used to scale the canvas shall be the values that stand once layout settles, and no control shall change size after the frame has been presented. A provisional scale computed before the host is measured, or insets that arrive after the first presentation, shall not be painted.

- `APP.M3E.001-R13`: Transitions between views shall animate: the sign-in/create-account pair shall slide directionally with the navigation direction (push forward to create-account, pop back to sign-in), tab destination changes shall cross-fade with the shared panel spring motion, and modal presentation shall animate; no view change shall be an unanimated cut. Within-view content changes that replace the presented content — the Feed/Map presentation, the feed offer, the Add Offer step, and the account destination — shall cross-fade with the same motion, honoring reduced-motion preferences by presenting without animation.

- `APP.M3E.001-R14`: No standing state shall be blank. Every empty, filtered-empty, no-position, offline, error, loading, validation, guest, reported and completion scenario shall present its designed content over the authored backdrop with a hero illustration or a skeleton preview of the content it stands in for, a title and hint where the design carries them, and its recovery action, with per-appearance colors (the authored light colors in light appearance and the dark counterpart of `APP.THEME.001-R23` in dark appearance) and identical structure in both; a text-only standing state shall not be presented. Hero illustrations are drawn as frame extras in the `sh_fav_empty` pattern of R11 from the authored state illustration set and are decorative for accessibility. Loading scenarios preview their result layout as skeletons, never a blank band; a failed load shall state the failure in its own surface with a retry and shall never present as the empty state. Transient outcomes remain snackbars: the `of_undo_status` surface is bound into the standing frame's designed snackbar. The dialog frames (`ad_draft_recovery`, `ad_exit_confirm`, `fb_report_confirm`) are executed through the shared Material 3 dialog carrying their designed copy, title and actions.

- `APP.M3E.001-R15`: The completion views (`fb_suggest_done`, `fb_report_done`, `ad_created`) shall present their title and supporting text inside a colored container with a leading icon over the authored backdrop, with the designed actions below the container; the designed text parts stand down in favor of the container.

## Android M3E frames (46)
The `ac_owned_actions` frame (C9) is retired from this view set: each owned-offer card in My offers carries its own Edit and Remove controls, so no intermediate actions destination is presented.
| Frame `id` | `name` | View |
|---|---|---|
| `of_feed` | `O1 · Feed (immersive)` | Offers |
| `of_map` | `O2 · Map (standard)` | Offers |
| `of_search` | `O3 · Search` | Offers / Search |
| `of_detail` | `O4 · Detail` | Offers |
| `st_comments` | `O5 · Comments` | Offers |
| `of_sign_in_guard` | `O7 · Sign-in guard` | Offers / Account |
| `of_no_results` | `O9 · No results (filtered)` | Offers |
| `of_empty` | `O10 · No offers (empty)` | Offers |
| `of_no_position` | `O11 · Location unavailable` | Offers / Shell |
| `st_loading_immersive` | `O12 · Loading (immersive)` | Offers |
| `st_loading_map` | `O12b · Loading (map)` | Offers |
| `st_offline` | `O13 · Offline` | Offers / Shell |
| `st_error` | `O14 · Load error` | Offers / Shell |
| `st_reported` | `O15 · Reported offer` | Offers |
| `of_undo_status` | `O16 · Undo status` | Offers |
| `of_detail_status` | `S6 · Detail status` | Offers |
| `sh_favorites` | `H2 · Favorites` | Favorites |
| `sh_fav_empty` | `H3 · Favorites empty` | Favorites |
| `sh_fav_error` | `H3b · Favorites error` | Favorites |
| `sh_onboarding` | `H1 · First run` | Shell |
| `sh_help` | `H4 · Help` | Shell |
| `sh_help_search` | `H5 · Help search` | Shell |
| `ad_step_photo` | `A1 · Add Offer — Photo` | Add Offer |
| `ad_add_photo` | `A3 · Take photo` | Add Offer |
| `ad_step_place` | `A5 · Add Offer — Place` | Add Offer |
| `ad_step_details` | `A6 · Add Offer — Details` | Add Offer |
| `ad_add_validation` | `A7 · Validation` | Add Offer |
| `ad_draft_recovery` | `A8 · Resume draft` | Add Offer |
| `ad_exit_confirm` | `A9 · Discard draft` | Add Offer |
| `ad_edit` | `A10 · Edit Offer` | Add Offer |
| `ad_created` | `A11 · Offer published` | Add Offer |
| `ac_login` | `C1 · Login` | My Account |
| `ac_register` | `C2 · Register` | My Account |
| `ac_profile` | `C4 · Profile` | My Account |
| `ac_avatar_picker` | `C5 · Avatar picker` | My Account |
| `ac_settings` | `C6 · Settings` | My Account |
| `ac_my_offers` | `C8 · My offers` | My Account |
| `ac_my_offers_empty` | `C8b · My offers empty` | My Account |
| `fb_suggest` | `S1 · Suggestion form` | Suggestions |
| `fb_suggest_done` | `S2 · Suggestion sent` | Suggestions |
| `fb_report` | `S3 · Report offer` | Reports |
| `fb_report_confirm` | `S4 · Confirm report` | Reports |
| `fb_report_done` | `S5 · Report recorded` | Reports |
| `adp_landscape` | `D1 · Offers landscape` | Offers adaptive |
| `adp_tablet` | `D2 · Offers tablet` | Offers adaptive |
| `adp_add_tablet` | `D3 · Add Offer tablet` | Add Offer adaptive |

## Acceptance Criteria (BDD)
```gherkin
Scenario Outline: Android view matches M3E source frame
  Given the Android app is using the approved `m3e-build/design.json` source
  And the M3E source contains frame `<frame_id>` named `<name>`
  When the `<name>` view or scenario is shown
  Then the view shall preserve the source frame `id`, `name`, structure, order, labels, supporting text, icons, selected state, progress, action order, action variants, navigation, snackbar/action, dialog/sheet content, sizing intent, and scenario state
  And real app data shall replace placeholders without adding invented content
  And related approved behavior, localization, privacy, accessibility, keyboard, back, offline, error, undo, and adaptive requirements shall remain satisfied

  Examples:
    | frame_id | name |
    | `of_feed` | `O1 · Feed (immersive)` |
    | `of_map` | `O2 · Map (standard)` |
    | `of_search` | `O3 · Search` |
    | `of_detail` | `O4 · Detail` |
    | `st_comments` | `O5 · Comments` |
    | `of_sign_in_guard` | `O7 · Sign-in guard` |
    | `of_no_results` | `O9 · No results (filtered)` |
    | `of_empty` | `O10 · No offers (empty)` |
    | `of_no_position` | `O11 · Location unavailable` |
    | `st_loading_immersive` | `O12 · Loading (immersive)` |
    | `st_loading_map` | `O12b · Loading (map)` |
    | `st_offline` | `O13 · Offline` |
    | `st_error` | `O14 · Load error` |
    | `st_reported` | `O15 · Reported offer` |
    | `of_undo_status` | `O16 · Undo status` |
    | `of_detail_status` | `S6 · Detail status` |
    | `sh_favorites` | `H2 · Favorites` |
    | `sh_fav_empty` | `H3 · Favorites empty` |
    | `sh_fav_error` | `H3b · Favorites error` |
    | `sh_onboarding` | `H1 · First run` |
    | `sh_help` | `H4 · Help` |
    | `sh_help_search` | `H5 · Help search` |
    | `ad_step_photo` | `A1 · Add Offer — Photo` |
    | `ad_add_photo` | `A3 · Take photo` |
    | `ad_step_place` | `A5 · Add Offer — Place` |
    | `ad_step_details` | `A6 · Add Offer — Details` |
    | `ad_add_validation` | `A7 · Validation` |
    | `ad_draft_recovery` | `A8 · Resume draft` |
    | `ad_exit_confirm` | `A9 · Discard draft` |
    | `ad_edit` | `A10 · Edit Offer` |
    | `ad_created` | `A11 · Offer published` |
    | `ac_login` | `C1 · Login` |
    | `ac_register` | `C2 · Register` |
    | `ac_profile` | `C4 · Profile` |
    | `ac_avatar_picker` | `C5 · Avatar picker` |
    | `ac_settings` | `C6 · Settings` |
    | `ac_my_offers` | `C8 · My offers` |
    | `ac_my_offers_empty` | `C8b · My offers empty` |
    | `fb_suggest` | `S1 · Suggestion form` |
    | `fb_suggest_done` | `S2 · Suggestion sent` |
    | `fb_report` | `S3 · Report offer` |
    | `fb_report_confirm` | `S4 · Confirm report` |
    | `fb_report_done` | `S5 · Report recorded` |
    | `adp_landscape` | `D1 · Offers landscape` |
    | `adp_tablet` | `D2 · Offers tablet` |
    | `adp_add_tablet` | `D3 · Add Offer tablet` |
```

```gherkin
Scenario: Immersive feed exposes the comments action
  Given an authenticated user views an offer in the Android immersive feed
  When the user inspects the offer action rail
  Then a comments action shall be offered above the favorite action as `OFFERS.COMMENTS.001-R1` fixes
  And the listed rail parts and the Create action shall keep their designed positions
  And selecting the comments action shall open the `st_comments` sheet

Scenario: Comments presentation is consistent across Offers presentations on Android
  Given an Android user opens comments from the immersive feed, the offer detail, or an offer card in the map presentation
  When the comments section opens
  Then it shall be presented through the same `st_comments` frame

Scenario: The shared footer appears exactly once on a standard view
  Given an Android standard view presents the app's shared footer
  And the matching M3E frame draws a designed bottom navigation part
  When the view is shown
  Then the designed bottom navigation part shall not be drawn
  And the app's shared footer shall be the only footer on screen
```

## Example Inputs/Outputs
- Example input: M3E frame `ac_login` / `C1 · Login`.
- Expected output: titleless app bar, exact ordered elements, `Sign in`, `Create an account`, appropriate required app functionality, no raw coordinates/secrets, Android accessibility, localized default English text, and no invented extra content.
- Example input: M3E frame `of_feed` / `O1 · Feed (immersive)`.
- Expected output: full-bleed photo, floating chrome, Feed/Map tabs, filters, right action rail, carousel, text overlay, Create, snackbar, shared bottom navigation; no `lat`/`lng`.
- Example input: a 412×892 phone frame, a 412×892 landscape adaptive frame, or a 1280×800 tablet adaptive frame.
- Expected output: same functionality and source structure, responsive layout, safe-area and keyboard safe.

## Edge Cases
- The Login reference design of R11 does not follow dynamic color (`APP.THEME.001-R21`); switching appearance on Login swaps between its light authored colors and its dark authored counterpart (R23) with structure unchanged, and leaving restores the themed scheme on other views.
- An undepicted affordance whose own approved requirement fixes its placement follows that placement without moving, displacing or colliding with any listed part; the "after the listed parts" default of `APP.M3E.001-R9` governs only when no specific placement is approved.
- The designed `map` and `camera` items are drawn on Android by hosting the app's real native view at the designed slot geometry (the Offers map stays the native Google Maps view of `OFFERS.MAP.STACK.001`/`OFFERS.MAP.001-R4/R5`); no alternate renderer is introduced and the slot keeps its designed size and position.
- A designed transient snackbar item is bound from the view's status notice and is hidden while no notice stands; the design's snackbar text is an example of transient status, not a permanent frame part.
- The `of_map` list rows are the whole offers list sorted promoted-first (`OFFERS.FEED.PROMOTED.001-R2`); the designed "Promoted" label heads that section and is shown only while promoted offers exist (`OFFERS.FEED.PROMOTED.001`); when the list outgrows the designed rows it scrolls inside the designed area and no offer is hidden.
- A header help control required by `APP.HELP.001-R1` on a frame whose top app bar carries no action of its own is offered in the app bar's action slot (`APP.M3E.001-R9`), opening the single help surface; a state frame whose own design fixes a bar action (for example the no-position help) keeps that action and opens the topic its contextual requirement fixes.
- The `of_search` distance select carries the current coverage value as its supporting text (`OFFERS.FILTER.SIMPLIFICATION.001-R1`); the design's `Applies immediately` hint is presented with the selectable distance options, which follow `APP.SEARCH.INTERACTION.001-R10/R11` as a Material 3 radio control.
- A listed affordance without an app capability (the voice microphone in the `of_search` search bar) shall not be drawn as an interactive control.
- When the accelerator lists outgrow the frame's designed slots (more than three recent searches or more than two saved presets), the band scrolls inside the designed area and no entry is hidden.
- Real data is longer than placeholder text; localize; preserve order and meaning; wrap; do not hide required actions.
- Real data is missing; use approved empty state; never invent fake offers, users, coordinates, photos, or provider data.
- Loading, empty, filtered-empty, no-position, offline, error, validation, reported, undo, draft, confirmation, guest, photo, and completion states.
- Dark mode, dynamic color, reduced motion, TalkBack, keyboard, IME, system back, sheet dismissal, focus return.
- No network, no location permission, no camera permission, no photo, no favorite/session permission, no report permission, no app capability for a listed action; degrade per related approved spec without hiding the source design structure unnecessarily.
- Screen shares a name at two widths; build responsively, not as separate functionality.

## Non-Functional Constraints
- Minimum 48dp touch targets; 4dp spacing baseline; safe-area and keyboard safe; no hardcoded user-facing strings; no raw coordinates; no secrets.
- Dark mode and dynamic color; Remove animations honored; spring motion; accessible names, roles, states; contrast.
- Exact source matching must not reduce performance; long lists remain virtualized; maps/camera remain native; no provider switches.

## Related Specs
- `APP.MOTION.001`
- `APP.PLATFORM.CHROME.001`
- `APP.THEME.001`
- `APP.THEME.005`
- `APP.NAVIGATION.MODE.001`
- `APP.TYPOGRAPHY.001`
- `APP.LOCALIZATION.001`
- `APP.ACCESSIBILITY.UX.001`
- `APP.ACCESSIBILITY.UX.002`
- `APP.ACCESSIBILITY.UX.003`
- `APP.RESILIENCE.UX.001`
- `APP.SHELL.001`
- `OFFERS.FEED.IMMERSIVE.001`
- `OFFERS.FEED.RESPONSIVE.001`
- `OFFERS.LAYOUT.001`
- `OFFERS.SEARCH.001`
- `OFFERS.COMMENTS.001`
- `OFFERS.FAVORITES.001`
- `ADD.OFFER.LAYOUT.001`
- `ADD.OFFER.LOCATION.001`
- `ADD.OFFER.LOCATION.003`
- `ACCOUNT.AUTH.LOGIN.001`
- `ACCOUNT.AUTH.REGISTER.001`
- `ACCOUNT.PROFILE.001`
- `SUGGESTIONS.SUBMIT.001`
- `REPORTS.SHEET.001`
- `REPORTS.SUBMIT.001`