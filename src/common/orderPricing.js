export const PORTION_OPTIONS = {
  standard: { label: "Standard", extraPoisha: 0 },
  large: { label: "Double / Large", extraPoisha: 400 },
};

export const EXTRA_OPTIONS = {
  aioli: { label: "Extra Truffle Aioli", extraPoisha: 150 },
  "gluten-free": { label: "Gluten-Free Preparation", extraPoisha: 0 },
};

export const PORTION_VALUES = Object.keys(PORTION_OPTIONS);
export const EXTRA_VALUES = Object.keys(EXTRA_OPTIONS);
