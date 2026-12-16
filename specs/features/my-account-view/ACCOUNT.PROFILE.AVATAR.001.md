# Spec: `ACCOUNT.PROFILE.AVATAR.001`

## Metadata
- **Title**: User Avatar Configuration
- **Version**: `v1.3`
- **Status**: Approved
- **Context/View**: My Account View / Settings
- **Priority**: Medium

## Purpose
Allow authenticated users to choose a preset avatar that identifies them in comment sections across devices.

## Preconditions
- User is authenticated.

## Trigger
- User opens the settings section and selects an avatar.

## Requirements
- `ACCOUNT.PROFILE.AVATAR.001-R1`: The settings section shall present the available preset avatars for selection.
- `ACCOUNT.PROFILE.AVATAR.001-R2`: The selected avatar shall be stored on the user profile so that it is available on every device used by that user.
- `ACCOUNT.PROFILE.AVATAR.001-R3`: The avatar choice shall be persisted after the user signs out and signs in again.
- `ACCOUNT.PROFILE.AVATAR.001-R4`: The system shall reject an avatar selection that is not part of the preset avatar set.
- `ACCOUNT.PROFILE.AVATAR.001-R5`: The user profile shall expose the currently selected avatar.
- `ACCOUNT.PROFILE.AVATAR.001-R6`: The account profile hero shall show the selected avatar of the authenticated user.
- `ACCOUNT.PROFILE.AVATAR.001-R7`: The system shall show a recoverable error state when the avatar choice cannot be saved, keeping the previously saved avatar.
- `ACCOUNT.PROFILE.AVATAR.001-R8`: After a successful avatar change, the account profile hero shall show the new avatar immediately without requiring a reload or sign-in.
- `ACCOUNT.PROFILE.AVATAR.001-R9`: The preset avatar set shall be a catalog of face emojis covering human faces and animal faces, and the settings section shall present it as a wrapped emoji selection where the chosen emoji is marked as active.
- `ACCOUNT.PROFILE.AVATAR.001-R10`: After a successful avatar change, the system shall close the avatar selection, show the new avatar in the profile hero, and show a saved message with one undo action as defined by `APP.FEEDBACK.001`; selecting undo shall save and show the previously selected avatar again. When the save fails, the selection shall stay open with the recoverable error of R7.

## Acceptance Criteria (BDD)
```gherkin
Scenario: User selects an avatar in settings
  Given an authenticated user opens the settings section
  When the user selects one of the preset avatars
  Then the selected avatar shall be saved on the user profile
  And the settings section shall show the selected avatar as active

Scenario: Selected avatar is shown with the user profile
  Given an authenticated user selected an avatar
  When the user opens My Account
  Then the selected avatar shall be shown in the account profile hero

Scenario: Avatar change is visible immediately
  Given the user is viewing the account profile hero with an existing avatar
  When the user selects a different preset avatar and the save succeeds
  Then the header shows the new avatar without a reload

Scenario: Selected avatar survives a new session
  Given an authenticated user selected an avatar
  When the user signs out and signs in again
  Then the previously selected avatar shall still be shown

Scenario: Unknown avatar selection is rejected
  Given an authenticated user opens the settings section
  When an avatar outside the preset set is submitted
  Then the avatar shall not be saved
  And the previously saved avatar shall remain selected

Scenario: Avatar selection fails
  Given an authenticated user opens the settings section
  And the avatar choice cannot be saved
  Then the previously saved avatar shall remain selected
  And a recoverable error state shall be shown

Scenario: Avatar change can be undone
  Given the user is viewing the account profile hero with an existing avatar
  When the user selects a different preset avatar and the save succeeds
  Then the selection shall close
  And a saved message with one undo action shall be shown
  When the user selects undo
  Then the previously selected avatar shall be saved and shown again
```

## Example Inputs/Outputs
- Example input: select the `🐼` avatar in the settings section.
- Expected output: the user profile exposes that avatar and it is shown in the account profile hero and in that user's comments.
- Example input: submit an avatar id outside the preset set.
- Expected output: the request is rejected and the previous avatar remains selected.

## Edge Cases
- The user has never chosen an avatar: a default avatar is used until one is selected.
- The stored avatar is no longer part of the preset set: a default avatar is displayed.
- An avatar saved by an earlier build maps to the face it showed, and the selection marks that face active.

## Non-Functional Constraints
- The avatar configuration shall not expose sensitive account fields.
- The avatar choice shall not affect offer visibility or ranking.

## Related Specs
- `APP.SYMBOL.VOCABULARY.001`
- `APP.SHELL.005`
- `OFFERS.COMMENTS.001`
- `ACCOUNT.PROFILE.001`
- `APP.SHELL.001`
- `APP.FEEDBACK.001`
