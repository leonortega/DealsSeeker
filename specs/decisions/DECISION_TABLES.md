# Decision Tables

## Search Matching and Ranking Rules (`OFFERS.SEARCH.001`, `OFFERS.SEARCH.SMART.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Match scope | Offer searchable terms plus multilingual related-term expansion | Supports exact query terms, fuzzy similarity against searchable terms, and synonyms |
| Exact match | Enabled | Query normalized for case-insensitive comparison |
| Fuzzy match | Enabled | Uses a product-defined similarity ratio threshold |
| Synonym expansion | Enabled | Uses selected-language dictionary with multilingual support |
| Dictionary by language | Use selected app language | Falls back to default language dictionary when missing |
| Dictionary unavailable | Exact match fallback | Search remains available |
| Result merge | Union with de-duplication | Matches from multiple strategies appear once |
| Multiple words | AND semantics | All query tokens must be satisfied by merged strategy hits |
| Empty query | No text matching | Full active offer set is shown before optional promoted/report ordering |
| Radius change with active query | Re-run search automatically | Applies search matching + distance filtering |
| Radius change with empty query | Re-run search automatically | Applies distance-only filtering |
| Radius change map zoom | Adjust map zoom to keep selected radius visible | Applies with and without search text |
| Result sort | Relevance descending, then distance ascending | Relevance score computed from strategy weights and similarity score |
| Reported demotion | Applied after ranking | Reported offers are pushed to bottom |

## Offer List Distance Display Rules (`OFFERS.LIST.ITEM.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Distance value source | Computed from current user location | Uses internal coordinates |
| Distance visibility | Show per offer in meters | User-facing value in offer list item |
| Distance format | Rounded integer meters | Example `235 m` |

## Tag Creation Rules (`ADD.OFFER.DESCRIPTION.TAGS.001`, `ADD.OFFER.TAGS.SUGGESTIONS.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Detection timing | Real-time while typing | Word candidates update continuously |
| Word completion | A word is complete when a delimiter follows it, or when it is the final word and editing finishes | Delimiters: whitespace, `.`, `,`, `;`, `:`, `!`, `?` |
| Automatic tag creation | On word completion, with no tap required | Applies when the normalized word meets the minimum length |
| Final word handling | Auto-tagged when editing finishes (focus leaves the field or save is submitted) when no delimiter follows it | A pause between keystrokes is not completion; prevents intermediate partial words from becoming tags |
| Minimum automatic tag length | 3 characters, measured on the normalized tag | Example `coffee` qualifies, `an` does not, `50%` qualifies |
| Incomplete words | Not auto-tagged while typing continues | A partial word such as `cof` is ignored until editing finishes or a delimiter follows it |
| Manual tag creation | Tap a detected word to add it | Kept as a fallback for every detected word, including short words |
| Selection granularity | Whole word only | Partial substring is invalid |
| Normalization | Lowercase and trim punctuation except `%` | Prevent duplicates like `Coffee` vs `coffee` while preserving `50%` |
| Percent handling | Preserve trailing percent symbol | `50%` remains `50%` |
| Duplicate tags | Prevent duplicates | Existing tag remains highlighted or unchanged |
| Tag removal | Tap a selected tag to remove it | A removed tag is not auto-recreated unless re-added explicitly or the description is cleared |
| Self-terminating final word | A final word ending in a non-alphanumeric symbol such as `%` is tagged immediately | Covers `50%` without a delimiter or an editing-finish event; no partial-word junk |
| Detected words list | Exclude words already in the tag list | Removing a tag restores its word to the detected words list |
| Description cleared | Clear selected tags and auto-tag tracking state | Prevent stale tag state when text is erased |
| Suggested tags section | Displayed as opt-in suggestions per `ADD.OFFER.TAGS.SUGGESTIONS.001` | Nothing is added without an explicit user action |
| Suggestion source | Only description-derived tags | Auto-added suggestion tags do not seed further suggestions |
| Suggestion opt-in | Related tags of 3+ normalized characters are offered with an explicit Add action | Shorter suggestions are ignored |
| Suggestion chain | One level only | No chaining from accepted suggestion tags |
| Suggestion language | Use selected app language | Fallback to default language resources |

