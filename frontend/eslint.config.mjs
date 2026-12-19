import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import eslintConfigPrettier from "eslint-config-prettier";

// shadcn's colour names are gone (design system, #181 D4/D16): colours come from
// the project's 18 colour roles. `accent` is a role name now, so it is not
// flagged, but its old `accent-foreground` pair is.
const SHADCN_NAMES =
  "background|foreground|card(?:-foreground)?|popover(?:-foreground)?|primary(?:-foreground)?|secondary(?:-foreground)?|muted(?:-foreground)?|accent-foreground|destructive|border|input|ring|chart-[1-5]|sidebar(?:-[a-z-]+)?";
const COLOUR_PREFIXES =
  "bg|text|border|ring-offset|ring|outline|fill|stroke|from|via|to|divide|decoration|caret|placeholder|shadow";
const SHADCN_UTILITY = `(?<![\\w-])(?:${COLOUR_PREFIXES})-(?:${SHADCN_NAMES})(?![\\w-])`;
const SHADCN_VARIABLE = `--(?:(?:background|foreground|card|popover|primary|secondary|muted|destructive|border|input|ring|chart-[1-5])(?:-foreground)?|accent-foreground|sidebar(?:-(?:foreground|primary|accent|border|ring)(?:-foreground)?)?)(?![\\w-])`;
const SHADCN_COLOUR = `(?:${SHADCN_UTILITY}|${SHADCN_VARIABLE})`;
const shadcnColourMessage =
  "shadcn colour name: use a colour role (paper, raised, tint, ink, ink-soft, rule, accent, accent-strong, note, highlight, success, warning, info, danger, with -wash for the status colours).";

// One corner radius and no shadows (design system, #181 D7/D8): a radius is
// `corner` or `full` (`none` removes rounding), and a surface is marked by its
// colour and a `rule` border. Ring and box-shadow transitions stay.
const SIDE = "(?:-(?:s|e|t|r|b|l|ss|se|ee|es|tl|tr|br|bl))?";
const RADIUS_STEP = `(?<![\\w-])rounded${SIDE}(?:-(?:xs|sm|md|lg|xl|2xl|3xl|4xl|\\[[^\\]\\s]*\\]))?(?![\\w-])`;
const SHADOW = "(?<![\\w-])(?:drop-)?shadow(?:-[^\\s\"'`]*)?(?![\\w-])";
const cornerMessage =
  "Tailwind radius step: use rounded-corner (1 px) or rounded-full.";
const shadowMessage =
  "No shadows: mark a surface with the raised colour and a rule border.";

// Typeface names are the project's (design system, #181 D10/D16): Tailwind's
// `font-sans`, `font-serif`, `font-mono` and shadcn's `font-heading` are gone.
const TYPEFACE = "(?<![\\w-])font-(?:sans|serif|mono|heading)(?![\\w-])";
const typefaceMessage =
  "Tailwind typeface name: use font-display, font-text, font-label or font-code.";

// Text sizes come from the text roles (design system, #177 D13/D14): `type-control`,
// `type-meta` and `type-kicker` for the interface, the display roles for headings.
// Raw sizes stay allowed in `components/ui/`, where primitives are built.
const RAW_TEXT_SIZE = `(?<![\\w-])text-(?:xs|sm|base|lg|xl|[2-9]xl)(?![\\w-])`;
const BRACKET_TEXT_SIZE = `(?<![\\w-])text-\\[(?:length:[^\\]\\s]*|\\d*\\.?\\d+(?:px|rem|em|pt|%|vw|vh|ch)|(?:calc|clamp|min|max)\\([^\\]\\s]*)\\]`;
const textSizeMessage =
  "Raw text size: use a text role (type-control 16 px, type-meta 14 px, type-kicker for labels, or a display role).";

// Spacing comes from the named steps (design system, #177 D14): `p-space-md`,
// `gap-gutter`. `0`, `px` and `auto` pass, and widths and heights are not linted.
const RAW_SPACING = `(?<![\\w-])-?(?:p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y)-(?:(?!0(?![\\w.]))\\d+(?:\\.\\d+)?|\\[[^\\]\\s]+\\])(?![\\w-])`;
const spacingMessage =
  "Raw spacing: use a spacing step (space-2xs, space-xs, space-sm, space-md, space-lg, space-xl, space-2xl, space-3xl or gutter); 0, px and auto are fine.";

