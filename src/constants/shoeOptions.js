// Shared shoe options used by ProductForm and AddPurchaseScreen.

export const GENDERS = [
  { id: "Men", label: "Men" },
  { id: "Women", label: "Women" },
  { id: "Juniors", label: "Juniors" },
  { id: "Kids", label: "Kids" },
  { id: "NewBorn", label: "New Born" },
];

// Footwear types for each target group, so nothing has to be typed by hand.
export const CATEGORIES_BY_GENDER = {
  Men: [
    "Casual", "Formal", "Sneakers", "Sports / Running", "Joggers", "Canvas", "Loafers", "Oxford", "Derby", "Brogues",
    "Moccasins", "Boots", "Chelsea Boots", "Safety Shoes", "Gumboot", "Sandals", "Slippers", "Flip Flops", "Slides",
    "Khussa / Chappal", "Peshawari Chappal", "Kolhapuri",
  ],
  Women: [
    "Casual", "Formal", "Heels", "Block Heels", "Stilettos", "Pumps", "Wedges", "Platforms", "Flats", "Ballerina",
    "Mules", "Loafers", "Sneakers", "Sports / Running", "Canvas", "Boots", "Sandals", "Slippers", "Flip Flops",
    "Sliders", "Khussa / Chappal", "Kolhapuri", "Party Wear", "Bridal",
  ],
  Juniors: [
    "Casual", "School Shoes", "Sneakers", "Sports / Running", "Canvas", "Formal", "Loafers", "Boots", "Sandals",
    "Slippers", "Flip Flops", "Khussa / Chappal", "Party Wear", "Light-up Shoes",
  ],
  Kids: [
    "Casual", "School Shoes", "Sneakers", "Sports / Running", "Canvas", "Formal", "Boots", "Sandals", "Slippers",
    "Flip Flops", "Khussa / Chappal", "Party Wear", "Light-up Shoes", "Mary Jane",
  ],
  NewBorn: ["Casual", "Booties", "Soft Sole", "First Walker", "Sandals", "Slippers", "Party Wear", "Sock Shoes"],
};

export const getCategories = (gender) => CATEGORIES_BY_GENDER[gender] || CATEGORIES_BY_GENDER.Men;

// Every footwear type (kept for places that need the full list).
export const CATEGORIES = Array.from(new Set(Object.values(CATEGORIES_BY_GENDER).flat()));

// Name used when the product name is left empty, e.g. "Men Formal".
export const autoProductName = (gender, category) =>
  `${GENDERS.find((g) => g.id === gender)?.label || gender} ${category}`.trim();

export const GENDER_SIZES = {
  Men: [
    { label: "5 (EU 39)", val: "5 (39)" },
    { label: "6 (EU 40)", val: "6 (40)" },
    { label: "7 (EU 41)", val: "7 (41)" },
    { label: "8 (EU 42)", val: "8 (42)" },
    { label: "9 (EU 43)", val: "9 (43)" },
    { label: "10 (EU 44)", val: "10 (44)" },
    { label: "11 (EU 45)", val: "11 (45)" },
    { label: "12 (EU 46)", val: "12 (46)" },
    { label: "13 (EU 47)", val: "13 (47)" },
  ],
  Women: [
    { label: "5 (EU 36)", val: "5 (36)" },
    { label: "6 (EU 37)", val: "6 (37)" },
    { label: "7 (EU 38)", val: "7 (38)" },
    { label: "8 (EU 39)", val: "8 (39)" },
    { label: "9 (EU 40)", val: "9 (40)" },
    { label: "10 (EU 41)", val: "10 (41)" },
    { label: "11 (EU 42)", val: "11 (42)" },
    { label: "12 (EU 43)", val: "12 (43)" },
  ],
  Juniors: [
    { label: "11 (EU 29)", val: "11 (29)" },
    { label: "12 (EU 30)", val: "12 (30)" },
    { label: "13 (EU 31)", val: "13 (31)" },
    { label: "1 (EU 33)", val: "1 (33)" },
    { label: "2 (EU 34)", val: "2 (34)" },
    { label: "3 (EU 35)", val: "3 (35)" },
    { label: "4 (EU 36)", val: "4 (36)" },
    { label: "5 (EU 37)", val: "5 (37)" },
  ],
  Kids: [
    { label: "3 (EU 19)", val: "3 (19)" },
    { label: "4 (EU 20)", val: "4 (20)" },
    { label: "5 (EU 21)", val: "5 (21)" },
    { label: "6 (EU 22)", val: "6 (22)" },
    { label: "7 (EU 24)", val: "7 (24)" },
    { label: "8 (EU 25)", val: "8 (25)" },
    { label: "9 (EU 26)", val: "9 (26)" },
    { label: "10 (EU 27)", val: "10 (27)" },
  ],
  NewBorn: [
    { label: "0 (EU 15)", val: "0 (15)" },
    { label: "1 (EU 16)", val: "1 (16)" },
    { label: "2 (EU 17)", val: "2 (17)" },
    { label: "3 (EU 18)", val: "3 (18)" },
    { label: "4 (EU 19)", val: "4 (19)" },
  ],
};

