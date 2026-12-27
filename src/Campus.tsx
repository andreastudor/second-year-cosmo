// Two original campus landscapes, drawn in a shared 480 by 200 view.
export function Campus({ side }: { side: number }) {
  const west = side === 0;
  const [sky, haze, far, mid, leaf, shade, dark, wall, trim] = west
    ? [
        "#bcb3fa",
        "#fce5ee",
        "#b0a1e2",
        "#9281d3",
        "#7461bc",
        "#56449a",
        "#382c73",
        "#c9b8eb",
        "#fff1e0",
      ]
    : [
        "#9fdedb",
        "#fff5d5",
        "#98cebd",
        "#68b6a7",
        "#35978b",
        "#18736d",
        "#124f53",
        "#ffd6a8",
        "#fff3cf",
      ];
  const run = (n: number) => Array.from({ length: n }, (_, i) => i);
  function block(x: number, y: number, n: number, rows: number) {
    const w = n * 17 + 10;
    return (
      <g transform={`translate(${x} ${y})`}>
        <rect width={w} height={rows * 24 + 9} fill={wall} />
        <path d={`M-5 0L6 -16H${w - 6}L${w + 5} 0Z`} fill={shade} />
        <rect width={w} height="4" fill={trim} />
        {run(rows).map((j) => (
          <g key={j} transform={"translate(0 " + (j * 24 + 9) + ")"}>
            {run(n).map((i) => (
              <g key={i} transform={"translate(" + (i * 17 + 9) + " 0)"}>
                <path d="M0 13V3Q4 -2 8 3V13" fill={dark} />
                <path d="M4 1V13M0 6H8" stroke={wall} strokeWidth="1.1" />
                <rect x="-1" y="13" width="10" height="2" fill={trim} />
              </g>
            ))}
          </g>
        ))}
      </g>
    );
  }
  function pine(x: number, y: number, h: number, c: string) {
    return (
      <path
        transform={`translate(${x} ${y}) scale(${h / 100})`}
        d="M0 -100L-12 -65L-7 -67L-19 -41L-12 -45L-26 -13L-4 -16V0H4V-16L26 -13L12 -45L19 -41L7 -67L12 -65Z"
        fill={c}
      />
    );
  }
  function tree(x: number, y: number, s: number, c: string, d: string) {
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path
          d="M-2 -27C-20 -17 -41 -35 -33 -52Q-42 -69 -23 -78C-24 -104 13 -113 20 -85Q40 -81 33 -61C50 -36 21 -18 -2 -27"
          fill={c}
        />
        <path
          d="M-33 -52Q-40 -69 -23 -78Q-24 -93 -9 -99Q-22 -76 -11 -65Q-23 -38 3 -27Q-36 -14 -33 -52"
          fill={d}
        />
        <path
          d="M-3 0L-1 -48L-17 -68L0 -53L2 -82L3 -45L20 -61L3 -40L4 0"
          fill={dark}
        />
      </g>
    );
  }
  return (
    <svg
      className="campus"
      viewBox="0 0 480 200"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={"sky" + side} x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset="1" stopColor={haze} />
        </linearGradient>
      </defs>
      <rect width="480" height="200" fill={"url(#sky" + side + ")"} />
      <circle
        cx={west ? 365 : 342}
        cy={west ? 65 : 59}
        r={west ? 28 : 31}
        fill="#fff3cd"
      />
      {[
        [88, 78, 0.75],
        [407, 84, 1],
        [285, 43, 0.48],
        [455, 26, 0.42],
      ].map(([x, y, s]) => (
        <path
          key={x}
          transform={`translate(${x} ${y}) scale(${s})`}
          fill="white"
          opacity=".72"
          d="M-72 0Q-68 -6 -49 -6Q-47 -14 -35 -13C-21 -42 4 -29 8 -18Q24 -22 31 -8Q59 -9 64 0Z"
        />
      ))}
      <path
        d={
          west
            ? "M0 99Q72 81 140 128T320 120Q389 76 480 104V200H0"
            : "M0 112L76 85L118 100L173 63L243 115L328 94L381 56L420 87L457 65L480 84V200H0"
        }
        fill={far}
      />
      {!west && (
        <path
          d="M135 90L173 63L205 86L175 76L166 80L164 74ZM353 76L381 56L405 75L384 68L380 72L375 68Z"
          fill={trim}
          opacity=".7"
        />
      )}
      <path d="M0 124Q85 104 167 133T357 119Q414 96 480 110V200H0" fill={mid} />
      {run(36).map((i) => (
        <circle
          key={i}
          cx={14 * i}
          cy={138 + Math.sin(i) * 6}
          r={11 + (i % 6)}
          fill={mid}
        />
      ))}
      {[
        [150, 49],
        [165, 39],
        [315, 67],
      ].map(([x, y]) => (
        <path
          key={x}
          transform={`translate(${x} ${y})`}
          d="M-6 0Q-2 0 0 4Q2 0 6 0"
          fill="none"
          stroke={shade}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      ))}
      {west ? (
        <g>
          {block(81, 123, 18, 2)}
          {block(139, 103, 11, 3)}
          <path d="M215 110V59H265V110" fill={trim} />
          <path d="M218 61H262V99H218Z" fill={wall} />
          <path d="M210 59H270L257 46L253 37H227L223 46Z" fill={dark} />
          <path d="M229 37V27Q240 6 251 27V37Z" fill={shade} />
          <path d="M240 22V7" stroke={dark} strokeWidth="2" />
          <circle
            cx="240"
            cy="79"
            r="13"
            fill={trim}
            stroke={shade}
            strokeWidth="3"
          />
          <path
            d="M240 71V79L247 82"
            stroke={dark}
            fill="none"
            strokeWidth="2"
          />
          <rect x="181" y="121" width="118" height="54" fill={shade} />
          <path
            d="M171 122L240 91L309 122Z"
            fill={trim}
            stroke={dark}
            strokeWidth="4"
          />
          <path d="M193 117L240 97L287 117Z" fill={wall} />
          <circle cx="240" cy="109" r="6" fill={shade} />
          {run(6).map((i) => (
            <g key={i} fill={trim} transform={`translate(${183 + 21 * i} 125)`}>
              <path d="M-2 0H13V5H10V42H13V47H-2V42H1V5H-2Z" />
              <rect x="7" y="5" width="3" height="37" fill={wall} />
            </g>
          ))}
          <path d="M232 172V151Q240 139 248 151V172" fill={dark} />
        </g>
      ) : (
        <g>
          {block(84, 122, 16, 2)}
          {block(232, 100, 8, 3)}
          <rect x="165" y="66" width="56" height="105" fill={wall} />
          <path d="M165 69H221V83H165" fill={trim} />
          <path d="M159 68L193 25L227 68Z" fill={dark} />
          <path d="M193 25V9L214 15L193 21" fill={leaf} stroke={dark} />
          <path d="M165 79H221M165 119H221" stroke={shade} strokeWidth="3" />
          {run(3).map((i) => (
            <path
              key={i}
              transform={`translate(${172 + i * 15} 0)`}
              d="M0 112V92Q6 77 12 92V112Z"
              fill={dark}
            />
          ))}
          <path d="M206 173V122L267 72L327 122V173" fill={trim} />
          <path
            d="M196 128L267 69L334 124"
            stroke={dark}
            strokeWidth="8"
            fill="none"
          />
          <path d="M219 170V127L267 87L314 127V170" fill={wall} />
          <path d="M241 172V137Q267 95 293 137V172" fill={dark} />
          {run(5).map((i) => (
            <path
              key={i}
              d={`M${247 + 10 * i} 117v55`}
              stroke={wall}
              strokeWidth="3"
            />
          ))}
          <path d="M241 141H293M241 149H293" stroke={wall} strokeWidth="3" />
        </g>
      )}
      <path d="M0 160Q215 180 480 159V200H0" fill={leaf} />
      <path
        d={west ? "M221 171H259L313 201H157Z" : "M251 171H283L334 201H180Z"}
        fill={trim}
      />
      {run(3).map((i) => (
        <rect
          key={i}
          x={(west ? 175 : 205) - i * 4}
          y={169 + i * 4}
          width={130 + i * 8}
          height="4"
          fill={i % 2 ? mid : wall}
        />
      ))}
      {west ? (
        <>
          {tree(107, 177, 0.79, leaf, shade)}
          {tree(39, 180, 1.08, shade, dark)}
          {tree(388, 174, 0.85, leaf, shade)}
          {tree(458, 172, 1.23, shade, dark)}
        </>
      ) : (
        run(12).map((i) => (
          <g key={i}>
            {pine(
              i < 6 ? i * 22 : 480 - (i - 6) * 20,
              183,
              70 + ((i * 37) % 77),
              i % 2 ? shade : leaf,
            )}
          </g>
        ))
      )}
      {run(2).map((i) => (
        <g key={i} transform={i ? "translate(480 0) scale(-1 1)" : ""}>
          <path
            d="M0 159Q38 146 66 169Q82 157 110 175Q142 169 187 200H0"
            fill={shade}
          />
          <path
            d="M0 169Q22 157 39 176Q50 167 62 183Q79 175 89 188Q114 177 140 200H0"
            fill={dark}
          />
          {run(8).map((j) => (
            <circle
              key={j}
              cx={27 + j * 15}
              cy={181 + (j % 3) * 5 + j}
              r="2"
              fill="#ffdb9a"
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
