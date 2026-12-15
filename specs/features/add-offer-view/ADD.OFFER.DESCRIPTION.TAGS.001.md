# Spec: `ADD.OFFER.DESCRIPTION.TAGS.001`

## Metadata
- **Title**: Description Input and Selected Tag Management
- **Version**: `v2.3`
- **Status**: Approved
- **Context/View**: Add Offer View
- **Priority**: High

## Purpose
Automatically create tags from description words of at least three characters — both when a word is finished with a delimiter and when it is the final word the user just typed — and let users manage and remove selected tags instantly.

## Preconditions
- User is on Add Offer view.

## Trigger
- User types description text, finishes a word, finishes editing, taps a detected word, or manages tags.

## Requirements
- `ADD.OFFER.DESCRIPTION.TAGS.001-R1`: The system shall allow entering textual description.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R2`: The system shall detect words in the description and update word/tag candidates instantly while the user types.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R3`: When the user enters a delimiter (whitespace, `.`, `,`, `;`, `:`, `!`, or `?`) after a word whose normalized form has at least 3 characters, the system shall automatically create a tag from that word without requiring a tap.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R4`: When a word of at least 3 normalized characters is the final word of the description, the system shall automatically create a tag from it when editing finishes — either by moving focus away from the description field or by submitting — even when no delimiter was entered.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R5`: The system shall not create a tag from an intermediate partial word while the user is still typing, even if the user pauses between keystrokes.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R6`: The system shall not automatically create a tag from a word whose normalized form has fewer than 3 characters.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R8`: The system shall display the current (selected) tag list below the description field, in the tag section's selected-tags group.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R9`: The system shall allow the user to remove any tag from the current tag list by selecting it. A removed tag shall not be automatically recreated unless the user adds it again explicitly or the description is cleared.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R10`: If a detected word includes a trailing percent symbol (example `50%`), the created tag shall preserve the percent symbol.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R11`: Tag normalization and duplicate handling shall follow the decision table.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R12`: When the description text is erased to empty or whitespace-only, the system shall clear the selected tag list and any automatic-tag tracking state.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R13`: The save action shall require a non-empty description before create-offer or edit-offer submission proceeds.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R14`: The save action shall require at least one selected tag before create-offer or edit-offer submission proceeds.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R15`: When the final word ends with a self-terminating symbol (example `50%`), the system shall create its tag immediately without requiring a delimiter or an editing-finish event.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R17`: The save action shall require a non-empty offer title before create-offer or edit-offer submission proceeds, as bounded by `ADD.OFFER.INPUT.BOUNDS.001-R6`.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R18`: The tag section shall present two named groups in this order: the suggested tags offered for opt-in acceptance, and the selected tag list (including the tags automatically created from the description); the custom tag entry field shall stand below the Offer tags heading and above the suggested group. Each group shall name itself, suggested chips shall carry an explicit add control, selected chips shall carry a removal control, and no group shall state that suggested tags are added automatically.
- `ADD.OFFER.DESCRIPTION.TAGS.001-R19`: The suggested and selected tag chip rows shall wrap chips onto following lines when they exceed the available width, instead of scrolling horizontally or clipping chips.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Completed word becomes a tag automatically
  Given the user is typing the description "Fresh coffee"
  When the user types a space after the word "coffee"
  Then the tag "coffee" shall be created without any tap
  And the tag list shall show "coffee"

Scenario: Final word becomes a tag when editing finishes
  Given the user has typed the description "denims at 50% discount" with the cursor after "discount"
  When the user finishes editing the description
  Then the tag "discount" shall be created automatically
  And the tag list shall show "denims", "50%", and "discount"

Scenario: Partial words are not tagged while typing
  Given the user is typing the word "discount" one letter at a time
  When the user pauses after "dis" and after "discon"
  Then no tag shall be created for "dis" or "discon"
  And only the completed word "discount" shall be created when editing finishes

Scenario: Self-terminating final word is tagged immediately
  Given the user typed "denims at 50%" without a trailing delimiter
  When the word "50%" is detected
  Then the tag "50%" shall be created immediately