export const EXTENDED_PALETTE = [
  { name: "Black", hex: "#111111" },
  { name: "Pure White", hex: "#FFFFFF" },
  { name: "Off White", hex: "#FAF9F6" },
  { name: "Cream / Ivory", hex: "#FFFDD0" },
  { name: "Beige", hex: "#E8D5B5" },
  { name: "Light Grey", hex: "#D3D3D3" },
  { name: "Dark Grey", hex: "#4A4A4A" },
  { name: "Charcoal", hex: "#36454F" },

  { name: "Dark Brown", hex: "#3D2314" },
  { name: "Chocolate Brown", hex: "#4B2E1E" },
  { name: "Tan", hex: "#D29054" },
  { name: "Camel", hex: "#C19A6B" },
  { name: "Cognac", hex: "#9E4714" },
  { name: "Chestnut", hex: "#7B3F00" },
  { name: "Khaki", hex: "#C3B091" },

  { name: "Baby Pink", hex: "#F4C2C2" },
  { name: "Rose Gold", hex: "#B76E79" },
  { name: "Hot Pink", hex: "#FF69B4" },
  { name: "Peach", hex: "#FFE5B4" },
  { name: "Lilac / Lavender", hex: "#C8A2C8" },
  { name: "Plum", hex: "#8E4585" },
  { name: "Mauve", hex: "#E0B0FF" },
  { name: "Burgundy", hex: "#800020" },
  { name: "Maroon", hex: "#5B1414" },
  { name: "Crimson Red", hex: "#990000" },
  { name: "Red", hex: "#D2143A" },

  { name: "Navy Blue", hex: "#1C315E" },
  { name: "Royal Blue", hex: "#2B50AA" },
  { name: "Sky Blue", hex: "#87CEEB" },
  { name: "Denim Blue", hex: "#4B6B94" },
  { name: "Teal", hex: "#008080" },
  { name: "Cyan", hex: "#00FFFF" },

  { name: "Olive Green", hex: "#556B2F" },
  { name: "Pistachio / Mint", hex: "#98FF98" },
  { name: "Emerald Green", hex: "#046307" },
  { name: "Forest Green", hex: "#1E3F20" },

  { name: "Yellow", hex: "#FFD700" },
  { name: "Mustard", hex: "#E1AD01" },
  { name: "Orange", hex: "#FFA500" },
  { name: "Rust", hex: "#B7410E" },
  { name: "Coral", hex: "#FF7F50" },

  { name: "Gold", hex: "#D4AF37" },
  { name: "Silver", hex: "#C0C0C0" },
  { name: "Champagne", hex: "#F7E7CE" },
  { name: "Bronze", hex: "#CD7F32" },
];

export const TOP_5_COLORS = [
  { name: "Black", hex: "#111111" },
  { name: "Dark Brown", hex: "#3D2314" },
  { name: "Tan", hex: "#D29054" },
  { name: "Pure White", hex: "#FFFFFF" },
  { name: "Navy Blue", hex: "#1C315E" },
];

export const getColorHex = (name) => {
  const match = EXTENDED_PALETTE.find((p) => p.name.toLowerCase() === String(name).toLowerCase());
  return match ? match.hex : "#6E4720";
};

// Sum of `quantity` over [{ size, quantity }] rows (quantity may be a string).
export const sumQty = (rows = []) => rows.reduce((s, r) => s + (Number(r.quantity) || 0), 0);

export const isValidQty = (v) => v === "" || (Number.isInteger(Number(v)) && Number(v) >= 0);

// Per-size totals across all colors: [{color,size,quantity}] -> [{size,quantity}] (size "" is ignored).
export const aggregateSizes = (variants = []) => {
  const map = new Map();
  variants.forEach((v) => {
    if (!v.size) return;
    map.set(v.size, (map.get(v.size) || 0) + (Number(v.quantity) || 0));
  });
  return [...map].map(([size, quantity]) => ({ size, quantity }));
};