// Raw opacity and alpha live in components/ui only (#312 D5), as raw sizes and
// spacing do. Page code uses the named roles (`rule-soft`, `tint-soft`) and
// `opacity-disabled`. A text size with a line height (`text-sm/6`) is not an
// alpha; the text-size rule takes it.
const RAW_OPACITY = `(?<![\\w-])opacity-(?:\\d+|\\[[^\\]\\s]+\\])(?![\\w-])`;
const ALPHA_COLOUR = `(?<![\\w-])(?:${COLOUR_PREFIXES}|divide)-(?!(?:xs|sm|base|lg|xl|[2-9]xl)\\/)[a-z][\\w-]*\\/(?:\\d+|\\[[^\\]\\s]+\\])(?![\\w-])`;
const opacityMessage =
  "Raw opacity: use opacity-disabled for a disabled control, or a colour role such as ink-soft (raw opacity lives in components/ui only).";
const alphaMessage =
  "Colour with an alpha: use a colour role such as rule-soft or tint-soft (raw alpha lives in components/ui only).";

const literalAndTemplate = (re, message, flags = "") => [
  { selector: `Literal[value=/${re}/${flags}]`, message },
  { selector: `TemplateElement[value.raw=/${re}/${flags}]`, message },
];

// One stylesheet and no raw styles in page code (design system, #179 D23):
// `globals.css` is the only stylesheet and only the root layout imports it; a
// style element, an inline style attribute and a colour in brackets stay in
// `components/ui/` or in the tokens.
const STYLESHEET_IMPORT =
  "ImportDeclaration[source.value=/\\.(?:css|scss|sass|less)$/]";
const stylesheetMessage =
  "One stylesheet: globals.css is the only stylesheet, and only src/app/layout.tsx imports it.";
const stylesheetSelector = {
  selector: STYLESHEET_IMPORT,
  message: stylesheetMessage,
};
const layoutStylesheetSelector = {
  selector: `${STYLESHEET_IMPORT}:not([source.value="./globals.css"])`,
  message: stylesheetMessage,
};
// A colour in brackets (case-insensitive): inside any bracket value, a token (split
// on `_ , ( ) : /`) that is a CSS colour name or a hex colour, or a colour function
// name before `(`. Skipped: `url(...)`, `[&...]` variant selectors, and `data-`,
// `aria-`, `has-` and other variant brackets, which hold conditions, not values.
const CSS_COLOUR_NAMES = [
  "aliceblue",
  "antiquewhite",
  "aqua",
  "aquamarine",
  "azure",
  "beige",
  "bisque",
  "black",
  "blanchedalmond",
  "blue",
  "blueviolet",
  "brown",
  "burlywood",
  "cadetblue",
  "chartreuse",
  "chocolate",
  "coral",
  "cornflowerblue",
  "cornsilk",
  "crimson",
  "cyan",
  "darkblue",
  "darkcyan",
  "darkgoldenrod",
  "darkgray",
  "darkgreen",
  "darkgrey",
  "darkkhaki",
  "darkmagenta",
  "darkolivegreen",
  "darkorange",
  "darkorchid",
  "darkred",
  "darksalmon",
  "darkseagreen",
  "darkslateblue",
  "darkslategray",
  "darkslategrey",
  "darkturquoise",
  "darkviolet",
  "deeppink",
  "deepskyblue",
  "dimgray",
  "dimgrey",
  "dodgerblue",
  "firebrick",
  "floralwhite",
  "forestgreen",
  "fuchsia",
  "gainsboro",
  "ghostwhite",
  "gold",
  "goldenrod",
  "gray",
  "green",
  "greenyellow",
  "grey",
  "honeydew",
  "hotpink",
  "indianred",
  "indigo",
  "ivory",
  "khaki",
  "lavender",
  "lavenderblush",
  "lawngreen",
  "lemonchiffon",
  "lightblue",
  "lightcoral",
  "lightcyan",
  "lightgoldenrodyellow",
  "lightgray",
  "lightgreen",
  "lightgrey",
  "lightpink",
  "lightsalmon",
  "lightseagreen",
  "lightskyblue",
  "lightslategray",
  "lightslategrey",
  "lightsteelblue",
  "lightyellow",
  "lime",
  "limegreen",
  "linen",
  "magenta",
  "maroon",
  "mediumaquamarine",
  "mediumblue",
  "mediumorchid",
  "mediumpurple",
  "mediumseagreen",
  "mediumslateblue",
  "mediumspringgreen",
  "mediumturquoise",
  "mediumvioletred",
  "midnightblue",
  "mintcream",
  "mistyrose",
  "moccasin",
  "navajowhite",
  "navy",
  "oldlace",
  "olive",
  "olivedrab",
  "orange",
  "orangered",
  "orchid",
  "palegoldenrod",
  "palegreen",
  "paleturquoise",
  "palevioletred",
  "papayawhip",
  "peachpuff",
  "peru",
  "pink",
  "plum",
  "powderblue",
  "purple",
  "rebeccapurple",
  "red",
  "rosybrown",
  "royalblue",
  "saddlebrown",
  "salmon",
  "sandybrown",
  "seagreen",
  "seashell",
  "sienna",
  "silver",
  "skyblue",
  "slateblue",
  "slategray",
  "slategrey",
  "snow",
  "springgreen",
  "steelblue",
  "tan",
  "teal",
  "thistle",
  "tomato",
  "turquoise",
  "violet",
  "wheat",
  "white",
  "whitesmoke",
  "yellow",
  "yellowgreen",
  "transparent",
  "currentcolor",
].join("|");
const TOKEN_START = "(?<=[\\[_,():\\x2f])";
const TOKEN_END = "(?=[_,():\\x2f\\]])";
const COLOUR_TOKEN = `(?:(?:${CSS_COLOUR_NAMES})${TOKEN_END}|#[0-9a-f]{3,8}${TOKEN_END}|(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color-mix|color)(?=\\())`;
const VARIANT_BRACKET =
  "(?:data|aria|has|supports|nth|nth-last|min|max|in|not)-";
