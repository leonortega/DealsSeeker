# Spec: `OFFERS.COMMENTS.001`

## Metadata
- **Title**: Offer Comments
- **Version**: `v1.13`
- **Status**: Approved
- **Context/View**: Offers View (immersive feed and offer detail view)
- **Priority**: Medium

## Purpose
Allow users to read plain-text comments attached to an offer and authenticated users to publish them, each comment shown with the author identity and avatar.

## Preconditions
- An offer is being viewed.
- Publishing additionally requires an authenticated user.

## Trigger
- User selects the comments action for an offer.

## Requirements
- `OFFERS.COMMENTS.001-R1`: The immersive offer panel shall expose a comments action positioned above the favorite action.
- `OFFERS.COMMENTS.001-R2`: The offer list card and the offer detail view shall expose a comments action positioned after the favorite and directions actions.
- `OFFERS.COMMENTS.001-R3`: Selecting the comments action shall open a comments section for the selected offer.
- `OFFERS.COMMENTS.001-R4`: The comments section shall list the comments published for the selected offer, ordered from oldest to newest.
- `OFFERS.COMMENTS.001-R5`: Each comment shall display the author display name, the author avatar, the plain-text body, and the publication timestamp.
- `OFFERS.COMMENTS.001-R6`: The comments section shall provide a text input and a publish action for authenticated users; a guest sees the comments without a composer as defined in `OFFERS.GUEST.001-R13`.
- `OFFERS.COMMENTS.001-R7`: Publishing a comment shall associate the comment with the authenticated user and the selected offer, and the new comment shall be persisted and displayed.
- `OFFERS.COMMENTS.001-R8`: The system shall reject a comment whose body is empty or consists only of whitespace, and shall not publish it.
- `OFFERS.COMMENTS.001-R9`: The comments section shall show a non-error empty state when the offer has no comments.
- `OFFERS.COMMENTS.001-R10`: The comments section shall show a recoverable error state when comments cannot be loaded or published, keeping the user in the comments section.
- `OFFERS.COMMENTS.001-R11`: Comments shall be visible to every user who can see the offer, including a guest as defined in `OFFERS.GUEST.001-R13`; publishing requires authentication as defined in R7.
- `OFFERS.COMMENTS.001-R12`: The comments section shall not expose offer coordinates.
- `OFFERS.COMMENTS.001-R13`: The comments action shall use the same colors and button styling as the offer actions of the classic offers view.
- `OFFERS.COMMENTS.001-R14`: The comments section shall load comments progressively and expose the paging affordance defined in `OFFERS.COMMENTS.PAGINATION.001`.
- `OFFERS.COMMENTS.001-R15`: The comment body input shall display a live counter in `<current>/120` form and shall accept at most 120 characters, as specified in `APP.TEXTCOUNTER.001`.
- `OFFERS.COMMENTS.001-R16`: The comments section shall rise from the bottom of the window with an entrance animation and stop just below the top of the window as a surface with rounded top corners and a grabber line centered at its top edge, showing the section title and a close action in its top app bar.
- `OFFERS.COMMENTS.001-R17`: The empty state shall be centered in the comments list area when the offer has no comments.
- `OFFERS.COMMENTS.001-R18`: The comment composer shall present a growing rounded input on a coloured filled background with no avatar beside it, shall keep the live counter at the left below the input, grow the input as the body wraps, and stay flush above the keyboard while the input is focused.
- `OFFERS.COMMENTS.001-R19`: The comment input shall request the keyboard's send action, and activating it shall publish the comment when the body is not empty (R8); the composer shall not add a separate publish button.
- `OFFERS.COMMENTS.001-R20`: A comment authored by the signed-in user shall offer `Edit` and `Remove` text actions; a comment by another user shall offer neither.
- `OFFERS.COMMENTS.001-R21`: Editing an own comment shall load its body into the composer, and sending shall replace that comment's body in place, keeping the 120-character cap and the non-empty rule (R8, R15), without adding a second comment; selecting `Edit` again on the comment being edited shall cancel editing and clear the composer.
- `OFFERS.COMMENTS.001-R22`: Removing an own comment shall delete it and drop it from the list; when removal fails, the comment shall stay and a recoverable status shall be shown.
- `OFFERS.COMMENTS.001-R23`: Dragging the top app bar down shall move the surface with the gesture; releasing past the dismissal threshold, or with enough downward speed, shall close the surface with the exit animation (R16) and keep the offer open, while a shorter drag shall return the surface to rest.
- `OFFERS.COMMENTS.001-R24`: While comments load, the sheet shall preview the list as skeleton rows and shall not present a blank band; with no comments it shall present the illustrated empty state; when a load fails it shall state the failure in the sheet with a retry action that reloads the comments, never a silent empty list (`APP.M3E.001-R14`).
- `OFFERS.COMMENTS.001-R25`: Publishing, editing and removing an own comment shall each show their success status message with one undo action as defined by `APP.FEEDBACK.001`; undoing a publish shall remove the published comment, undoing an edit shall restore the previous body, and undoing a removal shall post the removed body again.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Comments action is available in the immersive offer panel
  Given an authenticated user views an offer in the immersive feed
  When the user inspects the offer action panel
  Then a comments action shall be available above the favorite action

Scenario: Comments action is available in the offer detail view
  Given an authenticated user opens an offer in the offer detail view
  When the user inspects the offer actions
  Then a comments action shall be available after the directions action

Scenario: Comments action is available in the offer list card
  Given an authenticated user views an offer card in the offers list
  When the user inspects the card actions
  Then a comments action shall be available after the favorite action and the directions action

Scenario: User opens the comments section
  Given an authenticated user views an offer
  When the user selects the comments action
  Then the comments section for that offer shall be shown
  And each existing comment shall show the author name, author avatar, body, and timestamp

