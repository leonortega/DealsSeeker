Feature: APP.M3E.001 M3E Android source-of-truth presentation
  As an Android user
  I want every DealsSeeker view to match the approved M3E Canvas design
  So that the app is exact, consistent, accessible, and still fully functional

  Scenario Outline: Android view matches M3E source frame
    Given the Android app is using the approved `m3e-build/design.json` source
    And the M3E source contains frame `<frame_id>` named `<name>`
    When the `<name>` view or scenario is shown
    Then the view shall preserve the source frame `id`, `name`, structure, order, labels, supporting text, icons, selected state, progress, action order, action variants, navigation, snackbar/action, dialog/sheet content, sizing intent, and scenario state
    And real app data shall replace placeholders without adding invented content
    And related approved behavior, localization, privacy, accessibility, keyboard, back, offline, error, undo, and adaptive requirements shall remain satisfied

  Scenario: Required but undepicted functionality stays available without changing listed parts
    Given the Android app is using the approved `m3e-build/design.json` source
    And an approved behavioral requirement demands an affordance the frame does not depict
    When the frame's view is shown
    Then the affordance shall be offered after the listed parts it belongs to
    And no listed part shall be inserted, reordered, removed or renamed
    And the affordance shall use the same Material 3 structure and satisfy its own approved requirement
    And when the affordance's own approved requirement fixes its position, that position shall govern and no listed part shall be moved to accommodate it

  Scenario: Immersive feed exposes the comments action above the favorite action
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

  Scenario: Favorites removal maps the designed button to a selected offer
    Given an Android user is in the Favorites destination
    And the frame lists saved offers above a full-width Remove favorite button
    When the user taps a listed offer row
    Then that offer becomes selected using the checkbox selection language
    And the Remove favorite button becomes enabled for the selected offer
    When the user activates Remove favorite
    Then the selected offer is removed with one undo action
    And each listed row keeps its own overflow with the directions and remove favorite actions
    And removing from the row overflow does not require a prior selection

  Scenario: Help lists the six essential topics with the designed slots first
    Given an Android user opens the help surface
    When the frame lists its designed topic rows
    Then the first four ordered topics shall fill the designed slots with their designed icons
    And the remaining essential topics shall be offered after the listed rows
    And no topic shall be added, removed or renamed

  Scenario: Help keeps a search entry point without changing the listed parts
    Given an Android help sheet lists a back control, a heading and four topic rows
    When the sheet is shown
    Then a labelled search entry point shall be available on the sheet
    And activating it shall open the search frame while help stays open
    And the search frame's back control shall return to the sheet with every topic listed
    And no designed part shall be added, removed or renamed

  Scenario: Add Offer keeps its stepped flow in edit mode
    Given an Android user opens edit mode for a user-owned offer
    When the offer data is prefilled
    Then Photo, Place and Details shall remain the steps, prefilled with the saved offer
    And the edit completion shall offer the same explicit controls as creation
    And the single-form edit frame shall be used only for the recoverable draft-load failure
    And that failure shall offer Retry and Cancel and shall not submit changes

  Scenario: Add Offer keeps required inputs inside the approved step frames
    Given an Android user is on the Add Offer step frames
    When the description, tags and address search are used
    Then the inputs shall sit at the designed slots of the step they belong to
    And address suggestions shall appear once the term has three characters, over the map area
    And choosing a suggestion shall close the search so the location actions stay reachable
    And no raw latitude or longitude value shall be shown

  Scenario: Suggestions and Reports keep their designed feedback frames
    Given an Android user opens Suggestions or an offer's Report action
    When the feedback surface is shown
    Then Suggestions shall present the designed sheet inside its destination
    And Reports shall present the designed sheet over the offer with its five reason categories
    And each completion shall wait for its explicit return control and never redirect on a timer
    And no UTC timestamp or raw identifier shall appear in the form, confirmation or completion

  Scenario: Reports confirm the reason, message and offer before sending
    Given an Android user selected a reason and wrote a message
    When the user reviews the report
    Then one confirmation shall restate the reason, the message and the offer context
    And cancelling it shall return to the form with both values preserved and send nothing

  Scenario: A frame is drawn at its settled size without resizing on open
    Given an Android user opens a view presenting an M3E frame
    When the frame is first presented
    Then every control shall be drawn at its settled size
    And no control shall change size once the frame has been presented

  Scenario: View transitions animate with spring motion
    Given an Android user moves between views
    When the sign-in and create-account views exchange
    Then the incoming view shall slide in the navigation direction with spring motion
    And tab destination changes shall cross-fade
    And no view change shall be an unanimated cut

  Scenario: Within-view content changes cross-fade
    Given an Android user is in the Offers, Add Offer or My Account view
    When the presented content changes (presentation, offer, step or destination)
    Then the new content shall cross-fade in with the incoming content
    And reduced-motion preferences shall present it without animation

  Scenario: Adaptive presentations follow the viewport without changing behavior
    Given an Android viewport is a short landscape or an expanded tablet size
    When the Offers or the Add Offer view is shown with a normal listing
    Then the matching adaptive frame shall present the same data and actions
    And a short viewport shall keep Directions and put the other actions behind one labelled More disclosure
    And an expanded viewport shall keep one bounded content column with the map and the offer cards
    And the designed navigation rail shall not be drawn, because navigation stays the app's own chrome
    And loading, empty, error and no-position states shall keep their designed frames

  Scenario: Add Offer keeps its place step on an expanded viewport
    Given an Android tablet-sized viewport
    And the user is on the Place step
    When the step is shown
    Then the wide place frame shall present the address search, the map, the location label and the Confirm and Edit pair
    And the same Confirm, Edit, Back and Next actions shall stay bound

  Scenario: A reported offer offers no undo affordance
    Given an Android user reported an offer and the reported frame is shown
    When the status and the undo control are presented
    Then the status shall state that the offer is shown lower in the feed without an undo action
    And the undo control shall answer that the report cannot be reversed
    And this follows OFFERS.ACTION.UNDO.001-R12 over the designed snackbar action

  Scenario: Every photo keeps a selector in the zoom overlay
    Given an Android offer has more photos than the three designed dots
    When the zoom overlay is shown
    Then the dot row shall offer one labelled selector per photo
    And the active photo shall keep the filled treatment
    And swiping shall keep working between photos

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
      | `ac_owned_actions` | `C9 · Owned offer actions` |
      | `fb_suggest` | `S1 · Suggestion form` |
      | `fb_suggest_done` | `S2 · Suggestion sent` |
      | `fb_report` | `S3 · Report offer` |
      | `fb_report_confirm` | `S4 · Confirm report` |
      | `fb_report_done` | `S5 · Report recorded` |
      | `adp_landscape` | `D1 · Offers landscape` |
      | `adp_tablet` | `D2 · Offers tablet` |
      | `adp_add_tablet` | `D3 · Add Offer tablet` |
  Scenario: Completion views present their text in a colored container with an icon
    Given a completion frame (fb_suggest_done, fb_report_done, or ad_created) is rendered
    When the view is shown in either system appearance
    Then its title and supporting text appear inside a colored container with a leading icon over the authored backdrop
    And the designed actions appear below the container
    And no plain uncontained completion text is shown

  Scenario: Login is the first reference view of the desired design
    Given the user is on the Login view in either system appearance
    When the ac_login frame is rendered
    Then its authored backdrop, reference lockup, filled fields and fixed colors are presented as designed
    And a failed sign-in is shown in place on ac_login with no separate validation frame
    And the remaining views keep their listed frames until their own frames adopt the design
  Scenario: Map view presents the reference design
    Given the user is on the standard Offers presentation in either system appearance
    When the of_map frame is rendered
    Then the authored backdrop, filled filter pills and tinted offer cards are presented as designed
    And the Feed and Map segments carry check and location pin icons with no settings icon in the filter row
    And each offer card keeps its position indicator icon and shows no favorite heart
    And the orange create action remains available
  Scenario: Top circular buttons wear alternating chip fills
    Given any window is displayed in either system appearance
    When its header is rendered
    Then the help control sits in a pale blue filled circle
    And the back and close controls sit in rose filled circles
    And every other top button keeps the same circular chip treatment
