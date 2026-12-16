# Spec: `OFFERS.DETAIL.ACTIONS.001`

## Metadata
- **Title**: Offer Detail Actions, Status Mirroring and Explicit Completion
- **Version**: `v0.8`
- **Status**: Approved
- **Context/View**: Offer Detail View
- **Priority**: Medium

## Image viewer removal (v0.6)
The full-screen image viewer is removed from the offer detail surface: the detail image is a static visual and presents no viewer. R2 and R10 are retired with it; R1 now defines the image as non-interactive.

## Panel presentation (v0.8)
The offer detail is presented in the shared full-height rising panel that comments and suggestions use (`APP.MODALITY.UNIFICATION.001`), with its grabber, title, close action and drag-to-dismiss. The share action and the overflow actions sheet are retired with it (R11); Report stays on the detail itself.

## Purpose
Keep detail interactions consistent with the offer card while mirroring status and letting the user decide when to leave.

## Preconditions
- User opened an offer detail view.
- Offer has at least one image and valid location data.

## Trigger
- User selects an action on the offer detail surface, or opens it from an offer row or marker.

## Requirements
- `OFFERS.DETAIL.ACTIONS.001-R1`: The offer detail surface shall show the offer image as a static visual: tapping it shall open nothing, and no image viewer shall be presented from that surface. The immersive feed page is not that surface either: there a tap opens nothing and pressing with two fingers clears the page while both fingers remain, as defined by `OFFERS.FEED.IMMERSIVE.001-R63`.
- `OFFERS.DETAIL.ACTIONS.001-R3`: Offer detail view shall include a directions button.
- `OFFERS.DETAIL.ACTIONS.001-R4`: Directions button text shall reflect the user-selected travel mode.
- `OFFERS.DETAIL.ACTIONS.001-R5`: Selecting the directions button shall launch the device default maps application with the configured travel mode and offer destination preloaded.
- `OFFERS.DETAIL.ACTIONS.001-R6`: If native maps application is unavailable, the system shall use browser fallback for directions while preserving the configured travel mode when supported by the provider.
- `OFFERS.DETAIL.ACTIONS.001-R7`: The detail sheet shall mirror any promoted or reported badge shown on the offer card or feed row, and shall show the same reported warning when the offer is reported.
- `OFFERS.DETAIL.ACTIONS.001-R8`: Actions in the detail sheet shall use the canonical vocabulary defined by `OFFERS.ACTIONS.LABELS.001` with the same label, glyph and relative order as on the card and feed.
- `OFFERS.DETAIL.ACTIONS.001-R9`: Completing an action in the detail sheet shall not automatically close the sheet or navigate away; the sheet shall remain until the user selects an explicit completion control such as `Done` or `Close`.
- `OFFERS.DETAIL.ACTIONS.001-R12`: The detail surface shall preview the offer's most recent comments and shall open the comments sheet from its comments section; while the preview loads it shall state that comments are loading, and a failed preview shall not block opening the comments sheet.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Tapping the offer image opens nothing
  Given the user is on offer detail view
  And the offer has an image
  When the user taps the image
  Then no image viewer shall open
  And the detail sheet shall remain as it was

Scenario: User opens directions from offer detail
  Given the user is on offer detail view for an offer with valid location
  And directions mode is configured as car
  When the user taps the directions button
  Then default maps application shall open in car mode for that offer location
  And the directions button text shall reflect car directions

Scenario: Status badges and reported warning are mirrored into the sheet
  Given an offer carries a promoted badge and a reported badge with its warning on the feed row
  When the user opens the detail sheet for that offer
  Then the promoted and reported badges are shown in the sheet
  And the reported warning is shown with the same wording as on the feed row

Scenario: Detail actions stay on the sheet until an explicit completion control
  Given the user is on the detail sheet for an offer
  When the user completes an inline action such as a vote or a report
  Then the sheet remains open
  And no automatic navigation occurs
  And an explicit Done or Close control ends the interaction

Scenario: Comments preview opens the comments sheet
  Given the user is on the detail sheet for an offer with comments
  When the comments section renders
  Then the most recent comment is previewed
  When the user selects See all
  Then the comments sheet opens for that offer
```

## Example Inputs/Outputs
- Example input: Open the detail sheet for a reported and promoted offer.
- Expected output: Both badges and the reported warning appear in the sheet as they did on the feed row.
- Example input: Tap the image of an offer in the detail sheet.
- Expected output: Nothing opens; the sheet stays as it was.

## Edge Cases
- Invalid location disables directions button with visible unavailable state.
- An offer whose status changes while the sheet is open — the mirrored badges follow the offer's current status.
- A reported offer whose warning is longer than the source text at large text sizes.
- An offer with no comments shows the comments section without a preview.
- The comments preview fails to load: the section still opens the comments sheet.

## Non-Functional Constraints
- Detail sheet interaction should feel immediate.

## Related Specs
- `OFFERS.MAP.001`
- `OFFERS.PHOTOS.CAROUSEL.001`
- `APP.NAVIGATION.MODE.001`
- `OFFERS.COMMENTS.001`
- `APP.ACCESSIBILITY.UX.002`
- `APP.ACCESSIBILITY.UX.003`
- `APP.CONTEXT_MENU.001`
- `APP.PERFORMANCE.001`
- `OFFERS.ACTIONS.LABELS.001`
- `OFFERS.LIST.ACTIONS.001`
- `APP.MODALITY.UNIFICATION.001`
- `APP.BOTTOM_SHEET.001`
- `OFFERS.UX.003`