const BRACKET_COLOUR = `(?<!${VARIANT_BRACKET})\\[(?!&)(?:url\\([^)\\s]*\\)|(?!url\\()[^\\]\\s])*?${TOKEN_START}${COLOUR_TOKEN}`;
const rawStyleSelectors = [
  {
    selector: "JSXAttribute[name.name='style']",
    message:
      "Inline style attribute: use a token or a primitive in components/ui/.",
  },
  {
    selector: "JSXOpeningElement[name.name='style']",
    message: "Style element: the one stylesheet is globals.css.",
  },
  ...literalAndTemplate(
    BRACKET_COLOUR,
    "Bracket colour: use a colour role (see the design-system skill).",
    "i",
  ),
];

const designSelectors = [
  ...literalAndTemplate(SHADCN_COLOUR, shadcnColourMessage),
  ...literalAndTemplate(RADIUS_STEP, cornerMessage),
  ...literalAndTemplate(TYPEFACE, typefaceMessage),
  ...literalAndTemplate(SHADOW, shadowMessage),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Disable stylistic rules that conflict with Prettier (formatting is Prettier's job).
  eslintConfigPrettier,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": ["error", ...designSelectors, stylesheetSelector],
    },
  },
  // A later block replaces the rule's options, so it repeats the shared list.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/ui/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...designSelectors,
        stylesheetSelector,
        ...rawStyleSelectors,
        ...literalAndTemplate(RAW_TEXT_SIZE, textSizeMessage),
        ...literalAndTemplate(BRACKET_TEXT_SIZE, textSizeMessage),
        ...literalAndTemplate(RAW_SPACING, spacingMessage),
        ...literalAndTemplate(RAW_OPACITY, opacityMessage),
        ...literalAndTemplate(ALPHA_COLOUR, alphaMessage),
      ],
    },
  },
  // The root layout is the one file that imports the stylesheet.
  {
    files: ["src/app/layout.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...designSelectors,
        layoutStylesheetSelector,
        ...rawStyleSelectors,
        ...literalAndTemplate(RAW_TEXT_SIZE, textSizeMessage),
        ...literalAndTemplate(BRACKET_TEXT_SIZE, textSizeMessage),
        ...literalAndTemplate(RAW_SPACING, spacingMessage),
        ...literalAndTemplate(RAW_OPACITY, opacityMessage),
        ...literalAndTemplate(ALPHA_COLOUR, alphaMessage),
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
