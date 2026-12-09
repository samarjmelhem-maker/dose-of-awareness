// Is the campaign server answering from this same address?
// What it does: tells the app whether to look for the server beside its own page. On a plain file host (a static
//   copy, the phone apps) this file is served as it is written here, and the app never looks for a server, so no
//   request ever fails. The campaign server answers this same address itself and says "true".
// What it costs: nothing.
// Use: leave this file as it is. To point a static copy or a phone app at a server on another address, write that
//   address in "api.base" in config.js.
export const serverHere = false;
