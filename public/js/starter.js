// Starter content, loaded once from the admin dashboard on a new website.
// Courses are flagged `sample: true` and labelled "Sample" on the website until the academy edits or removes them.
// The two plans use the fees the academy gave us (₹999 a month, ₹5,999 for six months).

export const COURSES = [
  { id: "rajasthani", cover: "/img/rajasthani.jpg", title: "Rajasthani Home Cooking", hi: "राजस्थानी रसोई", level: "Beginner",
    blurb: "Dal baati churma, gatte ki sabzi, ker sangri and bajre ki roti, the way they are cooked in Marwari homes.",
    about: "This course starts with the spice blends used across Rajasthani cooking, then works through the classic dishes one by one. Each lesson shows the full process in real time, including how to judge the dough, the tadka and the final texture without guesswork.",
    lessons: [["Rajasthani spice basics", 12, true], ["Dal baati churma", 28], ["Gatte ki sabzi", 22], ["Ker sangri", 18], ["Bajre ki roti and lahsun chutney", 16], ["Mirchi vada", 20], ["Moong dal halwa", 24]],
    recipeAt: 1,
    recipe: { dish: "Baati", serves: "Makes 8", ing: [["250 g", "Whole wheat flour (atta)"], ["2 tbsp", "Fine semolina (suji)"], ["4 tbsp", "Ghee, for the dough"], ["½ tsp", "Ajwain"], ["1 tsp", "Salt"], ["½ cup", "Water, as needed"], ["½ cup", "Ghee, for dipping"]],
      steps: ["Mix the flour, semolina, ajwain and salt. Rub in the ghee until a handful of the mixture holds its shape when pressed.", "Add water a little at a time and knead a firm dough. Cover and rest for 15 minutes.", "Divide into 8 portions, roll each into a smooth ball and press a shallow dent in the top with your thumb.", "Bake at 200°C for 25 to 30 minutes, turning once, until golden with small cracks on the surface.", "Press each baati lightly to open the cracks and dip in hot ghee. Serve with dal and churma."] } },
  { id: "paneer", cover: "/img/paneer.jpg", title: "Paneer and Restaurant Gravies", hi: "पनीर और ग्रेवी", level: "Beginner",
    blurb: "The three base gravies used in restaurant kitchens, and the paneer and dal dishes built on them.",
    about: "Once you can make a white, a red and a yellow base gravy, most restaurant-style North Indian dishes become variations on a theme. This course teaches the three bases first, then uses them for shahi paneer, kadhai paneer, dal makhani and malai kofta.",
    lessons: [["Three base gravies: white, red and yellow", 18, true], ["Shahi paneer", 24], ["Kadhai paneer", 20], ["Dal makhani", 26], ["Malai kofta", 30], ["Butter naan on a tawa", 15], ["Jeera rice", 10]],
    recipeAt: 1,
    recipe: { dish: "Shahi paneer", serves: "Serves 4", ing: [["250 g", "Paneer, cut into cubes"], ["2", "Onions, roughly chopped"], ["2", "Tomatoes"], ["15", "Cashews, soaked for 20 minutes"], ["¼ cup", "Fresh cream"], ["1 tsp", "Ginger-garlic paste"], ["1 tsp", "Garam masala"], ["2 tbsp", "Butter or ghee"]],
      steps: ["Simmer the onions, tomatoes and cashews in a cup of water for 8 minutes. Cool slightly and blend until smooth.", "Heat the butter, add the ginger-garlic paste and cook for a minute. Add the blended paste and cook until the fat separates.", "Season with salt and garam masala, add half a cup of water and simmer for 5 minutes.", "Stir in the cream and paneer and warm through for 2 minutes. Do not boil after adding the cream."] } },
  { id: "street", cover: "/img/street.jpg", title: "Street Food and Chaat", hi: "स्ट्रीट फूड और चाट", level: "All levels",
    blurb: "Imli and hari chutney, pani puri, pyaaz kachori, samosa, pav bhaji and dahi bhalla.",
    about: "Good chaat depends on its chutneys, so the course begins there. It then covers the fried snacks and their fillings, with notes on frying temperature so the kachori and samosa stay crisp.",
    lessons: [["Chutneys: imli and hari", 14, true], ["Pani puri", 25], ["Pyaaz kachori", 30], ["Samosa", 26], ["Pav bhaji", 22], ["Aloo tikki chaat", 18], ["Dahi bhalla", 20]],
    recipeAt: 0,
    recipe: { dish: "Imli chutney", serves: "Makes about 1½ cups", ing: [["100 g", "Tamarind (imli)"], ["150 g", "Jaggery (gud)"], ["2 cups", "Hot water"], ["1 tsp", "Roasted cumin powder"], ["½ tsp", "Dry ginger powder (saunth)"], ["½ tsp", "Black salt (kala namak)"], ["½ tsp", "Red chilli powder"]],
      steps: ["Soak the tamarind in the hot water for 30 minutes, then mash and strain out the pulp.", "Cook the pulp with the jaggery over medium heat for 10 minutes.", "Add the spices and simmer until the chutney coats the back of a spoon.", "Cool completely and store in a clean jar in the fridge for up to two weeks."] } },
  { id: "chinese", cover: "/img/chinese.jpg", title: "Indo-Chinese", hi: "इंडो-चाइनीज़", level: "Intermediate",
    blurb: "Sauces and high-heat cooking, hakka noodles, manchurian, fried rice, spring rolls and chilli paneer.",
    about: "Indo-Chinese food relies on very high heat and a small set of sauces. The course explains how to get that result on a home gas stove, then covers the most requested dishes.",
    lessons: [["Sauces and cooking on high heat", 15, true], ["Veg hakka noodles", 18], ["Veg manchurian, dry and gravy", 24], ["Veg fried rice", 14], ["Spring rolls", 22], ["Chilli paneer", 18], ["Hot and sour soup", 12]],
    recipeAt: 2,
    recipe: { dish: "Veg manchurian balls", serves: "Makes about 16", ing: [["2 cups", "Cabbage, finely grated"], ["1", "Carrot, grated"], ["½", "Capsicum, finely chopped"], ["4 tbsp", "Maida"], ["3 tbsp", "Cornflour"], ["1 tsp", "Ginger and garlic, minced"], ["½ tsp", "Salt"], ["", "Oil, for frying"]],
      steps: ["Mix the vegetables with the salt and leave for 5 minutes, then squeeze out the water.", "Add the maida, cornflour, ginger and garlic and mix to a soft dough.", "Shape into small balls and fry over medium heat until deep golden.", "Toss in the manchurian sauce just before serving so they stay crisp."] } },
  { id: "baking", cover: "/img/baking.jpg", title: "Eggless Cakes and Baking", hi: "एगलेस केक और बेकिंग", level: "Beginner",
    blurb: "Baking in an oven or a pressure cooker: sponge, truffle cake, brownies, atta biscuits and pizza.",
    about: "Every recipe in this course is eggless and is shown in both an oven and a pressure cooker, so you can start without buying an oven. Measurements are given in grams and in cups.",
    lessons: [["Ovens, cookers and measuring", 14, true], ["Eggless vanilla sponge", 26], ["Chocolate truffle cake", 32], ["Brownies", 20], ["Atta biscuits", 18], ["Pizza from scratch", 28], ["Whipped cream and piping", 24]],
    recipeAt: 1,
    recipe: { dish: "Eggless vanilla sponge", serves: "One 7-inch cake", ing: [["180 g", "Maida"], ["200 g", "Condensed milk"], ["180 ml", "Milk, at room temperature"], ["60 ml", "Oil or melted butter"], ["1 tsp", "Baking powder"], ["½ tsp", "Baking soda"], ["1 tsp", "Vanilla essence"]],
      steps: ["Heat the oven to 180°C and line a 7-inch tin.", "Whisk the condensed milk, oil and vanilla until smooth.", "Sift in the maida, baking powder and soda, and fold gently while adding the milk.", "Bake for 30 to 35 minutes, until a toothpick comes out clean. Cool before cutting."] } },
  { id: "mithai", cover: "/img/mithai.jpg", title: "Mithai and Indian Desserts", hi: "मिठाई", level: "Intermediate",
    blurb: "Sugar syrup stages, gulab jamun, rasmalai, kaju katli, ghevar, besan chakki and gajar halwa.",
    about: "Most mithai goes wrong at the sugar syrup. The course begins with one, two and three string syrup and how to test each, then moves on to the sweets that depend on them.",
    lessons: [["Sugar syrup: one, two and three string", 16, true], ["Gulab jamun", 24], ["Rasmalai", 30], ["Kaju katli", 20], ["Ghevar", 34], ["Besan chakki", 22], ["Gajar halwa", 18]],
    recipeAt: 1,
    recipe: { dish: "Gulab jamun", serves: "Makes about 20", ing: [["200 g", "Khoya (mawa)"], ["50 g", "Paneer, crumbled"], ["2 tbsp", "Maida"], ["1 pinch", "Baking soda"], ["2 cups", "Sugar"], ["2 cups", "Water"], ["4", "Green cardamom, crushed"], ["", "Ghee, for frying"]],
      steps: ["Boil the sugar, water and cardamom for 6 to 7 minutes to make a light syrup. Keep it warm.", "Knead the khoya, paneer, maida and soda into a smooth dough with no cracks.", "Shape small balls and fry over low heat, moving the ghee gently, until evenly dark brown.", "Put them into the warm syrup and leave for at least 2 hours before serving."] } }
];

export const PLANS = [
  { id: "monthly", name: "Monthly", hi: "मासिक", price: 999, months: 1, tag: "",
    features: ["All courses for one month", "Recipe notes with every lesson", "Progress tracking and certificates"] },
  { id: "six", name: "Six months", hi: "छह महीने", price: 5999, months: 6, tag: "Full course",
    features: ["All courses for six months", "Recipe notes with every lesson", "Progress tracking and certificates", "Time to finish every course at your own pace"] }
];
