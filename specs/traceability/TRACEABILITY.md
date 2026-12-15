# Traceability

## ID Convention
- Pattern: `<VIEW>.<AREA>.<NNN>`
- Examples:
  - `APP.SHELL.001`
  - `OFFERS.SEARCH.001`
  - `ADD.OFFER.IMAGE.001`

## Mapping Rules
1. Every spec ID must have at least one BDD scenario.
2. Every contract file must reference at least one spec ID.
3. Every example fixture must reference exactly one primary spec ID.
4. Related specs must be linked bidirectionally where behavior depends on each other.

## Initial Coverage Matrix

| Spec ID | Feature File | Contract | Examples |
|---|---|---|---|
| `APP.SHELL.001` | `bdd/app-shell.feature`, `bdd/account-management.feature` | N/A | `examples/application-shell/app-shell.startup.json` |
| `APP.TEXTCOUNTER.001` | `bdd/text-input-counter.feature` | N/A | N/A |
| `APP.API.CONNECTIVITY.001` | `bdd/app-api-connectivity.feature` | N/A | N/A |
| `APP.LOGGING.001` | `bdd/logging-configuration.feature` | N/A | `examples/application-shell/app-logging.configuration.json` |
| `APP.PERSISTENCE.001` | `bdd/app-persistence.feature` | N/A | N/A |
| `APP.CONFIG.MAPS.001` | `bdd/map-provider-configuration.feature` | `contracts/json-schema/location-search-result.schema.json`, `contracts/json-schema/location-search-results-response.schema.json`, `contracts/json-schema/geo-point.schema.json` | `examples/application-shell/app-config-maps.providers.json` |
| `APP.MAP.STACK.001` | `bdd/app-map-stack.feature` | N/A | `examples/application-shell/app-map-stack.render.json` |
| `APP.LOCATION.QUERY.001` | `bdd/app-location-query.feature` | N/A | `examples/application-shell/app-location-query.debounce.json` |
| `APP.THEME.001` | `bdd/app-theme.feature` | N/A | `examples/application-shell/app-theme.system-dark.json` |
| `APP.THEME.002` | `bdd/app-theme-surface-coverage.feature` | N/A | N/A |
| `APP.THEME.003` | `bdd/app-theme-golden-lantern.feature` | N/A | N/A |
| `APP.THEME.004` | `bdd/app-theme-sunshine-market.feature` | N/A | N/A |
| `APP.THEME.005` | `bdd/app-theme-tangerine-mint.feature` | N/A | N/A |
| `APP.THEME.006` | `bdd/app-theme-world-selection.feature` | N/A | N/A |
| `APP.TYPOGRAPHY.001` | `bdd/app-typography.feature` | N/A | N/A |
| `APP.LOCALIZATION.001` | `bdd/app-localization.feature` | N/A | `examples/application-shell/app-localization.es-ar.json` |
| `APP.NAVIGATION.MODE.001` | `bdd/app-navigation-mode.feature` | N/A | `examples/application-shell/app-navigation-mode.car.json` |
| `APP.RATE.LIMIT.001` | `bdd/app-rate-limit.feature` | `contracts/json-schema/problem-details.schema.json` | `examples/application-shell/app-rate-limit.rejected.json` |
| `APP.VALIDATION.001` | `bdd/app-validation.feature` | `contracts/json-schema/problem-details.schema.json` | `examples/application-shell/app-validation.field-errors.json` |
| `APP.LOCATION.PROVIDER.RESILIENCE.001` | `bdd/app-location-provider-resilience.feature` | `contracts/json-schema/problem-details.schema.json` | `examples/application-shell/app-location-provider.all-failed.json`, `examples/application-shell/app-location-provider.no-results.json` |
| `APP.RESPONSE.CONDITIONAL.001` | `bdd/app-response-conditional.feature` | N/A | `examples/application-shell/app-response-conditional.not-modified.json` |
| `APP.SEARCH.INTERACTION.001` | `bdd/app-search-interaction.feature` | N/A | N/A |
| `APP.RESILIENCE.UX.001` | `bdd/app-resilience-ux.feature` | N/A | N/A |
| `APP.ACCESSIBILITY.UX.001` | `bdd/app-accessibility-ux.feature` | N/A | N/A |
| `APP.HELP.001` | `bdd/app-help.feature` | N/A | N/A |
| `APP.ACCESSIBILITY.UX.002` | `bdd/app-accessibility-control-semantics.feature` | N/A | N/A |
| `APP.ACCESSIBILITY.UX.003` | `bdd/app-announced-feedback.feature` | N/A | N/A |
| `APP.FEEDBACK.001` | `bdd/app-feedback-lifecycle.feature` | N/A | N/A |
| `APP.LOCATION.FALLBACK.001` | `bdd/app-location-fallback.feature` | N/A | N/A |
| `APP.LOCATION.DEV.001` | `bdd/app-location-dev-override.feature` | N/A | N/A |
| `APP.LOCATION.DEVICE.001` | `bdd/app-location-device.feature` | N/A | N/A |
| `APP.ADAPTIVE.UX.002` | `bdd/app-adaptive-ux-002.feature` | N/A | N/A |
| `OFFERS.ACTIONS.LABELS.001` | `bdd/offers-action-labels.feature` | N/A | N/A |
| `APP.LIST.VIRTUALIZATION.001` | `bdd/app-list-virtualization.feature` | N/A | N/A |
| `OFFERS.FILTER.SIMPLIFICATION.001` | `bdd/offers-filter-simplification.feature` | `contracts/json-schema/offer-search-request.schema.json` | N/A |
| `ADD.OFFER.IMAGE.SIZE.001` | `bdd/add-offer-image-size.feature` | `contracts/json-schema/add-offer-draft.schema.json` | N/A |
| `APP.PLATFORM.CHROME.001` | `bdd/app-platform-chrome.feature` | N/A | N/A |
| `OFFERS.UX.002` | `bdd/offers-action-feedback.feature` | N/A | N/A |
| `OFFERS.UX.003` | `bdd/offers-expressive-layout.feature` | N/A | N/A |
| `APP.ONBOARD.001` | `bdd/app-onboarding.feature` | N/A | N/A |
| `ADD.OFFER.UX.001` | `bdd/add-offer-ux.feature` | `contracts/json-schema/add-offer-draft.schema.json` | `examples/add-offer/add-offer-draft.valid.json` |
| `ADD.OFFER.EXIT.001` | `bdd/add-offer-exit.feature` | N/A | N/A |
| `ADD.OFFER.KEYBOARD.001` | `bdd/add-offer-keyboard.feature` | N/A | N/A |
| `ADD.OFFER.ICONOGRAPHY.001` | `bdd/add-offer-iconography.feature` | N/A | N/A |
| `ADD.OFFER.INPUT.BOUNDS.001` | `bdd/add-offer-input-bounds.feature` | `contracts/json-schema/add-offer-draft.schema.json` | N/A |
| `ADD.OFFER.VISUAL.HIERARCHY.001` | `bdd/add-offer-visual-hierarchy.feature` | N/A | N/A |
| `ADD.OFFER.TABLET.LAYOUT.001` | `bdd/add-offer-tablet-layout.feature` | N/A | N/A |
| `ADD.OFFER.TAG.LIMIT.001` | `bdd/add-offer-tag-limit.feature` | `contracts/json-schema/add-offer-draft.schema.json` | N/A |
| `APP.ADAPTIVE.UX.001` | `bdd/app-adaptive-ux.feature` | N/A | `examples/offers-view/offers-immersive-feed.responsive.json` |
| `APP.POLISH.UX.001` | `bdd/app-polish-ux.feature` | N/A | N/A |
| `ADD.OFFER.LOCATION.003` | `bdd/add-offer-accessible-map-pin.feature` | `contracts/json-schema/offer-location.schema.json`, `contracts/json-schema/geo-point.schema.json` | `examples/add-offer/add-offer-map-pin.json` |
| `ACCOUNT.AUTH.LOGIN.001` | `bdd/account-management.feature` | `contracts/json-schema/login-request.schema.json`, `contracts/json-schema/auth-session.schema.json` | `examples/account-management/login-user.input.json`, `examples/account-management/login-user.output.json` |
| `ACCOUNT.AUTH.PASSWORD.001` | `bdd/account-auth-password.feature` | `contracts/json-schema/password-reset-request.schema.json`, `contracts/json-schema/command-result.schema.json` | `examples/account-management/password-reset.input.json` |
| `ACCOUNT.AUTH.GOOGLE.001` | `bdd/account-auth-google.feature` | `contracts/json-schema/google-signin-request.schema.json`, `contracts/json-schema/auth-session.schema.json` | `examples/account-management/google-signin.input.json`, `examples/account-management/login-user.output.json` |
| `ACCOUNT.AUTH.INPUT.001` | `bdd/auth-input-affordances.feature` | N/A | N/A |
| `ACCOUNT.SETTINGS.AFFORDANCE.001` | `bdd/account-settings-affordance.feature` | N/A | N/A |
| `ACCOUNT.AUTH.REGISTER.001` | `bdd/account-management.feature` | `contracts/json-schema/register-user-request.schema.json`, `contracts/json-schema/command-result.schema.json` | `examples/account-management/register-user.input.json`, `examples/account-management/register-user.output.json` |
| `ACCOUNT.AUTH.KEYBOARD.001` | `bdd/account-auth-keyboard.feature` | N/A | N/A |
| `ACCOUNT.PROFILE.001` | `bdd/account-management.feature` | `contracts/json-schema/user-profile.schema.json`, `contracts/json-schema/account-offers-response.schema.json`, `contracts/json-schema/offer-item.schema.json`, `contracts/json-schema/add-offer-draft.schema.json`, `contracts/json-schema/command-result.schema.json` | `examples/account-management/my-profile.output.json`, `examples/account-management/my-owned-offers.output.json`, `examples/account-management/owned-offer-draft.output.json`, `examples/account-management/logout.output.json` |
| `ACCOUNT.PROFILE.AVATAR.001` | `bdd/account-avatar.feature` | `contracts/json-schema/set-avatar-request.schema.json`, `contracts/json-schema/user-profile.schema.json`, `contracts/json-schema/command-result.schema.json` | `examples/account-management/set-avatar.input.json`, `examples/account-management/set-avatar.output.json` |
| `OFFERS.COMMENTS.001` | `bdd/offers-comments.feature` | `contracts/json-schema/offer-comment.schema.json`, `contracts/json-schema/offer-comments-response.schema.json`, `contracts/json-schema/create-comment-request.schema.json` | `examples/offers-actions/comment-create.input.json`, `examples/offers-actions/comment-create.output.json`, `examples/offers-actions/comments-list.output.json` |
| `OFFERS.COMMENTS.PAGINATION.001` | `bdd/offers-comments-pagination.feature` | `contracts/json-schema/offer-comments-response.schema.json`, `contracts/json-schema/offer-comment.schema.json` | `examples/offers-actions/comments-list-paged.output.json`, `examples/offers-actions/comments-list-last-page.output.json` |
| `SUGGESTIONS.SUBMIT.001` | `bdd/suggestions-submit.feature`, `bdd/app-shell.feature` | `contracts/json-schema/suggestion-request.schema.json`, `contracts/json-schema/command-result.schema.json` | `examples/suggestions/submit-suggestion.input.json`, `examples/suggestions/submit-suggestion.output.json` |
| `REPORTS.SUBMIT.001` | `bdd/reports-submit.feature`, `bdd/app-shell.feature` | `contracts/json-schema/report-request.schema.json`, `contracts/json-schema/command-result.schema.json` | `examples/reports/report-generic.input.json`, `examples/reports/report-generic.output.json` |
| `OFFERS.LAYOUT.001` | `bdd/offers-layout-and-navigation.feature` | N/A | `examples/offers-view/offers-layout.render.json` |
| `OFFERS.SEARCH.001` | `bdd/offers-search.feature` | `contracts/json-schema/offer-search-request.schema.json`, `contracts/json-schema/offer-search-response.schema.json`, `contracts/json-schema/offer-item.schema.json`, `contracts/json-schema/business-marker.schema.json`, `contracts/json-schema/geo-point.schema.json` | `examples/offers-search/search-by-tag.input.json`, `examples/offers-search/search-by-tag.output.json`, `examples/offers-search/search-empty.output.json` |
| `OFFERS.SEARCH.PAGINATION.001` | `bdd/offers-search-pagination.feature` | `contracts/json-schema/offer-search-request.schema.json`, `contracts/json-schema/offer-search-response.schema.json`, `contracts/json-schema/offer-item.schema.json`, `contracts/json-schema/business-marker.schema.json` | `examples/offers-search/search-paged.input.json`, `examples/offers-search/search-paged.output.json`, `examples/offers-search/search-page-out-of-range.output.json` |
| `OFFERS.SEARCH.SMART.001` | `bdd/offers-smart-search.feature` | `contracts/json-schema/offer-search-request.schema.json`, `contracts/json-schema/offer-search-response.schema.json`, `contracts/json-schema/offer-item.schema.json`, `contracts/json-schema/business-marker.schema.json` | `examples/offers-view/offers-smart-search.fuzzy.json` |
| `OFFERS.SEARCH.VISIBILITY.001` | `bdd/offers-search-visibility.feature` | `contracts/json-schema/offer-search-request.schema.json` | N/A |
| `OFFERS.UX.001` | `bdd/offers-ux.feature` | N/A | N/A |
| `OFFERS.MODE.SWITCH.001` | `bdd/offers-mode-switch.feature` | N/A | N/A |
| `OFFERS.FEED.PROMOTED.001` | `bdd/offers-promoted.feature` | `contracts/json-schema/offer-search-response.schema.json` | `examples/offers-view/offers-promoted-feed.json` |
| `OFFERS.FEED.IMMERSIVE.001` | `bdd/offers-immersive-feed.feature` | `contracts/json-schema/offer-search-response.schema.json` | `examples/offers-view/offers-immersive-feed.render.json`, `examples/offers-view/offers-immersive-feed.multi-photo.json` |
| `OFFERS.FEED.RESPONSIVE.001` | `bdd/offers-immersive-responsive.feature` | N/A | `examples/offers-view/offers-immersive-feed.responsive.json` |
| `OFFERS.IMMERSIVE.001` | `bdd/offers-immersive-back.feature` | N/A | N/A |
| `OFFERS.GRID.CARDS.001` | `bdd/offers-grid-cards.feature` | N/A | `examples/offers-view/offers-grid-cards.responsive.json` |
| `OFFERS.IMAGE.RENDERING.001` | `bdd/offers-image-rendering.feature` | `contracts/json-schema/add-offer-draft.schema.json`, `contracts/json-schema/offer-search-response.schema.json` | `examples/offers-view/offers-image-rendering.framing.json` |
| `OFFERS.FAVORITES.001` | `bdd/offers-favorites.feature` | `contracts/json-schema/offer-search-response.schema.json`, `contracts/json-schema/set-favorite-request.schema.json`, `contracts/json-schema/command-result.schema.json` | `examples/offers-actions/set-favorite.input.json`, `examples/offers-actions/set-favorite.output.json`, `examples/offers-view/offers-favorites.toggle.json` |
| `OFFERS.FEED.STABILITY.001` | `bdd/offers-feed-stability.feature` | N/A | N/A |
| `OFFERS.REPORTED.DEMOTION.001` | `bdd/offers-reported-demotion.feature` | `contracts/json-schema/offer-search-response.schema.json` | `examples/offers-view/offers-reported-demotion.order.json` |
| `OFFERS.DETAIL.ACTIONS.001` | `bdd/offers-detail-actions.feature` | `contracts/json-schema/offer-search-response.schema.json`, `contracts/json-schema/offer-item.schema.json` | `examples/offers-view/offers-detail-actions.zoom-directions.json` |
| `OFFERS.PHOTOS.CAROUSEL.001` | `bdd/offers-photos-carousel.feature` | `contracts/json-schema/add-offer-draft.schema.json`, `contracts/json-schema/offer-search-response.schema.json` | `examples/offers-view/offers-photos-carousel.reorder.json` |
| `OFFERS.MAP.001` | `bdd/offers-search.feature`, `bdd/offers-list-item.feature`, `bdd/map-provider-configuration.feature` | N/A | `examples/offers-view/offers-map.directions.json` |
| `OFFERS.LIST.ITEM.001` | `bdd/offers-list-item.feature` | N/A | `examples/offers-view/offers-list-item.render.json` |
| `OFFERS.LIST.ACTIONS.001` | `bdd/offers-list-item.feature`, `bdd/reports-offer-prefill.feature` | `contracts/json-schema/offer-search-response.schema.json`, `contracts/json-schema/offer-availability-vote-request.schema.json`, `contracts/json-schema/report-offer-request.schema.json`, `contracts/json-schema/command-result.schema.json` | `examples/offers-actions/vote-availability.input.json`, `examples/offers-actions/vote-availability.output.json`, `examples/offers-actions/report-offer.input.json`, `examples/offers-actions/report-offer.output.json` |
| `REPORTS.OFFER.PREFILL.001` | `bdd/reports-offer-prefill.feature` | `contracts/json-schema/report-request.schema.json`, `contracts/json-schema/offer-item.schema.json` | `examples/reports/report-prefill.input.json` |
| `REPORTS.FORM.002` | `bdd/reports-contributor-fields.feature` | N/A | N/A |
| `REPORTS.SHEET.001` | `bdd/reports-sheet.feature` | N/A | N/A |
| `OFFERS.NAV.ADD.001` | `bdd/offers-layout-and-navigation.feature` | N/A | `examples/offers-view/offers-nav-add.tap.json` |
| `OFFERS.NAV.ADD.002` | `bdd/create-action-overlay-visibility.feature` | N/A | N/A |
| `ADD.OFFER.LAYOUT.001` | `bdd/add-offer-layout.feature` | `contracts/json-schema/add-offer-draft.schema.json` | `examples/add-offer/add-offer-layout.render.json` |
| `ADD.OFFER.IMAGE.001` | `bdd/add-offer-image.feature` | `contracts/json-schema/add-offer-draft.schema.json`, `contracts/json-schema/offer-image.schema.json` | `examples/add-offer/add-offer-draft.valid.json` |
| `ADD.OFFER.LOCATION.001` | `bdd/add-offer-image.feature`, `bdd/add-offer-location.feature`, `bdd/map-provider-configuration.feature` | `contracts/json-schema/add-offer-draft.schema.json`, `contracts/json-schema/offer-location.schema.json`, `contracts/json-schema/location-search-result.schema.json`, `contracts/json-schema/location-search-results-response.schema.json`, `contracts/json-schema/geo-point.schema.json` | `examples/add-offer/add-offer-draft.manual-location.json`, `examples/add-offer/add-offer-draft.permission-denied.json`, `examples/locations/location-search.output.json`, `examples/locations/location-reverse.output.json` |
| `ADD.OFFER.LOCATION.002` | `bdd/add-offer-location.feature` | `contracts/json-schema/offer-location.schema.json`, `contracts/json-schema/geo-point.schema.json` | `examples/add-offer/add-offer-map-pin.json` |
| `ADD.OFFER.DESCRIPTION.TAGS.001` | `bdd/add-offer-tags.feature` | `contracts/json-schema/add-offer-draft.schema.json` | `examples/add-offer/add-offer-description-tags.json` |
| `ADD.OFFER.TAGS.SUGGESTIONS.001` | `bdd/add-offer-tag-suggestions.feature` | `contracts/json-schema/add-offer-draft.schema.json` | `examples/add-offer/add-offer-tag-suggestions.json` |
| `APP.SHELL.002` | `bdd/app-shell-native-behavior.feature` | N/A | N/A |
| `APP.SHELL.003` | `bdd/app-shell-native-behavior.feature` | N/A | N/A |
| `APP.SHELL.004` | `bdd/app-shell-native-behavior.feature` | N/A | N/A |
| `APP.SHELL.005` | `bdd/app-shell-headerless.feature` | N/A | N/A |
| `APP.BRAND.001` | `bdd/app-brand.feature` | N/A | N/A |
| `APP.LIFECYCLE.001` | `bdd/app-lifecycle.feature` | N/A | N/A |
| `APP.ACCESSIBILITY.UX.004` | `bdd/app-navigation-focus.feature` | N/A | N/A |
| `APP.HAPTICS.001` | `bdd/app-haptics.feature` | N/A | N/A |
| `APP.BOTTOM_SHEET.001` | `bdd/app-bottom-sheet.feature` | N/A | N/A |
| `APP.NATIVE_MAP.001` | `bdd/native-map.feature` | N/A | N/A |
| `OFFERS.GUEST.001` | `bdd/offers-guest.feature`, `bdd/app-shell.feature` | N/A | N/A |
| `OFFERS.EMPTY.001` | `bdd/offers-empty.feature`, `bdd/offers-ux.feature` | N/A | N/A |
| `APP.PERFORMANCE.001` | `bdd/app-performance.feature` | N/A | N/A |
| `ADD.OFFER.SEQUENCED.001` | `bdd/add-offer-sequenced.feature` | `contracts/json-schema/add-offer-draft.schema.json` | N/A |
| `APP.MODALITY.UNIFICATION.001` | `bdd/app-modality-unification.feature` | N/A | N/A |
| `OFFERS.SEARCH.KEYBOARD.001` | `bdd/offers-search-keyboard.feature` | N/A | N/A |
| `APP.SYMBOL.VOCABULARY.001` | `bdd/app-symbol-vocabulary.feature` | N/A | N/A |
| `ADD.OFFER.PROGRESSIVE.DISCLOSURE.001` | `bdd/add-offer-progressive-disclosure.feature` | N/A | N/A |
| `OFFERS.ACTION.UNDO.001` | `bdd/offers-action-undo.feature` | N/A | N/A |
| `APP.LOCATION.UNAVAILABLE.001` | `bdd/app-location-unavailable.feature` | N/A | N/A |
| `APP.HELP.CONTEXTUAL.001` | `bdd/app-help-contextual.feature` | N/A | N/A |
| `APP.HELP.SEARCH.001` (deprecated v1.3) | withdrawn | N/A | N/A |
| `APP.DRAFT.RECOVERY.001` | `bdd/app-draft-recovery.feature` | N/A | N/A |
| `OFFERS.SEARCH.RECENTS.001` | `bdd/offers-search-recents.feature` | N/A | N/A |
| `REPORTS.REASONS.001` | `bdd/reports-reasons.feature` | N/A | N/A |
| `APP.PERFORMANCE.PROFILE.001` | `bdd/app-performance-profile.feature` | N/A | N/A |
| `APP.ADAPTIVE.LANDSCAPE.001` | `bdd/app-adaptive-landscape.feature` | N/A | N/A |
| `APP.M3E.001` | `bdd/app-m3e-android.feature` | N/A | `m3e-build/design.json` |