## Offer Photos and Rendering Rules (`ADD.OFFER.IMAGE.001`, `OFFERS.IMAGE.RENDERING.001`, `OFFERS.PHOTOS.CAROUSEL.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Upload count | Multiple photos allowed | Current mobile implementation enforces a default maximum of 8 photos |
| Gallery selection | Multi-file selection allowed | Add Offer supports selecting multiple files in one action |
| Photo order | User-defined order | Reordering persists and drives preview/carousel order |
| Primary preview | First ordered photo | Used for grid/summary by default |
| Upload normalization | Not mandatory | Consistent framing may be applied at render time |
| Render mode | Shared framing rules | Preview, grid, and detail use the same display policy |
| Detail display | Swipeable carousel | Supports all stored photos |
| Processing failure | Placeholder fallback | Layout remains stable |

## Favorites Rules (`OFFERS.FAVORITES.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Favorite control | Heart/star toggle per offer card | Visible in grid cards |
| Save semantics | Toggle saved state for current user | Idempotent per offer/user |
| Persistence | Account-backed | Not local-only storage |
| Sync scope | Cross-session and cross-device | Based on authenticated account |
| My Favorites source | Saved offers only | Uses same offer entity data model |
| My Favorites removal | Explicit remove action per saved item | Removes item from saved set and list |
| My Favorites directions | Walking directions action per saved item | Uses the saved offer location |
| My Favorites unauthenticated access | Redirect to `Login` | Saved list requires authenticated context |

## Promoted Offers Rules (`OFFERS.FEED.PROMOTED.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Display trigger | Initial Offers load before user search | Pre-search feed behavior |
| Placement | Top of feed or dedicated promoted section | Must be visually distinct |
| Labeling | Explicit sponsored/promoted label | Avoid ambiguity |
| Monetization role | Primary feed monetization mechanism | Product policy requirement |
| Retrieval failure | Graceful degradation | Show standard feed without blocking |

## Reported Offer Demotion Rules (`OFFERS.REPORTED.DEMOTION.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Main feed ordering | Reported offers at bottom | Non-reported shown first |
| Search ordering | Reported offers at bottom | Applied after relevance ranking |
| Visual indicator | Red border or red background | Must be visible in both themes |
| Missing report state | Conservative demotion when uncertain | Safer default for moderation flow |

## Theme Rules (`APP.THEME.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Initial theme source | Device/OS preference | Light or dark |
| Manual override precedence | Override wins over OS theme | Until user resets to system |
| Quick theme control location | My Account view | No menu button or global header in standard views |
| Theme apply timing from My Account | Immediate runtime apply | No app restart required |
| Reset behavior | Return to system-follow mode | Uses current OS preference |
| Theme coverage | Both themes fully implemented | Applies across all app views |

## Localization Rules (`APP.LOCALIZATION.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Default language value | Device/system locale | Applied at startup when no override |
| Manual language override | Available in app settings | Persists for user account |
| Quick language control location | My Account view | No menu button or global header in standard views |
| Language apply timing from My Account | Immediate runtime apply | UI text and language dictionaries refresh in current view |
| UI string source | Externalized resource files | No hardcoded UI text |
| Search dictionaries | Load by selected language | Used by smart search and tag suggestions |
| Missing translation key | Fallback to default language | Prevents blank UI text |
| Missing language dictionary | Feature-level fallback | Non-blocking exact match and selected-tag suggestion flow remains available |

