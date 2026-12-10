export const offersScreens = [

  {

    id: 'of_feed',

    name: 'O1 · Feed (immersive)',

    note: 'Immersive: one offer per page, the photo is the full-bleed page, and all chrome floats over it. The top part is copied exactly from the standard Offers view (top app bar with search, Feed/Map tabs, coverage and Favorites-only filter row) so switching views keeps it unchanged, and the shared bottom navigation (Offers, Favorites, Search, Suggestions, Account) floats over the photo as a footer with Offers selected (APP.SHELL.001); a right action rail (favorite, directions, availability up/down with counts, report), a photo carousel selector for many images, and the lower-left text overlay with a more control for the truncated description (OFFERS.FEED.IMMERSIVE.001-R1/R3/R8/R9/R10/R18/R37/R38/R46/R47, OFFERS.FEED.RESPONSIVE.001-R7/R15/R16/R17/R23/R24/R25/R26/R29/R30, OFFERS.UX.003-R1/R3/R4/R5, OFFERS.PHOTOS.CAROUSEL.001). No lat/lng (OFFERS.FEED.IMMERSIVE.001-R14).',

    parts: [
      ['bleed', 'Full-bleed offer photo: one offer per page, vertical swipe for the next offer, horizontal swipe for the next photo.', 25],

      // Shared bottom navigation: drawn after the photo so the footer floats over it.
      ['nav', 0],

      ['bar', 'Offers'],

      ['at', 70],

      ['tabs', 0, ['Feed', 'Map']],

      ['chips', [['Within 1.5 km', 'near_me'], ['Favorites only', 'favorite']]],

      ['actrail', [['chat'], ['favorite'], ['directions', 'filled'], ['thumb_up', null, 12], ['thumb_down', null, 3], ['report']], 260],

      ['at', 508],

      ['chips', [['Promoted', 'star', 'tonal']]],

      ['at', 624],

      ['chips', [['1', '', 'filled', true], ['2', '', 'tonal'], ['3', '', 'tonal']]],

      ['txt', 'Taco Tuesday · 30% off', 20, true],

      ['txt', 'Casa Taco · 1200 m · Open until 22:00', 14],

      ['txt', 'Two tacos, chips and a drink for $12.', 14],

      ['at', 732],

      ['btn', 'more', 'expand_more', 'text', 96],

      ['efab', 'Create', 'add', 706],

      ['snack', 'Offer saved', 'Undo', 682],

    ],

  },

  {

    id: 'of_map',

    name: 'O2 · Map (standard)',

    note: 'Standard presentation: mode switch, one inline filter row, map, then the offer list below the map with description, tags and distance in meters; search lives in the footer (OFFERS.LAYOUT.001-R1..R5, OFFERS.LIST.ITEM.001-R2..R6, OFFERS.MODE.SWITCH.001-R1).',

    parts: [
      ['nav', 0],

      ['bar', 'Offers'],

      ['at', 70],

      ['tabs', 1, ['Feed', 'Map']],

      ['chips', [['Within 1.5 km', 'near_me'], ['Favorites only', 'favorite']]],

      // The filter row moved up, so the map takes the freed space.
      ['at', 201],

      ['map', 188, 'Map of nearby offers. Both presentations share query, coverage and favorites.'],

      ['txt', 'Promoted', 16, true],

      ['list', [

        ['Fresh bakery box · 40% off', '800 m · Bakery\n#bakery #fresh', 1, 'directions'],

        ['Taco Tuesday · 30% off', '1200 m · Tacos\n#tacos #mexican', 2, 'directions'],

        ['Happy hour · 20% off', '900 m · Drinks\n#happy-hour #beer', 3, 'directions'],

      ]],

      ['efab', 'Create', 'add', 706],

      ['snack', 'Opening directions', '', 682],

    ],

  },

  {

    id: 'of_search',

    name: 'O3 · Search',

    note: 'The Search panel is the same full-height rising panel as the comments sheet, opened over the Offers context: a grabber line and a top app bar with the Search title and close action, the single coverage-distance control with one Save-these-filters action pinned in the panel footer, then recent searches and saved presets as directly applicable text-labelled entries; entries hold query text and filter or radius only, never coordinates. Selecting a distance applies immediately and keeps the value visible, and all five distances are reachable from the one control instead of a chip row (OFFERS.FILTER.SIMPLIFICATION.001-R1/R2, OFFERS.SEARCH.001-R16/R21/R22/R26, OFFERS.UX.003-R5/R8, OFFERS.SEARCH.RECENTS.001-R3..R6).',

    parts: [
      ['sheet', 812, 0, 0],

      // Below the panel's own top app bar, which the app draws over the canvas.
      ['at', 84],

      ['search', 'Search offers or tags', 'mic'],

      ['sel', 'Distance', ['500 m', '1000 m', '1500 m', '2500 m', '5000 m'], 2, 'Applies immediately'],

      ['txt', 'Recent searches', 16, true],

      ['chips', [['Tacos', 'history'], ['Near me', 'history'], ['Free WiFi', 'history']]],

      ['btn', 'Clear recent searches', 'delete', 'text'],

      ['txt', 'Saved filters', 16, true],

      ['list', [['Within 1.5 km', 'Radius preset', 'near_me'], ['Favorites only', 'Filter preset', 'favorite']]],

      ['btn', 'Save these filters', 'bookmark_add'],

      // Appended last so it does not renumber the parts above; the panel draws
      // its own bar with the same title and close action.
      ['bar', 'Search', 'close'],

    ],

  },

  {

    id: 'of_detail',

    name: 'O4 · Detail',

    note: 'Detail surface: image, resolved distance and opening time, tags as text, promoted and reported in text, one full-width Directions action, Favorite and Comments in one row, then an Available? section whose two votes are separate controls carrying their counts (12 available, 3 not available) beside Report in one row, so every canonical action stays visible in 380 dp (OFFERS.UX.003-R7/R11, OFFERS.ACTIONS.LABELS.001-R7, OFFERS.LIST.ACTIONS.001-R1..R3, OFFERS.FEED.RESPONSIVE.001-R12, OFFERS.DETAIL.ACTIONS.001).',

    parts: [
      ['nav', 0],

      ['bar', 'Offer', 'arrow_back'],

      ['img', 288],

      ['chips', [['Promoted', 'star', 'tonal'], ['Reported', 'report', 'tonal']]],

      ['txt', 'Taco Tuesday · 30% off', 22, true],

      ['txt', '1200 m · Open until 22:00', 14],

      ['txt', '#tacos #happy-hour', 14],

      ['txt', 'Two tacos, chips and a drink for $12.', 14],

      ['btn', 'Directions', 'directions', 'filled'],

      ['btns', [['Favorite', 'favorite', 'tonal'], ['Comments', 'chat', 'tonal']]],

      ['txt', 'Available?', 16, true],

      ['btns', [['12', 'thumb_up', 'tonal', 116], ['3', 'thumb_down', 'tonal', 116], ['Report', 'report', 'tonal', 137]], 3],

    ],

  },

  {

    id: 'st_comments',

    name: 'O5 · Comments',

    note: 'Native bottom sheet shared with Reports; paged comments with Load more and one publish action, a larger multi-line comment field with its live counter and keyboard-safe action (OFFERS.COMMENTS.001, OFFERS.COMMENTS.PAGINATION.001, APP.TEXTCOUNTER.001, REPORTS.SHEET.001-R1).',

    parts: [
      ['sheet', 812, 0, 0],

      ['at', 90],

      ['txt', 'Comments', 20, true],

      ['list', [['Still available?', 'Yes, still available · Alice', 'chat'], ['Yes, picked up today', 'Confirmed at 18:40 · Bruno', 'chat']]],

      ['btn', 'Load more', 'expand_more', 'text'],

      ['area', 'Add a comment', '', '0/120'],

      ['btn', 'Publish', 'send', 'filled'],

      ['snack', 'Comment published', '', 756],

      // Appended last so it does not renumber the parts above; the app binds
      // its close action.
      ['bar', 'Comments', 'close'],

    ],

  },

  {

    id: 'of_guest',

    name: 'O6 · Guest browsing',

    note: 'Read-only discovery with a persistent guest status and a sign-in guard that keeps the query, radius and open offer (OFFERS.GUEST.001, APP.HELP.CONTEXTUAL.001).',

    parts: [
      ['nav', 0],

      ['bar', 'Offers', null, 'help'],

      ['chips', [['Browsing as guest', 'person_off', 'tonal', true]]],

      ['card', 'Taco Tuesday · 30% off', '1200 m · Tacos', 'restaurant'],

      ['txt', 'Sign in to add, favorite, vote or report.', 14],

      ['btn', 'Sign in', 'login'],

      ['btn', 'Why sign in?', '', 'text'],

    ],

  },

  {

    id: 'of_sign_in_guard',

    name: 'O7 · Sign-in guard',

    note: 'Contribution actions gated by one persistent sign-in status with contextual help; Keep browsing returns to the same offer (OFFERS.GUEST.001).',

    parts: [
      ['bar', 'Offers', null, 'help'],

      ['sheet', 300],

      ['txt', 'Sign in to contribute', 20, true],

      ['txt', 'Your search and open offer are kept.', 14],

      ['btn', 'Sign in', 'login'],

      ['btn', 'Keep browsing', '', 'tonal'],

    ],

  },

  {

    id: 'of_no_results',

    name: 'O9 · No results (filtered)',

    note: 'Filtered-empty surface states the reason in text with Clear filters and Widen search below the top controls; the radius is kept (OFFERS.UX.001-R1/R2, OFFERS.UX.003-R9).',

    parts: [
      ['nav', 0],

      ['bar', 'Offers'],

      ['txt', 'No offers matched your filters', 20, true],

      ['txt', 'Try a wider radius or clear your filters.', 14],

      ['btn', 'Clear filters', 'filter_alt_off'],

      ['btn', 'Widen search', 'near_me', 'tonal'],

      ['snack', 'Filters cleared'],

    ],

  },

  {

    id: 'of_empty',

    name: 'O10 · No offers (empty)',

    note: 'Guided unfiltered empty state with two recovery actions in both presentations (OFFERS.EMPTY.001, OFFERS.UX.001-R3).',

    parts: [
      ['nav', 0],

      ['bar', 'Offers'],

      ['txt', 'No offers nearby', 20, true],

      ['txt', 'No offers in this area yet.', 14],

      ['txt', 'Add the first one or widen the search.', 14],

      ['btn', 'Add the first offer', 'add'],

      ['btn', 'Widen search area', 'near_me', 'tonal'],

    ],

  },

  {

    id: 'of_no_position',

    name: 'O11 · Location unavailable',

    note: 'Shared no-position state: no substitute area, one retry action and contextual help (APP.LOCATION.UNAVAILABLE.001, APP.LOCATION.FALLBACK.001).',

    parts: [
      ['nav', 0],

      ['bar', 'Offers', null, 'help'],

      ['txt', 'Location unavailable', 20, true],

      ['txt', 'Set a location or enable device location.', 14],

      ['txt', 'No sample area is used.', 14],

            ['btn', 'Try again', 'refresh'],

      ['snack', 'Retrying…'],

    ],

  },

    {

        id: 'st_loading_immersive',

    name: 'O12 · Loading (immersive)',

    note: 'Skeleton loading for the immersive feed: full-bleed placeholder photo, floating header, gray action-rail and text shadows, then the result (OFFERS.FEED.IMMERSIVE.001, OFFERS.FEED.RESPONSIVE.001, APP.RESILIENCE.UX.001).',

    parts: [
      ['bleed', 'Loading offers in the immersive feed…'],

      ['bar', 'Offers'],

      ['tabs', 0, ['Feed', 'Map']],

      ['chips', [['Within 1.5 km', 'near_me'], ['Favorites only', 'favorite']]],

      ['at', 446],

      ['load'],

      ['at', 520],

      ['img', 180, ''],

      ['img', 64, ''],

      ['nav', 0],

    ],

  },

  {

    id: 'st_loading_map',

    name: 'O12b · Loading (map)',

    note: 'Skeleton loading for the map presentation: gray header, chips, map placeholder and list-item shadows before results arrive (OFFERS.MAP.001, OFFERS.LAYOUT.001, APP.RESILIENCE.UX.001).',

    parts: [
      ['nav', 0],

      ['bar', 'Offers'],

      ['tabs', 1, ['Feed', 'Map']],

      ['chips', [['Within 1.5 km', 'near_me'], ['Favorites only', 'favorite']]],

      ['map', 150, 'Loading nearby offers on the map…'],

      ['at', 446],

      ['load'],

      ['list', [['', '', ''], ['', '', ''], ['', '', '']]],

    ],

  },

  {

    id: 'st_offline',

    name: 'O13 · Offline',

    note: 'Recoverable offline state with Retry; filters and query are kept (APP.RESILIENCE.UX.001, APP.API.CONNECTIVITY.001).',

    parts: [
      ['nav', 0],

      ['bar', 'Offers', null, 'wifi_off'],

      ['txt', 'You are offline', 20, true],

      ['txt', 'Connect to the internet to see offers.', 14],

      ['txt', 'Your filters are kept.', 14],

      ['btn', 'Retry', 'refresh'],

      ['snack', 'Retrying…'],

    ],

  },

  {

    id: 'st_error',

    name: 'O14 · Load error',

    note: 'Visible failure that preserves the user work and offers retry (APP.RESILIENCE.UX.001-R1, OFFERS.UX.003-R9).',

    parts: [
      ['nav', 0],

      ['bar', 'Offers'],

      ['txt', 'Could not load offers', 20, true],

      ['txt', 'Something went wrong.', 14],

      ['txt', 'Your search and filters are kept.', 14],

            ['btn', 'Try again', 'refresh'],

      ['snack', 'Retrying…'],

    ],

  },

  {

    id: 'st_reported',

    name: 'O15 · Reported offer',

    note: 'Reported offers are demoted and flagged in text, with Undo (OFFERS.REPORTED.DEMOTION.001, OFFERS.ACTION.UNDO.001).',

    parts: [
      ['nav', 0],

      ['bar', 'Offers'],

      ['chips', [['Reported', 'report', 'tonal', true]]],

      ['card', 'Taco Tuesday · 30% off', '1200 m · shown lower in the feed', 'restaurant'],

      ['txt', 'This offer was reported.', 14],

      ['txt', 'It is shown lower in the feed for now.', 14],

      ['btn', 'Undo report', 'undo', 'text'],

      ['snack', 'Reported · shown lower in feed', 'Undo'],

    ],

  },

  {

    id: 'of_undo_status',

    name: 'O16 · Undo status',

    note: 'One status surface for favorite and vote outcomes with one Undo, on the Material 3 snackbar pattern (OFFERS.ACTION.UNDO.001, OFFERS.UX.002-R10/R17, APP.FEEDBACK.001).',

    parts: [
      ['nav', 0],

      ['bar', 'Offers'],

      ['card', 'Taco Tuesday · 30% off', '1200 m · Tacos', 'restaurant'],

      ['snack', 'Offer saved', 'Undo'],

    ],

  },

  {

    id: 'of_batch',

    name: 'O8 · Batch selection',

    note: 'Selection mode with checkboxes, two batch actions and one status surface; every row label uses the canonical vocabulary (OFFERS.ACTIONS.LABELS.001, OFFERS.LIST.ACTIONS.001).',

    parts: [
      ['nav', 0],

      ['bar', 'Offers', null, 'done'],

      ['txt', 'Select offers', 16, true],

      ['list', [['Taco Tuesday · 30% off', '1200 m', 'check_box'], ['Fresh bakery box · 40% off', '800 m', 'check_box_outline_blank'], ['Happy hour · 20% off', '900 m', 'check_box_outline_blank']]],

      ['btn', 'Save selected', 'bookmark_add'],

      ['btn', 'Available?', 'thumb_up', 'tonal'],

            ['snack', '2 offers saved', 'Undo'],

    ],

  },

  {

    id: 'of_carousel_zoom',

    name: 'O17 · Photo zoom',

    note: 'Swipeable photos with a dot control and a full-screen viewer (OFFERS.PHOTOS.CAROUSEL.001, OFFERS.DETAIL.ACTIONS.001).',

    parts: [

      ['bar', 'Offer', 'arrow_back'],

      ['img', 320, 'Photo 1 of 3; swipe or use the dots.'],

      ['chips', [['1', '', 'filled', true], ['2', '', 'tonal'], ['3', '', 'tonal']]],

            ['btn', 'Open full screen', 'fullscreen', 'tonal'],

    ],

  },

  {

    id: 'of_detail_status',

    name: 'S6 · Detail status',

    note: 'Promoted and reported status mirrored from the feed into the detail sheet, stated in text (OFFERS.REPORTED.DEMOTION.001, OFFERS.UX.003-R7).',

    parts: [
      ['sheet', 340],

      ['chips', [['Promoted', 'star', 'tonal'], ['Reported', 'report', 'tonal']]],

      ['txt', 'Taco Tuesday · 30% off', 20, true],

      ['txt', 'This offer was reported and is shown lower in the feed.', 14],

      ['btn', 'Directions', 'directions'],

    ],

  },

  {

    id: 'sh_favorites',

    name: 'H2 · Favorites',

    note: 'Saved offers with the canonical Remove favorite action that stays distinct from the favorite toggle (OFFERS.FAVORITES.001, OFFERS.ACTIONS.LABELS.001-R13).',

    parts: [
      ['nav', 1],

      ['bar', 'Favorites', 'arrow_back'],

      ['list', [['Taco Tuesday · 30% off', '1200 m · saved', 'favorite', 'more_vert'], ['Fresh bakery box · 40% off', '800 m · saved', 'favorite', 'more_vert']]],

      ['btn', 'Remove favorite', 'favorite_border', 'text'],

      ['snack', 'Removed from favorites'],

    ],

  },

  {

    id: 'sh_fav_empty',

    name: 'H3 · Favorites empty',

    note: 'Empty state with a useful next action (OFFERS.FAVORITES.001, APP.LOCATION.UNAVAILABLE.001).',

    parts: [
      ['nav', 1],

      ['bar', 'Favorites', 'arrow_back'],

      ['txt', 'No saved offers yet', 20, true],

      ['txt', 'Save an offer from the feed to find it here.', 14],

      ['btn', 'Browse offers', 'explore'],

    ],

  },

  {

    id: 'sh_onboarding',

    name: 'H1 · First run',

    note: 'Brief, skippable first-run guidance to first value (APP.ONBOARD.001).',

    parts: [
      ['sheet', 320],

      ['txt', 'Find deals near you', 22, true],

      ['txt', 'Swipe through offers and use the action bar.', 14],

      ['txt', 'Filters sit under the Feed and Map switch.', 14],

      ['btn', 'Got it', 'check'],

      ['btn', 'Skip', '', 'text'],

    ],

  },

  {

    id: 'sh_help',

    name: 'H4 · Help',

    note: 'Task-focused, searchable help surface with contextual entry points (APP.HELP.001, APP.HELP.CONTEXTUAL.001).',

    parts: [
      ['bar', 'Help', 'arrow_back'],

      ['sheet', 460],

      ['txt', 'Help', 20, true],

      ['list', [

        ['How discovery works', 'Filters, radius and smart search', 'explore'],

        ['Saving and voting', 'Favorites and availability', 'favorite'],

        ['Location and radius', 'App location and directions mode', 'near_me'],

        ['Reporting an offer', 'Reasons and review', 'report'],

      ]],

    ],

  },

  {

    id: 'sh_help_search',

    name: 'H5 · Help search',

    note: 'Help topics can be searched with a clear no-results recovery (APP.HELP.SEARCH.001).',

    parts: [
      ['nav', 0],

      ['bar', 'Help', 'arrow_back'],

      ['search', 'Search help', 'mic'],

      ['list', [['Finding offers', '', 'explore'], ['Saving and voting', '', 'favorite'], ['Location', '', 'near_me']]],

            ['txt', 'No topic found', 16, true],

      ['btn', 'Clear search', '', 'tonal'],

    ],

  },

];

