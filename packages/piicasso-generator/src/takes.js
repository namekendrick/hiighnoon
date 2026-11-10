/**
 * The ways a painting takes its phrase, each by the name `--take` accepts,
 * with its wording, as in "taking the phrase literally", and what a painting
 * taking it shows, as the language model is told. A puzzle has one painting
 * for each, so it always has an easy way in and a harder one.
 */
export const TAKES = {
  literal: {
    wording: "literally",
    shows: `exactly what the words say, as if they meant nothing more. For "Time flies", a clock with wings.`,
  },
  loose: {
    wording: "loosely",
    shows: `the phrase's own images, but bent toward what it means. For "Time flies", calendar pages scattering on the wind like birds.`,
  },
  metaphor: {
    wording: "as a metaphor",
    shows: `a moment the phrase describes, with none of its words' images. For "Time flies", children so lost in play that the sun has set around them.`,
  },
};

/** @typedef {keyof typeof TAKES} Take */