## Startup Splash and Blocking Loading Rules (`APP.SHELL.001`, `OFFERS.SEARCH.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Splash display trigger | App startup | Runs before first interactive view |
| Splash duration | About 2 seconds | Target duration, not hard real-time |
| Splash behavior | Material 3 startup surface with a smooth exit | Keeps startup identity consistent |
| Global loading trigger | Any required in-view data request in progress | Includes initial location fetch and search |
| Loading UI | Blocking overlay with animated indicator | Prevents accidental double actions |
| Interaction during loading | Disabled for underlying view | Overlay blocks taps/clicks/inputs |
| Concurrent requests | Reference-counted busy state | Overlay hides only when all required requests complete |
| Request failure | Hide overlay and show normal error/empty UI state | Failure must not leave UI blocked |

## Location Selection Rules (`ADD.OFFER.LOCATION.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Auto-population trigger | Add Offer view open | Use current GPS location when available |
| Auto-population display value | Nearest resolved address label | Derived from reverse-geocoding GPS coordinates |
| Permission denied | Keep location empty and surface error state | User can still use location suggestions by text |
| Confirm action | Persists selected location in draft | No publish action implied |
| Edit action | Returns location to editable mode | Re-enables confirm flow |
| Search interaction | Typeahead suggestions from 3rd character | No dedicated Search button |
| Search timing | Debounce until a short quiet period after the last character | Only one lookup per settled query |
| Search result reuse | Cache identical queries for a bounded period | Applies on device and at the API |
| Reverse-geocode timing | Initial position once, then only on tap end, drag end, or center-pin action | No reverse lookup during a continuous drag |
| Search selection | Replaces current selected location | Latest user-selected result wins |
| Textbox after selection | Set to selected suggestion label | Keeps chosen place visible to user |
| Coordinate visibility in UI | Hidden | Raw `lat`/`lng` never shown to end users in Add Offer location text |
| Coordinate persistence | Persist `lat`/`lng` in draft and DB | Internal data only, used for map and backend storage |
| Reverse-geocode fallback | Show generic non-coordinate label | Do not expose numeric coordinates when address not resolved |
| Mini map behavior | Show selected location red marker | Updates when selected result changes |
| Initial button state | Confirm enabled, Edit disabled | Before location confirmation |
| After confirm | Confirm disabled, Edit enabled | Location is locked |
| After edit | Edit disabled, Confirm enabled | Location can be changed again |

## Map and Geocoding Stack Rules (`APP.MAP.STACK.001`, `APP.CONFIG.MAPS.001`, `OFFERS.MAP.001`, `ADD.OFFER.LOCATION.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| In-view map renderer | Native Google Maps view | Offers and Add Offer use the same surface |
| Alternate map renderers | Not bundled and not used as fallback | No web-based map page or scripted map library |
| Address search provider | Photon through the app API | No client-side geocoding service calls |
| Reverse geocoding provider | Photon through the app API | Same service as forward search |
| Search result policy | Debounce input and cache identical queries | Bounded cache lifetime on device and API |
| Offer click redirect | Google Maps | Same provider as the in-view renderer |
| Provider switches | Not available | No display, geocoding, or redirect provider option |
| Map initialization failure | Report failure; show no alternate map | App stays available outside the map |
| Geocoding failure | Report 503 with a standard error object | Distinguished from an empty result |

## Offers Location Display Rules (`OFFERS.MAP.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Offers location text value | Human-readable address label | Applies to user-facing location text in Offers view |
| Coordinate visibility in Offers UI | Hidden | Raw `lat`/`lng` not displayed to end users |
| Coordinate usage | Internal only | Coordinates still drive map markers, filtering, directions, and persistence |
| Address-label fallback | Generic non-coordinate label | Avoid exposing numeric coordinates when no address is resolved |

