// A cable station in the same ink and mint as the Open GM app mark.
export function Machine() {
  const tower = (side: 'left' | 'right') => <g transform={side === 'left' ? undefined : 'translate(520 0) scale(-1 1)'}>
    <path d="M121 39Q121 28 132 26L152 23Q163 23 165 36L165 269L121 282Z" fill="#102131" stroke="#6996ae" stroke-width="1.6"/>
    <path d="M130 29H147V265L130 274Z" fill="url(#rail)"/>
    <path d="M153 43v208" stroke="#77a4bd" stroke-width="2"/>
    <path d="M125 51v180" stroke="#43748c" stroke-width="1.5"/>
    {Array.from({ length: 19 }, (_, i) => <g key={i}>
      <circle cx="139" cy={50 + 11*i} r="2" fill="#0e1b29"/>
      {i % 3 === 0 && <path d={'M156 ' + (50 + 11*i) + 'h5'} stroke="#aac5d2"/>}
    </g>)}
    <path d="M115 75h48v32h-48q-6 0-6-6V81q0-6 6-6Z" fill="#304e62" stroke="#99b9c9" stroke-width="1.6"/>
    <path d="M117 79h41v24h-41z" rx="3" fill="#142a40"/>
    <rect x="132" y="82" width="16" height="18" rx="4" fill="#071823"/>
    <circle cx="140" cy="91" r="5" fill="#3ee09a"/>
    <path d="M111 82L87 91l1 17 25-9Z" fill="#4d788c" stroke="#91afbc"/>
    <circle cx="87" cy="100" r="12" fill="#0e1b29" stroke="#8eb0bf" stroke-width="2"/>
    <circle cx="87" cy="100" r="5" fill="#6099ac"/>
    <path d="M77 95L44 189" fill="none" stroke="#3ee09a" stroke-width="2.3"/>
    <g transform="translate(43 190) rotate(20)">
      <path d="M0 0v8M-14 31L-2 9h4l12 22" fill="none" stroke="#b0c9d7" stroke-width="2.5"/>
      <rect x="-19" y="28" width="38" height="8" rx="3" fill="#122b40" stroke="#90b6c9" stroke-width="2"/>
      <rect x="-13" y="28" width="26" height="8" rx="2" fill="#3ee09a"/>
    </g>
    <path d="M128 266h34l-8 24-66 14h-9v-17Z" fill="#29455b" stroke="#7eabbc" stroke-width="1.4"/>
    <path d="M80 289l70-16M91 296l57-13" stroke="#52768c" stroke-width="1.7"/>
    <path d="M103 263h-36m-4 0H27m41-5v10M98 45H65m4-4v8" stroke="#466780" stroke-width="1.4"/>
  </g>;

  return <svg class="machine" viewBox="0 0 520 344" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="rail"><stop stop-color="#9fb8c2"/><stop offset=".32" stop-color="#63859b"/><stop offset="1" stop-color="#405c70"/></linearGradient>
      <linearGradient id="track" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#284a5d"/><stop offset="1" stop-color="#192f40"/></linearGradient>
      <pattern id="ticks" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r=".85" fill="#335469"/></pattern>
    </defs>
    <rect x="13" y="11" width="494" height="288" fill="url(#ticks)"/>
    <path d="M150 27h220v250H150z" fill="#1c354a" stroke="#6f99ab" stroke-width="2"/>
    <path d="M167 42h186v224H167z" fill="#0a1824"/>
    <path d="M176 50h168v207H176z" fill="url(#track)" stroke="#334d64"/>
    <path d="M147 274h226l69 44H78z" fill="#162c3c" stroke="#85aabc" stroke-width="1.8"/>
    <path d="M78 318h364v7H78z" fill="#2d4a5e" stroke="#658daa"/>
    <path d="M235 279l-20 34m70-34 20 34m-185 0h280m-262-10h244m-223-13h202" stroke="#365a70" stroke-width="1.5"/>
    {tower('left')}{tower('right')}
    <rect x="198" y="64" width="124" height="136" rx="9" fill="#081726" stroke="#45657b" stroke-width="2.5"/>
    <circle cx="260" cy="71" r="1.8" fill="#688dab"/>
    <rect x="207" y="81" width="106" height="106" rx="3" fill="#142c40"/>
    <path d="M219 129h84m-84 18h84m-84 18h84" stroke="#35536a" stroke-width="1"/>
    {[25,36,21,44,35,41,53].map((h,i) => <rect key={i} x={220+12*i} y={165-h} width="7" height={h} rx="2" fill={i===6 ? '#3ee09a' : '#6ab6cb'}/>)}
    <path d="M219 94h42m-42 7h28" stroke="#a2c8d8" stroke-width="3" stroke-linecap="round"/>
    <circle cx="297" cy="98" r="6" stroke="#3ee09a" stroke-width="2"/>
    <path d="M253 210h14m-38 26h62m-62 7h62M198 269h124" stroke="#487388" stroke-width="2" stroke-linecap="round"/>
  </svg>;
}
