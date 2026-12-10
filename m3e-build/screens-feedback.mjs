export const feedbackScreens = [

  {

    id: 'fb_suggest',

    name: 'S1 · Suggestion form',

    note: 'Suggestions opens over the same Offers context as the comments sheet, as the same full-height rising panel: grabber line, title and close in its top app bar, multi-line message field with a live 120 counter, optional contact field at 254, and a submit action pinned as the panel footer so it stays usable with the keyboard open (SUGGESTIONS.SUBMIT.001-R1..R13, OFFERS.COMMENTS.001-R16/R23, APP.TEXTCOUNTER.001).',

    parts: [
      ['sheet', 812, 0, 0],

      // Below the panel's own top app bar, which the app draws over the canvas.
      ['at', 84],

      ['txt', 'Suggestions', 20, true],

      ['area', 'Suggestion', '', '0/120'],

      ['area', 'Contact (optional)', 'Email or phone', '0/254'],

      ['btn', 'Send Suggestion', 'send'],

      ['snack', 'Could not send', 'Retry'],

      // Appended last so it does not renumber the parts above; the panel draws
      // its own bar with the same title and close action.
      ['bar', 'Suggestions', 'close'],

    ],

  },

  {

    id: 'fb_suggest_done',

    name: 'S2 · Suggestion sent',

    note: 'Explicit completion control back to Offers, never a timer (SUGGESTIONS.SUBMIT.001-R5).',

    parts: [
      ['nav', 3],

      ['bar', 'Suggestions', 'close'],

      ['txt', 'Thanks for the suggestion', 22, true],

      ['txt', 'We read every suggestion.', 14],

      ['txt', 'You can keep exploring meanwhile.', 14],

      ['btn', 'Back to Offers', 'arrow_back'],

    ],

  },

  {

    id: 'fb_report',

    name: 'S3 · Report offer',

    note: 'Report opens over the offer as the same full-height rising panel as the comments sheet: grabber line, title, contextual help and close in its top app bar, the offer preview, one fixed reason, the multiline message with a counter, and Cancel plus Review report pinned as the panel footer so they stay usable with the keyboard open; no raw user or offer identifier as input (REPORTS.SHEET.001, REPORTS.REASONS.001-R1/R2, REPORTS.FORM.002-R1/R2, REPORTS.SUBMIT.001-R10).',

    parts: [

      // The panel draws this bar (title, contextual help, close) over the canvas,
      // so the designed copy stays for the reference and is hidden on device.
      ['bar', 'Report this offer', 'close'],

      ['sheet', 812, 0, 0],

      // Below the panel's own top app bar, which the app draws over the canvas.
      ['at', 84],

      ['txt', 'Report this offer', 20, true],

      ['list', [['Taco Tuesday · 30% off', '1200 m · Tacos', 'restaurant']]],

      ['radios', [

        ['Offer is no longer available', true],

        ['Wrong location', false],

        ['Wrong price or description', false],

        ['Inappropriate content', false],

        ['Something else', false],

      ]],

      ['area', 'Tell us more', '', '0/120'],

      // The panel pins these as its footer so they stay above the keyboard.
      ['btns', [['Cancel', '', 'text'], ['Review report', 'arrow_forward', 'filled']]],

    ],

  },

  {

    id: 'fb_report_confirm',

    name: 'S4 · Confirm report',

    note: 'Confirmation restates the selected reason, the message and the offer context; nothing is sent until Send; Cancel and system Back keep the form (REPORTS.REASONS.001-R3..R6/R9, REPORTS.SUBMIT.001-R12/R13).',

    parts: [

      ['dlg', 'Send this report?', 'Reason: no longer available. Offer: Taco Tuesday · 30% off.', 'report'],

    ],

  },

  {

    id: 'fb_report_done',

    name: 'S5 · Report recorded',

    note: 'Confirmation, success and demotion stated in text with an explicit return control; no UTC timestamp or identifier shown (REPORTS.SUBMIT.001-R7/R14, REPORTS.REASONS.001-R7, OFFERS.REPORTED.DEMOTION.001).',

    parts: [
      ['nav', 3],

      ['bar', 'Offers'],

      ['txt', 'Report recorded', 20, true],

      ['txt', 'The offer is shown lower in the feed.', 14],

      ['txt', 'We will review it shortly.', 14],

      ['btn', 'Back to offers', 'arrow_back'],

      ['snack', 'Report sent'],

    ],

  },

];



export const adaptiveScreens = [

  {

    id: 'adp_landscape',

    name: 'D1 · Offers landscape',

    w: 892,

    h: 412,

    note: 'Landscape and short viewport: captions cannot fit, so the secondary actions sit behind one visibly labelled More disclosure; every control keeps 48 dp, 8 dp separation and no overlap (APP.ADAPTIVE.LANDSCAPE.001, APP.ADAPTIVE.UX.001/002, OFFERS.UX.003-R3/R11).',

    parts: [
      ['bleed', 'Short viewport feed page: the offer photo is the page.'],

      ['nav', 0],

      ['bar', 'Offers'],

      ['tabs', 0, ['Feed', 'Map']],

      ['at', 198],

      ['txt', 'Taco Tuesday · 30% off', 18, true],

      ['at', 240],

      ['btns', [['Directions', 'directions', 'filled'], ['More', 'more_horiz', 'tonal']]],

    ],

  },

  {

    id: 'adp_tablet',

    name: 'D2 · Offers tablet',

    w: 1280,

    h: 800,

    bodyX: 244,

    note: 'Wide layout: navigation rail instead of the bottom bar, one bounded content column, grid cards keep their left edges aligned (APP.ADAPTIVE.UX.001, OFFERS.GRID.CARDS.001-R1..R3, APP.PLATFORM.CHROME.001).',

    parts: [
      ['rail', 0],

      ['bar', 'Offers'],

      ['tabs', 0, ['Feed', 'Map']],

      ['chips', [['Within 1.5 km', 'near_me'], ['Favorites only', 'favorite']]],

      ['search', 'Search offers or tags', 'mic'],

      ['map', 250],

      ['grid', [

        ['Taco Tuesday · 30% off', '1200 m · Tacos · #tacos', 'restaurant'],

        ['Fresh bakery box · 40% off', '800 m · Bakery · #bakery', 'restaurant'],

      ]],

    ],

  },

  {

    id: 'adp_add_tablet',

    name: 'D3 · Add Offer tablet',

    w: 1280,

    h: 800,

    bodyX: 244,

    note: 'Add Offer on a tablet: navigation rail, a bounded form column, the mini map and the Confirm and Edit location pair stay reachable without stretching the content (ADD.OFFER.TABLET.LAYOUT.001, ADD.OFFER.LOCATION.001-R12/R13).',

    parts: [
      ['rail', 0],

      ['bar', 'Add Offer', 'close'],

      ['prog', 66],

      ['txt', 'Step 2 of 3 · Place', 14],

      ['search', 'Search an address', 'near_me'],

      ['map', 300, 'Tablet mini map with the red pin.'],

      ['txt', 'Córdoba, Argentina', 16],

      ['btns', [['Confirm Location', 'check', 'filled'], ['Edit Location', 'edit', 'tonal']]],

      ['btns', [['Back', 'arrow_back', 'text'], ['Next', 'arrow_forward', 'filled']]],

    ],

  },

];

