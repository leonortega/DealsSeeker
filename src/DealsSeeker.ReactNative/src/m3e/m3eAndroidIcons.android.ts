/** Material Symbols XML assets used by m3e-build/design.json. */
export type M3eAndroidIconName =
  | 'add'
  | 'amp_stories'
  | 'arrow_back'
  | 'arrow_forward'
  | 'attach_money'
  | 'bookmark_add'
  | 'chat'
  | 'check'
  | 'check_box'
  | 'check_box_outline_blank'
  | 'check_circle'
  | 'close'
  | 'delete'
  | 'description'
  | 'directions'
  | 'done'
  | 'edit'
  | 'expand_more'
  | 'explore'
  | 'face'
  | 'favorite'
  | 'favorite_border'
  | 'favorite_filled'
  | 'filter_alt_off'
  | 'fullscreen'
  | 'help'
  | 'history'
  | 'info'
  | 'label'
  | 'lightbulb'
  | 'light_mode'
  | 'list'
  | 'local_bar'
  | 'location_on'
  | 'lock'
  | 'login'
  | 'logout'
  | 'mail'
  | 'mic'
  | 'more_horiz'
  | 'more_vert'
  | 'my_location'
  | 'near_me'
  | 'near_me_filled'
  | 'notes'
  | 'palette'
  | 'person'
  | 'person_add'
  | 'person_off'
  | 'photo_camera'
  | 'photo_library'
  | 'publish'
  | 'refresh'
  | 'report'
  | 'restaurant'
  | 'save'
  | 'search'
  | 'sell'
  | 'send'
  | 'settings'
  | 'share'
  | 'swap_horiz'
  | 'star'
  | 'stars'
  | 'thumb_down'
  | 'thumb_up'
  | 'translate'
  | 'undo'
  | 'verified_user'
  | 'visibility'
  | 'visibility_off'
  | 'warning'
  | 'wb_sunny'
  | 'wifi_off';

/** Fallbacks where the installed @expo/material-symbols package has no exact XML. */
export const M3E_ANDROID_ICON_FALLBACKS: Partial<Record<M3eAndroidIconName, string>> = {
  done: 'check',
  expand_more: 'keyboard_arrow_down',
  favorite_border: 'favorite',
};