Scenario: User publishes a comment
  Given an authenticated user has the comments section open for an offer
  When the user types a comment body and publishes it
  Then the comment shall be saved for that user and offer
  And the comment shall be shown in the comments list

Scenario: User publishes an empty comment
  Given an authenticated user has the comments section open for an offer
  When the user publishes without entering a body
  Then the comment shall not be published
  And the comments section shall show a recoverable validation state

Scenario: Offer has no comments
  Given an authenticated user opens the comments section for an offer without comments
  Then the comments section shall show a non-error empty state

Scenario: Comments fail to load
  Given an authenticated user opens the comments section for an offer
  And comments cannot be loaded
  Then the comments section shall show a recoverable error state

Scenario: Immersive comments action matches the classic view styling
  Given an authenticated user views an offer in the immersive feed
  When the user inspects the offer action panel
  Then the comments action shall use the same colors and button styling as the offer actions of the classic offers view

Scenario: User loads the next page of comments
  Given an authenticated user has the comments section open for an offer
  And the offer has more comments than fit in a single page
  When the user requests the next page of comments
  Then the additional comments shall be appended to the comments list
  And the comments shall remain ordered from oldest to newest
  And no comment shall be shown twice

Scenario: Comment body counter tracks typing and stops at 120
  Given an authenticated user has the comments section open for an offer
  When the user types 10 characters into the comment body
  Then the counter shows "10/120"
  When the body reaches 120 characters
  Then the input accepts no further characters
  And the counter shows "120/120"

Scenario: The comments surface rises from the bottom to just below the top
  Given an authenticated user opens the comments section for an offer
  Then the comments surface enters from the bottom of the window with an animation
  And it stops just below the top of the window with rounded top corners
  And a grabber line is centered at its top edge
  And its top app bar shows the section title and a close action
  When the user activates the close action
  Then the surface leaves towards the bottom and the offer stays open

Scenario: Dragging the top app bar down past the threshold dismisses the surface
  Given an authenticated user has the comments section open for an offer
  When the user drags the top app bar down past the dismissal threshold
  Then the surface follows the drag and leaves towards the bottom with an animation
  And the offer stays open

Scenario: A short drag returns the surface to rest
  Given an authenticated user has the comments section open for an offer
  When the user drags the top app bar down and releases before the dismissal threshold
  Then the surface returns to its resting position
  And the comments section stays open

Scenario: The empty state is centered
  Given an authenticated user opens the comments section for an offer without comments
  Then the empty state is centered in the comments list area

Scenario: The composer grows and stays above the keyboard
  Given an authenticated user has the comments section open for an offer
  Then the composer presents the input on a coloured filled background with no avatar beside it
  And the live counter is at the left below the input
  When the user focuses the input and the keyboard opens
  Then the composer stays flush above the keyboard
  When the body wraps onto another line
  Then the input grows by that line
  And the keyboard offers a send action instead of a separate publish button
  When the user activates the keyboard send action with a non-empty body
  Then the comment is published

Scenario: Owner actions appear only on the user's own comments
  Given an authenticated user opens the comments section
  And the list contains one comment by that user and one by another user
  Then only the user's own comment offers Edit and Remove
  And the other user's comment offers neither

Scenario: The owner edits a comment
  Given the user's own comment is shown
  When the user selects Edit
  Then the comment body is loaded into the composer
  When the user changes the body and activates the keyboard send action
  Then the comment is replaced with the new body
  And no second comment is added
  When the user selects Edit again on that comment
  Then editing is cancelled and the composer is cleared

Scenario: The owner removes a comment
  Given the user's own comment is shown
  When the user selects Remove
  Then the comment is deleted and dropped from the list

Scenario: Publishing a comment can be undone
  Given an authenticated user has the comments section open for an offer
  When the user publishes a comment
  Then a published message with one undo action shall be shown
  When the user selects undo
  Then the published comment shall be removed from the list

Scenario: Editing and removing a comment can be undone
  Given the user's own comment is shown
  When the user edits it and the save succeeds
  Then an updated message with one undo action shall be shown
  When the user selects undo
  Then the previous body shall be shown again
  When the user removes the comment and selects undo on the removed message
  Then the comment body shall be posted again
```

## Example Inputs/Outputs
- Example input: open the comments section of an offer that has two published comments.
- Expected output: a list of two comments, oldest first, each with author display name, avatar, body text and publication timestamp.
- Example input: publish the body `Great price` for an offer as an authenticated user.
- Expected output: a saved comment for that user and offer, shown at the end of the comments list.

## Edge Cases
- Comments fail to load: a recoverable error state is shown and the section stays open.
- Comments fail to publish: the typed body is preserved and a recoverable error state is shown.
- The offer is deleted while the comments section is open: the section shows a recoverable error state.
- Comment bodies are plain text and shall be rendered as text, never as markup.

## Non-Functional Constraints
- Comments shall load without exposing raw coordinates.
- The comments section shall remain usable on narrow viewports.

## Related Specs
- `APP.MODALITY.UNIFICATION.001`
- `OFFERS.GUEST.001`
- `APP.TEXTCOUNTER.001`
- `ACCOUNT.PROFILE.AVATAR.001`
- `OFFERS.COMMENTS.PAGINATION.001`
- `OFFERS.DETAIL.ACTIONS.001`
- `OFFERS.IMMERSIVE.001`
- `OFFERS.LIST.ACTIONS.001`
- `OFFERS.FEED.IMMERSIVE.001`
- `APP.THEME.001`
- `APP.ACCESSIBILITY.UX.003`
- `OFFERS.UX.003`
- `APP.FEEDBACK.001`
