import { C, breadcrumb, clamp, defineApp, gauge, rule, text } from "../../src/flipper/custom";

const RECIPES = [
  {
    name: "Lemon Pasta",
    time: "15 min",
    serves: "2",
    ingredients: ["200 g pasta", "1 lemon", "40 g parmesan", "2 tbsp olive oil", "Salt and pepper"],
    steps: [
      "Boil salted water and cook the pasta until just tender.",
      "Zest the lemon and mix it with parmesan and olive oil.",
      "Drain the pasta, keep a splash of water and toss everything.",
      "Add lemon juice, pepper and more pasta water until glossy.",
    ],
  },
  {
    name: "Tomato Toast",
    time: "8 min",
    serves: "1",
    ingredients: ["2 slices sourdough", "2 ripe tomatoes", "1 clove garlic", "Basil leaves", "Olive oil"],
    steps: [
      "Toast the bread until crisp and rub lightly with garlic.",
      "Grate the tomatoes and season with salt and oil.",
      "Spoon the tomato over the toast and finish with basil.",
    ],
  },
  {
    name: "Overnight Oats",
    time: "5 min + chill",
    serves: "1",
    ingredients: ["60 g oats", "150 ml milk", "1 tsp chia seeds", "1 tsp honey", "Berries"],
    steps: [
      "Stir oats, milk, chia and honey in a small jar.",
      "Chill overnight or for at least four hours.",
      "Top with berries and a little milk before serving.",
    ],
  },
  {
    name: "Quick Ramen",
    time: "12 min",
    serves: "1",
    ingredients: ["1 noodle block", "500 ml stock", "1 egg", "Spring onion", "Soy sauce"],
    steps: [
      "Simmer the stock with soy sauce and a slice of ginger.",
      "Cook the noodles for three minutes and soft-boil the egg.",
      "Pour broth over noodles and top with halved egg and onion.",
    ],
  },
];

function wrap(value: string, width: number): string[] {
  const words = value.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (!line) line = word;
    else if (`${line} ${word}`.length <= width) line += ` ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

interface State {
  recipe: number;
  step: number;
}

export default defineApp<State>({
  name: "Recipe Cards",
  description: "Four compact recipe cards with step-by-step instructions and an ingredient list.",
  status: "kitchen",
  runtime: "TypeScript · apps/recipe-cards",
  icon: "folder.png",
  softKeys: ["Back", "Ingredients", "Power", "First", "Next"],
  initialState: { recipe: 0, step: 0 },

  onKey({ state, modal, toast }, key) {
    const recipe = RECIPES[state.recipe];
    if (key === "view") {
      modal(recipe.name, recipe.ingredients);
      return;
    }
    if (key === "edit") {
      toast("Back to first step");
      return { step: 0 };
    }
    if (key === "up" || key === "down") {
      const index = (state.recipe + (key === "up" ? RECIPES.length - 1 : 1)) % RECIPES.length;
      toast(RECIPES[index].name);
      return { recipe: index, step: 0 };
    }
    if (key === "left") return { step: (state.step + recipe.steps.length - 1) % recipe.steps.length };
    if (key === "right" || key === "ok" || key === "run") {
      const step = (state.step + 1) % recipe.steps.length;
      if (step === 0) toast("Recipe complete / back to step 1");
      return { step };
    }
    return;
  },

  onBack({ state }) {
    if (state.step > 0) return { step: state.step - 1 };
    return;
  },

  draw(gfx, { state }) {
    const recipe = RECIPES[state.recipe];
    const step = clamp(state.step, 0, recipe.steps.length - 1);
    breadcrumb(gfx, `Recipe Cards / ${recipe.name}`);
    text(gfx, `${recipe.time} / serves ${recipe.serves}`, 6, 41, "row", C.mid);
    text(gfx, `STEP ${step + 1}/${recipe.steps.length}`, 250, 41, "row", C.ink, "right");
    rule(gfx, 4, 252, 45, C.divider);

    text(gfx, String(step + 1).padStart(2, "0"), 8, 68, "active", C.ink);
    const lines = wrap(recipe.steps[step], 32);
    lines.slice(0, 3).forEach((line, i) => {
      text(gfx, line, 46, 60 + i * 14, "row", C.ink, "left", 204);
    });

    rule(gfx, 4, 252, 100, C.divider);
    gauge(gfx, 8, 106, 240, 6, (step + 1) / recipe.steps.length);
    text(gfx, "VIEW ingredients  L/R step  UP/DN recipe", 8, 123, "row", C.dim, "left", 244);
  },
});
