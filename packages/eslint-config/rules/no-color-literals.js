import { reportInStrings } from "./report-in-strings.js";

// `_` may border a color because Tailwind arbitrary values write spaces as `_`,
// as in `shadow-[0_1px_#000]`. A hex color can't follow `&` or `/`, so HTML
// character references such as `&#169;` and URL fragments such as `/#fade`
// pass.
const HEX_COLOR =
  /(?<![a-z\d&/])#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![a-z\d])/gi;

const COLOR_FUNCTION =
  /(?<![a-z\d])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)(?=\()/gi;

// Tailwind's palette colors other than white and black only exist with a
// shade, so a class with a shade-less name, such as `bg-sky`, is a design
// token.
const PALETTE_COLOR =
  /(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)|white|black/;

// The utility roots that take a color in Tailwind 4.1. Matching roots rather
// than any `-black` suffix keeps the font weight `font-black` out.
const COLOR_UTILITY =
  /accent|bg|border(?:-[xytrblse])?|caret|decoration|divide|drop-shadow|fill|from|inset-ring|inset-shadow|mask-(?:[xytrbl]|linear|radial|conic)-(?:from|to)|outline|placeholder|ring(?:-offset)?|shadow|stroke|text(?:-shadow)?|to|via/;

const PALETTE_CLASS = new RegExp(
  `^!?(?:${COLOR_UTILITY.source})-(?:${PALETTE_COLOR.source})(?:/\\S+)?!?$`,
);

// CSS's named colors: the words Tailwind reads as a color in an arbitrary value.
const NAMED_COLORS = new Set(
  `aliceblue antiquewhite aqua aquamarine azure beige bisque black
  blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse
  chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan
  darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta
  darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen
  darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink
  deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen
  fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey
  honeydew hotpink indianred indigo ivory khaki lavender lavenderblush
  lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow
  lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen
  lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime
  limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid
  mediumpurple mediumseagreen mediumslateblue mediumspringgreen
  mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin
  navajowhite navy oldlace olive olivedrab orange orangered orchid
  palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff
  peru pink plum powderblue purple rebeccapurple red rosybrown royalblue
  saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue
  slateblue slategray slategrey snow springgreen steelblue tan teal thistle
  tomato turquoise violet wheat white whitesmoke yellow yellowgreen`.split(
    /\s+/,
  ),
);

/**
 * @param {string} className
 * @returns {string} The utility, without the variants before its last `:`.
 *   A variant's brackets can hold a `:` of their own, as in `[&:hover]:`.
 */
function withoutVariants(className) {
  let depth = 0;
  let utilityStart = 0;

  for (let index = 0; index < className.length; index += 1) {
    const char = className[index];
    if (char === "[" || char === "(") depth += 1;
    else if (char === "]" || char === ")") depth -= 1;
    else if (char === ":" && depth === 0) utilityStart = index + 1;
  }

  return className.slice(utilityStart);
}

/**
 * @param {string} utility
 * @returns {boolean} Whether the utility's arbitrary value names a color
 *   outside any `url()`, whose path can hold a color's name.
 */
function hasNamedColor(utility) {
  const value = utility.match(/\[(.*)\]/)?.[1];
  if (!value) return false;

  return value
    .replace(/url\([^)]*\)/gi, "")
    .split(/[\s_,:()/!]+/)
    .some((word) => NAMED_COLORS.has(word.toLowerCase()));
}

/**
 * @param {string} text
 * @returns {string[]} The colors in `text`, in reading order.
 */
function findColorLiterals(text) {
  const hexColors = [...text.matchAll(HEX_COLOR)].map((match) => ({
    index: match.index,
    literal: match[0],
  }));
  const colorFunctions = [...text.matchAll(COLOR_FUNCTION)].map((match) => ({
    index: match.index,
    literal: `${match[0]}()`,
  }));
  const colorClasses = [...text.matchAll(/\S+/g)]
    .filter(([className]) => {
      const utility = withoutVariants(className);
      return PALETTE_CLASS.test(utility) || hasNamedColor(utility);
    })
    .map((match) => ({ index: match.index, literal: match[0] }));

  return [...hexColors, ...colorFunctions, ...colorClasses]
    .sort((a, b) => a.index - b.index)
    .map(({ literal }) => literal);
}

// A link target's `#` starts a fragment, never a color, so `href="#feed"`
// passes.
const LINK_TARGET =
  'JSXAttribute[name.name="href"] > Literal, Property[key.name="href"] > Literal.value';

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow colors outside the design tokens",
    },
    messages: {
      colorLiteral:
        "`{{literal}}` is a color outside the design tokens. Use a token from @workspace/ui/globals.css.",
    },
    schema: [],
  },
  create(context) {
    return reportInStrings(context, {
      messageId: "colorLiteral",
      find: (text) => findColorLiterals(text).map((literal) => ({ literal })),
      skip: LINK_TARGET,
    });
  },
};
