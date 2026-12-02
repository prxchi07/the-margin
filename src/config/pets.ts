/*
  The animals, as descriptions made of shared parts: any mix of ears, tail,
  snout, limbs and markings makes a new animal. Adding one = one more entry
  here (the 3D model in components/pet/PetModel.tsx builds it from this).
*/

export type Ears = "pointed" | "floppy" | "round" | "tufts" | "long";
export type Tail = "slim" | "stub" | "bushy" | "ringed" | "feathers" | "puff";
export type Mark = "cheeks" | "eyepatch" | "mask" | "disc" | "stripes" | "socks" | "eartips" | "bib";

export type Coat = { id: string; label: string; main: string; light: string; dark: string }; // natural fur colours (not theme colours)

export type Species = {
  id: string;
  label: string;
  ears: Ears;
  earSize: number; // 1 = normal
  tail: Tail;
  snout: number; // how far the nose sticks out; 0 = a beak instead
  wings: boolean;
  marks: Mark[];
  eye: string; // iris colour
  sound: string; // what it "says" when it's happy
  coats: Coat[];
};

export const petSpecies: Species[] = [
  { id: "cat", label: "Cat", ears: "pointed", earSize: 1, tail: "slim", snout: 0.5, wings: false, marks: ["stripes", "bib", "socks"], eye: "#6fa84a", sound: "purr…", coats: [
    { id: "ginger", label: "Ginger", main: "#e0924a", light: "#fbe6cc", dark: "#b5652a" },
    { id: "grey", label: "Grey", main: "#8d949c", light: "#e9ecef", dark: "#5d646c" },
    { id: "black", label: "Midnight", main: "#3a3a42", light: "#6b6b76", dark: "#24242a" },
    { id: "cream", label: "Cream", main: "#efdcc0", light: "#fffaf2", dark: "#c29d74" },
  ] },
  { id: "dog", label: "Dog", ears: "floppy", earSize: 1.1, tail: "stub", snout: 1.1, wings: false, marks: ["eyepatch", "bib", "socks"], eye: "#6b4423", sound: "woof!", coats: [
    { id: "golden", label: "Golden", main: "#d9a860", light: "#fbf0dc", dark: "#a87336" },
    { id: "beagle", label: "Beagle", main: "#b06d3b", light: "#fdf8f0", dark: "#4a3426" },
    { id: "snow", label: "Snow", main: "#f1eee8", light: "#ffffff", dark: "#b9b0a4" },
  ] },
  { id: "fox", label: "Fox", ears: "pointed", earSize: 1.3, tail: "bushy", snout: 0.95, wings: false, marks: ["cheeks", "eartips", "bib", "socks"], eye: "#b5782c", sound: "yip!", coats: [
    { id: "red", label: "Red", main: "#dd6b2f", light: "#fff3e4", dark: "#4a2a1e" },
    { id: "arctic", label: "Arctic", main: "#e8eef4", light: "#ffffff", dark: "#9aa9b8" },
    { id: "silver", label: "Silver", main: "#59606b", light: "#dfe4ea", dark: "#2b2f36" },
  ] },
  { id: "owl", label: "Owl", ears: "tufts", earSize: 1, tail: "feathers", snout: 0, wings: true, marks: ["disc", "bib"], eye: "#f0a92c", sound: "hoo!", coats: [
    { id: "barn", label: "Barn", main: "#c99a5e", light: "#fff6e6", dark: "#8a6234" },
    { id: "snowy", label: "Snowy", main: "#eef1f4", light: "#ffffff", dark: "#a9b4bf" },
    { id: "dusk", label: "Dusk", main: "#6b6fa3", light: "#e4e4f5", dark: "#43466e" },
  ] },
  { id: "redpanda", label: "Red panda", ears: "round", earSize: 1.1, tail: "ringed", snout: 0.6, wings: false, marks: ["mask", "cheeks", "socks", "eartips"], eye: "#3d2a1c", sound: "squeak!", coats: [
    { id: "rust", label: "Rust", main: "#b9522a", light: "#fff1e0", dark: "#3b2018" },
    { id: "honey", label: "Honey", main: "#d08a42", light: "#fff5e6", dark: "#5c3a22" },
  ] },
  { id: "rabbit", label: "Rabbit", ears: "long", earSize: 1, tail: "puff", snout: 0.35, wings: false, marks: ["bib", "cheeks"], eye: "#5a3a3a", sound: "sniff sniff", coats: [
    { id: "white", label: "White", main: "#f3efea", light: "#ffffff", dark: "#d9b8b0" },
    { id: "hazel", label: "Hazel", main: "#a77c56", light: "#f5e7d6", dark: "#7a5638" },
    { id: "smoke", label: "Smoke", main: "#8f8a94", light: "#e8e5ea", dark: "#625d68" },
  ] },
];

export const petAccessories = { none: "Nothing", scarf: "Scarf", glasses: "Glasses", cap: "Graduation cap", bow: "Bow", headphones: "Headphones" };
export type AccessoryId = keyof typeof petAccessories;

/** Tricks, and the bond needed to learn each one. */
export const petTricks = [
  { id: "wave", label: "Wave", bond: 0 },
  { id: "spin", label: "Spin", bond: 15 },
  { id: "dance", label: "Dance", bond: 40 },
  { id: "flip", label: "Backflip", bond: 80 },
] as const;

export function speciesFor(id: string): Species {
  return petSpecies.find((species) => species.id === id) ?? petSpecies[0];
}
export function coatFor(species: Species, id: string): Coat {
  return species.coats.find((coat) => coat.id === id) ?? species.coats[0];
}
