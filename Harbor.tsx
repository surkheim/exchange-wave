export default function Harbor() {
  return (
    <svg className="harbor" viewBox="0 0 620 245" aria-hidden>
      <circle cx="405" cy="117" r="89" fill="#ffdd83" />
      <path
        fill="#fff"
        d="M88 78q0-13 18-13a25 25 0 0 1 49 1q20-4 21 12M462 61q0-11 17-11a19 19 0 0 1 37 0q19-3 19 11"
      />
      <g fill="#85cbd0">
        {[34, 54, 78, 49, 95, 64, 42, 77, 61].map((h, i) => (
          <path key={i} d={`M${430 + i * 24} 180v-${h}h21v${h}`} />
        ))}
      </g>
      <path
        fill="#55a4b0"
        d="M496 178V75h5v103m-35-86 32-24 66 24zM577 180V105h5v75m-30-64 26-18 48 18z"
      />
      <path stroke="#55a4b0" strokeWidth="2" d="M540 90v38m-18-38v38" />
      <path fill="#ffc462" d="M515 122h32v15h-32z" />
      <path
        fill="none"
        stroke="#307c91"
        strokeWidth="2"
        strokeDasharray="5 6"
        d="M28 161Q49 78 188 97C286 107 245 40 210 70Q185 102 302 63"
      />
      <g transform="translate(284 63) rotate(-23)" fill="#174673">
        <path d="M0 2l-10-18h9L12-4h17L12-32h12L50-4h19q22 6 0 11H49L22 32H11L29 7H9z" />
      </g>
      <path fill="#6ccbd4" d="M0 200Q140 151 254 180T620 162V245H0" />
      <g transform="rotate(-4 320 170)">
        <path fill="#173957" d="M190 149H420L477 139 441 201H217Z" />
        <path fill="#ff7952" d="M209 183H452L441 201H217Z" />
        <path fill="white" d="M219 150V99H274V150Z" />
        <path fill="#183d5d" d="M214 95H278V102H214ZM237 95V74H241V95Z" />
        <path fill="#ff734e" d="M241 74h23l-8 5 8 6h-23z" />
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x={224 + i * 16}
            y="109"
            width="11"
            height="9"
            rx="2"
            fill="#39849a"
          />
        ))}
        {["#ff794c", "#ffbf32", "#20b5a6", "#ffb729", "#ea6044"].map(
          (col, i) => (
            <g
              key={i}
              transform={`translate(${282 + (i % 3) * 49} ${126 - 24 * Math.floor(i / 3)})`}
            >
              <rect width="47" height="23" rx="2" fill={col} />
              <path
                d="M8 4v15m8-15v15m8-15v15m8-15v15m8-15v15"
                stroke="#173957"
                opacity=".22"
                strokeWidth="3"
              />
            </g>
          ),
        )}
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx={384 + i * 16} cy="163" r="4" fill="white" />
        ))}
      </g>
      <path fill="#159eaf" d="M0 219Q100 164 202 193T405 193T620 181V245H0" />
      <path fill="#08798f" d="M0 234Q73 196 178 213T369 220T620 204V245H0" />
      <path
        fill="none"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
        d="M180 201q19-1 55 8m156-7q20-7 49-9m-127 39 44-2m196-33 29 4"
      />
      {[
        [146, 152, "₩", -14],
        [489, 161, "$", 14],
      ].map(([x, y, s, a]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
          <circle r="31" cy="4" fill="#e69516" />
          <circle r="31" fill="#ffdb61" />
          <circle r="24" stroke="#eea222" strokeWidth="3" fill="#ffc133" />
          <text
            y="12"
            textAnchor="middle"
            fontSize="34"
            fontWeight="900"
            fill="#fff9d9"
          >
            {s}
          </text>
        </g>
      ))}
    </svg>
  );
}
