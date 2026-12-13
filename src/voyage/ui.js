export const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m],
  )
export function cat() {
  return `<svg class="cat" viewBox="0 0 180 164" aria-hidden="true">
 <g stroke="#142746" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
 <rect x="10" y="65" width="160" height="49" rx="12" fill="#e65731"/>
 <circle cx="90" cy="81" r="71" fill="#fff0cd"/>
 <circle cx="90" cy="81" r="61" fill="#233963"/>
 <path d="M38 86Q34 76 39 42Q41 35 68 56Q90 51 111 56Q136 34 140 43Q147 69 141 86C149 142 30 142 38 86Z" fill="#f5a44c"/>
 <path d="M45 64L46 52L56 60M125 60L134 52L136 67" stroke-width="2" fill="#fa7953"/>
 <path d="M46 104Q75 82 90 69Q104 82 133 101C119 134 54 134 46 104" fill="#fff5d6" stroke="none"/>
 <g class="blink" fill="#142746"><ellipse cx="66" cy="88" rx="3" ry="5"/><ellipse cx="114" cy="88" rx="3" ry="5"/></g>
 <path d="M85 97H95L90 101Z" fill="#142746"/><path d="M80 104Q86 111 90 102Q94 111 101 104M56 102L34 98M58 107L36 112M124 102L146 98M122 107L144 112" fill="none" stroke-width="3"/>
 <path d="M43 128Q90 148 137 128L146 147Q90 172 34 147Z" fill="#e3552b"/>
 <rect x="74" y="135" width="32" height="24" rx="6" fill="#fff2ce"/><path d="M85 147h10" stroke="#e3552b"/>
 <path d="M51 47Q69 22 104 28" fill="none" stroke="#fff" stroke-width="7" opacity=".85"/></g></svg>`
}
export function stamp(t) {
  return `<div class="entry-stamp"><small>★ ORBITAWAY ★</small>${t('准予出境', 'CLEARED')}<small>EARTH / 02</small></div>`
}
export const iconSettings =
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 7h5m5 0h8M3 17h10m5 0h3"/><circle cx="10" cy="7" r="2.8"/><circle cx="16" cy="17" r="2.8"/></svg>'
export function say(t, q) {
  return `<div class="officer">${cat()}<div><small>${t('宇航猫  /  地球出境处', 'CAPTAIN CAT  /  CUSTOMS')}</small><strong>${escape(q)}</strong></div></div>`
}
