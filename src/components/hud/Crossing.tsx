import { memo, useMemo } from 'react';
import { lights } from './lights';
import { hashString, SeededRNG } from '../../domain/prng';

export function SkyPicker({ value, choose }: { value: number; choose: (i: number) => void }) {
  return (
    <div className="gp-lights" role="group" aria-label="Arrival light">
      {lights.map(({ label, icon: Icon }, i) => (
        <button
          key={label}
          title={label}
          aria-label={label}
          aria-pressed={value === i}
          onClick={() => choose(i)}
        >
          <Icon aria-hidden size={17} />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

// One illustration shared between the harbor and the crossing. Local coordinates
// keep the propeller, gondola, rigging and envelope together at any scale.
export function Airship() {
  return (
    <svg className="gp-airship" viewBox="0 0 328 168" aria-hidden="true">
      <defs>
        <linearGradient id="gp-envelope" x2="0" y2="1">
          <stop stopColor="#fffddf" />
          <stop offset=".52" stopColor="#ffe8af" />
          <stop offset="1" stopColor="#f79b5f" />
        </linearGradient>
        <linearGradient id="gp-red" x2="0" y2="1">
          <stop stopColor="#ff9458" />
          <stop offset=".6" stopColor="#ec573e" />
          <stop offset="1" stopColor="#9a3751" />
        </linearGradient>
      </defs>
      <g stroke="#482e45" strokeWidth="2" strokeLinejoin="round">
        <path fill="#cf4a44" d="M90 60 59 11 31 9 40 64 32 121 60 118 91 80Z" />
        <path stroke="#ffe1a5" strokeWidth="5" d="M42 11 49 60 43 119" />
        <path d="M101 90 144 139M234 102 204 140M130 103 156 140M204 112 193 138" fill="none" />
        <path
          d="M29 64Q69 22 167 15C337 2 351 134 175 119Q81 112 29 64Z"
          fill="url(#gp-envelope)"
        />
        <path
          d="M29 64Q69 22 167 15Q91 48 167 118Q74 109 29 64ZM218 16Q290 59 228 118Q262 113 281 101Q305 61 273 34Q251 21 218 16Z"
          fill="url(#gp-red)"
          stroke="none"
        />
        <path d="M74 35Q51 60 79 97L99 105Q67 63 92 29Z" fill="#ffe6aa" stroke="none" />
        <path
          fill="#953947"
          opacity=".28"
          stroke="none"
          d="M29 64Q189 126 302 74C291 147 89 128 29 64Z"
        />
        <path
          fill="none"
          stroke="#69263a"
          opacity=".25"
          strokeWidth="1.4"
          d="M30 64Q175 0 297 52M30 64Q170 43 304 66M30 64Q153 102 299 79M30 64Q188 148 290 92"
        />
        <path
          fill="none"
          stroke="#fffadd"
          strokeWidth="4"
          strokeLinecap="round"
          d="M119 31Q181 13 227 27"
          opacity=".86"
        />
        <path fill="#ed6440" d="M23 59 85 64 60 75 18 72Z" />
        <path fill="#ffc269" d="M148 128H213L203 148H156Z" />
        <path fill="#173852" d="M133 137Q174 141 219 134L206 151Q179 159 146 150Z" />
        <path stroke="#85d7ce" strokeWidth="4" strokeDasharray="6 4" d="M157 134H205" />
        <rect x="122" y="137" width="18" height="7" fill="#ff9758" rx="3" />
        <g className="gp-prop">
          <path d="M121 140Q111 105 123 119L121 140Q132 173 119 159Z" fill="#f5e1a0" />
        </g>
        <circle cx="194" cy="65" r="29" fill="#173852" stroke="#fff2cb" strokeWidth="3" />
        <path
          fill="none"
          stroke="#ffd78b"
          strokeWidth="3"
          d="M179 71V61L186 57V72M191 71V51L198 47V71M203 71V62L209 59V71M178 77q4-4 8 0t8 0 8 0 8 0"
        />
        <path d="M302 61Q317 72 302 77Z" fill="#ff9c45" />
      </g>
    </svg>
  );
}

function createPort(username: string) {
  const rng = new SeededRNG(hashString(username.toLowerCase()));
  return Array.from({ length: 54 }, (_, i) => {
    const x = i * 29 - 18;
    const h = rng.int(22, 86) + Math.round(76 * Math.pow(Math.abs(Math.sin(x / 190 + 0.54)), 4));
    const w = rng.int(22, 44);
    const color = rng.pick(['#204765', '#345371', '#3c6078', '#27435c', '#825468', '#b66a58']);
    return (
      <g key={x} transform={`translate(${x},${420 - h})`}>
        <path fill={color} d={`M0 0h${w}v${h}H0z`} />
        <path fill="#102339" opacity=".48" d={`M${w * 0.65} 0H${w}v${h}H${w * 0.65}Z`} />
        {i % 3 === 1 ? (
          <path fill="#16314b" d={`M-2 1L${w / 2} -17L${w + 2} 1Z`} />
        ) : (
          <path fill={color} d={`M4 1V-8H${w - 5}V1Z`} />
        )}
        {h > 108 && (
          <>
            <path stroke="#243951" strokeWidth="2" d="M15 -8V-36" />
            <circle cx="15" cy="-36" r="2.7" fill="#fff1b1" />
          </>
        )}
        <rect
          x="4"
          y="6"
          width={w - 8}
          height={h - 8}
          fill="url(#gp-lit)"
          opacity={rng.range(0.4, 1)}
        />
      </g>
    );
  });
}

export const Crossing = memo(function Crossing({ username }: { username: string }) {
  const skyline = useMemo(() => createPort(username), [username]);
  return (
    <div className="gp-crossing" aria-hidden="true">
      <svg className="gp-scape" viewBox="-720 0 2880 560" preserveAspectRatio="xMidYMax slice">
        <defs>
          <clipPath id="gp-port-clip">
            <rect width="1440" height="560" />
          </clipPath>
          <pattern id="gp-lit" width="10" height="21" patternUnits="userSpaceOnUse">
            <path d="M1 1h4v6H1ZM1 12h3v5H1Z" fill="#ffd990" />
          </pattern>
          <g id="gp-cloud" fill="#ffefd6">
            <path d="M0 20Q4 9 22 10Q35 -9 49 0Q71 -30 93 5Q123 3 132 18H166V21Z" />
            <path d="M32 27H98V29H32Z" />
          </g>
          <g id="gp-gull" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <path d="M0 0q9 -4 16 5q4 -11 16 -11" />
          </g>
          <pattern id="gp-arches" width="106" height="86" patternUnits="userSpaceOnUse" y="395">
            <path d="M0 0H106V86H95V65A42 42 0 0 0 11 65V86H0Z" fill="#112c45" />
          </pattern>
        </defs>
        <circle className="gp-sun" cx="925" cy="217" r="100" />
        <g opacity=".55" className="gp-clouds">
          <use href="#gp-cloud" x="72" y="137" />
          <use href="#gp-cloud" x="422" y="186" />
          <use href="#gp-cloud" x="982" y="129" />
          <use href="#gp-cloud" x="1145" y="226" />
          <use href="#gp-cloud" x="816" y="263" />
        </g>
        <g fill="#ffefcb">
          {Array.from({ length: 62 }, (_, i) => (
            <circle
              key={i}
              cx={(i * 337) % 1440}
              cy={(i * 157) % 270}
              r={i % 5 === 0 ? 1.9 : 1}
              opacity=".7"
            />
          ))}
        </g>
        <g id="gp-harbor-range" clipPath="url(#gp-port-clip)">
          <path
            fill="#8d7995"
            opacity=".65"
            d="M0 155 92 230 185 194 311 282 412 224 521 284 560 262 701 326 917 294 1080 194 1172 241 1301 176 1440 205V427H0Z"
          />
          <path
            fill="#435776"
            opacity=".78"
            d="M0 251 122 191 320 345 472 274 686 357 778 306 921 335 1104 270 1185 307 1370 195 1440 201V425H0Z"
          />
          <g className="gp-blocks">{skyline}</g>
          <path fill="#346178" d="M0 416H1440V560H0Z" />
          <path
            d="M0 434H1440M0 451H1440M0 462H1440"
            stroke="#ffc483"
            strokeWidth="3"
            opacity=".54"
            strokeDasharray="4 12 26 16 42 18 8 55"
          />
          <path d="M0 395H1440V479H0Z" fill="url(#gp-arches)" />
          <g className="gp-train">
            <path d="M0 391Q10 371 35 371H210Q233 371 245 391Z" fill="#ffc774" />
            <path d="M20 380H226" strokeWidth="8" stroke="#214665" strokeDasharray="14 5" />
            <path d="M4 390H242" stroke="#fd8060" strokeWidth="4" />
          </g>
          <path d="M0 393H1440" stroke="#132e47" strokeWidth="9" />
          <g transform="translate(457 284)">
            <path fill="#ffe5b4" d="M-5 130 6 0H32L44 130Z" />
            <path fill="#df5e4c" d="M2 38 34 13 37 40 -1 70ZM-3 96 39 65 41 96 0 129Z" />
            <path fill="#1f3446" d="M-4 4V-4H1V-33L19 -50 37 -33V-4H43V4Z" />
            <path fill="#ffde79" d="M7 -28H31V-10H7Z" />
            <path fill="#fff1a4" opacity=".21" d="M29 -26 280 -75V0L29 -12Z" />
          </g>
          <path
            fill="#102b42"
            d="M0 319Q150 338 317 412L435 396 520 435 704 488 965 444 1174 369 1291 392 1440 298V560H0Z"
          />
        </g>
        <use href="#gp-harbor-range" transform="scale(-1 1)" />
        <use href="#gp-harbor-range" transform="translate(2880 0) scale(-1 1)" />
        <g color="#252f47">
          <use href="#gp-gull" x="513" y="123" />
          <use href="#gp-gull" x="480" y="144" />
          <use href="#gp-gull" x="883" y="172" />
        </g>
      </svg>
      <div className="gp-floating">
        <Airship />
      </div>
    </div>
  );
});