## Offer Availability Feedback Rules (`OFFERS.LIST.ACTIONS.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Feedback label | `Available?` | Displayed with thumbs controls |
| Upvote control | Thumbs up icon | Increments positive counter by 1 |
| Downvote control | Thumbs down icon | Increments negative counter by 1 |
| Vote uniqueness | One vote per user per offer | User cannot vote again on the same offer |
| Button state after vote | Both thumbs buttons disabled | Buttons remain visible but cannot be used again by same user |
| Button state before vote | Both thumbs buttons enabled | Vote action is available when user has not voted |
| Counter default | `0` | Used when no prior feedback exists |
| Counter display | Positive as integer, negative as integer count | Example `12` up and `3` down |

## Report Prefill and Generic Report Rules (`OFFERS.LIST.ACTIONS.001`, `REPORTS.OFFER.PREFILL.001`, `REPORTS.SUBMIT.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Report button in offer item | Open the offer-scoped Report overlay | Does not submit immediately from Offers view |
| Prefilled offer context | Include selected offer preview | Business, image, description, tags |
| Prefilled metadata | `userId`, `offerId`, report date/time, text | Captured at report-button press time |
| Direct Reports access | Only from an offer's Report action | No `Reports` destination in the shared footer |
| Report payload from offer flow | Include message + metadata | Includes `userId`, `offerId`, and report date/time |
| Reports route alias | Legacy complaints entry opens the same offer-scoped report | Backward-compatible access path; not a footer destination |
| Reports authentication | Active session required for the report overlay | Unauthenticated user is redirected to `Login` |

## Suggestions Submission Rules (`SUGGESTIONS.SUBMIT.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Suggestion message | Required | Blank suggestion is rejected |
| Contact field | Optional | Stored when provided |
| Success navigation | Redirect to `Offers` | Applies only after successful submission |
| Failure behavior | Stay in Suggestions and show status/error | No redirect on failed submission |

## Account Session and Post-Submit Navigation Rules (`APP.SHELL.001`, `ACCOUNT.AUTH.*`, `ACCOUNT.PROFILE.001`, `ADD.OFFER.LAYOUT.001`, `REPORTS.OFFER.PREFILL.001`, `REPORTS.SUBMIT.001`, `SUGGESTIONS.SUBMIT.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Startup first view (no session) | `Login` | Unauthenticated user starts in Login view |
| Startup first view (with session) | `Offers` (immersive full-screen feed) | Active authenticated session skips Login |
| Login success navigation | Redirect to `Offers` | Session established before redirect |
| Create user success navigation | Redirect to `Offers` | User is automatically authenticated |
| Login view secondary action | Link to `Create User` | Allows account creation from auth entry point |
| Create user email validation | Required valid email format | Reject malformed emails |
| Create user password validation | Strong password required | Minimum 8 chars, letters and numbers |
| Session persistence | Persist on device | User remains logged in across app restarts |
| Startup with expired persisted session | Clear session and redirect to `Login` | Prevent access with invalid token |
| My Account unauthenticated access | Redirect to `Login` | Profile requires active session |
| My Account owned offers source | Authenticated user's created offers only | Excludes offers created by other users |
| My Account owned offer actions | `Edit` and `Remove` only | Favorite and availability controls are not shown in My Account list |
| Owned offer remove confirmation | Explicit `Yes` / `No` prompt | Prevents accidental deletion |
| Owned offer remove cancel | Keep offer unchanged | `No` closes confirmation with no mutation |
| Owned offer edit navigation | Open Add Offer in edit mode | Target offer is preloaded into the editor |
| Logout behavior | Clear session and redirect to `Login` | Applies from My Account context |
| Suggestions submit success | Redirect to `Offers` | Applies only when response has no errors |
| Reports submit success | Return to the offer the report was opened from | Applies only when response has no errors |
| Add Offer submit success | Redirect to `Offers` | Applies only when offer create response has no errors |
| Edit Offer submit success | Redirect to `My Account` | Applies only when offer update response has no errors |
| Any submit error | Stay in current view and show error/status | No redirect on failed response |