Scenario: Short words are ignored by automatic tag creation
  Given the user is typing the description "an"
  When the user types a space after the word "an"
  Then no tag shall be created for "an"

Scenario: Preserve percent symbol in automatically created numeric tags
  Given the user is typing the description "All drinks 50%"
  When the user finishes editing the description
  Then the tag "50%" shall be created

Scenario: Duplicate automatically created tag is ignored
  Given the tag list already includes "coffee"
  When the user types "Coffee " in the description
  Then no duplicate tag shall be added

Scenario: Removed tag is not recreated automatically
  Given the description "coffee near" produced the tags "coffee" and "near"
  When the user removes the tag "coffee"
  And the user continues typing or finishes editing the description
  Then the tag "coffee" shall not be recreated automatically

Scenario: Remove selected tag
  Given the tag list includes "coffee"
  When the user removes the tag "coffee"
  Then the tag list shall no longer show "coffee"

Scenario: Clearing description removes selected tags
  Given the selected tag list includes "coffee" and "discount"
  When the user erases the description text completely
  Then the selected tag list shall be empty

Scenario: Save is blocked when description is empty
  Given the selected tag list includes "coffee"
  And the description is empty or whitespace-only
  When the user submits save
  Then the system shall block submission
  And the system shall show a description-required validation error

Scenario: Save is blocked when no tags are selected
  Given the description is "Fresh coffee near station"
  And the selected tag list is empty
  When the user submits save
  Then the system shall block submission
  And the system shall show a tag-required validation error

Scenario: Tag section groups suggested tags and selected tags
  Given the description "denims 50% discount" produced the tags "denims", "50%" and "discount"
  And related tags are offered from the selected language dictionary
  When the tag section renders
  Then the selected tags shall stand under their own heading with a removal control on each chip
  And the suggested tags shall stand under their own heading with an explicit add control on each chip
  And the tag entry field shall stand below the Offer tags heading and above the suggested group
  And no group shall state that suggested tags are added automatically

Scenario: Tag rows wrap instead of scrolling
  Given selected tags that exceed one line of width
  When the tag section renders
  Then chips continue on following lines within the section
  And no chip is clipped or hidden behind horizontal scrolling
```

## Example Inputs/Outputs
- Example input: User types `a COFFEE 50% ` (each word followed by a space).
- Expected output: Tags `coffee` and `50%`; the one-character word `a` is ignored.
- Example input: User types `denims 50% discount` and finishes editing without a trailing space.
- Expected output: Tags `denims`, `50%`, and `discount` — the final word becomes a tag too.
- Example input: User removes the tag `coffee` and keeps typing.
- Expected output: The tag `coffee` stays removed until it is explicitly added again or the description is cleared.

## Edge Cases
- A word is auto-tagged after a delimiter, or as the final word when editing finishes; no tag is created for intermediate partial words while typing continues.
- Normalized words of 1 or 2 characters are skipped by automatic tagging; they can still be entered through the custom tag entry field.
- Trailing percent symbols are preserved (example `50%`) and make a final word self-terminating, so its tag is added immediately.
- Automatically created tags appear in the selected tag list as the description changes; there is no separate detected-words list.
- Removing a tag does not change the description and does not trigger automatic re-creation.
- Clearing the description clears selected tags and automatic-tag tracking state so no stale tag state remains.
- Description-required and tag-required validation applies before both create-offer and edit-offer submission.

## Non-Functional Constraints
- Tag actions should provide immediate visual feedback.
- Suggested tags are presented as opt-in chips with an add control; selected tags carry a removal control.

## Related Specs
- `ADD.OFFER.LAYOUT.001`
- `ADD.OFFER.TAGS.SUGGESTIONS.001`
- `OFFERS.SEARCH.001`
- `APP.ACCESSIBILITY.UX.003`
- `ADD.OFFER.UX.001`
- `ADD.OFFER.INPUT.BOUNDS.001`
- `ADD.OFFER.TAG.LIMIT.001`