const sources: Record<string, number> = {
  add: require('@expo/material-symbols/icons/add.xml'),
  amp_stories: require('@expo/material-symbols/icons/amp_stories.xml'),
  arrow_back: require('@expo/material-symbols/icons/arrow_back.xml'),
  arrow_forward: require('@expo/material-symbols/icons/arrow_forward.xml'),
  attach_money: require('@expo/material-symbols/icons/attach_money.xml'),
  bookmark_add: require('@expo/material-symbols/icons/bookmark_add.xml'),
  chat: require('@expo/material-symbols/icons/chat.xml'),
  check: require('@expo/material-symbols/icons/check.xml'),
  check_box: require('@expo/material-symbols/icons/check_box.xml'),
  check_box_outline_blank: require('@expo/material-symbols/icons/check_box_outline_blank.xml'),
  check_circle: require('@expo/material-symbols/icons/check_circle.xml'),
  close: require('@expo/material-symbols/icons/close.xml'),
  delete: require('@expo/material-symbols/icons/delete.xml'),
  description: require('@expo/material-symbols/icons/description.xml'),
  directions: require('@expo/material-symbols/icons/directions.xml'),
  done: require('@expo/material-symbols/icons/check.xml'),
  edit: require('@expo/material-symbols/icons/edit.xml'),
  expand_more: require('@expo/material-symbols/icons/keyboard_arrow_down.xml'),
  explore: require('@expo/material-symbols/icons/explore.xml'),
  face: require('@expo/material-symbols/icons/face.xml'),
  favorite: require('@expo/material-symbols/icons/favorite.xml'),
  favorite_border: require('@expo/material-symbols/icons/favorite.xml'),
  // Filled variants derived from the outline glyphs' outer contour (src/m3e/icons),
  // for selected states such as the active favorites-only pill.
  favorite_filled: require('./icons/favorite_filled.xml'),
  filter_alt_off: require('@expo/material-symbols/icons/filter_alt_off.xml'),
  fullscreen: require('@expo/material-symbols/icons/fullscreen.xml'),
  help: require('@expo/material-symbols/icons/help.xml'),
  history: require('@expo/material-symbols/icons/history.xml'),
  info: require('@expo/material-symbols/icons/info.xml'),
  keyboard_arrow_down: require('@expo/material-symbols/icons/keyboard_arrow_down.xml'),
  label: require('@expo/material-symbols/icons/label.xml'),
  lightbulb: require('@expo/material-symbols/icons/lightbulb.xml'),
  light_mode: require('@expo/material-symbols/icons/light_mode.xml'),
  list: require('@expo/material-symbols/icons/list.xml'),
  local_bar: require('@expo/material-symbols/icons/local_bar.xml'),
  location_on: require('@expo/material-symbols/icons/location_on.xml'),
  lock: require('@expo/material-symbols/icons/lock.xml'),
  login: require('@expo/material-symbols/icons/login.xml'),
  logout: require('@expo/material-symbols/icons/logout.xml'),
  mail: require('@expo/material-symbols/icons/mail.xml'),
  mic: require('@expo/material-symbols/icons/mic.xml'),
  more_horiz: require('@expo/material-symbols/icons/more_horiz.xml'),
  more_vert: require('@expo/material-symbols/icons/more_vert.xml'),
  my_location: require('@expo/material-symbols/icons/my_location.xml'),
  near_me: require('@expo/material-symbols/icons/near_me.xml'),
  near_me_filled: require('./icons/near_me_filled.xml'),
  notes: require('@expo/material-symbols/icons/notes.xml'),
  palette: require('@expo/material-symbols/icons/palette.xml'),
  person: require('@expo/material-symbols/icons/person.xml'),
  person_add: require('@expo/material-symbols/icons/person_add.xml'),
  person_off: require('@expo/material-symbols/icons/person_off.xml'),
  photo_camera: require('@expo/material-symbols/icons/photo_camera.xml'),
  photo_library: require('@expo/material-symbols/icons/photo_library.xml'),
  publish: require('@expo/material-symbols/icons/publish.xml'),
  refresh: require('@expo/material-symbols/icons/refresh.xml'),
  report: require('@expo/material-symbols/icons/report.xml'),
  restaurant: require('@expo/material-symbols/icons/restaurant.xml'),
  save: require('@expo/material-symbols/icons/save.xml'),
  search: require('@expo/material-symbols/icons/search.xml'),
  sell: require('@expo/material-symbols/icons/sell.xml'),
  send: require('@expo/material-symbols/icons/send.xml'),
  settings: require('@expo/material-symbols/icons/settings.xml'),
  share: require('@expo/material-symbols/icons/share.xml'),
  star: require('@expo/material-symbols/icons/star.xml'),
  stars: require('@expo/material-symbols/icons/stars.xml'),
  swap_horiz: require('@expo/material-symbols/icons/swap_horiz.xml'),
  thumb_down: require('@expo/material-symbols/icons/thumb_down.xml'),
  thumb_up: require('@expo/material-symbols/icons/thumb_up.xml'),
  translate: require('@expo/material-symbols/icons/translate.xml'),
  undo: require('@expo/material-symbols/icons/undo.xml'),
  verified_user: require('@expo/material-symbols/icons/verified_user.xml'),
  visibility: require('@expo/material-symbols/icons/visibility.xml'),
  visibility_off: require('@expo/material-symbols/icons/visibility_off.xml'),
  warning: require('@expo/material-symbols/icons/warning.xml'),
  wb_sunny: require('@expo/material-symbols/icons/wb_sunny.xml'),
  wifi_off: require('@expo/material-symbols/icons/wifi_off.xml'),
};

export function m3eAndroidIconSource(icon: M3eAndroidIconName): number {
  const key = M3E_ANDROID_ICON_FALLBACKS[icon] ?? icon;
  const source = sources[key];
  if (source === undefined) {
    throw new Error(`Unknown M3E Android icon: ${icon}`);
  }
  return source;
}