## Immersive Offers Feed Navigation Rules (`OFFERS.FEED.IMMERSIVE.001`, `OFFERS.IMMERSIVE.001`, `APP.SHELL.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Default Offers presentation | Immersive full-screen feed | Applies at startup and after login |
| Return from immersive feed | `Map` option in the Offers header switch opens the standard Offers view | Left panel has no back control |
| Immersive entry point | `Feed` option in the Offers header switch | No footer view button and no hero view button |
| Left panel option order | Offers, Favorites, Search, Suggestions, Account | Shared footer order; Create is a separate floating action |
| Add Offer from immersive feed | Close immersive mode and open Add Offer | Add Offer renders with standard padding |
| Destination opened from immersive feed | Shows a back control returning to the immersive feed | Only while immersive mode is enabled |
| Immersive application-menu option | Not displayed | Preferences live in Account; no global header exists |

## Immersive Feed Responsive Rules (`OFFERS.FEED.RESPONSIVE.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Narrow viewport breakpoint | Viewport width below `768px` | Mobile presentation |
| Narrow viewport navigation | Bottom footer bar | Side panel is not rendered |
| Narrow viewport search | Icon in the top bar opening a search overlay | Inline search input is hidden |
| Narrow viewport footer order | Offers, Favorites, Search, Suggestions, Account | Favorites and Search are footer destinations |
| Offers top controls | Feed/Map switch, search, coverage summary and Favorites-only filters | Feed selected by default; the coverage summary opens the Search destination |
| Offer action control presentation | Icons on every viewport size | Accessible labels always provided |
| Offer action control captions | Wide viewport only | Narrow viewport stays icon-only |
| Photo swipe direction | Swipe left shows next photo, swipe right shows previous | Wraps around at the ends |
| Photo swipe threshold | `max(40px, 18% of the panel width)` | Shorter swipes are ignored |
| Wide viewport navigation | Fixed side panel | Search input and coverage summary stay inline; distance selection lives on the Search destination |

## Logging Rules (`APP.LOGGING.001`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Logging framework | Serilog | Preferred logging pipeline |
| Global minimum level | Configurable via internal configuration | Example: `Information`, `Warning`, `Error` |
| File sink | Enabled and persistent | Rolling log files |
| Database sink | Enabled and persistent | Writes to `logs` table |
| Database sink minimum level | Separately configurable | Can be stricter than global minimum |
| Invalid configured level | Fallback to `Information` | Avoid startup failure |
| Sink failure handling | Other sinks continue when possible | API should remain available |

## Hybrid Conformity and Shell Navigation Rules (`APP.SHELL.002`, `APP.SHELL.003`, `APP.SHELL.004`)

| Decision Point | Default Rule | Notes |
|---|---|---|
| Navigation container | Native stack + tab navigator for stack/tab state, transitions and gestures | No custom global navigator |
| Visible navigation chrome | Material 3 app bars on standard views; M3 navigation bar/rail, immersive stays headerless | `APP.SHELL.005`, `APP.SHELL.002` |
| Visual system | Material 3 authoritative via `DESIGN.md` and `@expo/ui` Jetpack Compose | M3 roles/shape/type/glyphs on Android; no authored brand overlay |
| Modal presentation | One sheet modality for sub-tasks and one native-route modality for destinations | `APP.MODALITY.UNIFICATION.001`; no third modal system |
| Platform dismissal | Routed through in-app cancel path; discard confirmation when dirty | Preserves `ADD.OFFER.EXIT.001` |
| System Back | Native lifecycle handlers replace custom global BackHandler | Preserves immersive close and discard |
| Insets | Safe-area/window/IME insets applied without changing brand visuals | Behavior, not restyle |
| Reduce Motion | OS animation setting changes transitions only | Brand UI unchanged |
| Platform scope | Android-only | Web client and web E2E removed |
| Accessibility | Behavior verified (font scale, screen reader, 44pt targets) | No platform-specific visual restyle |
