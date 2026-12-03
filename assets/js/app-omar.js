/* A Dose of Awareness: Ask Dr Omar. The visitor speaks or types a question, sees it written out, and Dr Omar answers in text and voice.
   Answers are read from the reviewed data files and only for the seasons that are open. Nothing the visitor says is stored or sent by this page. */
(function () {
  "use strict";
  var DW = window.DW, C = DW.config, A = DW.app, O = DW.omar, CO = C.omar || {};
  var L = A.L, T = A.T, qs = A.qs, qsa = A.qsa, esc = A.esc, link = A.link, store = A.store, icon = A.icon;

  DW.titles.omar = function () { return L("اسأل د. عمر", "Ask Dr Omar"); };

  /* =============================== THE DRAWING =============================== */
  var SVG = '<svg class="omar-svg" viewBox="0 0 400 440" role="img" aria-label="__LABEL__"><defs><linearGradient id="obg__U__" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9E2FB"/><stop offset="1" stop-color="#52A5E5"/></linearGradient><linearGradient id="osk__U__" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E8BB96"/><stop offset=".5" stop-color="#DFAC86"/><stop offset="1" stop-color="#CE956E"/></linearGradient><linearGradient id="oct__U__" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E7EEF7"/></linearGradient><linearGradient id="ohr__U__" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3B302C"/><stop offset="1" stop-color="#1C1716"/></linearGradient><clipPath id="odc__U__"><circle cx="200" cy="220" r="200"/></clipPath><clipPath id="oel__U__"><path d="M152 168C159 160.5 179 160 186 168C179 174 159 174.5 152 168Z"/></clipPath><clipPath id="oer__U__"><path d="M214 168C221 160 241 160.5 248 168C241 174.5 221 174 214 168Z"/></clipPath><clipPath id="om1__U__"><path d="M182 222C192 227 208 227 218 222C213 235 187 235 182 222Z"/></clipPath><clipPath id="om2__U__"><path d="M184 220.500C193 224 207 224 216 220.500C217 241 183 241 184 220.500Z"/></clipPath></defs><circle cx="200" cy="220" r="200" fill="url(#obg__U__)"/><g clip-path="url(#odc__U__)"><g class="o-body"><path d="M18 440C22 356 74 322 146 304L254 304C326 322 378 356 382 440Z" fill="url(#oct__U__)"/><path d="M158 304L200 384L242 304Z" fill="#B7D6F4"/><path d="M191 340L200 330L209 340L205 356L195 356Z" fill="#16264F"/><path d="M195 356L205 356L211 440L189 440Z" fill="#1C3266"/><path d="M146 304L124 360L164 378L186 440L52 440C56 392 80 338 146 304Z" fill="#FFFFFF"/><path d="M254 304L276 360L236 378L214 440L348 440C344 392 320 338 254 304Z" fill="#EEF3F9"/><path d="M146 304L124 360L164 378L186 440M254 304L276 360L236 378L214 440" fill="none" stroke="#C3D0E3" stroke-width="2.5" stroke-linejoin="round"/><path d="M156 300L176 284L200 332L174 346Z" fill="#DCEBFB"/><path d="M244 300L224 284L200 332L226 346Z" fill="#CBE2F8"/><rect x="238" y="374" width="50" height="28" rx="5" fill="#0B67B2"/><path d="M250 380c4.4 5.2 6.2 8 6.2 11.200a6.2 6.2 0 0 1-12.4 0c0-3.2 1.8-6 6.2-11.200z" fill="#fff"/><rect x="262" y="383" width="20" height="3.6" rx="1.8" fill="#fff"/><rect x="262" y="391" width="13" height="3.6" rx="1.8" fill="#9CCBF0"/><path d="M168 244L168 298C180 322 220 322 232 298L232 244Z" fill="#CE956E"/><path d="M168 262C186 288 214 288 232 262L232 244L168 244Z" fill="#B27650"/></g></g><g class="o-head"><path d="M135 178C124 132 132 86 160 66C196 44 250 52 266 96C274 120 270 152 265 178C266 152 262 130 252 116L148 116C138 130 134 152 135 178Z" fill="#1C1716"/><path d="M138 166C126 162 122 176 126 188C129 198 136 202 141 198Z" fill="#D9A27C"/><path d="M262 166C274 162 278 176 274 188C271 198 264 202 259 198Z" fill="#C0855E"/><path d="M132 174C129 180 130 188 135 192" fill="none" stroke="#B27650" stroke-width="2" stroke-linecap="round"/><path d="M268 174C271 180 270 188 265 192" fill="none" stroke="#A66C48" stroke-width="2" stroke-linecap="round"/><path d="M137 166C135 120 160 92 200 92C240 92 265 120 263 166C263 202 255 230 238 247C226 259 212 265 200 265C188 265 174 259 162 247C145 230 137 202 137 166Z" fill="url(#osk__U__)"/><ellipse cx="186" cy="130" rx="32" ry="10" fill="#F4D2B3" opacity=".4"/><path fill-rule="evenodd" fill="#2A2321" opacity=".88" d="M138 186C141 214 150 237 165 251C177 262 190 266 200 266C210 266 223 262 235 251C250 237 259 214 262 186C260 204 254 220 244 228C238 216 224 207 200 209C176 207 162 216 156 228C146 220 140 204 138 186ZM178 222C185 213 215 213 222 222C219 243 181 243 178 222Z"/><path d="M167 216C178 205 192 205.5 200 209.500C208 205.5 222 205 233 216C222 213.5 210 214 200 217C190 214 178 213.5 167 216Z" fill="#231C1B"/><path d="M137 164C132 136 132 108 146 86C158 62 190 46 224 52C252 58 268 82 268 116C268 134 266 150 263 164C262 150 259 138 254 128C251 118 247 108 240 100C226 104 206 103 190 108C172 113 158 123 150 137C144 147 140 156 137 164Z" fill="url(#ohr__U__)"/><path d="M232 96C208 80 176 84 152 106" fill="none" stroke="#5A4A43" stroke-width="4" stroke-linecap="round" opacity=".55"/><path d="M240 86C214 64 178 66 154 88" fill="none" stroke="#5A4A43" stroke-width="3.5" stroke-linecap="round" opacity=".4"/><path d="M252 104C248 84 234 70 216 64" fill="none" stroke="#5A4A43" stroke-width="3" stroke-linecap="round" opacity=".35"/><g class="o-brows"><path d="M149 153C159 144 176 143 188 149L187 155.500C176 151 162 151 151 158.500Z" fill="#221C1B"/><path d="M251 153C241 144 224 143 212 149L213 155.500C224 151 238 151 249 158.500Z" fill="#221C1B"/></g><g clip-path="url(#oel__U__)"><rect x="148" y="152" width="42" height="28" fill="#FCFCFC"/><g class="o-iris"><circle cx="169.5" cy="167" r="8.6" fill="#6B4426"/><circle cx="169.5" cy="167" r="3.8" fill="#1B1210"/><circle cx="172.2" cy="164.4" r="1.8" fill="#fff"/></g></g><g clip-path="url(#oer__U__)"><rect x="210" y="152" width="42" height="28" fill="#FCFCFC"/><g class="o-iris"><circle cx="230.5" cy="167" r="8.6" fill="#6B4426"/><circle cx="230.5" cy="167" r="3.8" fill="#1B1210"/><circle cx="233.2" cy="164.4" r="1.8" fill="#fff"/></g></g><g class="o-lids"><path d="M150 168C158 157 180 156.5 188 168C180 176 158 176.5 150 168Z" fill="#DDAA84"/><path d="M212 168C220 156.5 242 157 250 168C242 176.5 220 176 212 168Z" fill="#D29B74"/><path d="M152 169.500C160 173 178 173 186 169.500M214 169.500C222 173 240 173 248 169.5" fill="none" stroke="#221C1B" stroke-width="2.6" stroke-linecap="round"/></g><path d="M150.5 168.500C158 159 179 158.5 187.5 168M212.5 168C221 158.5 242 159 249.5 168.5" fill="none" stroke="#221C1B" stroke-width="3.2" stroke-linecap="round"/><path d="M157 176.500C165 179.5 176 179.5 183 176.500M217 176.500C224 179.5 235 179.5 243 176.5" fill="none" stroke="#B27650" stroke-width="1.8" stroke-linecap="round" opacity=".65"/><path d="M204 172C206 185 211 192 209 198C206 203 196 203 191 199" fill="none" stroke="#B27650" stroke-width="3" stroke-linecap="round"/><g class="o-m o-m1"><path d="M182 222C192 227 208 227 218 222C213 235 187 235 182 222Z" fill="#5A211C"/><g clip-path="url(#om1__U__)"><path d="M180 219L220 219L220 227.500C208 231 192 231 180 227.500Z" fill="#fff"/></g><path d="M180 221.500C192 227 208 227 220 221.5" fill="none" stroke="#7A3B2E" stroke-width="2.4" stroke-linecap="round"/><path d="M190 234C196 236.5 204 236.5 210 234" fill="none" stroke="#C17A66" stroke-width="2.2" stroke-linecap="round"/></g><g class="o-m o-m0"><path d="M183 224C192 229.5 208 229.5 217 224" fill="none" stroke="#7A3B2E" stroke-width="3" stroke-linecap="round"/><path d="M191 233C197 235 203 235 209 233" fill="none" stroke="#C17A66" stroke-width="2" stroke-linecap="round"/></g><g class="o-m o-m2"><path d="M184 220.500C193 224 207 224 216 220.500C217 241 183 241 184 220.500Z" fill="#4A1815"/><g clip-path="url(#om2__U__)"><path d="M182 218L218 218L218 225.500C207 228.5 193 228.5 182 225.500Z" fill="#fff"/><ellipse cx="200" cy="239" rx="11" ry="6" fill="#C2665A"/></g><path d="M184 220.500C193 224 207 224 216 220.5" fill="none" stroke="#7A3B2E" stroke-width="2.2" stroke-linecap="round"/></g><g class="o-m o-m3"><ellipse cx="200" cy="227" rx="9.5" ry="8.5" fill="#4A1815"/><path d="M193 222.500C197 224.5 203 224.5 207 222.500L206 220.500C202 219.5 198 219.5 194 220.500Z" fill="#fff"/><ellipse cx="200" cy="227" rx="9.5" ry="8.5" fill="none" stroke="#7A3B2E" stroke-width="2.2"/></g></g><g clip-path="url(#odc__U__)" class="o-hands"><g class="o-hand o-hand-e"><g transform="translate(84 348) rotate(-30)"><path d="M-33 170L-25 4Q0 -5 25 4L33 170Z" fill="url(#oct__U__)" stroke="#C3D0E3" stroke-width="2.5" stroke-linejoin="round"/><path d="M-25.5 16Q0 7 25.5 16" fill="none" stroke="#C3D0E3" stroke-width="2.5" stroke-linecap="round"/><path d="M-17 4Q0 -3 17 4L17 -6L-17 -6Z" fill="#B7D6F4"/><path d="M-19 -15L-38 -43" stroke="#DDAA84" stroke-width="13.5" stroke-linecap="round" fill="none"/><path d="M-25 -2Q-29 -30 -24.5 -55L24 -55Q28.5 -30 25 -2Q0 7 -25 -2Z" fill="url(#osk__U__)"/><rect x="-24.5" y="-98" width="11.4" height="52" rx="5.7" fill="#E4B48F"/><rect x="-11.8" y="-108" width="11.4" height="62" rx="5.7" fill="#E1B08A"/><rect x="0.9" y="-102" width="11.4" height="56" rx="5.7" fill="#DCA983"/><rect x="13.6" y="-88" width="10.6" height="42" rx="5.3" fill="#D6A17A"/><path d="M-15 -24Q0 -15 17 -27" fill="none" stroke="#B27650" stroke-width="1.8" stroke-linecap="round" opacity=".5"/><path d="M-12 -38Q0 -31 13 -39" fill="none" stroke="#B27650" stroke-width="1.5" stroke-linecap="round" opacity=".35"/><path d="M-20 -18Q-14 -26 -12 -40" fill="none" stroke="#B27650" stroke-width="1.5" stroke-linecap="round" opacity=".4"/></g></g><g class="o-hand o-hand-w"><g transform="translate(326 336) rotate(9)"><path d="M-33 170L-25 4Q0 -5 25 4L33 170Z" fill="url(#oct__U__)" stroke="#C3D0E3" stroke-width="2.5" stroke-linejoin="round"/><path d="M-25.5 16Q0 7 25.5 16" fill="none" stroke="#C3D0E3" stroke-width="2.5" stroke-linecap="round"/><path d="M-17 4Q0 -3 17 4L17 -6L-17 -6Z" fill="#B7D6F4"/><path d="M-19 -15L-38 -43" stroke="#DDAA84" stroke-width="13.5" stroke-linecap="round" fill="none"/><path d="M-25 -2Q-29 -30 -24.5 -55L24 -55Q28.5 -30 25 -2Q0 7 -25 -2Z" fill="url(#osk__U__)"/><rect x="-24.5" y="-98" width="11.4" height="52" rx="5.7" fill="#E4B48F"/><rect x="-11.8" y="-108" width="11.4" height="62" rx="5.7" fill="#E1B08A"/><rect x="0.9" y="-102" width="11.4" height="56" rx="5.7" fill="#DCA983"/><rect x="13.6" y="-88" width="10.6" height="42" rx="5.3" fill="#D6A17A"/><path d="M-15 -24Q0 -15 17 -27" fill="none" stroke="#B27650" stroke-width="1.8" stroke-linecap="round" opacity=".5"/><path d="M-12 -38Q0 -31 13 -39" fill="none" stroke="#B27650" stroke-width="1.5" stroke-linecap="round" opacity=".35"/><path d="M-20 -18Q-14 -26 -12 -40" fill="none" stroke="#B27650" stroke-width="1.5" stroke-linecap="round" opacity=".4"/></g></g><g class="o-hand o-hand-p"><g transform="translate(326 340) rotate(5)"><path d="M-33 170L-25 4Q0 -5 25 4L33 170Z" fill="url(#oct__U__)" stroke="#C3D0E3" stroke-width="2.5" stroke-linejoin="round"/><path d="M-25.5 16Q0 7 25.5 16" fill="none" stroke="#C3D0E3" stroke-width="2.5" stroke-linecap="round"/><path d="M-17 4Q0 -3 17 4L17 -6L-17 -6Z" fill="#B7D6F4"/><path d="M-25 -2Q-29 -28 -24.5 -50L24 -50Q28.5 -28 25 -2Q0 7 -25 -2Z" fill="url(#osk__U__)"/><rect x="-24.5" y="-112" width="12" height="70" rx="6" fill="#E4B48F"/><rect x="-11.5" y="-62" width="36.5" height="24" rx="10" fill="#D9A27C"/><path d="M0.5 -60L0.5 -42M12.5 -60L12.5 -42" stroke="#B27650" stroke-width="1.6" stroke-linecap="round" opacity=".55"/><rect x="-20" y="-41" width="34" height="13" rx="6.5" transform="rotate(-10 -3 -34)" fill="#E1B08A" stroke="#C99670" stroke-width="1"/></g></g></g></svg>';
  /* Dr Sarah, drawn in the same hand: long hair, white coat, a pharmacy badge. */
  var SVG2 = '<svg class="omar-svg" viewBox="0 0 400 440" role="img" aria-label="__LABEL__"><defs><linearGradient id="obg__U__" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CDF1E6"/><stop offset="1" stop-color="#4FBEA2"/></linearGradient><linearGradient id="osk__U__" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#EDC3A0"/><stop offset=".5" stop-color="#E5B590"/><stop offset="1" stop-color="#D49E78"/></linearGradient><linearGradient id="oct__U__" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E7EEF7"/></linearGradient><linearGradient id="ohr__U__" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5A3B2A"/><stop offset=".55" stop-color="#3A2419"/><stop offset="1" stop-color="#27170F"/></linearGradient><clipPath id="odc__U__"><circle cx="200" cy="220" r="200"/></clipPath><clipPath id="oel__U__"><path d="M153 168C160 159.500 179 159 186 168C179 174.500 160 175 153 168Z"/></clipPath><clipPath id="oer__U__"><path d="M214 168C221 159 240 159.500 247 168C240 175 221 174.500 214 168Z"/></clipPath><clipPath id="om1__U__"><path d="M184 223C192 227 208 227 216 223C212 234 188 234 184 223Z"/></clipPath><clipPath id="om2__U__"><path d="M185 221.500C193 224.500 207 224.500 215 221.500C216 240 184 240 185 221.500Z"/></clipPath></defs><circle cx="200" cy="220" r="200" fill="url(#obg__U__)"/><g clip-path="url(#odc__U__)"><g class="o-body"><path d="M26 440C30 360 78 326 148 306L252 306C322 326 370 360 374 440Z" fill="url(#oct__U__)"/><path d="M160 304L200 380L240 304Z" fill="#17907A"/><path d="M160 304L200 380L240 304" fill="none" stroke="#0F6F5D" stroke-width="2"/><path d="M148 306L128 360L166 378L186 440L58 440C62 394 84 340 148 306Z" fill="#FFFFFF"/><path d="M252 306L272 360L234 378L214 440L342 440C338 394 316 340 252 306Z" fill="#EEF3F9"/><path d="M148 306L128 360L166 378L186 440M252 306L272 360L234 378L214 440" fill="none" stroke="#C3D0E3" stroke-width="2.5" stroke-linejoin="round"/><rect x="236" y="376" width="50" height="28" rx="5" fill="#0A7F63"/><g transform="rotate(-38 250 390)"><rect x="241" y="385.500" width="18" height="9" rx="4.500" fill="#fff"/><path d="M250 385.500h4.500a4.500 4.500 0 0 1 0 9H250z" fill="#FFC533"/></g><rect x="262" y="385" width="18" height="3.600" rx="1.800" fill="#fff"/><rect x="262" y="393" width="12" height="3.600" rx="1.800" fill="#A6E0D0"/><path d="M148 228L252 228L264 322L136 322Z" fill="#2B1A12"/><path d="M172 246L172 300C183 320 217 320 228 300L228 246Z" fill="#D49E78"/><path d="M172 262C188 284 212 284 228 262L228 246L172 246Z" fill="#B9825C"/><path d="M178 302C188 317 212 317 222 302" fill="none" stroke="#E9B93C" stroke-width="1.700" stroke-linecap="round"/><circle cx="200" cy="314.500" r="3" fill="#E9B93C"/></g></g><g class="o-head"><path d="M133 172C122 122 134 78 166 60C200 42 250 50 268 92C278 118 277 148 269 174C276 216 284 262 296 296C302 314 292 332 272 337C254 341 240 332 238 316C236 294 244 262 250 238L150 238C156 262 164 294 162 316C160 332 146 341 128 337C108 332 98 314 104 296C116 262 126 216 133 172Z" fill="url(#ohr__U__)"/><path d="M118 300C124 280 130 252 134 222M282 300C276 280 270 252 266 222" fill="none" stroke="#7A5540" stroke-width="3" stroke-linecap="round" opacity=".45"/><path d="M141 166C139 122 162 94 200 94C238 94 261 122 259 166C259 200 251 226 236 243C225 255 212 262 200 262C188 262 175 255 164 243C149 226 141 200 141 166Z" fill="url(#osk__U__)"/><ellipse cx="188" cy="132" rx="30" ry="9" fill="#F7D9BC" opacity=".4"/><ellipse cx="161" cy="203" rx="14" ry="8.500" fill="#E88F82" opacity=".3"/><ellipse cx="239" cy="203" rx="14" ry="8.500" fill="#E88F82" opacity=".3"/><path d="M139 172C132 140 134 108 150 86C168 62 200 50 230 58C256 65 270 90 267 124C266 142 263 158 259 172C258 154 254 138 247 126C238 110 222 102 206 98C188 110 168 122 156 138C147 150 142 161 139 172Z" fill="url(#ohr__U__)"/><path d="M206 98C196 80 204 64 222 58" fill="none" stroke="#1E110B" stroke-width="2" stroke-linecap="round" opacity=".5"/><path d="M196 100C176 108 160 122 150 142" fill="none" stroke="#8A6248" stroke-width="3.500" stroke-linecap="round" opacity=".5"/><path d="M214 98C232 100 246 112 254 132" fill="none" stroke="#8A6248" stroke-width="3" stroke-linecap="round" opacity=".45"/><path d="M176 74C196 62 222 62 242 76" fill="none" stroke="#8A6248" stroke-width="3" stroke-linecap="round" opacity=".35"/><g class="o-brows"><path d="M152 152.500C161 145 176 144 187 149L186.500 152.500C176 149 163 149.500 153.500 155.500Z" fill="#3A2419"/><path d="M248 152.500C239 145 224 144 213 149L213.500 152.500C224 149 237 149.500 246.500 155.500Z" fill="#3A2419"/></g><g clip-path="url(#oel__U__)"><rect x="149" y="152" width="42" height="28" fill="#FDFDFD"/><g class="o-iris"><circle cx="170" cy="167" r="8.800" fill="#5D3B22"/><circle cx="170" cy="167" r="3.900" fill="#1B1210"/><circle cx="172.800" cy="164.300" r="2" fill="#fff"/></g></g><g clip-path="url(#oer__U__)"><rect x="210" y="152" width="42" height="28" fill="#FDFDFD"/><g class="o-iris"><circle cx="230" cy="167" r="8.800" fill="#5D3B22"/><circle cx="230" cy="167" r="3.900" fill="#1B1210"/><circle cx="232.800" cy="164.300" r="2" fill="#fff"/></g></g><g class="o-lids"><path d="M151 168C159 156.500 180 156 188 168C180 176.500 159 177 151 168Z" fill="#E2B18B"/><path d="M212 168C220 156 241 156.500 249 168C241 177 220 176.500 212 168Z" fill="#D9A47E"/><path d="M153 169.500C161 173 178 173 186 169.500M214 169.500C222 173 239 173 247 169.500" fill="none" stroke="#2A1810" stroke-width="2.800" stroke-linecap="round"/></g><path d="M148 164.500C151 166 152.500 167.500 153 168.500C160 158.500 179 158 186.500 168M252 164.500C249 166 247.500 167.500 247 168.500C240 158.500 221 158 213.500 168" fill="none" stroke="#2A1810" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/><path d="M159 177C166 179.500 176 179.500 182 177M218 177C224 179.500 234 179.500 241 177" fill="none" stroke="#B9825C" stroke-width="1.500" stroke-linecap="round" opacity=".55"/><path d="M203 174C204.500 186 208 192 206.500 197C204 201 197 201 193 198" fill="none" stroke="#B9825C" stroke-width="2.500" stroke-linecap="round"/><g class="o-m o-m1"><path d="M184 223C192 227 208 227 216 223C212 234 188 234 184 223Z" fill="#5A211C"/><g clip-path="url(#om1__U__)"><path d="M182 220L218 220L218 227.500C208 230.500 192 230.500 182 227.500Z" fill="#fff"/></g><path d="M183 222.500C189 219.500 196 220.500 200 222C204 220.500 211 219.500 217 222.500C208 227 192 227 183 222.500Z" fill="#B4504E"/><path d="M186 229C192 237.500 208 237.500 214 229C208 233.500 192 233.500 186 229Z" fill="#CC6C66"/></g><g class="o-m o-m0"><path d="M183 223.500C189 219.500 196 220.500 200 222.500C204 220.500 211 219.500 217 223.500C210 226 190 226 183 223.500Z" fill="#B4504E"/><path d="M185 225C192 234.500 208 234.500 215 225C208 227.500 192 227.500 185 225Z" fill="#CC6C66"/><path d="M183 223.500C192 227 208 227 217 223.500" fill="none" stroke="#8E3B39" stroke-width="1.400" stroke-linecap="round"/></g><g class="o-m o-m2"><path d="M185 221.500C193 224.500 207 224.500 215 221.500C216 240 184 240 185 221.500Z" fill="#4A1815"/><g clip-path="url(#om2__U__)"><path d="M183 219L217 219L217 226C207 229 193 229 183 226Z" fill="#fff"/><ellipse cx="200" cy="238" rx="10" ry="5.500" fill="#C2665A"/></g><path d="M184 221C190 218.500 196 219.500 200 221C204 219.500 210 218.500 216 221C208 225 192 225 184 221Z" fill="#B4504E"/><path d="M186 234C192 243.500 208 243.500 214 234C208 239.500 192 239.500 186 234Z" fill="#CC6C66"/></g><g class="o-m o-m3"><ellipse cx="200" cy="227.500" rx="9" ry="8" fill="#4A1815"/><path d="M193.500 223C197 225 203 225 206.500 223L205.500 221C202 220 198 220 194.500 221Z" fill="#fff"/><ellipse cx="200" cy="227.500" rx="9.800" ry="8.800" fill="none" stroke="#B4504E" stroke-width="3.400"/></g></g><g clip-path="url(#odc__U__)" class="o-hands"><g class="o-hand o-hand-e"><g transform="translate(84 348) rotate(-30)"><path d="M-33 170L-25 4Q0 -5 25 4L33 170Z" fill="url(#oct__U__)" stroke="#C3D0E3" stroke-width="2.5" stroke-linejoin="round"/><path d="M-25.5 16Q0 7 25.5 16" fill="none" stroke="#C3D0E3" stroke-width="2.5" stroke-linecap="round"/><path d="M-17 4Q0 -3 17 4L17 -6L-17 -6Z" fill="#17907A"/><path d="M-19 -15L-38 -43" stroke="#DDAA84" stroke-width="13.5" stroke-linecap="round" fill="none"/><path d="M-25 -2Q-29 -30 -24.5 -55L24 -55Q28.5 -30 25 -2Q0 7 -25 -2Z" fill="url(#osk__U__)"/><rect x="-24.5" y="-98" width="11.4" height="52" rx="5.7" fill="#E4B48F"/><rect x="-11.8" y="-108" width="11.4" height="62" rx="5.7" fill="#E1B08A"/><rect x="0.9" y="-102" width="11.4" height="56" rx="5.7" fill="#DCA983"/><rect x="13.6" y="-88" width="10.6" height="42" rx="5.3" fill="#D6A17A"/><path d="M-15 -24Q0 -15 17 -27" fill="none" stroke="#B27650" stroke-width="1.8" stroke-linecap="round" opacity=".5"/><path d="M-12 -38Q0 -31 13 -39" fill="none" stroke="#B27650" stroke-width="1.5" stroke-linecap="round" opacity=".35"/><path d="M-20 -18Q-14 -26 -12 -40" fill="none" stroke="#B27650" stroke-width="1.5" stroke-linecap="round" opacity=".4"/></g></g><g class="o-hand o-hand-w"><g transform="translate(326 336) rotate(9)"><path d="M-33 170L-25 4Q0 -5 25 4L33 170Z" fill="url(#oct__U__)" stroke="#C3D0E3" stroke-width="2.5" stroke-linejoin="round"/><path d="M-25.5 16Q0 7 25.5 16" fill="none" stroke="#C3D0E3" stroke-width="2.5" stroke-linecap="round"/><path d="M-17 4Q0 -3 17 4L17 -6L-17 -6Z" fill="#17907A"/><path d="M-19 -15L-38 -43" stroke="#DDAA84" stroke-width="13.5" stroke-linecap="round" fill="none"/><path d="M-25 -2Q-29 -30 -24.5 -55L24 -55Q28.5 -30 25 -2Q0 7 -25 -2Z" fill="url(#osk__U__)"/><rect x="-24.5" y="-98" width="11.4" height="52" rx="5.7" fill="#E4B48F"/><rect x="-11.8" y="-108" width="11.4" height="62" rx="5.7" fill="#E1B08A"/><rect x="0.9" y="-102" width="11.4" height="56" rx="5.7" fill="#DCA983"/><rect x="13.6" y="-88" width="10.6" height="42" rx="5.3" fill="#D6A17A"/><path d="M-15 -24Q0 -15 17 -27" fill="none" stroke="#B27650" stroke-width="1.8" stroke-linecap="round" opacity=".5"/><path d="M-12 -38Q0 -31 13 -39" fill="none" stroke="#B27650" stroke-width="1.5" stroke-linecap="round" opacity=".35"/><path d="M-20 -18Q-14 -26 -12 -40" fill="none" stroke="#B27650" stroke-width="1.5" stroke-linecap="round" opacity=".4"/></g></g><g class="o-hand o-hand-p"><g transform="translate(326 340) rotate(5)"><path d="M-33 170L-25 4Q0 -5 25 4L33 170Z" fill="url(#oct__U__)" stroke="#C3D0E3" stroke-width="2.5" stroke-linejoin="round"/><path d="M-25.5 16Q0 7 25.5 16" fill="none" stroke="#C3D0E3" stroke-width="2.5" stroke-linecap="round"/><path d="M-17 4Q0 -3 17 4L17 -6L-17 -6Z" fill="#17907A"/><path d="M-25 -2Q-29 -28 -24.5 -50L24 -50Q28.5 -28 25 -2Q0 7 -25 -2Z" fill="url(#osk__U__)"/><rect x="-24.5" y="-112" width="12" height="70" rx="6" fill="#E4B48F"/><rect x="-11.5" y="-62" width="36.5" height="24" rx="10" fill="#D9A27C"/><path d="M0.5 -60L0.5 -42M12.5 -60L12.5 -42" stroke="#B27650" stroke-width="1.6" stroke-linecap="round" opacity=".55"/><rect x="-20" y="-41" width="34" height="13" rx="6.5" transform="rotate(-10 -3 -34)" fill="#E1B08A" stroke="#C99670" stroke-width="1"/></g></g></g></svg>';
  var CS = C.sarah || { name: { ar: "د. سارة", en: "Dr Sarah" }, role: { ar: "", en: "" } };
  function persona(who) { return who === "sarah" ? CS : CO; }
  DW.omarSVG = function (uid, who) { var P = persona(who); return (who === "sarah" ? SVG2 : SVG).split("__U__").join(uid).replace("__LABEL__", esc(T(P.name) + L("، ", ", ") + T(P.role))); };
  /* A real photograph or two looping videos replace the drawing when their files exist (see config.js). */
  DW.omarFigure = function (uid, who) {
    var CO = persona(who), h = '<div class="ofig' + (who === "sarah" ? " sarah" : "") + '" id="ofig-' + uid + '" data-who="' + (who === "sarah" ? "sarah" : "omar") + '">' + DW.omarSVG(uid, who);
    if (CO.videoIdle) h += '<video class="ovid idle" src="' + esc(CO.videoIdle) + '" muted loop playsinline autoplay></video>' + (CO.videoTalk ? '<video class="ovid talk" src="' + esc(CO.videoTalk) + '" muted loop playsinline preload="auto"></video>' : "");
    else if (CO.photo) h += '<img class="ophoto" data-opt src="' + esc(CO.photo) + '" alt="">';
    return h + "</div>";
  };

  /* =============================== UNDERSTANDING =============================== */
  function norm(s) {
    return String(s || "").toLowerCase()
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[ً-ٰٟـ]/g, "")
      /* Umrah keeps a spelling of its own: once the final letters are unified, "عمرة" and "عمره" (his age) would look the same. */
      .replace(/((?:^|[^ء-ي])[وبل]?(?:ال|لل))عمره(?![ء-ي])/g, "$1عمرة").replace(/عمرة/g, "عمرتت")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .replace(/[^ء-يa-z0-9%\s']/g, " ").replace(/\s+/g, " ").trim();
  }
  /* Every word, plus the same word without the common Arabic prefixes. wide: also without a final pronoun or plural ending. */
  function tokset(text, wide) {
    var o = {}, add = function (w) { o[w] = 1; if (wide) { var x = /^(.{3,}?)(ها|هم|كم|نا|ين|ات|ه|ي|ك)$/.exec(w); if (x) o[x[1]] = 1; } };
    text.split(" ").forEach(function (t) {
      if (!t) return; add(t);
      var m = /^(وال|بال|فال|كال|عال|لل|ال)(.{2,})$/.exec(t); if (m) add(m[2]);
      m = /^[وبلف](.{3,})$/.exec(t); if (m) { add(m[1]); var m2 = /^ال(.{2,})$/.exec(m[1]); if (m2) add(m2[1]); }
    });
    return o;
  }
  /* one word: any form of it in the question. several words: the phrase itself, also after a joining "و" */
  function hit(text, toks, kw) { if (kw.indexOf(" ") < 0) return !!toks[kw]; var t = " " + text + " "; return t.indexOf(" " + kw) >= 0 || t.indexOf(" و" + kw) >= 0; }
  function anyHit(text, toks, list) { return (list || []).some(function (k) { return hit(text, toks, k); }); }
  var IX = null;
  function index() {
    if (IX) return IX;
    var bare = function (k) { k = norm(k); return k.indexOf(" ") < 0 && k.indexOf("ال") === 0 && k.length > 4 ? k.slice(2) : k; };
    IX = { topics: {}, intents: [], personal: O.personal.map(bare), rumours: [], stop: {}, heard: (O.heard || []).map(function (h) { return { id: h.id, k: h.k.map(bare) }; }), hearsay: (O.hearsay || []).map(bare), other: (O.other || []).map(norm), people: (O.people || []).map(norm), voc: {}, gloss: (O.glossary || []).map(function (g) { return { g: g, k: g.w.map(norm) }; }) };
    Object.keys(O.topics).forEach(function (v) { IX.topics[v] = O.topics[v].map(bare); });
    O.intents.forEach(function (i) { IX.intents.push([i[0], i[1].map(bare)]); });
    var general = ["مطعوم", "لقاح", "لقاحات", "تطعيم", "تطعيمه", "مطاعيم", "طعم", "طعوم", "ابره", "حقنه", "هذا", "هذه", "الذي", "التي", "vaccine", "vaccines", "vaccination", "shot", "jab", "that", "this", "with", "from", "have", "does"];
    general.forEach(function (w) { IX.stop[norm(w)] = 1; });
    Object.keys(IX.topics).forEach(function (v) { IX.topics[v].forEach(function (k) { k.split(" ").forEach(function (w) { IX.stop[w] = 1; }); }); });
    var byV = {};
    DW.myths.forEach(function (m) { (byV[m.v] = byV[m.v] || []).push(m); });
    O.rumours.forEach(function (r) { var m = (byV[r.v] || [])[r.i]; if (m) IX.rumours.push({ m: m, k: r.k.map(norm) }); });
    /* the telling words of each rumour, each with its other forms, so that one word is never counted twice */
    IX.claims = DW.myths.map(function (m) {
      var words = [], seen = {};
      ["ar", "en"].forEach(function (l) { norm(m.claim[l]).split(" ").forEach(function (t) {
        var forms = Object.keys(tokset(t)).filter(function (x) { return x.length >= 4 && !IX.stop[x]; }), stem = forms.slice().sort(function (a, b) { return a.length - b.length; })[0];
        if (stem && !seen[stem]) { seen[stem] = 1; words.push(forms); }
      }); });
      return { m: m, words: words, n: words.length };
    });
    /* Every word Dr Omar has met: the leaflets, the rumours, the season texts and his own word lists. A question full of other words is about something else. */
    var learn = function (x) {
      if (typeof x === "string") Object.keys(tokset(norm(x), true)).forEach(function (t) { IX.voc[t] = 1; });
      else if (x && typeof x === "object") Object.keys(x).forEach(function (k) { if (k !== "u" && k !== "s" && k !== "src" && k !== "re") learn(x[k]); });
    };
    [DW.vaccines, DW.myths, DW.truths, DW.cases, DW.seasons, O.topics, O.intents, O.personal, O.heard, O.hearsay, O.other, O.people, O.filler, O.rumours, O.starters, O.me, O.glossary, O.say, general].forEach(learn);
    return IX;
  }
  /* How many words of the question are new to him. Numbers always count as known. */
  function strange(text) {
    var ix = index(), all = text.split(" ").filter(function (t) { return t; }), unk = 0;
    all.forEach(function (t) { if (/^[0-9%]+$/.test(t)) return; if (!Object.keys(tokset(t, true)).some(function (x) { return ix.voc[x]; })) unk++; });
    return { n: all.length, unk: unk, vague: unk >= 2 || (unk >= 1 && all.length <= 5) };
  }
  /* What the question itself says about the person it concerns: age, a long-term condition, pregnancy, a child at home, travel. */
  function infer(text, toks) {
    var f = {}, m, n, tens = "(?:ال)?(?:خمسين|ستين|سبعين|ثمانين|تسعين)";
    index().heard.forEach(function (h) { if (anyHit(text, toks, h.k)) f[h.id] = true; });
    if (new RegExp("(?:عمر\\S*|فوق|تجاوز\\S*)\\s+" + tens + "|" + tens + "\\s+(?:سنه|عام)").test(text) || /over (?:50|60|65|70|80|fifty|sixty|seventy|eighty)|in (?:his|her|their|my) (?:fifties|sixties|seventies|eighties|nineties)/.test(text)) f.old = true;
    m = /(?:عمر\S*|aged?)\s+(\d{1,3})(?!\s*(?:شهر|اشهر|شهور|month))|(\d{1,3})\s*(?:سنه|سنين|سنوات|عام|years?|yrs?|-year)/.exec(text);
    if (m) { n = +(m[1] || m[2]); if (n >= 50 && n < 120) f.old = true; else if (n <= 12) f.parent = true; }
    if (/\d{1,2}\s*(?:شهر|اشهر|شهور|months?)|شهرين|(?:عمر\S*)\s+(?:شهر|سنه|سنتين)(?:\s|$)/.test(text)) f.parent = true;
    return f;
  }
  function refers(text, toks) { return /(?:^| )(?:هو|هي|هاد|هاي|هذا|هذه|it|this|that|one)(?: |$)/.test(text) || ["مطعوم", "لقاح", "تطعيم", "طعم", "ابره", "حقنه", "جرعه", "vaccine", "shot", "jab", "dose"].some(function (k) { return toks[k]; }); }
  /* Two spellings of one word: a letter added, dropped or changed, as speech recognition and quick typing often do. */
  function near(a, b) {
    var la = a.length, lb = b.length, max = Math.max(la, lb) >= 8 ? 2 : 1, i, j, prev, cur, tmp;
    if (Math.abs(la - lb) > max || Math.min(la, lb) < 5) return false;
    prev = []; for (j = 0; j <= lb; j++) prev[j] = j;
    for (i = 1; i <= la; i++) { cur = [i]; for (j = 1; j <= lb; j++) { tmp = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)); cur[j] = tmp; } prev = cur; }
    return prev[lb] <= max;
  }
  function flagsOf(ctx) { var o = {}, any = false; [ctx.me, ctx.heard].forEach(function (src) { Object.keys(src || {}).forEach(function (k) { if (src[k]) { o[k] = true; any = true; } }); }); return any ? o : null; }
  function findTopics(text, toks) {
    var ix = index(), found = [], liver = false, kb = "كبدي?(?: (?:ال)?(?:وبايي|فيروسي))? ";
    if (new RegExp(kb + "(ا|الف|ايه|a)(?: |$)").test(text) || /hepatitis a(?: |$)/.test(text)) found.push("hepa");
    else if (new RegExp(kb + "(ب|بي|باء|b)(?: |$)").test(text) || /hepatitis b(?: |$)/.test(text)) found.push("hepb");
    else if (/كبد|hepatitis|liver/.test(text)) liver = true;
    A.VIDS.forEach(function (v) { if (found.indexOf(v) < 0 && (ix.topics[v] || []).some(function (k) { return hit(text, toks, k); })) found.push(v); });
    /* no vaccine named outright: a word he does not know may be a vaccine's name misheard or mistyped */
    if (!found.length && !liver) {
      var odd = Object.keys(toks).filter(function (t) { return t.length >= 5 && !ix.voc[t]; });
      if (odd.length) A.VIDS.forEach(function (v) { if (found.indexOf(v) < 0 && (ix.topics[v] || []).some(function (k) { return k.indexOf(" ") < 0 && odd.some(function (t) { return near(t, k); }); })) found.push(v); });
    }
    return { list: found, liver: liver && !found.some(function (v) { return v === "hepa" || v === "hepb"; }) };
  }
  function findIntent(text, toks) {
    var ix = index(), best = null, n = 0, what = 0, base = tokset(text);
    /* a few short words must be the word itself: "الم" (pain) is not "المي" (water) */
    var has = function (k) { return (O.exact || []).indexOf(k) >= 0 ? !!base[k] : hit(text, toks, k); };
    ix.intents.forEach(function (i) {
      /* two forms of one word (خايف، خايفة) count once */
      var c = 0, seen = {}; i[1].forEach(function (k) {
        if (!has(k)) return;
        if (k.indexOf(" ") < 0) { var s = k.replace(/^(.{3,}?)(ها|هم|كم|نا|ين|ات|ه|ي|ك)$/, "$1"); if (seen[s]) return; seen[s] = 1; }
        c += k.split(" ").length;
      });
      if (i[0] === "what") { what = c; return; }
      if (c > n) { n = c; best = i[0]; }
    });
    return best || (what ? "what" : null);
  }
  function findRumour(text, base, wide, v, hearsay) {
    var ix = index(), ok = function (m) { return (m.v === "all" || A.isOpen(m.v)) && (!v || m.v === v || m.v === "all"); }, i, r, best = null, bs = 0, shut = "";
    for (i = 0; i < ix.rumours.length; i++) {
      r = ix.rumours[i]; if (!r.k.some(function (k) { return hit(text, wide, k); })) continue;
      if (ok(r.m)) return { m: r.m, strong: true };
      if (!v && r.m.v !== "all" && !A.isOpen(r.m.v)) shut = shut || r.m.v;   /* a rumour about a vaccine whose season has not opened */
    }
    ix.claims.forEach(function (c) {
      if (!ok(c.m) || c.n < 2) return;
      var n = 0; c.words.forEach(function (forms) { if (forms.some(function (t) { return base[t]; })) n++; });
      if ((n >= 3 || (n >= 2 && (hearsay || n / c.n >= 0.75))) && n > bs) { bs = n; best = c.m; }
    });
    return best ? { m: best, strong: false } : shut ? { shut: shut } : null;
  }

  /* =============================== ANSWERING ===============================
     An answer is a row of short parts. Each part is one reviewed line with a name of its own (flu.who.2, myth.flu.0, say.safety),
     so that the same line can be shown, read aloud from its recording, kept in the visitor's summary and traced to its source. */
  var VINT = ["who", "dose", "where", "safety", "preg", "after", "what", "together"], CAP = 3;
  var FIELD = { who: "who", dose: "dose", where: "jordan", safety: "safety" };
  function say(k, map) { var t = T(O.say[k]); Object.keys(map || {}).forEach(function (x) { t = t.split("{" + x + "}").join(map[x]); }); return t; }
  /* The vaccine and the disease as he says them: without the English in brackets. */
  function nm(v) { var t = T(v.vac); return L(t, A.lc(t)); }
  function nmS(v) { var t = A.short(T(v.vac)); return L(t, A.lc(t)); }
  function dn(v) { return A.short(T(v.name)); }
  /* The English name that stands in brackets beside the Arabic one. */
  function enOf(t) { var m = /\(([^)]*[A-Za-z][^)]*)\)/.exec(t || ""); return m ? m[1] : ""; }
  function stop(t) { t = String(t == null ? "" : t).replace(/\s+/g, " ").trim(); return !t || /[.!?:؟،]$/.test(t) ? t : t + "."; }
  /* What is read aloud: Arabic drops the English in brackets, and every line ends in a stop. */
  function spoken(t) { return stop(A.short(t)); }
  function uniq(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }
  function mythsOf(v) { return DW.myths.filter(function (m) { return m.v === v; }); }
  function part(k, id, t, x) { var p = { k: k, id: id, t: t }, n; for (n in x || {}) p[n] = x[n]; return p; }
  function sp(key, map, id, k) { return part(k || "p", id || "say." + key, say(key, map)); }
  function lead(key) { return sp(key, null, null, "lead"); }
  function lineOf(v, f, i, x) { return part("li", v.id + "." + f + "." + i, T(v[f])[i], x); }
  function stepOf(v) { return part("p", v.id + ".step", say("step") + " " + stop(T(v.cta))); }
  /* What the disease is, in plain words. Read aloud in Arabic, it also gives the English name once. */
  function plainOf(v) { var en = A.lang() === "ar" ? enOf(T(v.name)) : ""; return part("plain", v.id + ".plain", T(v.plain), { v: v.id, s: dn(v) + (en ? "، وبالإنجليزية " + en : "") + ": " + T(v.plain) }); }
  function pick(v, re) { var out = []; ["safety", "who", "dose", "jordan"].forEach(function (f) { T(v[f]).forEach(function (t, i) { if (re.test(t)) out.push({ f: f, i: i }); }); }); return out; }
  function season2() { var cs = A.currentSeason(); return cs ? cs.vaccines.map(A.vac) : []; }
  function chipsFor(v, not, next) {
    var q = { who: O.starters[0], dose: O.starters[1], where: O.starters[2], safety: O.starters[3], after: O.starters[4] }, out = next ? [{ t: T(O.label.more), more: 1 }] : [];
    Object.keys(q).filter(function (k) { return k !== not; }).slice(0, next ? 3 : 4).forEach(function (k) { out.push({ t: T(q[k]).split("{v}").join(nmS(v)), v: v.id, i: k }); });
    return out;
  }
  function startChips() {
    var two = season2(), out = [];
    two.forEach(function (v) { out.push({ t: T(O.starters[0]).split("{v}").join(nmS(v)), v: v.id, i: "who" }); });
    if (two[0]) { out.push({ t: T(O.starters[3]), v: two[0].id, i: "safety" }); out.push({ t: T(O.starters[2]), v: two[0].id, i: "where" }); }
    return out;
  }
  function vaccineChips(intent) {
    var cs = A.currentSeason(), open = A.openVids(), first = cs ? cs.vaccines : [];
    return first.concat(open.filter(function (x) { return first.indexOf(x) < 0; })).map(function (id) { return { t: dn(A.vac(id)), v: id, i: intent || "what" }; });
  }
  function ans(o) { o.parts = o.parts || []; o.chips = o.chips || []; o.refs = o.refs || []; o.crefs = o.crefs || []; return o; }

  /* The lines of one leaflet section, those that match the person first. */
  function order(v, f, me) {
    var items = T(v[f]), mine = [];
    if (f === "who" && me) (O.me || []).forEach(function (m) { if (me[m.id]) { var re = new RegExp(m.re, "i"); items.forEach(function (t, i) { if (re.test(t) && mine.indexOf(i) < 0) mine.push(i); }); } });
    return { idx: mine.concat(items.map(function (t, i) { return i; }).filter(function (i) { return mine.indexOf(i) < 0; })), mine: mine.length };
  }
  /* An answer stays short: three lines at a time, and the rest when asked. */
  function listInto(a, v, f, o, at) {
    var end = Math.min(o.idx.length, at + CAP), i;
    for (i = at; i < end; i++) {
      if (i === at && i < o.mine) a.parts.push(part("p", "say.mine", say("mine"), { hide: true }));
      if (i === o.mine && i > at) a.parts.push(part("p", "say.moreLead", say("moreLead"), { hide: true }));
      a.parts.push(lineOf(v, f, o.idx[i], i < o.mine ? { mine: true } : null));
    }
    a.refs = (v[f + "Src"] || []).slice();
    a.next = end < o.idx.length ? { v: v.id, i: a.intent, f: f, idx: o.idx, at: end, mine: o.mine } : null;
  }
  function build(v, intent, me) {
    var a = ans({ id: v.id + "." + intent, v: v.id, intent: intent, ok: true, page: v.id }), f = FIELD[intent], hits, grp = [], pre = /حمل|حامل|حوامل|pregnan/i;
    if (f) {
      a.parts.push(lead(intent)); listInto(a, v, f, order(v, f, me), 0);
      if (intent === "who") a.parts.push(stepOf(v));
    } else if (intent === "preg") {
      T(v.who).forEach(function (t, i) { if (pre.test(t)) grp.push(i); });
      hits = pick(v, pre).filter(function (h) { return h.f !== "who"; });
      a.parts.push(lead("preg"));
      hits.slice(0, 2).forEach(function (h) { a.parts.push(lineOf(v, h.f, h.i)); });
      if (grp.length) { a.parts.push(sp("priority")); a.parts.push(lineOf(v, "who", grp[0])); }
      a.refs = v.safetySrc.concat(v.whoSrc);
      mythsOf(v.id).forEach(function (m, i) { if (pre.test(T(m.claim)) && a.parts.length < 5) { a.parts.push(part("li", "myth." + v.id + "." + i, T(m.fact))); a.refs.unshift(m.s); } });
      if (a.parts.length < 2) { a.parts.push(sp("noPreg")); a.ok = false; a.refs = []; }
      a.refs = uniq(a.refs).slice(0, 3);
    } else if (intent === "after") {
      hits = pick(v, /الأعراض الشائعة|Common effects/i).filter(function (h) { return h.f === "safety"; });
      a.parts.push(lead("after"));
      (hits.length ? hits.slice(0, 2) : [{ f: "safety", i: 0 }, { f: "safety", i: 1 }]).forEach(function (h) { if (T(v[h.f])[h.i]) a.parts.push(lineOf(v, h.f, h.i)); });
      a.parts.push(sp("redflags")); a.refs = v.safetySrc.slice();
    } else if (intent === "together") return together(v, A.seasonOf(v.id));
    else {
      a.id = v.id + ".what"; a.intent = "what";
      a.parts.push(lead("what")); a.parts.push(plainOf(v)); a.parts.push(part("p", v.id + ".tag", stop(T(v.tag)))); a.parts.push(stepOf(v));
      a.refs = v.src.slice(0, 2); a.next = { v: v.id, i: "what", f: "intro" };
    }
    a.chips = chipsFor(v, a.intent, a.next);
    return a;
  }
  /* "Tell me more": the next lines of the section that was being read. */
  function moreAnswer(ctx) {
    var m = ctx.more, v = m && A.isOpen(m.v) ? A.vac(m.v) : null, a;
    if (!v) return null;
    a = ans({ id: v.id + "." + m.i + ".more", v: v.id, intent: m.i, ok: true, page: v.id, cont: true, parts: [lead("moreLead")] });
    if (m.f === "intro") { a.parts.push(part("p", v.id + ".intro", T(v.intro))); a.refs = v.src.slice(0, 2); }
    else listInto(a, v, m.f, { idx: m.idx, mine: m.mine }, m.at);
    a.chips = chipsFor(v, m.i, a.next);
    return a;
  }

  /* Two vaccines at one visit: the reviewed statement that says so, the one naming this vaccine first. */
  function together(v, season) {
    var re = /الزيارة نفسها|الجلسة نفسها|زيارة واحدة|same visit|same session|single visit|one visit/i, cs = season || A.currentSeason(), pair = cs ? cs.vaccines : [], hit = null, a;
    var about = function (t) { return v ? t.v === v.id || T(t.q).indexOf(A.short(T(v.vac))) >= 0 || T(t.q).indexOf(nmS(v)) >= 0 : pair.indexOf(t.v) >= 0; };
    DW.truths.forEach(function (t, i) { if (!hit && re.test(T(t.q)) && about(t) && (season || A.isOpen(t.v))) hit = { t: t, i: i }; });
    a = ans({ id: v ? v.id + ".together" : "together." + (cs ? cs.id : "all"), v: v ? v.id : null, intent: "together", ok: true, page: v ? v.id : null, parts: [lead("yes")] });
    if (hit) { a.parts.push(part("li", "truth." + hit.i, T(hit.t.q))); a.refs.push(hit.t.s); }
    else if (v) pick(v, re).slice(0, 1).forEach(function (h) { a.parts.push(lineOf(v, h.f, h.i)); });
    a.parts.push(sp("together"));
    a.refs = uniq(a.refs.concat(v ? v.doseSrc.concat(v.safetySrc) : ["jhu-pcv", "moh-pcv-25"])).slice(0, 3);
    a.chips = v ? chipsFor(v, "") : startChips();
    return a;
  }
  /* "Which vaccines does this person need?": the lines of each open leaflet that match what was said about the person. */
  function needAnswer(ctx, said) {
    var f = flagsOf({ me: ctx.me, heard: said }), cs = A.currentSeason(), first = cs ? cs.vaccines : [], ids = first.concat(A.openVids().filter(function (x) { return first.indexOf(x) < 0; })), a, refs = [], found = 0, extra = 0;
    if (!f) { ctx.pending = "need"; return ans({ id: "need.ask", intent: "need", parts: [sp("needAsk")], chips: (O.me || []).map(function (m) { return { t: T(m.label) }; }) }); }
    ctx.pending = null;
    a = ans({ id: "need", intent: "need", ok: true, page: "checker", parts: [lead("need")] });
    ids.forEach(function (id) {
      var v = A.vac(id), o = order(v, "who", f);
      if (!o.mine) return;
      if (found >= 3) { extra++; return; }
      found++; a.parts.push(part("h", id + ".name", T(v.vac), { v: id }));
      o.idx.slice(0, Math.min(o.mine, 2)).forEach(function (i) { a.parts.push(lineOf(v, "who", i)); });
      v.whoSrc.forEach(function (x) { if (refs.indexOf(x) < 0) refs.push(x); });
      a.chips.push({ t: T(O.starters[2]) + " (" + dn(v) + ")", v: id, i: "where" });
    });
    if (f.travel && !A.isOpen("mening")) { a.parts.push(sp("lockedMening")); if (refs.indexOf("ksa-1447") < 0) refs.push("ksa-1447"); found++; }
    if (!found) { a.parts = [sp("needNone")]; a.ok = false; a.chips = startChips(); return a; }
    if (extra) a.parts.push(sp("needMore"));
    a.parts.push(sp("needEnd")); a.refs = refs.slice(0, 4);
    return a;
  }
  function mythAnswer(m) {
    var i = mythsOf(m.v).indexOf(m), a = ans({ id: "myth." + m.v + "." + i, v: m.v === "all" ? null : m.v, intent: "myth", ok: true, page: "myths", parts: [lead("myth"), part("p", "myth." + m.v + "." + i, T(m.fact))], refs: [m.s] });
    a.chips = m.v !== "all" && A.isOpen(m.v) ? chipsFor(A.vac(m.v), "") : startChips();
    return a;
  }
  function rumourChips(v) { return mythsOf(v || "all").slice(0, 4).map(function (m) { return { t: T(m.claim) }; }); }
  /* A word from the leaflets, said simply. */
  function findTerm(text, toks, ctx) {
    var hits = index().gloss.filter(function (x) { return anyHit(text, toks, x.k) && (!x.g.v || x.g.v.some(A.isOpen)); });
    var mine = hits.filter(function (x) { return x.g.v && ctx.v && x.g.v.indexOf(ctx.v) >= 0; })[0];
    return hits.length ? (mine || hits[0]).g : null;
  }
  function glossAnswer(g, ctx) {
    ctx.gl = ctx.gl || {}; ctx.gl[g.k] = 1;
    return ans({ id: "gl." + g.k, intent: "term", ok: true, by: g.by === "sarah" ? "sarah" : "omar", parts: [part("p", "gl." + g.k, T(g.d))], refs: (g.s || []).slice(), chips: ctx.v && A.isOpen(ctx.v) ? chipsFor(A.vac(ctx.v), ctx.last || "") : startChips() });
  }
  /* "Where is this from?": the sources of the last answer, each by name with its full reference. */
  function sourceAnswer(refs, key) {
    var ids = A.srcList(refs || []), a;
    if (!ids.length) return ans({ id: "sources", intent: "source", ok: true, page: "about", nosrc: true, parts: [sp("sourcesAll")], chips: startChips() });
    a = ans({ id: "sources.last", intent: "source", ok: true, nosrc: true, parts: [lead(key || "sourcesLast")], refs: ids, chips: startChips() });
    ids.slice(0, 6).forEach(function (id) { a.parts.push(part("li", "cite." + id, A.srcName(id), { cite: id, mute: true })); });
    return a;
  }
  /* Up to two words of the answer explained in plain terms, each once in a conversation. */
  function notesFor(a, ctx) {
    var out = [], text;
    if (!a.ok || a.intent === "term" || a.intent === "greet" || a.intent === "source") return out;
    text = a.parts.filter(function (p) { return !p.hide; }).map(function (p) { return p.t; }).join(" ").replace(/[ً-ْٰ]/g, "");
    (O.glossary || []).forEach(function (g) {
      if (out.length >= 2 || ctx.gl[g.k] || (g.v && g.v.indexOf(a.v) < 0) || (g.not && g.not.indexOf(a.v) >= 0)) return;
      if (new RegExp(g.re, "i").test(text)) { ctx.gl[g.k] = 1; out.push(g.k); }
    });
    return out;
  }
  /* What every answer goes through before it is shown: the plain line the first time a vaccine comes up, the plain words, and what "more" and "your source?" will mean next. */
  /* Dr Sarah takes what concerns the medicine itself. Dr Omar keeps the disease, who needs the vaccine, rumours and the campaign. */
  var HERS = { dose: 1, where: 1, safety: 1, after: 1, together: 1, preg: 1, fasting: 1, personal: 1 };
  function byOf(a, ctx) {
    if (a.by) return a.by;
    if (a.intent === "source" || a.intent === "more" || a.intent === "which" || a.intent === "clarify") return ctx.by || "omar";
    return HERS[a.intent] ? "sarah" : "omar";
  }
  function present(a, ctx) {
    ctx.seen = ctx.seen || {}; ctx.gl = ctx.gl || {}; ctx.met = ctx.met || {};
    var v = a.v && a.ok && VINT.indexOf(a.intent) >= 0 ? A.vac(a.v) : null, was = ctx.by || "omar";
    if (v) {
      if (!ctx.seen[v.id] && a.intent !== "what" && !a.cont) a.parts.splice(a.parts[0] && a.parts[0].k === "pre" ? 1 : 0, 0, plainOf(v));
      else if (a.intent !== "what") a.head = v.id;   /* the plain line is still shown, without being read again */
      ctx.seen[v.id] = 1;
    }
    a.by = byOf(a, ctx);
    /* the first time the other one takes over, the hand-over is said aloud; after that only the face changes */
    if (a.by !== was && !ctx.met[a.by] && a.parts.length) {
      a.parts = (a.by === "sarah" ? [part("p", "say.toSarah", say("toSarah"), { by: "omar" }), part("p", "say.sarahHello", say("sarahHello"))] : [part("p", "say.toOmar", say("toOmar"), { by: "sarah" })]).concat(a.parts);
      ctx.met[a.by] = 1;
    }
    ctx.by = a.by;
    if (a.intent !== "source" && a.intent !== "term") ctx.more = a.next || null;
    if (a.ok && a.intent !== "source" && (a.refs.length || a.crefs.length)) ctx.refs = a.refs.concat(a.crefs);
    a.notes = notesFor(a, ctx);
    return a;
  }

  /* The one entry point. q: the question as heard or typed. ctx: what the conversation already holds ({ v, pending, last, me, heard, more, refs, seen, gl }). */
  DW.omarAsk = function (q, ctx) { ctx = ctx || {}; var a = think(q, ctx); return a ? present(a, ctx) : null; };
  /* A question that came from a button: the vaccine and the point are already known. */
  DW.omarBuild = function (id, intent, ctx) {
    ctx = ctx || {}; var a;
    if (intent === "more") a = moreAnswer(ctx) || ans({ id: "more.none", intent: "more", parts: [sp("noMore")], chips: startChips() });
    else { ctx.v = id; ctx.pending = null; a = build(A.vac(id), intent || "what", flagsOf(ctx) || {}); ctx.last = a.intent; }
    return present(a, ctx);
  };
  function think(q, ctx) {
    var text = norm(q), base = tokset(text), toks = tokset(text, true); if (!text) return null;
    var ix = index(), intent = findIntent(text, toks), tp = findTopics(text, toks), v, a, m, q2, cs = A.currentSeason(), named, odd, said = infer(text, toks), g, any = Object.keys(said).length > 0;
    if (intent === "emergency") return ans({ id: "emergency", intent: "emergency", ok: true, urgent: true, parts: [sp("emergency")] });
    if (any || anyHit(text, toks, ix.people)) ctx.heard = said;   /* the person described most recently; naming someone else starts again */
    var personal = anyHit(text, toks, ix.personal), hearsay = anyHit(text, toks, ix.hearsay), bare = !tp.list.length && !tp.liver;
    if (intent === "end" && bare) return ans({ id: "end", intent: "end", ok: true });
    if (intent === "more" && bare) return moreAnswer(ctx) || ans({ id: "more.none", intent: "more", parts: [sp("noMore")], chips: ctx.v && A.isOpen(ctx.v) ? chipsFor(A.vac(ctx.v), ctx.last || "") : startChips() });
    if (intent === "source" && bare) return sourceAnswer(ctx.refs);
    if (intent === "end" || intent === "more") intent = null;
    if (tp.liver) {
      var lv = ["hepa", "hepb"].filter(A.isOpen);
      if (lv.length === 1) tp.list.unshift(lv[0]);
      else if (lv.length === 2) { ctx.pending = intent; return ans({ id: "which.liver", intent: "which", parts: [sp("whichLiver")], chips: lv.map(function (id) { return { t: dn(A.vac(id)), v: id, i: intent || "what" }; }) }); }
      else return ans({ id: "locked.liver", intent: "locked", ok: true, page: "year", parts: ["hepa", "hepb"].map(function (id, k) { var s2 = A.seasonOf(id); return sp(k ? "locked" : "lockedAlso", { v: nm(A.vac(id)), s: T(s2.s.name), d: A.fmtDate(s2.from) }, (k ? "locked." : "lockedAlso.") + id); }), chips: startChips() });
    }
    v = tp.list[0] || null; named = !!v;
    if (intent === "source") return v && A.isOpen(v) ? sourceAnswer(A.vac(v).src, "sourcesOf") : sourceAnswer(ctx.refs);
    /* "and the other one?" turns to the season's second vaccine and keeps the question that was being asked */
    if (!v && ctx.v && cs && cs.vaccines.indexOf(ctx.v) >= 0 && anyHit(text, toks, ix.other)) { v = cs.vaccines.filter(function (x) { return x !== ctx.v; })[0] || null; named = !!v; if (!intent || intent === "what") intent = ctx.last || intent; }
    if (ctx.pending === "need" && !v && any) intent = "need";
    if (v && !intent && ctx.pending && ctx.pending !== "need") intent = ctx.pending;
    /* a vaccine named on its own, straight after another question, repeats that question for it */
    if (named && !intent && ctx.last && text.split(" ").length <= 4) intent = ctx.last;
    if (v) ctx.pending = null;
    if (intent === "need" && v) intent = "who";
    /* "what does ... mean?" about a word of the leaflets */
    /* also when the word belongs to a season that has not opened but stands in an open leaflet, like "meningitis" */
    g = (!named || (intent === "term" && !A.isOpen(v))) && !hearsay ? findTerm(text, toks, ctx) : null;
    if (g && (intent === "what" || intent === "term")) return glossAnswer(g, ctx);
    if (intent === "term") intent = "what";
    /* a follow-up keeps the vaccine in hand, unless the question describes a person and never points back to it */
    if (!v && ctx.v && intent && VINT.indexOf(intent) >= 0 && (!any || refers(text, toks))) v = ctx.v;
    m = findRumour(text, base, toks, v, hearsay);
    if (m && m.shut) { v = m.shut; named = true; m = null; }
    if (m && (m.strong || hearsay || !intent || intent === "what" || intent === "safety")) {
      if (m.m.v !== "all") ctx.v = m.m.v;
      return mythAnswer(m.m);
    }
    if (intent === "identity") return ans({ id: "identity", intent: intent, ok: true, parts: [sp("identity")], chips: startChips() });
    if (intent === "fasting") return ans({ id: "fasting", intent: intent, ok: true, parts: [sp("fasting")], crefs: ["iftaa-21"], chips: v && A.isOpen(v) ? chipsFor(A.vac(v), "") : startChips() });
    if (!named && (intent === "thanks" || intent === "bye")) return ans({ id: intent, intent: intent, ok: true, parts: [sp(intent)], chips: [{ t: T(O.label.end), end: 1 }] });
    if (!named && intent === "greet") return DW.omarHello(true);
    if (g && !intent && !any) return glossAnswer(g, ctx);
    /* something heard from others that matches no reviewed rumour: offer the rumours he can answer */
    if (hearsay && (!intent || intent === "what") && (!v || A.isOpen(v))) {
      var rv = v || ctx.v || null, on = rv && A.isOpen(rv) ? rv : null, rc = rumourChips(on);
      if (rc.length) return ans({ id: "rumours." + (on || "all"), intent: "rumours", page: "myths", parts: [on ? sp("rumourList", { v: nm(A.vac(on)) }, "rumours." + on) : sp("rumourAll")], chips: rc });
    }
    /* words he has never met and no vaccine named: do not guess */
    odd = strange(text);
    if (!named && odd.vague && intent !== "campaign" && !any) {
      if (ctx.v && A.isOpen(ctx.v) && intent && VINT.indexOf(intent) >= 0) return ans({ id: "clarify." + ctx.v, intent: "clarify", v: ctx.v, parts: [sp("clarify", { v: nm(A.vac(ctx.v)) }, "clarify." + ctx.v)], chips: chipsFor(A.vac(ctx.v), "") });
      if (intent !== "need") return ans({ id: "unknown", intent: "unknown", parts: [sp("unknown")], chips: startChips() });
    }
    if (intent === "need") return needAnswer(ctx, said);
    if (intent === "together" && (!v || A.isOpen(v))) { if (v) { ctx.v = v; ctx.last = intent; } return v ? build(A.vac(v), "together", {}) : together(null); }
    if (!v) {
      if (intent === "campaign") {
        a = ans({ id: "campaign", intent: intent, ok: true, page: "year", parts: [lead("campaign")], chips: startChips() });
        A.QS.forEach(function (s) { var on = A.seasonOpen(s); a.parts.push(part("li", "campaign." + s.id + (on ? ".open" : ".soon"), T(s.s.name) + L("، ", ": ") + s.vaccines.map(function (id) { return dn(A.vac(id)); }).join(L(" و", " and ")) + L("، ", ", ") + (on ? T(O.frag.open) : T(O.frag.opens) + " " + A.fmtDate(s.from)) + ".")); });
        return a;
      }
      if (any && !personal && (!intent || intent === "who" || intent === "preg" || intent === "what" || intent === "dose")) return needAnswer(ctx, said);
      if (intent && VINT.indexOf(intent) >= 0) { ctx.pending = intent; return ans({ id: personal ? "which.personal" : "which", intent: "which", parts: (personal ? [sp("personalOnly")] : []).concat([sp("which")]), chips: vaccineChips(intent) }); }
      if (personal) return ans({ id: "personal", intent: "personal", ok: true, parts: [sp("personalOnly")], chips: startChips() });
      return ans({ id: "unknown", intent: "unknown", parts: [sp("unknown")], chips: startChips() });
    }
    if (!A.isOpen(v)) {
      q2 = A.seasonOf(v);
      a = ans({ id: "locked." + v, v: null, intent: "locked", ok: true, page: "year", parts: [sp("locked", { v: nm(A.vac(v)), s: T(q2.s.name), d: A.fmtDate(q2.from) }, "locked." + v)], chips: startChips() });
      if (v === "mening") { a.parts.push(sp("lockedMening")); a.refs = ["ksa-1447"]; a.page = "mening"; }
      return a;
    }
    ctx.v = v;
    /* no question word, but something was said about the person: answer who it is for */
    if ((!intent || intent === "what") && any && !/^(?:شو|ما هو|ماهو|ايش|what is|tell me)/.test(text)) intent = said.preg && !said.old && !said.chronic && !said.parent ? "preg" : "who";
    if (intent === "campaign") intent = "what";
    a = build(A.vac(v), intent || "what", flagsOf(ctx) || {});
    ctx.last = a.intent;
    if (personal) a.parts.unshift(part("pre", "say.personal", say("personal")));
    return a;
  }
  DW.omarHello = function (short) {
    var two = season2(), h = new Date().getHours(), t = A.clock(), cs = A.currentSeason(), id = (short ? "hello.short." : "hello.") + (cs ? cs.id : "all"), a = ans({ id: id, intent: "greet", ok: true, chips: startChips() });
    if (!short) {
      (O.occasions || []).forEach(function (o, i) { var f = A.parseDate(o.from), e = A.parseDate(o.to); if (f && e && t >= f && t <= e && !a.parts.length) a.parts.push(part("p", "occ." + i, T(o.say), { join: true })); });
      if (h < 12 || h >= 17) a.parts.push(part("p", h < 12 ? "say.morning" : "say.evening", say(h < 12 ? "morning" : "evening"), { join: true }));
    }
    a.parts.push(part("p", id, say(short ? "helloShort" : "hello", { a: two[0] ? nm(two[0]) : "", b: two[1] ? nm(two[1]) : "" }), { join: true }));
    if (!short && limit().end) a.parts.push(part("p", "say.helloTime", say("helloTime"), { join: true }));
    return a;
  };

  /* What is read aloud for an answer, line by line, with the name of each line's recording. The last line names the source. */
  function speech(a) {
    var out = [];
    a.parts.forEach(function (p) { if (!p.mute) out.push({ id: p.id, text: spoken(p.s || p.t), by: p.by || a.by || "omar" }); });
    return out;
  }
  DW.omarSpeech = speech;
  /* Plain text of an answer as it is shown. */
  function shown(p) { return p.k === "plain" ? T(A.vac(p.v).name) + ": " + stop(p.t) : p.k === "h" ? p.t + ":" : stop(p.t); }
  DW.omarText = function (a) { return a.parts.filter(function (p) { return !p.hide; }).map(shown).join(" ").replace(/\s+/g, " ").trim(); };

  /* Every line he can say, with the name its recording carries and the group it belongs to. Used by reviewers and by tools/omar-voice.mjs. */
  DW.omarLines = function () {
    var out = [], seen = {}, add = function (id, text, g) { text = spoken(text); if (text && !seen[id]) { seen[id] = 1; out.push({ id: id, g: g, by: lineBy(id), text: text }); } };
    var re = /الزيارة نفسها|الجلسة نفسها|زيارة واحدة|same visit|same session|single visit|one visit/i, byV = {}, la = A.seasonOf("hepa");
    Object.keys(O.say).forEach(function (k) { if (T(O.say[k]).indexOf("{") < 0) add("say." + k, say(k), "say"); });
    (O.occasions || []).forEach(function (o, i) { add("occ." + i, T(o.say), "say"); });
    A.QS.forEach(function (q) {
      var two = q.vaccines.map(A.vac), map = { a: two[0] ? nm(two[0]) : "", b: two[1] ? nm(two[1]) : "" }, names = q.vaccines.map(function (id) { return dn(A.vac(id)); }).join(L(" و", " and "));
      add("hello." + q.id, say("hello", map), q.id); add("hello.short." + q.id, say("helloShort", map), q.id);
      add("campaign." + q.id + ".open", T(q.s.name) + L("، ", ": ") + names + L("، ", ", ") + T(O.frag.open) + ".", "say");
      if (q.n > 1) add("campaign." + q.id + ".soon", T(q.s.name) + L("، ", ": ") + names + L("، ", ", ") + T(O.frag.opens) + " " + A.fmtDate(q.from) + ".", "say");
    });
    DW.vaccines.forEach(function (v) {
      var q = A.seasonOf(v.id), lock = q ? { v: nm(v), s: T(q.s.name), d: A.fmtDate(q.from) } : null;
      add(v.id + ".name", T(v.vac), v.id); add(v.id + ".plain", plainOf(v).s, v.id); add(v.id + ".tag", T(v.tag), v.id); add(v.id + ".step", stepOf(v).t, v.id); add(v.id + ".intro", T(v.intro), v.id);
      ["who", "dose", "jordan", "safety"].forEach(function (f) { T(v[f]).forEach(function (t, i) { add(v.id + "." + f + "." + i, t, v.id); }); });
      add("clarify." + v.id, say("clarify", { v: nm(v) }), v.id); add("rumours." + v.id, say("rumourList", { v: nm(v) }), v.id);
      if (lock && q.n > 1) add("locked." + v.id, say("locked", lock), v.id);
    });
    if (la && la.n > 1) add("lockedAlso.hepa", say("lockedAlso", { v: nm(A.vac("hepa")), s: T(la.s.name), d: A.fmtDate(la.from) }), "hepa");
    DW.myths.forEach(function (m) { byV[m.v] = byV[m.v] || 0; add("myth." + m.v + "." + byV[m.v]++, T(m.fact), m.v === "all" ? "say" : m.v); });
    DW.truths.forEach(function (t, i) { if (re.test(T(t.q))) add("truth." + i, T(t.q), t.v || "say"); });
    (O.glossary || []).forEach(function (g) { add("gl." + g.k, T(g.d), g.v ? g.v[0] : "say"); });
    return out;
  };
  /* Whose voice a line needs: "omar", "sarah" or "both". */
  var HERSAY = ["dose", "where", "safety", "preg", "after", "redflags", "noPreg", "priority", "together", "yes", "fasting", "sarahHello", "toOmar", "sarahTap"], BOTHSAY = ["mine", "moreLead", "noMore", "which", "whichLiver", "sourcesAll", "sourcesLast", "sourcesOf", "personal", "personalOnly"];
  function lineBy(id) {
    var pre = /حمل|حامل|حوامل|pregnan/i, m = /^([a-z]+)\.(who|dose|jordan|safety|plain|intro|tag|step|name)(?:\.(\d+))?$/.exec(id), v = m && A.vac(m[1]), g;
    if (v) return /^(dose|jordan|safety)$/.test(m[2]) ? "sarah" : m[2] === "plain" || (m[2] === "who" && pre.test(T(v.who)[+m[3]] || "")) ? "both" : "omar";
    m = /^myth\.([a-z]+)\.(\d+)$/.exec(id); if (m) { g = mythsOf(m[1])[+m[2]]; return g && pre.test(T(g.claim)) ? "both" : "omar"; }
    if (/^truth\./.test(id)) return "sarah";
    m = /^gl\.(.+)$/.exec(id); if (m) { g = (O.glossary || []).filter(function (x) { return x.k === m[1]; })[0]; return g && g.by === "sarah" ? "sarah" : "omar"; }
    if (/^clarify\./.test(id)) return "both";
    m = /^say\.(.+)$/.exec(id); if (m) return HERSAY.indexOf(m[1]) >= 0 ? "sarah" : BOTHSAY.indexOf(m[1]) >= 0 ? "both" : "omar";
    return "omar";
  }
  /* A check for reviewers: an answer that states facts must name where they come from. */
  DW.omarUnsourced = function () {
    var bad = [];
    DW.vaccines.forEach(function (v) { ["what", "who", "dose", "where", "safety", "preg", "after", "together"].forEach(function (i) { var a = build(v, i, {}); if (a.ok && !A.srcList(a.refs.concat(a.crefs)).length) bad.push(a.id); }); });
    DW.myths.forEach(function (m) { if (!A.srcName(m.s)) bad.push("myth." + m.v); });
    (O.glossary || []).forEach(function (g) { if (!A.srcList(g.s || []).length) bad.push("gl." + g.k); });
    return bad;
  };

  /* =============================== THE SUMMARY ===============================
     The visitor's record of the conversation: the reviewed lines they were given, by name. It is put together on the device,
     and it travels as a short code in a link, so nothing about the visitor is stored or sent by the site. */
  var FCODE = { who: "w", dose: "d", jordan: "j", safety: "s", plain: "p", intro: "i", tag: "t", step: "c" }, FNAME = {}, SAYREC = ["fasting", "together", "redflags", "lockedMening", "emergency"], B36 = "0123456789abcdefghijklmnopqrstuvwxyz";
  Object.keys(FCODE).forEach(function (k) { FNAME[FCODE[k]] = k; });
  /* A line by its name: the text as it stands in the reviewed files today. */
  function resolve(id) {
    var m = /^([a-z]+)\.(who|dose|jordan|safety)\.(\d+)$/.exec(id), v, t;
    if (m) { v = A.vac(m[1]); t = v && T(v[m[2]])[+m[3]]; return t ? { v: v.id, f: m[2], t: t, refs: v[m[2] + "Src"] || [] } : null; }
    m = /^([a-z]+)\.(plain|intro|tag|step)$/.exec(id);
    if (m) { v = A.vac(m[1]); return v ? { v: v.id, f: m[2], t: m[2] === "step" ? T(v.cta) : T(v[m[2]]), refs: [] } : null; }
    m = /^myth\.([a-z]+)\.(\d+)$/.exec(id);
    if (m) { t = mythsOf(m[1])[+m[2]]; return t ? { v: m[1] === "all" ? "" : m[1], f: "myth", t: T(t.fact), claim: T(t.claim), refs: [t.s] } : null; }
    m = /^truth\.(\d+)$/.exec(id);
    if (m) { t = DW.truths[+m[1]]; return t ? { v: A.vac(t.v) ? t.v : "", f: "truth", t: T(t.q), refs: [t.s] } : null; }
    m = /^gl\.([a-z0-9]+)$/.exec(id);
    if (m) { t = (O.glossary || []).filter(function (g) { return g.k === m[1]; })[0]; return t ? { v: "", f: "gl", t: T(t.d), refs: t.s || [] } : null; }
    m = /^say\.([A-Za-z]+)$/.exec(id);
    if (m && SAYREC.indexOf(m[1]) >= 0) return { v: "", f: "say", t: say(m[1]), refs: m[1] === "fasting" ? ["iftaa-21"] : m[1] === "lockedMening" ? ["ksa-1447"] : [] };
    return null;
  }
  function dayCode(d) { return String(d.getFullYear()).slice(2) + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2); }
  /* The names of the lines as a short code for a link: flu-w0w2d0_all-m1_x-g3_d-270105 */
  function pack(ids, date) {
    var grp = {}, keys = [], put = function (g, tok) { if (!grp[g]) { grp[g] = []; keys.push(g); } if (grp[g].indexOf(tok) < 0) grp[g].push(tok); }, gl = (O.glossary || []).map(function (g) { return g.k; });
    ids.forEach(function (id) {
      var m = /^([a-z]+)\.(who|dose|jordan|safety)\.(\d+)$/.exec(id);
      if (m) { if (+m[3] < 36) put(m[1], FCODE[m[2]] + B36.charAt(+m[3])); return; }
      m = /^([a-z]+)\.(plain|intro|tag|step)$/.exec(id); if (m) { put(m[1], FCODE[m[2]] + "0"); return; }
      m = /^myth\.([a-z]+)\.(\d+)$/.exec(id); if (m) { if (+m[2] < 36) put(m[1], "m" + B36.charAt(+m[2])); return; }
      m = /^truth\.(\d+)$/.exec(id); if (m) { if (+m[1] < 36) put("x", "q" + B36.charAt(+m[1])); return; }
      m = /^gl\.([a-z0-9]+)$/.exec(id); if (m) { if (gl.indexOf(m[1]) >= 0 && gl.indexOf(m[1]) < 36) put("x", "g" + B36.charAt(gl.indexOf(m[1]))); return; }
      m = /^say\.([A-Za-z]+)$/.exec(id); if (m && SAYREC.indexOf(m[1]) >= 0) put("x", "y" + SAYREC.indexOf(m[1]));
    });
    return keys.map(function (g) { return g + "-" + grp[g].join(""); }).concat(date ? ["d-" + dayCode(date)] : []).join("_");
  }
  function unpack(code) {
    var ids = [], date = null, gl = O.glossary || [];
    String(code || "").slice(0, 600).split("_").forEach(function (part) {
      var m = /^([a-z]+)-([0-9a-z]+)$/.exec(part), g, toks, d;
      if (!m) return; g = m[1]; toks = m[2].match(/.{2}/g) || [];
      if (g === "d") { d = /^(\d\d)(\d\d)(\d\d)$/.exec(m[2]); if (d) date = new Date(2000 + +d[1], +d[2] - 1, +d[3]); return; }
      toks.forEach(function (tk) {
        var c = tk.charAt(0), n = B36.indexOf(tk.charAt(1)), id = "";
        if (n < 0) return;
        if (g === "x") id = c === "q" ? "truth." + n : c === "g" && gl[n] ? "gl." + gl[n].k : c === "y" && SAYREC[n] ? "say." + SAYREC[n] : "";
        else if (g === "all" || A.vac(g)) id = c === "m" ? "myth." + g + "." + n : FNAME[c] && A.vac(g) ? g + "." + FNAME[c] + (/[wdjs]/.test(c) ? "." + n : "") : "";
        if (id && ids.indexOf(id) < 0 && resolve(id)) ids.push(id);
      });
    });
    return { ids: ids, date: date };
  }
  /* The summary laid out: one section for each vaccine that came up, then rumours, plain words and sources. */
  function recData(ids, date) {
    var d = { date: date || A.clock(), secs: [], rumours: [], notes: [], words: [], refs: [], n: 0 }, byV = {};
    ids.forEach(function (id) {
      var r = resolve(id), s;
      if (!r || (r.v && !A.isOpen(r.v))) return;
      d.n++; (r.refs || []).forEach(function (x) { if (d.refs.indexOf(x) < 0) d.refs.push(x); });
      if (r.f === "gl") { d.words.push(r.t); return; }
      if (r.f === "myth" && !r.v) { d.rumours.push(r); return; }
      if (!r.v) { d.notes.push(r.t); return; }
      s = byV[r.v]; if (!s) { s = byV[r.v] = { v: A.vac(r.v), lines: [], rumours: [], refs: [] }; d.secs.push(s); }
      (r.refs || []).forEach(function (x) { if (s.refs.indexOf(x) < 0) s.refs.push(x); });
      if (r.f === "myth") s.rumours.push(r); else if (r.f !== "plain" && r.f !== "step" && r.f !== "tag" && r.f !== "intro" && s.lines.indexOf(r.t) < 0) s.lines.push(r.t);
    });
    d.secs.forEach(function (s) { if (!s.refs.length) s.refs = s.v.src.slice(0, 2); s.refs.forEach(function (x) { if (d.refs.indexOf(x) < 0) d.refs.push(x); }); });
    return d;
  }
  function recBase() { return (C.siteUrl || location.href.split(/[?#]/)[0].replace(/[^/]*$/, "")).replace(/\/$/, ""); }
  function recUrl(code) { return recBase() + "/record.html?lang=" + A.lang() + "#record?r=" + code; }
  /* The same summary as plain text. brief: short enough for a message, with a link to the full page. */
  function recText(d, code, brief) {
    var t = [L("خلاصة محادثتي مع د. عمر، حملة «جرعة وعي»", "My conversation with Dr Omar, A Dose of Awareness") + "\n" + A.fmtDate(d.date)], max = brief ? 3 : 99;
    d.secs.forEach(function (s) {
      var b = [brief ? "*" + T(s.v.vac) + "*" : T(s.v.vac), L("بكلمات بسيطة: ", "In plain words: ") + T(s.v.plain)];
      s.lines.slice(0, max).forEach(function (x) { b.push("• " + stop(x)); });
      if (s.lines.length > max) b.push(L("• والباقي في الخلاصة الكاملة.", "• The rest is in the full summary."));
      s.rumours.slice(0, brief ? 1 : 9).forEach(function (r) { b.push(L("إشاعة: ", "Rumour: ") + r.claim + "\n" + L("الحقيقة: ", "The fact: ") + r.t); });
      b.push(L("الخطوة: ", "The step: ") + stop(T(s.v.cta)));
      if (!brief) b.push(L("المصادر: ", "Sources: ") + A.refText(s.refs));
      t.push(b.join("\n"));
    });
    d.rumours.slice(0, brief ? 1 : 9).forEach(function (r) { t.push(L("إشاعة: ", "Rumour: ") + r.claim + "\n" + L("الحقيقة: ", "The fact: ") + r.t); });
    d.notes.slice(0, brief ? 1 : 9).forEach(function (x) { t.push(x); });
    if (!brief && d.words.length) t.push(L("بكلمات أبسط:", "In plainer words:") + "\n" + d.words.map(function (x) { return "• " + x; }).join("\n"));
    if (brief) t.push(L("المصادر: ", "Sources: ") + A.refText(d.refs.slice(0, 5)));
    t.push(L("للتوعية فقط، ولا تغني عن استشارة الطبيب أو الصيدلاني. الطوارئ: 911.", "For awareness only. It does not replace advice from your doctor or pharmacist. Emergencies: 911."));
    if (code && !A.framed) t.push(L("الخلاصة كاملة مع المصادر:", "The full summary with its sources:") + "\n" + recUrl(code));
    return t.join("\n\n");
  }
  function recHTML(d, code, where) {
    var txt = recText(d, code, true), can = code && !A.framed, h;
    h = '<div class="take rec" id="rec">' + A.wmHTML() + "<header><b>" + L("خلاصة محادثتك مع د. عمر ود. سارة", "Your conversation with Dr Omar and Dr Sarah") + "</b><span>" + A.fmtDate(d.date) + "</span></header>" +
      d.secs.map(function (s) {
        var v = s.v;
        return '<section class="rsec" style="--bg:' + v.bg + ";--deep:" + v.deep + '"><div class="rhead">' + A.pict(v.id) + "<div><b>" + A.nameHTML(T(v.vac)) + "</b>" + A.plainHTML(v) + "</div></div>" +
          (s.lines.length ? '<ul class="clean">' + s.lines.map(function (x) { return "<li>" + esc(stop(x)) + "</li>"; }).join("") + "</ul>" : "") +
          s.rumours.map(function (r) { return '<p class="rrum"><b>' + L("إشاعة: ", "Rumour: ") + "</b>" + esc(r.claim) + "<br><b>" + L("الحقيقة: ", "The fact: ") + "</b>" + esc(r.t) + "</p>"; }).join("") +
          '<p class="rstep"><b>' + L("الخطوة: ", "The step: ") + "</b>" + esc(stop(T(v.cta))) + '</p><p class="rsrc"><b>' + L("المصادر: ", "Sources: ") + "</b>" + A.refNames(s.refs) + ' <a class="noprint" href="' + link(v.id) + '">' + L("النشرة كاملة", "The full leaflet") + "</a></p></section>";
      }).join("") +
      (d.rumours.length ? '<div class="tsec"><b>' + L("إشاعات سألت عنها", "Rumours you asked about") + "</b>" + d.rumours.map(function (r) { return '<p class="rrum"><b>' + L("إشاعة: ", "Rumour: ") + "</b>" + esc(r.claim) + "<br><b>" + L("الحقيقة: ", "The fact: ") + "</b>" + esc(r.t) + '</p><p class="rsrc"><b>' + L("المصدر: ", "Source: ") + "</b>" + A.refNames(r.refs) + "</p>"; }).join("") + "</div>" : "") +
      (d.notes.length ? '<div class="tsec"><b>' + L("وأيضاً", "Also") + "</b>" + d.notes.map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("") + "</div>" : "") +
      (d.words.length ? '<div class="tsec rwords"><b>' + T(O.label.plainer) + "</b>" + d.words.map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("") + "</div>" : "") +
      '<footer><span>' + L("كل سطر في هذه الخلاصة منقول من نشرات الحملة التي يراجعها أعضاء هيئة التدريس. هي للتوعية ولا تغني عن استشارة الطبيب أو الصيدلاني. في الطوارئ اتصل على 911.", "Every line of this summary is taken from the campaign leaflets, which faculty review. It is for awareness and does not replace advice from your doctor or pharmacist. In an emergency call 911.") + "</span><span>" + T(C.campaign) + " " + T(C.hashtag) + "</span></footer></div>";
    h += '<div class="recgo noprint"><div class="row"><a class="btn go" data-act="rec-sent" data-k="wa" href="https://wa.me/?text=' + encodeURIComponent(txt) + '" target="_blank" rel="noopener">' + L("أرسلها إلى واتساب", "Send it to WhatsApp") + "</a>" +
      (navigator.share && !A.framed ? '<button class="btn line" type="button" data-act="rec-share">' + L("شاركها", "Share it") + "</button>" : "") +
      (A.framed ? "" : '<button class="btn line" type="button" data-act="rec-file">' + L("أرسلها ملفاً (صورة)", "Send it as a file (picture)") + "</button>") +
      '<button class="btn line" type="button" data-act="rec-copy">' + L("انسخ النص", "Copy the text") + "</button>" +
      (C.whatsapp ? '<a class="btn line" data-act="rec-sent" data-k="centre" href="https://wa.me/' + encodeURIComponent(String(C.whatsapp).replace(/\D/g, "")) + "?text=" + encodeURIComponent(L("مرحباً، عندي سؤال بعد محادثتي مع د. عمر في حملة «جرعة وعي».", "Hello, I have a question after my conversation with Dr Omar in A Dose of Awareness.")) + '" target="_blank" rel="noopener">' + L("اسأل المركز على واتساب", "Ask the centre on WhatsApp") + "</a>" : "") +
      (where === "page" ? (A.framed ? "" : '<button class="btn line" type="button" data-act="rec-print">' + L("اطبع أو احفظ PDF", "Print or save as PDF") + "</button>") : '<a class="btn line" href="' + link("record") + '">' + L("افتحها صفحة كاملة", "Open as a full page") + "</a>") + "</div>" +
      (can ? '<div class="recqr"><div class="qr" id="rec-qr"></div><div class="stack"><div class="row" role="group" aria-label="' + L("ماذا يفتح الرمز؟", "What the code opens") + '"><button class="chip" type="button" data-act="rec-qr" data-k="wa" aria-pressed="' + (qrTo === "wa") + '">' + L("الرمز يفتح واتساب", "The code opens WhatsApp") + '</button><button class="chip" type="button" data-act="rec-qr" data-k="web" aria-pressed="' + (qrTo !== "wa") + '">' + L("الرمز يفتح المتصفح", "The code opens the browser") + '</button></div><p class="small"><b>' + L("على جهاز غير هاتفك؟", "On a device that is not your phone?") + "</b> " + L("صوّر الرمز بكاميرا هاتفك. يفتح واتساب على هاتفك وفيه رسالة جاهزة تحمل رابط خلاصتك، فترسلها لنفسك وتفتحها متى شئت لتحفظها ملفاً. الرمز يحمل أسماء السطور فقط، ولا يحمل شيئاً عنك.", "Scan the code with your phone camera. It opens WhatsApp on your phone with a ready message that carries the link to your summary. Send it to yourself, and open it whenever you like to save it as a file. The code carries the names of the lines only, and nothing about you.") + "</p></div></div>" : "") +
      '<p class="small muted">' + L("في واتساب اختر محادثتك مع نفسك لتحفظها عندك، أو أرسلها لمن تحب من أهلك. الخلاصة تُجمع على جهازك، ولا تُحفظ عندنا، ولا نطلب رقم هاتفك.", "In WhatsApp, choose the chat with yourself to keep it, or send it to a relative. The summary is put together on your device. We do not keep it, and we do not ask for your phone number.") + '</p><div class="out" id="rec-out" role="status"></div></div>';
    return h;
  }
  var qrTo = "wa";
  /* What the code carries: a WhatsApp message with the link, or the link alone. */
  function qrTarget(code) { return qrTo === "wa" ? "https://wa.me/?text=" + encodeURIComponent(L("خلاصتي من د. عمر، حملة «جرعة وعي»:", "My summary from Dr Omar, A Dose of Awareness:") + "\n" + recUrl(code)) : recUrl(code); }
  function drawQR(code) {
    var el = qs("#rec-qr"); if (!el || !code || typeof window.qrcode !== "function") return;
    try { var q = window.qrcode(0, "L"); q.addData(qrTarget(code)); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); el.firstChild.setAttribute("role", "img"); el.firstChild.setAttribute("aria-label", L("رمز يفتح الخلاصة على الهاتف", "A code that opens the summary on a phone")); } catch (e) { el.parentNode.hidden = true; }
  }
  function keep(code) { lastRec = code || ""; try { if (code) window.sessionStorage.setItem("dw-omar-rec", code); else window.sessionStorage.removeItem("dw-omar-rec"); } catch (e) {} }
  function kept() { if (lastRec) return lastRec; try { return window.sessionStorage.getItem("dw-omar-rec") || ""; } catch (e) { return ""; } }
  var lastRec = "", shownRec = null;
  DW.omarRecord = { pack: pack, unpack: unpack, data: recData, text: recText, url: recUrl, kept: kept };
  DW.titles.record = function () { return L("خلاصة محادثتك مع د. عمر", "Your conversation with Dr Omar"); };
  DW.pages.record = function () {
    var m = /[?&]r=([0-9a-z_\-]+)/.exec(location.hash || ""), code = m ? m[1] : kept(), st = unpack(code), d = st.ids.length ? recData(st.ids, st.date) : null;
    shownRec = d && d.n ? { d: d, code: pack(st.ids, st.date || d.date) } : null;
    return '<section class="opage recpage"><div class="wrap">' + (shownRec ? '<h1 class="noprint">' + DW.titles.record() + "</h1>" + recHTML(d, shownRec.code, "page") :
      "<h1>" + DW.titles.record() + '</h1><p class="lead">' + L("لا توجد خلاصة بعد. اسأل د. عمر عن مطعوم، وفي آخر المحادثة تظهر خلاصتك هنا لتأخذها معك.", "There is no summary yet. Ask Dr Omar about a vaccine, and at the end of the conversation your summary appears here to take with you.") + "</p>") +
      '<div class="row noprint"><a class="btn' + (shownRec ? " line" : "") + '" href="' + link("omar") + '">' + icon("omar") + L("اسأل د. عمر", "Ask Dr Omar") + '</a><a class="btn line" href="' + link("feedback") + '">' + L("قل لنا رأيك", "Tell us what you think") + "</a></div></div></section>";
  };
  DW.after.record = function () { if (shownRec) drawQR(shownRec.code); };
  function recNow() { return A.route() === "record" ? shownRec : sess.rec; }
  function recSay(t) { var o = qs("#rec-out"); if (o) o.textContent = t; }
  DW.acts["rec-sent"] = function (el) { A.send("omar-share", { k: el.getAttribute("data-k") || "wa" }); };
  DW.acts["rec-copy"] = function () {
    var r = recNow(), t = r ? recText(r.d, r.code, false) : "", done = function () { recSay(L("نُسخ النص. الصقه حيث تشاء.", "The text is copied. Paste it where you like.")); A.send("omar-share", { k: "copy" }); };
    if (!t) return;
    try { navigator.clipboard.writeText(t).then(done, function () { fallbackCopy(t, done); }); } catch (e) { fallbackCopy(t, done); }
  };
  function fallbackCopy(t, done) { try { var ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); done(); } catch (e) { recSay(L("تعذّر النسخ. ظلّل النص وانسخه يدوياً.", "Copying did not work. Select the text and copy it by hand.")); } }
  DW.acts["rec-share"] = function () {
    var r = recNow(); if (!r || !navigator.share) return;
    try { navigator.share({ title: DW.titles.record(), text: recText(r.d, r.code, true) }).then(function () { A.send("omar-share", { k: "share" }); }, function () {}); } catch (e) {}
  };
  DW.acts["rec-qr"] = function (el) { qrTo = el.getAttribute("data-k") === "web" ? "web" : "wa"; qsa('[data-act="rec-qr"]').forEach(function (b) { b.setAttribute("aria-pressed", (b.getAttribute("data-k") === "web" ? "web" : "wa") === qrTo); }); var r = recNow(); if (r) drawQR(r.code); };
  /* The summary as a picture, drawn on the device, so that it can be sent as a file. */
  function recImage(d, code) {
    return new Promise(function (resolve, reject) {
      var W = 1080, P = 64, rtl = A.lang() === "ar", fam = window.getComputedStyle(document.body).fontFamily || "sans-serif", c = document.createElement("canvas"), g = c.getContext("2d"), blocks = [], H, y;
      var font = function (b) { return b.w + " " + b.px + "px " + fam; };
      var add = function (t, px, w, color, o) {
        o = o || {}; var b = { px: px, w: w, color: color, inset: o.inset || 0, bg: o.bg || "", bar: o.bar || "", gap: o.gap == null ? 14 : o.gap, lh: Math.round(px * 1.72), ls: [] }, width = W - 2 * P - b.inset * 2, line = "";
        g.font = font(b);
        String(t).split(/\s+/).forEach(function (word) { var next = line ? line + " " + word : word; if (line && g.measureText(next).width > width) { b.ls.push(line); line = word; } else line = next; });
        if (line) b.ls.push(line); blocks.push(b);
      };
      var paint = function (wm) {
        H = P; blocks.forEach(function (b) { H += b.ls.length * b.lh + (b.bg ? 24 : 0) + b.gap; }); H += P;
        c.width = W; c.height = H; g = c.getContext("2d"); g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, W, H);
        if (wm) { try { var s = Math.min(620, W * 0.6), r = wm.naturalHeight && wm.naturalWidth ? wm.naturalHeight / wm.naturalWidth : 1; g.globalAlpha = 0.06; g.drawImage(wm, (W - s) / 2, Math.max(P, (H - s * r) / 2), s, s * r); g.globalAlpha = 1; } catch (e) { g.globalAlpha = 1; } }
        g.direction = rtl ? "rtl" : "ltr"; g.textAlign = rtl ? "right" : "left"; g.textBaseline = "top"; y = P;
        blocks.forEach(function (b) {
          var h = b.ls.length * b.lh, x = rtl ? W - P - b.inset : P + b.inset;
          if (b.bg) { g.fillStyle = b.bg; g.fillRect(P, y, W - 2 * P, h + 24); y += 12; }
          if (b.bar) { g.fillStyle = b.bar; g.fillRect(rtl ? W - P + 14 : P - 24, y + 6, 10, h - 12); }
          g.fillStyle = b.color; g.font = font(b);
          b.ls.forEach(function (t, i) { g.fillText(t, x, y + i * b.lh + Math.round(b.px * 0.3)); });
          y += h + (b.bg ? 12 : 0) + b.gap;
        });
        try { c.toBlob(function (blob) { if (blob) resolve(blob); else reject(new Error("no picture")); }, "image/png"); } catch (e) { reject(e); }
      };
      try {
        add(L("خلاصة محادثتي مع د. عمر ود. سارة", "My conversation with Dr Omar and Dr Sarah"), 44, 800, "#16264F", { gap: 2 });
        add(T(C.campaign) + L("، ", ", ") + A.fmtDate(d.date), 26, 500, "#4A587A", { gap: 34 });
        d.secs.forEach(function (s) {
          add(T(s.v.vac), 36, 800, "#16264F", { bar: s.v.deep, gap: 8 });
          add(L("بكلمات بسيطة: ", "In plain words: ") + T(s.v.plain), 27, 500, "#16264F", { bg: s.v.bg, inset: 20, gap: 14 });
          s.lines.forEach(function (x) { add("• " + stop(x), 27, 400, "#16264F", { gap: 8 }); });
          s.rumours.forEach(function (r) { add(L("إشاعة: ", "Rumour: ") + r.claim, 25, 700, "#A3202B", { gap: 2 }); add(L("الحقيقة: ", "The fact: ") + r.t, 27, 400, "#16264F", { gap: 8 }); });
          add(L("الخطوة: ", "The step: ") + stop(T(s.v.cta)), 27, 700, "#086650", { gap: 8 });
          add(L("المصادر: ", "Sources: ") + A.refText(s.refs), 21, 400, "#4A587A", { gap: 34 });
        });
        d.rumours.forEach(function (r) { add(L("إشاعة: ", "Rumour: ") + r.claim, 25, 700, "#A3202B", { gap: 2 }); add(L("الحقيقة: ", "The fact: ") + r.t, 27, 400, "#16264F", { gap: 4 }); add(L("المصدر: ", "Source: ") + A.refText(r.refs), 21, 400, "#4A587A", { gap: 24 }); });
        d.notes.forEach(function (x) { add(x, 27, 400, "#16264F", { gap: 16 }); });
        if (d.words.length) { add(T(O.label.plainer), 25, 800, "#6B5200", { gap: 4 }); d.words.forEach(function (x) { add(x, 24, 400, "#16264F", { gap: 6 }); }); }
        add(L("كل سطر منقول من نشرات الحملة التي يراجعها أعضاء هيئة التدريس. للتوعية فقط، ولا تغني عن استشارة الطبيب أو الصيدلاني. الطوارئ: 911.", "Every line is taken from the campaign leaflets, which faculty review. For awareness only. It does not replace advice from your doctor or pharmacist. Emergencies: 911."), 21, 400, "#4A587A", { gap: 6 });
        if (code) add(recBase().replace(/^https?:\/\//, ""), 21, 600, "#0B67B2", { gap: 0 });
      } catch (e) { reject(e); return; }
      var img = new Image(), tried = 0, go = function (ok) { paint(ok ? img : null); };
      img.onload = function () { go(true); };
      img.onerror = function () { if (!tried++ && C.watermarkFallback) img.src = C.watermarkFallback; else go(false); };
      var start = function () { if (C.watermark || C.watermarkFallback) img.src = C.watermark || C.watermarkFallback; else go(false); };
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(start, start); else start();
    });
  }
  DW.omarRecord.image = recImage;
  DW.acts["rec-file"] = function () {
    var r = recNow(), name = L("خلاصة-جرعة-وعي.png", "dose-of-awareness-summary.png"); if (!r) return;
    recSay(L("أجهّز الصورة.", "Preparing the picture."));
    recImage(r.d, r.code).then(function (blob) {
      var file = null; try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: DW.titles.record() }).then(function () { recSay(""); A.send("omar-share", { k: "file" }); }, function () { recSay(""); });
        return;
      }
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      recSay(L("نزلت الصورة على جهازك. أرسلها من واتساب كأي صورة.", "The picture is saved on your device. Send it from WhatsApp like any picture.")); A.send("omar-share", { k: "file" });
    }, function () { recSay(L("تعذّر تجهيز الصورة. استعمل «انسخ النص» أو «اطبع».", "The picture could not be prepared. Use Copy the text or Print.")); });
  };
  DW.acts["rec-print"] = function () { A.send("omar-share", { k: "print" }); try { window.print(); } catch (e) {} };

  function refsFoot(a) {
    var ids = a.nosrc ? [] : A.srcList(a.refs.concat(a.crefs));
    return ids.length ? '<span class="osrc"><b>' + (ids.length > 1 ? L("المصادر: ", "Sources: ") : L("المصدر: ", "Source: ")) + "</b>" + A.refNames(ids) + "</span>" : "";
  }
  function citeHTML(id) { var s = A.srcOf(id); return "<b>" + esc(A.srcName(id)) + '</b><span class="small" dir="auto">' + esc(s.t) + "</span>" + (s.u ? '<a class="small" href="' + s.u + '" target="_blank" rel="noopener">' + L("افتح المصدر", "Open the source") + "</a>" : ""); }
  function whoHTML(by) { var P = persona(by); return '<span class="owho ' + (by === "sarah" ? "sarah" : "omar") + '"><i aria-hidden="true">' + L(by === "sarah" ? "س" : "ع", by === "sarah" ? "S" : "O") + "</i>" + T(P.name) + "</span>"; }
  function partsHTML(a, parts) {
    var h = "", list = [], run = [];
    var flush = function () { if (list.length) { h += '<ul class="clean' + (a.intent === "source" ? " ocite" : "") + '">' + list.join("") + "</ul>"; list = []; } if (run.length) { h += "<p>" + run.join(" ") + "</p>"; run = []; } };
    parts.forEach(function (p) {
      if (p.hide) return;
      if (p.k === "li") { if (run.length) flush(); list.push("<li" + (p.mine ? ' class="mine"><b>' + esc(say("mine")) + "</b> " : ">") + (p.cite ? citeHTML(p.cite) : esc(p.t)) + "</li>"); return; }
      if (list.length) flush();
      if (p.join) { run.push(esc(p.t)); return; }
      flush();
      h += p.k === "lead" ? "<p><b>" + esc(p.t) + "</b></p>" : p.k === "plain" ? '<p class="oplain"><b>' + A.nameHTML(T(A.vac(p.v).name)) + ":</b> " + esc(p.t) + "</p>" : p.k === "h" ? '<p class="oh"><b>' + A.nameHTML(p.t) + "</b></p>" : "<p>" + esc(p.t) + "</p>";
    });
    flush();
    return h;
  }
  /* One bubble for each speaker in turn. The last carries the vaccine's name in both languages, the plain line, the written sources and the buttons. */
  function answerHTML(a, i) {
    var groups = [], cur = null, v = a.v && A.vac(a.v), foot = refsFoot(a), hv = a.head && A.vac(a.head);
    a.parts.forEach(function (p) { var by = p.by || a.by || "omar"; if (!cur || cur.by !== by) { cur = { by: by, parts: [] }; groups.push(cur); } cur.parts.push(p); });
    if (!groups.length) groups.push({ by: a.by || "omar", parts: [] });
    return groups.map(function (g, k) {
      var last = k === groups.length - 1, h = partsHTML(a, g.parts);
      if (!last) return '<div class="obub him ' + g.by + ' pass">' + whoHTML(g.by) + h + "</div>";
      if (a.notes && a.notes.length) h += '<div class="onote"><b>' + T(O.label.plainer) + "</b>" + a.notes.map(function (x) { var w = O.glossary.filter(function (y) { return y.k === x; })[0]; return w ? "<p>" + esc(T(w.d)) + "</p>" : ""; }).join("") + "</div>";
      return '<div class="obub him ' + g.by + (a.urgent ? " urgent" : "") + '"' + (v ? ' style="--deep:' + v.deep + ";--bg:" + v.bg + '"' : "") + '><div class="ohd">' + whoHTML(g.by) + (v && a.intent !== "clarify" ? '<span class="otag">' + A.nameHTML(T(v.vac)) + "</span>" : "") + "</div>" +
        (hv ? '<p class="oplain again"><b>' + A.nameHTML(T(hv.name)) + ":</b> " + esc(T(hv.plain)) + "</p>" : "") + h +
        '<div class="ofoot">' + foot +
        (a.page && a.intent !== "greet" ? '<a class="small" href="' + link(a.page) + '">' + (a.page === "year" ? L("مواسم الحملة", "The seasons") : a.page === "myths" ? L("كل الإشاعات والحقائق", "All rumours and facts") : a.page === "checker" ? L("أي مطعوم أسأل عنه؟ قائمة للصيدلاني", "Which vaccines? A list for the pharmacist") : a.page === "about" ? L("عن الحملة ومصادرها", "About the campaign and its sources") : L("اقرأ النشرة كاملة", "Read the full leaflet")) + "</a>" : "") +
        (a.parts.length ? '<button class="oplay" data-act="o-replay" data-i="' + i + '" aria-label="' + L("استمع إلى الإجابة", "Listen to the answer") + '">' + icon("omar") + "<span>" + L("استمع", "Listen") + "</span></button>" : "") + "</div></div>";
    }).join("") + (a.rec ? recHTML(a.rec.d, a.rec.code, "chat") : "");
  }

  /* =============================== VOICE AND GESTURES =============================== */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null, listening = false, langAt = 0;
  var synth = window.speechSynthesis || null, muted = store.get("dw-omar-mute", false), unlocked = false, clips = null, player = null, mouth = null, watch = null, state = "idle", held = "", gtimer = null;
  var SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
  var ctx, talk, asked, talkLang = "", sess, ticker = null;
  function fresh() { ctx = { v: null, pending: null, last: null, heard: {}, me: {}, more: null, refs: null, seen: {}, gl: {} }; talk = []; asked = 0; sess = { t0: 0, skew: 0, nudged: false, ended: false, ids: [], rec: null }; }
  fresh();
  try { window.localStorage.removeItem("dw-omar-me"); } catch (e) {}

  /* Who is on stage. The figure, the name and the role follow the voice. */
  var onStage = "omar";
  function stageBy(by) {
    by = by === "sarah" ? "sarah" : "omar"; if (by === onStage && qs("#o-duo") && qs("#o-duo").getAttribute("data-by") === by) return;
    var was = onStage; onStage = by;
    qsa('.ofig[data-who="' + was + '"]').forEach(function (f) { f.classList.remove("listening", "thinking", "speaking", "wave", "point", "nod", "explain"); f.removeAttribute("data-m"); });
    var duo = qs("#o-duo"), P = persona(by), n = qs("#o-name"), r = qs("#o-role"); if (!duo) return;
    duo.setAttribute("data-by", by); if (n) n.textContent = T(P.name); if (r) r.textContent = T(P.role);
  }
  function figs() { var on = qsa('#o-duo .ofig[data-who="' + onStage + '"]'); return on.length ? on : qsa(".ofig"); }
  function setState(s) {
    state = s;
    qsa(".ofig").forEach(function (f) { f.classList.remove("listening", "thinking", "speaking"); f.removeAttribute("data-m"); });
    figs().forEach(function (f) { if (s !== "idle") f.classList.add(s); });
    var stage = qs("#o-stage"); if (stage) stage.setAttribute("data-state", s);
    clearInterval(mouth); mouth = null;
    var vt = qs(".ovid.talk"), vi = qs(".ovid.idle");
    if (vt && vi) { if (s === "speaking") { try { vt.play(); } catch (e) {} } else { try { vt.pause(); } catch (e) {} } }
    if (s === "speaking") { var seq = [2, 1, 3, 2, 0, 1, 2, 3, 1, 0, 2, 1], k = 0; mouth = setInterval(function () { k = (k + 1 + (Math.random() < 0.25 ? 1 : 0)) % seq.length; figs().forEach(function (f) { f.setAttribute("data-m", seq[k]); }); }, 130); }
    if (s !== "speaking" && held) { qsa(".ofig").forEach(function (f) { f.classList.remove(held); }); held = ""; }
  }
  /* A movement of the hands or the head. ms: how long it lasts. hold: until the speaking stops. */
  function gesture(name, ms, hold) {
    var list = figs(); if (!list.length) return;
    clearTimeout(gtimer);
    list.forEach(function (f) { f.classList.remove("wave", "point", "nod", "explain"); void f.offsetWidth; f.classList.add(name); });
    if (hold) { held = name; return; }
    gtimer = setTimeout(function () { qsa(".ofig").forEach(function (f) { f.classList.remove(name); }); }, ms || 1800);
  }
  DW.omarGesture = gesture;
  function gestureFor(a, speaking) {
    if (!a) return;
    if (a.urgent || a.parts.some(function (p) { return p.k === "pre"; }) || a.id === "personal" || a.id === "which.personal") gesture("point", 3200, speaking);
    else if (a.intent === "greet" || a.intent === "thanks" || a.intent === "bye" || a.intent === "close") gesture("wave", 2300);
    else if (a.ok) gesture(speaking ? "nod" : "explain", speaking ? 900 : 2600);
  }
  function status(t) { var el = qs("#o-status"); if (el) el.textContent = t || ""; }
  function voices(lang) { try { return synth.getVoices().filter(function (v) { return v.lang.replace("_", "-").toLowerCase().indexOf(lang) === 0; }); } catch (e) { return []; } }
  /* The device voice for each character: a man's voice for Dr Omar and a woman's for Dr Sarah where the phone has both. */
  function pickVoice(by) {
    var lang = A.lang(), want = ((CO.speak || {})[lang] || (lang === "ar" ? "ar-JO" : "en-GB")).toLowerCase(), list = voices(lang);
    var male = /maged|majed|tarik|hamed|taim|omar|naayf|shakir|fahed|daniel|george|ryan|arthur|oliver|thomas|(?:^|[^e])male/i, female = /laila|layla|salma|hala|sana|zariyah|mariam|amira|hoda|samantha|kate|serena|libby|sonia|maisie|hollie|susan|zira|hazel|martha|female/i, mine = by === "sarah" ? female : male;
    var by1 = function (f) { return list.filter(f)[0]; }, exact = function (v) { return v.lang.replace("_", "-").toLowerCase() === want; };
    var hit = by1(function (v) { return exact(v) && mine.test(v.name); }) || by1(function (v) { return mine.test(v.name); });
    return { voice: hit || by1(exact) || list[0] || null, own: !!hit };
  }
  /* Phones let a page speak only after a tap. The first tap opens both the device voice and the recordings. */
  function unlock() {
    if (unlocked) return; unlocked = true;
    try { if (synth) { var u = new SpeechSynthesisUtterance(" "); u.volume = 0; synth.speak(u); } } catch (e) {}
    try { if (clipSet("omar") || clipSet("sarah")) { player = player || new Audio(); player.src = SILENT; var pr = player.play(); if (pr && pr.catch) pr.catch(function () {}); } } catch (e) {}
  }
  function clipSet(by) { var c = clips && clips[by]; return c && c[A.lang()] && Object.keys(c[A.lang()]).length ? c[A.lang()] : null; }
  function stopSpeak() {
    clearInterval(watch); watch = null;
    try { if (synth) synth.cancel(); } catch (e) {}
    if (player) { player.onended = player.onerror = player.onplay = null; try { player.pause(); } catch (e) {} }
    setState(listening ? "listening" : "idle");
  }
  function speak(a) {
    stopSpeak(); if (!a || !a.parts.length) return;
    var lines = speech(a), lang = A.lang(), k = 0, done = function () { setState("idle"); };
    if (!lines.length) return;
    if (muted) { stageBy(lines[lines.length - 1].by); gestureFor(a, false); return; }
    /* A recording is played only while its text still matches the reviewed text (see tools/omar-voice.mjs). */
    var list = lines.map(function (x) { var set = clipSet(x.by) || {}, c = set[x.id]; return c && c.src && c.h === fingerprint(x.text) ? c.src : ""; });
    if (list.every(function (x) { return x; })) {
      player = player || new Audio(); player.preload = "auto";
      var next = function () {
        if (k >= list.length) { done(); return; }
        var by = lines[k].by, turn = by !== onStage;
        try { if (turn) { setState("idle"); stageBy(by); } player.src = list[k++]; var pr = player.play(); if (pr && pr.catch) pr.catch(done); } catch (e) { done(); }
      };
      player.onplay = function () { if (state !== "speaking") { setState("speaking"); gestureFor(a, true); } }; player.onended = next; player.onerror = done;
      next(); return;
    }
    if (!synth || typeof window.SpeechSynthesisUtterance !== "function") { stageBy(lines[lines.length - 1].by); gestureFor(a, false); return; }
    if (lang === "ar" && voices("ar").length === 0 && synth.getVoices().length > 0) { status(L("لا يوجد صوت عربي على هذا الجهاز، فالإجابة مكتوبة فقط.", "This device has no Arabic voice, so the answer is in writing only.")); stageBy(lines[lines.length - 1].by); gestureFor(a, false); return; }
    var n = lines.length, fin = 0;
    lines.forEach(function (p, i) {
      var pv = pickVoice(p.by), u = new SpeechSynthesisUtterance(p.text);
      u.lang = pv.voice ? pv.voice.lang : ((CO.speak || {})[lang] || (lang === "ar" ? "ar-JO" : "en-GB")); if (pv.voice) u.voice = pv.voice;
      u.rate = 0.97; u.pitch = pv.own ? 1 : p.by === "sarah" ? 1.25 : 0.85;
      u.onstart = function () { if (p.by !== onStage) { setState("idle"); stageBy(p.by); } if (state !== "speaking") { setState("speaking"); gestureFor(a, true); } };
      u.onend = u.onerror = function () { fin++; if (fin >= n) { clearInterval(watch); watch = null; done(); } };
      try { synth.speak(u); } catch (e) {}
    });
    var seen = false; watch = setInterval(function () { if (synth.speaking) seen = true; else if (seen) { clearInterval(watch); watch = null; done(); } }, 600);
    setTimeout(function () { if (state !== "speaking") { stageBy(lines[lines.length - 1].by); gestureFor(a, false); } }, 900);
  }
  function fingerprint(text) { var h = 0x811c9dc5, i; text = String(text || "").replace(/\s+/g, " ").trim(); for (i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul ? Math.imul(h, 0x01000193) >>> 0 : ((h * 0x01000193) >>> 0); } return ("0000000" + h.toString(16)).slice(-8); }
  DW.omarPrint = fingerprint;
  function loadClips() {
    if (clips !== null || !CO.clips || !/^https?:$/.test(location.protocol)) return;
    clips = {}; fetch(CO.clips, { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { j = j || {}; clips = j.omar || j.sarah ? j : { omar: j }; }).catch(function () { clips = {}; });
  }
  DW.leave = function (p) { if (p !== "omar") { if (rec && listening) { try { rec.abort(); } catch (e) {} } listening = false; stopSpeak(); clearInterval(ticker); ticker = null; } };

  /* =============================== THE CONVERSATION ===============================
     A conversation is short on purpose: after some minutes he offers the summary, and a little later he closes with it. */
  function limit() { var s = CO.session || {}, e = Math.max(0, +s.end || 0), n = Math.max(0, +s.nudge || 0); return { end: e * 60000, nudge: e && n < e ? n * 60000 : 0 }; }
  function elapsed() { return sess.t0 ? Date.now() - sess.t0 + sess.skew : 0; }
  function busy() { return state !== "idle" || listening; }
  function note(a) {
    /* the lines of this answer that belong in the summary */
    if (!a || !a.ok) return;
    a.parts.forEach(function (p) { if (resolve(p.id) && sess.ids.indexOf(p.id) < 0) sess.ids.push(p.id); });
    (a.notes || []).forEach(function (k) { if (sess.ids.indexOf("gl." + k) < 0) sess.ids.push("gl." + k); });
  }
  function sessLine() {
    var el = qs("#o-sess"), lim = limit(), t, left; if (!el) return;
    if (!lim.end) { el.hidden = true; return; }
    t = elapsed(); left = Math.max(0, Math.ceil((lim.end - t) / 60000));
    el.className = "osess" + (sess.ended ? " done" : sess.t0 ? " on" : "");
    var span = lim.nudge ? L("من " + lim.nudge / 60000 + " إلى " + lim.end / 60000 + " دقائق", lim.nudge / 60000 + " to " + lim.end / 60000 + " minutes") : L("حتى " + lim.end / 60000 + " دقائق", "up to " + lim.end / 60000 + " minutes");
    el.innerHTML = '<span>' + (sess.ended ? L("انتهت المحادثة. خلاصتك في آخرها.", "The conversation has ended. Your summary is at the end of it.") : !sess.t0 ? L("محادثة قصيرة، " + span + "، وفي آخرها خلاصة تأخذها معك.", "A short conversation, " + span + ", with a summary to take with you at the end.") : left <= 1 ? L("بقيت دقيقة تقريباً.", "About a minute left.") : L("بقي نحو " + left + " دقائق.", "About " + left + " minutes left.")) +
      '</span><i aria-hidden="true"><b style="width:' + (sess.ended ? 100 : Math.min(100, Math.round(t / lim.end * 100))) + '%"></b></i>';
  }
  function tick() {
    var lim = limit(), t = elapsed();
    sessLine();
    if (!lim.end || sess.ended || !sess.t0 || busy() || A.route() !== "omar") return;
    if (t >= lim.end) closeTalk("time");
    else if (lim.nudge && t >= lim.nudge && !sess.nudged) { sess.nudged = true; var a = ans({ id: "nudge", intent: "nudge", ok: true, parts: [sp("nudge")], chips: [{ t: T(O.label.end), end: 1 }] }); talk.push({ a: a }); paint(true); speak(a); }
  }
  function closeTalk(why) {
    if (sess.ended) return;
    sess.ended = true; if (rec && listening) { try { rec.abort(); } catch (e) {} } stopSpeak();
    var d = sess.ids.length ? recData(sess.ids, A.clock()) : null, code = d && d.n ? pack(sess.ids, A.clock()) : "";
    sess.rec = code ? { d: d, code: code } : null; keep(code);
    var a = ans({ id: code ? "close" : "close.empty", intent: "close", ok: true, parts: [sp(code ? "close" : "closeEmpty")], rec: sess.rec });
    talk.push({ a: a }); paint(true); speak(a); drawQR(code);
    A.send("omar-session", { n: asked, m: Math.round(elapsed() / 60000), k: why, r: d ? d.n : 0 });
  }
  function newTalk() {
    stopSpeak(); fresh(); onStage = "omar"; keep(""); store.set("dw-omar-log", []);
    talk.push({ a: DW.omarHello(false) }); talkLang = A.lang();
    if (A.route() === "omar") A.render(true);
  }
  /* For reviewers and tests: move the conversation clock forward. */
  DW.omarSkip = function (ms) { if (!sess.t0) sess.t0 = Date.now(); sess.skew += ms; tick(); };

  /* =============================== THE PAGE =============================== */
  function chipsHTML(list) { return (list || []).map(function (c) { return '<button class="chip' + (c.end ? " end" : "") + '" data-act="' + (c.end ? "o-end" : "o-chip") + '" data-v="' + esc(c.v || "") + '" data-i="' + esc(c.more ? "more" : c.i || "") + '">' + esc(c.t) + "</button>"; }).join(""); }
  function logHTML() { return talk.map(function (m, i) { return m.q ? '<div class="obub me">' + esc(m.q) + "</div>" : answerHTML(m.a, i); }).join(""); }
  function paint(scroll) {
    var log = qs("#o-log"), ch = qs("#o-chips"), form = qs("#o-form"), over = qs("#o-over"), endb = qs("#o-end"); if (!log) return;
    log.innerHTML = logHTML();
    var last = talk.length ? talk[talk.length - 1].a : null;
    if (ch) ch.innerHTML = sess.ended ? "" : chipsHTML(last && last.chips && last.chips.length ? last.chips : startChips());
    if (form) form.hidden = sess.ended; if (over) over.hidden = !sess.ended; if (endb) endb.hidden = sess.ended || asked < 1;
    qsa("#o-log img[data-opt]").forEach(function (im) { im.addEventListener("error", function () { im.remove(); }); });
    if (sess.rec) drawQR(sess.rec.code);
    A.wmFix();
    sessLine();
    if (scroll && log.lastElementChild) { try { (qs("#o-log .obub:last-of-type") || log.lastElementChild).scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {} }
  }
  function remember(q, a) {
    if (!a || !a.ok || a.intent === "greet" || a.intent === "thanks" || a.intent === "bye" || a.intent === "identity" || a.intent === "close") return;
    var log = store.get("dw-omar-log", []); log.push({ t: Date.now(), q: String(q).slice(0, 140), v: a.v || "", i: a.intent, a: DW.omarText(a).slice(0, 420) }); store.set("dw-omar-log", log.slice(-8));
  }
  function respond(q, a) {
    if (sess.ended) return;
    if (a.intent === "end") { talk.push({ q: q }); closeTalk("asked"); return; }
    if (!sess.t0) sess.t0 = Date.now();
    talk.push({ q: q }); talk.push({ a: a }); asked++; if (talk.length > 30) talk = talk.slice(-30);
    note(a); remember(q, a); paint(true); speak(a);
    A.send("omar", { v: a.v || "", k: a.intent || "", ok: a.ok ? 1 : 0 });
    if (asked >= 3 && DW.kit) DW.kit.award("omar");
  }
  function unknown() { return present(ans({ id: "unknown", intent: "unknown", parts: [sp("unknown")], chips: startChips() }), ctx); }
  function submit(q) {
    q = String(q || "").trim(); if (!q || sess.ended) return;
    var inp = qs("#o-q"); if (inp) inp.value = "";
    status(""); stopSpeak(); setState("thinking");
    setTimeout(function () { respond(q, DW.omarAsk(q, ctx) || unknown()); }, 320);
  }
  // Live conversation: two voice agents that answer in their own words from the reviewed knowledge files (kb/).
  // It opens on the service's own page, so this site sends nothing and loads nothing from outside.
  function liveOn() { var v = C.live || {}; if (!v.omar && !v.sarah) return false; return v.on === true || (v.on === "review" && (A.previewOn || A.review)); }
  function liveLink(who) { var v = C.live || {}; return v[who] ? (v.talk || "") + encodeURIComponent(v[who]) : ""; }
  function liveHTML() {
    if (!liveOn()) return "";
    var v = C.live, one = function (who) { var u = liveLink(who), P = persona(who); return u ? '<a class="btn ' + (who === "sarah" ? "olive-s" : "") + '" href="' + esc(u) + '" target="_blank" rel="noopener" data-live="' + who + '">' + icon("omar") + L("تحدّث مباشرة مع ", "Talk live with ") + T(P.name).replace(/,.*$/, "") + "</a>" : ""; };
    return '<section class="olive" id="o-live" aria-labelledby="o-live-h"><h2 id="o-live-h">' + L("المحادثة الحيّة", "Live conversation") + (v.on === true ? "" : ' <span class="otag">' + L("للمراجعين", "For reviewers") + "</span>") + "</h2><p class=\"small\">" +
      L("تحدّث بصوتك مع د. عمر أو د. سارة، وهما يجيبان بكلامهما من ملف المعلومات الذي راجعه أعضاء هيئة التدريس، بالعربية أو بالإنجليزية. تُفتح المحادثة في صفحة خارج هذا الموقع تديرها منصة ElevenLabs.", "Speak with Dr Omar or Dr Sarah. They answer in their own words from the knowledge file that faculty reviewed, in Arabic or in English. The conversation opens on a page outside this site, run by the ElevenLabs platform.") + "</p><p class=\"small\">" +
      L("لا تذكر اسمك ولا رقم هاتفك. الصوت لا يُسجَّل، ونص المحادثة يُحفظ 30 يوماً لمراجعة جودة الإجابات ثم يُحذف. للتوعية فقط، وفي الطوارئ اتصل على 911.", "Do not give your name or phone number. The voice is not recorded, and the text of the conversation is kept for 30 days to check the quality of answers, then deleted. For awareness only. In an emergency call 911.") + '</p><div class="row">' + one("omar") + one("sarah") + "</div>" +
      (v.on === true ? "" : '<p class="small olive-n">' + L("يرى هذه الخانة المراجعون فقط. تُفتح للجميع من ملف الإعدادات (live.on) بعد أن تختبرها الكلية.", "Only reviewers see this box. It is opened to everyone in the settings file (live.on) once faculty have tested it.") + "</p>") + "</section>";
  }
  DW.omarLive = { on: liveOn, link: liveLink };
  DW.pages.omar = function () {
    var two = season2(), cs = A.currentSeason(), me = ctx.me || {};
    if (talkLang !== A.lang()) { fresh(); onStage = "omar"; keep(""); talkLang = A.lang(); }
    if (!talk.length) talk.push({ a: DW.omarHello(false) });
    var P = persona(onStage), fig = function (uid, who) { return '<button class="ofbtn" type="button" data-act="o-who" data-who="' + who + '" aria-label="' + esc(T(persona(who).name) + L("، ", ", ") + T(persona(who).role)) + '">' + DW.omarFigure(uid, who) + "</button>"; };
    return '<section class="opage"><div class="wrap"><div class="ostage" id="o-stage" data-state="idle"><div class="oduo" id="o-duo" data-by="' + onStage + '">' + fig("p", "omar") + fig("q", "sarah") + "</div>" +
      '<div class="stack ometa"><div><h1 id="o-name">' + T(P.name) + '</h1><span class="orole" id="o-role">' + T(P.role) + "</span></div><p class=\"small\">" +
      L("شخصيتان افتراضيتان: د. عمر للمرض ومن يحتاج المطعوم، ود. سارة للدواء نفسه. تجيبان من نشرات الحملة التي يراجعها أعضاء هيئة التدريس، ومصدر كل معلومة مكتوب تحتها. الإجابات للتوعية ولا تغني عن استشارة الطبيب أو الصيدلاني.", "Two virtual characters: Dr Omar for the disease and who needs the vaccine, Dr Sarah for the medicine itself. They answer from the campaign leaflets, which faculty review, and the source of every fact is written beneath it. The answers are for awareness and do not replace advice from your doctor or pharmacist.") + "</p>" +
      (cs ? '<div class="row oseason"><span class="small">' + L("موسم ", "Season: ") + "<b>" + T(cs.s.name) + "</b></span>" + two.map(function (v) { return '<a class="sticker" style="--bg:' + v.bg + '" href="' + link(v.id) + '">' + A.nameHTML(T(v.name)) + "</a>"; }).join("") + "</div>" : "") +
      '<div class="osess" id="o-sess"></div>' +
      '<div class="row"><button class="chip" data-act="o-mute" id="o-mute" aria-pressed="' + (!muted) + '">' + (muted ? L("الصوت مغلق", "Sound off") : L("الصوت يعمل", "Sound on")) + '</button><button class="chip end" data-act="o-end" id="o-end"' + (sess.ended || asked < 1 ? " hidden" : "") + ">" + L("أنهِ المحادثة وخذ خلاصتك", "End and take your summary") + "</button></div></div></div>" +
      '<div class="ome" role="group" aria-label="' + L("من يسأل؟", "Who is asking?") + '"><span class="small">' + L("ليجيبك بما يخصّك (اختياري، ويُنسى عند انتهاء المحادثة):", "So that he answers for you (optional, and forgotten when the conversation ends):") + "</span>" + (O.me || []).map(function (m) { return '<button class="chip" data-act="o-me" data-id="' + m.id + '" aria-pressed="' + (!!me[m.id]) + '">' + T(m.label) + "</button>"; }).join("") + "</div>" +
      '<div class="olog" id="o-log" aria-live="polite">' + logHTML() + '</div><div class="ochips" id="o-chips"></div>' +
      '<form class="oask" id="o-form" novalidate' + (sess.ended ? " hidden" : "") + '><button type="button" class="omic" data-act="o-mic" id="o-mic" aria-label="' + L("تكلّم", "Speak") + '">' + icon("omar") + '</button><label class="sr" for="o-q">' + L("سؤالك", "Your question") + '</label><input id="o-q" autocomplete="off" enterkeyhint="send" maxlength="240" placeholder="' + L("اضغط الميكروفون وتكلّم، أو اكتب سؤالك", "Tap the microphone and speak, or type your question") + '"><button type="submit" class="btn">' + L("اسأل", "Ask") + "</button></form>" +
      '<div class="oover" id="o-over"' + (sess.ended ? "" : " hidden") + '><button class="btn big" type="button" data-act="o-new">' + icon("omar") + T(O.label.fresh) + '</button><a class="btn line" href="' + link("feedback") + '">' + L("قل لنا رأيك", "Tell us what you think") + '</a><span class="small">' + L("المحادثة الجديدة تبدأ من أول، ويُمسح ما قيل في هذه من هذا الجهاز.", "A new conversation starts afresh, and what was said in this one is cleared from this device.") + '</span></div><p class="small" id="o-status" role="status"></p>' +
      liveHTML() +
      '<details class="ohow"><summary>' + L("كيف يعمل د. عمر ود. سارة؟", "How Dr Omar and Dr Sarah work") + '</summary><ul class="clean"><li>' + L("د. عمر يجيب عن المرض، ومن يحتاج المطعوم، والإشاعات. د. سارة تجيب عن الدواء نفسه: الجرعات والمواعيد، أين تجده وبكم، وما بعد الجرعة. السؤال يذهب إلى صاحبه تلقائياً، ويمكنك الضغط على وجه أحدهما لتخاطبه.", "Dr Omar answers on the disease, who needs the vaccine and rumours. Dr Sarah answers on the medicine itself: doses and timing, where to find it and the price, and what follows a dose. A question goes to the right one by itself, and you can tap either face to address them.") + "</li><li>" + L("يجيب عن مطعومَي الموسم المفتوح وعن مطاعيم المواسم التي سبقته. مطاعيم المواسم القادمة تُفتح في موعدها.", "He answers on the two vaccines of the open season and on those of earlier seasons. Vaccines of coming seasons open on their dates.") + "</li><li>" +
      L("كل إجابة سطور منقولة من نشرات الحملة كما هي، واسم مصدرها مكتوب تحتها ولا يُقرأ بصوت. اسأل «شو مصدرك؟» لتظهر المراجع كاملة. ما لا يجد له جواباً موثّقاً يقول فيه: لا أعرف.", "Every answer is made of lines taken from the campaign leaflets as they stand, with the source written beneath it and not read aloud. Ask 'what is your source?' to see the full references. Where he has no sourced answer, he says so.") + "</li><li>" +
      L("يجيب بسطور قصيرة ويشرح الكلمات الصعبة. قل «كمّل» ليزيدك، أو اسأله «شو يعني...؟».", "He answers in short lines and explains difficult words. Say 'tell me more' for the rest, or ask him 'what does ... mean?'.") + "</li><li>" +
      L("المحادثة قصيرة، وفي آخرها خلاصة بما سألت عنه. ترسلها أنت إلى واتساب أو تفتحها على هاتفك برمز. الموقع لا يطلب رقم هاتفك ولا يحفظ الخلاصة.", "The conversation is short, and it ends with a summary of what you asked about. You send it to WhatsApp yourself, or open it on your phone with a code. The site does not ask for your phone number and does not keep the summary.") + "</li><li>" +
      L("عند الضغط على الميكروفون يحوّل متصفحك صوتك إلى نص عبر خدمة التعرّف على الكلام التابعة له. الموقع لا يسجّل صوتك ولا يرسل سؤالك إلى أي جهة.", "When you tap the microphone, your browser turns your voice into text through its own speech service. The site does not record your voice or send your question anywhere.") + "</li><li>" +
      L("لا يعطي نصيحة لحالة بعينها. في الطوارئ اتصل على 911.", "He gives no advice on individual cases. In an emergency call 911.") + "</li></ul></details>" +
      (A.previewOn || A.review ? '<details class="ohow orev"><summary>' + L("للمراجعين: كل ما يقوله د. عمر", "For reviewers: everything Dr Omar says") + "</summary><p class=\"small\">" + L("هذه كل السطور التي يقولها بهذه اللغة، كل سطر باسمه. سطور النشرات منقولة كما هي. راجعها علمياً ولغوياً، ثم نزّل الملف لتسجيلها بصوت بشري أو بخدمة صوت (انظر tools/omar-voice.mjs).", "These are all the lines he says in this language, each with its name. Leaflet lines are taken as they stand. Review them for content and language, then download the file to record them with a human voice or a voice service (see tools/omar-voice.mjs).") + '</p><div class="row"><button class="btn line" type="button" data-act="o-lines">' + L("اعرض السطور", "Show the lines") + '</button>' + (A.framed ? "" : '<button class="btn line" type="button" data-act="o-dl">' + L("نزّل ملف السطور", "Download the lines file") + "</button>") + '<button class="btn line" type="button" data-act="o-skip">' + L("قدّم الوقت دقيقتين", "Move the clock two minutes on") + '</button></div><div id="o-lines"></div></details>' : "") + "</div></section>";
  };
  DW.after.omar = function () {
    loadClips(); paint(false);
    var f = qs("#o-form"); if (f) f.addEventListener("submit", function (e) { e.preventDefault(); unlock(); submit(qs("#o-q").value); });
    qsa(".ofig img[data-opt]").forEach(function (im) { im.addEventListener("error", function () { im.remove(); }); });
    if (synth && synth.onvoiceschanged !== undefined) synth.onvoiceschanged = function () {};
    if (!SR) status(L("متصفحك لا يدعم التعرّف على الصوت. اكتب سؤالك، أو افتح الموقع في كروم أو سفاري.", "Your browser has no speech recognition. Type your question, or open the site in Chrome or Safari."));
    clearInterval(ticker); ticker = setInterval(tick, 1000);
    if (asked < 1 && !sess.ended) setTimeout(function () { if (A.route() === "omar" && state === "idle") gesture("wave", 2300); }, 500);
    /* arriving from a leaflet: #omar?v=flu opens the conversation on that vaccine */
    var hv = /[?&]v=([a-z]+)/.exec(location.hash || ""), v0 = A.vac(DW.omarAbout || (hv && hv[1]) || "");
    DW.omarAbout = "";
    if (v0 && !sess.ended) {
      try { window.history.replaceState(null, "", location.pathname + location.search + "#omar"); } catch (e) {}
      var q0 = A.lang() === "ar" ? "احكيلي عن " + nm(v0) : "Tell me about the " + nm(v0);
      if (A.isOpen(v0.id)) { status(""); setState("thinking"); setTimeout(function () { respond(q0, DW.omarBuild(v0.id, "what", ctx)); }, 260); }
      else submit(q0);
    }
  };
  DW.acts["o-chip"] = function (el) {
    unlock(); if (sess.ended) return;
    var v = el.getAttribute("data-v"), i = el.getAttribute("data-i"), t = el.textContent;
    if (i === "more" || (v && A.isOpen(v))) { status(""); stopSpeak(); setState("thinking"); var a = DW.omarBuild(v, i || "what", ctx); setTimeout(function () { respond(t, a); }, 260); }
    else submit(t);
  };
  DW.acts["o-end"] = function () { unlock(); if (asked >= 1) closeTalk("asked"); };
  /* A tap on the other face: that character takes the conversation. */
  function sarahChips() { var two = season2(), out = []; two.forEach(function (v) { out.push({ t: T(O.starters[1]) + " (" + dn(v) + ")", v: v.id, i: "dose" }); }); if (two[0]) { out.push({ t: T(O.starters[2]), v: two[0].id, i: "where" }); out.push({ t: T(O.starters[4]), v: two[0].id, i: "after" }); } return out; }
  DW.acts["o-who"] = function (el) {
    unlock(); var who = el.getAttribute("data-who") === "sarah" ? "sarah" : "omar", first, a;
    if (sess.ended || who === onStage || busy()) return;
    ctx.met = ctx.met || {}; first = !ctx.met[who]; ctx.met[who] = 1;
    a = who === "sarah" ? ans({ id: "sarah.tap", intent: "greet", ok: true, by: "sarah", parts: (first ? [sp("sarahHello")] : []).concat([sp("sarahTap")]), chips: sarahChips() }) : DW.omarHello(true);
    a = present(a, ctx); talk.push({ a: a }); stageBy(who); paint(true); speak(a);
  };
  DW.acts["o-new"] = function () { unlock(); newTalk(); };
  DW.acts["o-skip"] = function () { DW.omarSkip(120000); };
  DW.acts["o-about"] = function (el) { DW.omarAbout = el.getAttribute("data-v") || ""; };
  DW.acts["o-lines"] = function () {
    var el = qs("#o-lines"), all = DW.omarLines(), n = 0, bad = DW.omarUnsourced(); if (!el) return;
    all.forEach(function (x) { n += x.text.length; });
    el.innerHTML = '<p class="small"><b>' + L(all.length + " سطراً، " + n.toLocaleString("en-GB") + " حرفاً", all.length + " lines, " + n.toLocaleString("en-GB") + " characters") + "</b> " + (bad.length ? L("إجابات بلا مصدر: ", "Answers with no source: ") + esc(bad.join(", ")) : L("كل إجابة فيها معلومة تذكر مصدرها.", "Every answer that states a fact names its source.")) + "</p>" + all.map(function (x) { return '<div class="oline"><code dir="ltr">' + esc(x.id) + "</code><p>" + esc(x.text) + "</p></div>"; }).join("");
  };
  DW.acts["o-dl"] = function () {
    try { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ lang: A.lang(), lines: DW.omarLines() }, null, 1)], { type: "application/json" })); a.download = "lines-" + A.lang() + ".json"; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
  };
  DW.acts["o-replay"] = function (el) { unlock(); var m = talk[+el.getAttribute("data-i")]; if (m && m.a) { var was = muted; muted = false; speak(m.a); muted = was; } };
  DW.acts["o-mute"] = function (el) { muted = !muted; store.set("dw-omar-mute", muted); if (muted) stopSpeak(); el.setAttribute("aria-pressed", !muted); el.textContent = muted ? L("الصوت مغلق", "Sound off") : L("الصوت يعمل", "Sound on"); };
  DW.acts["o-me"] = function (el) { var id = el.getAttribute("data-id"); ctx.me = ctx.me || {}; ctx.me[id] = !ctx.me[id]; el.setAttribute("aria-pressed", !!ctx.me[id]); };

  /* Listening. The browser may offer several readings of what was said: he takes the one he can answer best.
     Jordanian Arabic first, then the Arabic the device does have. */
  function tongues() { var lang = A.lang(), first = (CO.listen || {})[lang], list = lang === "ar" ? ["ar-JO", "ar-SA", "ar-EG", "ar"] : ["en-GB", "en-US", "en"]; if (first) { list = list.filter(function (x) { return x !== first; }); list.unshift(first); } return list; }
  function bestOf(alts) {
    var top = alts[0] || "", score = -1;
    alts.forEach(function (t) {
      var a = null, s; try { a = DW.omarAsk(t, JSON.parse(JSON.stringify(ctx))); } catch (e) {}
      s = !a ? 0 : a.ok && a.intent !== "greet" ? 3 : a.intent === "which" || a.intent === "need" || a.intent === "rumours" ? 2 : a.intent === "clarify" ? 1 : a.ok ? 2 : 0;
      if (s > score) { score = s; top = t; }
    });
    return top;
  }
  DW.omarBest = bestOf;
  function listen(retry) {
    var lang = A.lang(), heard = "", alts = [], err = "", list = tongues(), fail = L("تعذّر تشغيل الميكروفون. اكتب سؤالك.", "The microphone could not start. Type your question.");
    try { rec = new SR(); } catch (e) { status(fail); return; }
    rec.lang = list[Math.min(langAt, list.length - 1)]; rec.interimResults = true; rec.maxAlternatives = 5; rec.continuous = false;
    rec.onstart = function () { listening = true; setState("listening"); var b = qs("#o-mic"); if (b) b.classList.add("on"); status(L("أسمعك. تكلّم الآن.", "Listening. Speak now.")); };
    rec.onresult = function (e) {
      var t = "", i, j, r;
      for (i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      heard = t; var inp = qs("#o-q"); if (inp) inp.value = t;
      if (e.results.length === 1 && e.results[0].isFinal) { r = e.results[0]; alts = []; for (j = 0; j < r.length; j++) if (r[j].transcript && alts.indexOf(r[j].transcript) < 0) alts.push(r[j].transcript); }
    };
    rec.onerror = function (e) { err = e.error || "error"; };
    rec.onend = function () {
      listening = false; setState("idle"); var b = qs("#o-mic"); if (b) b.classList.remove("on");
      if (err === "language-not-supported" && langAt < list.length - 1 && !retry) { langAt++; listen(true); return; }
      if (err === "not-allowed" || err === "service-not-allowed") status(L("لم يُسمح باستخدام الميكروفون. اسمح به من إعدادات المتصفح، أو اكتب سؤالك.", "The microphone was not allowed. Allow it in the browser settings, or type your question."));
      else if (err === "network") status(L("خدمة التعرّف على الصوت غير متاحة الآن. اكتب سؤالك.", "The speech service is not available now. Type your question."));
      else if (!heard.trim()) status(L("لم أسمع شيئاً. اضغط الميكروفون وجرّب مرة ثانية، أو اكتب سؤالك.", "I did not hear anything. Tap the microphone and try again, or type your question."));
      else submit(alts.length > 1 ? bestOf(alts) : heard);
    };
    try { rec.start(); } catch (e) { status(fail); }
  }
  DW.acts["o-mic"] = function () {
    unlock(); if (sess.ended) return;
    if (listening) { try { rec.stop(); } catch (e) {} return; }
    if (!SR) { status(L("متصفحك لا يدعم التعرّف على الصوت. اكتب سؤالك، أو افتح الموقع في كروم أو سفاري.", "Your browser has no speech recognition. Type your question, or open the site in Chrome or Safari.")); var i = qs("#o-q"); if (i) i.focus(); return; }
    if (A.framed) { status(L("الميكروفون لا يعمل داخل صفحة معاينة مضمّنة. افتح الموقع على عنوانه المباشر لتسأل بصوتك، أو اكتب سؤالك هنا.", "The microphone does not work inside an embedded preview. Open the site at its own address to ask by voice, or type your question here.")); var fi = qs("#o-q"); if (fi) fi.focus(); return; }
    stopSpeak(); listen(false);
  };
  DW.omarState = function () { return { talk: talk, ctx: ctx, asked: asked, sess: sess, state: state }; };
})();
