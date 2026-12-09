Feature: One Material Symbols vocabulary across all surfaces
  As a DealsSeeker user on iOS or Android
  I want every control to use the same Material Symbols vocabulary
  So that glyphs mean one thing everywhere

  Scenario: One vocabulary covers every chrome surface
    Given the headers, Create action, help, galleries and tabs are rendered on iOS and Android
    When their symbols are displayed
    Then both platforms use only Material symbols
    And matching controls keep identical accessible names and actions

  Scenario: No foreign or web symbol is used
    Given a screen with navigation, action and header controls
    When it is rendered on either platform
    Then no control uses SF-style symbols, Ionicons, a web icon set or a hand-drawn glyph

  Scenario: Gallery navigation uses Material Symbols
    Given a photo gallery is rendered on either platform
    When its previous, next and open controls are displayed
    Then each control uses a verified Material Symbol
    And no textual arrow or dingbat is used for those actions

  Scenario: Placeholder imagery is not a symbol
    Given a gallery or card renders a placeholder for a missing photo
    When the placeholder is displayed
    Then it is a labelled neutral panel
    And it is not presented as a control glyph from any vocabulary

  Scenario: Avatar artwork is product content
    Given a user avatar rendered as artwork or an emoji is displayed
    When symbols on the same screen are rendered
    Then the avatar remains product content
    And it is not counted as a second symbol vocabulary

  Scenario: Offer rail and chrome share one vocabulary
    Given the offer action rail and shell chrome are rendered on both platforms
    When their glyphs are displayed
    Then the rail uses the canonical Material Symbols names from OFFERS.ACTIONS.LABELS.001
    And the chrome uses the same Material Symbols vocabulary
    And no rail glyph is reused in chrome

  Scenario: Large text keeps symbol vocabulary intact
    Given the system reading size is at its largest setting
    When chrome and gallery controls are rendered
    Then the same Material Symbols vocabulary is used
    And no control falls back to a second glyph set

  Scenario: Material Symbols names are looked up by keyword
    Given a control on either platform that needs a glyph
    When its symbol name is chosen
    Then the name is obtained by a descriptive keyword lookup in the symbol catalog
    And no guessed or legacy icon name is used

  Scenario: Verified names cover DealsSeeker roles
    Given the shell, offers, contribution and account glyph roles on both platforms
    When they are rendered
    Then they use the verified names near_me, explore, attach_money, my_location, directions, favorite, report, chat, lightbulb, add, search, help, thumb_up and event_available as applicable

  Scenario: A symbol is not reused for a second meaning on a screen
    Given a screen with several symbol-bearing controls
    When its glyphs are rendered
    Then no two controls with different meanings share the same symbol
    And a second meaning uses a different verified name

  Scenario: Custom glyphs and emoji are not control symbols
    Given the immersive action rail, shell chrome and a user avatar are rendered
    When their glyphs are displayed
    Then no hand-drawn SVG glyph or emoji is used as a control symbol
    And the emoji avatar remains product content
