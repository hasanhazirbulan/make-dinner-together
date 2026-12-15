// Step format: [first owner, minutes, title, instructions, dependencies, optional [dependency, waiting text with @ for that step's cook]]
const recipes=[
{title:'Black Bean Tacos',time:22,ingredients:['1 can (400 g) black beans','6 small corn tortillas','1 small red onion','1 avocado','2 tomatoes','1 lime','40 g feta','10 g cilantro','1 tbsp olive oil','1 tsp ground cumin','½ tsp smoked paprika','¼ tsp salt','60 ml water'],gear:'2 skillets, knife, cutting board, sieve, fork, bowl, clean towel and plates',
steps:[
[0,4,'Prep the beans','Drain and rinse the beans. Dice the onion and give half to your partner.',[]],
[1,5,'Chop the toppings','Wash and dice the tomatoes, chop the cilantro and crumble the feta. Cut the lime into wedges.',[]],
[0,4,'Soften the onion','Heat the oil in a skillet over medium heat. Stir in your onion until soft. Add the cumin and paprika for the last 30 seconds.',[0]],
[1,4,'Mix the salsa','Toss the tomatoes, cilantro and reserved onion with half the lime juice and a pinch of salt. Slice the avocado.',[1,0]],
[0,7,'Cook the filling','Add the beans, water and remaining salt. Simmer, stirring and mashing lightly, until thick and hot. Turn off the heat and cover.',[2]],
[1,3,'Warm the tortillas','Heat tortillas in a dry skillet over medium heat for 15 seconds per side. Stack inside a clean towel.',[3,4],[4,'Warm the tortillas when @ says the filling is ready.']],
[0,3,'Set out the filling','Divide the filling into six portions in the skillet. Set out two plates and the remaining lime wedges.',[4]],
[0,2,'Fill the tacos','Divide the six warm tortillas between the plates and spoon in the beans.',[5,6],[5,'Fill the tacos when @ has warmed the tortillas.']],
[1,2,'Top the tacos','Add salsa, avocado and feta to each taco. Serve with the lime wedges.',[7,3],[7,'Add the toppings when @ has filled the tacos.']]
]}]
function initial(recipe){
 return recipes[recipe].steps.map(([owner])=>({owner,end:0,extra:0,done:false,ask:false,epoch:0}))
}
function available(s,i){return !s.tasks[i].done&&recipes[s.recipe].steps[i][4].every(j=>s.tasks[j].done)}
// A finished step can be reopened until any step that depends on it has started or finished.
function undoable(s,i){return s.tasks[i].done&&!recipes[s.recipe].steps.some((step,j)=>step[4].includes(i)&&(s.tasks[j].done||s.tasks[j].end))}
recipes.push(
{title:'Lemon Chickpea Pasta',time:24,ingredients:['180 g spaghetti (10-minute cook time)','1 can (400 g) chickpeas','1 lemon','2 garlic cloves','15 g flat-leaf parsley','30 g Parmesan','2 tbsp olive oil','¼ tsp chili flakes','2 L water','2 tsp salt'],gear:'Large pot with lid, skillet, colander, knife, cutting board, fine grater, mug, tongs and two bowls',
steps:[
[0,9,'Boil the water','Bring 2 liters of salted water to a rolling boil in a covered pot.',[]],
[1,6,'Prep the sauce','Drain and rinse the chickpeas. Zest and juice the lemon, then thinly slice the garlic.',[]],
[0,10,'Cook the spaghetti','Add spaghetti to the boiling water and stir. Cook uncovered until al dente, following the packet time. Save a mug of pasta water before draining.',[0]],
[1,8,'Crisp the chickpeas','Pat chickpeas dry. Heat the oil over medium heat and sauté until golden. Add garlic and chili for the final minute. Turn off the heat.',[1]],
[1,4,'Prepare the garnish','Grate the Parmesan and finely chop the washed parsley. Set half of each aside for serving.',[3]],
[1,3,'Toss with lemon','Add drained spaghetti to the chickpeas. Toss over low heat with zest, 2 tbsp juice and a splash of pasta water. Off heat, stir in half the cheese and parsley.',[2,4],[2,'Toss the pasta when @ has drained the spaghetti.']],
[0,2,'Finish the bowls','Divide the pasta into two bowls. Add the remaining Parmesan and parsley and a squeeze of lemon.',[5],[5,'Plate up when @ has finished tossing the pasta.']]
]},
{title:'Crispy Halloumi Wraps',time:18,ingredients:['200 g halloumi','2 large flatbreads','½ cucumber','1 large tomato','80 g red cabbage','100 g Greek yogurt','½ lemon','8 mint leaves','1 tbsp olive oil','½ tsp dried oregano','1 pinch of salt'],gear:'Nonstick skillet, tongs, knife, cutting board, paper towels, two bowls, clean towel and plates',
steps:[
[0,4,'Slice the halloumi','Pat the halloumi dry. Cut into 1 cm strips and sprinkle with oregano.',[]],
[1,6,'Make the slaw','Wash the vegetables. Shred the cabbage, slice the cucumber and dice the tomato. Toss with a pinch of salt and half the lemon juice.',[]],
[0,3,'Warm the flatbreads','Warm each flatbread in a dry skillet over medium heat, about 40 seconds per side. Wrap in a clean towel.',[0]],
[1,4,'Stir the mint yogurt','Wash and finely chop the mint. Stir it into the yogurt with the remaining lemon juice.',[1]],
[0,6,'Crisp the halloumi','Heat the oil over medium heat. Fry halloumi in one layer for 2–3 minutes per side until golden.',[2]],
[1,3,'Build the wraps','Spread mint yogurt on the warm flatbreads. Add slaw and divide the hot halloumi between them.',[3,4],[4,'Build the wraps when @ says the halloumi is golden.']],
[0,2,'Roll and serve','Fold in the sides, roll up tightly and slice each wrap in half. Serve with any extra yogurt.',[5],[5,'Roll the wraps when @ has added the filling.']]
]},
{title:'Shakshuka with Herb Yogurt',time:28,ingredients:['4 eggs','1 can (400 g) chopped tomatoes','1 onion','1 red bell pepper','2 garlic cloves','1 tbsp olive oil','1 tsp ground cumin','1 tsp sweet paprika','¼ tsp chili flakes','½ tsp salt, plus a pinch','Black pepper','40 g feta','10 g flat-leaf parsley','100 g Greek yogurt','½ lemon','4 slices crusty bread'],gear:'Large skillet with lid, knife, cutting board, wooden spoon, 4 small cups, small bowl, toaster or grill pan, plates and spoons',
steps:[
[0,4,'Chop the vegetables','Dice the onion and slice the pepper into thin strips. Thinly slice the garlic.',[]],
[1,5,'Prep the toppings','Chop the washed parsley, crumble the feta and slice the bread. Crack each egg into its own small cup.',[]],
[0,7,'Soften the peppers','Heat the oil in the skillet over medium heat. Cook the onion and pepper, stirring often, until soft. Add the garlic, cumin, paprika and chili for the last minute.',[0]],
[1,3,'Stir the herb yogurt','Stir the yogurt with the lemon juice, a pinch of salt and half the parsley.',[1]],
[0,8,'Simmer the sauce','Add the tomatoes, ½ tsp salt and some black pepper. Simmer, stirring now and then, until thick enough to hold a well.',[2]],
[1,7,'Cook the eggs','Make four wells in the sauce and slide an egg into each. Cover and cook over medium-low heat until the whites are set but the yolks are still runny.',[4,1],[4,'Add the eggs when @ says the sauce has thickened.']],
[0,3,'Toast the bread','Toast the bread until golden. Set out two plates and spoons.',[4,1]],
[1,2,'Finish and serve','Scatter the feta and remaining parsley over the eggs. Serve from the pan with the toast and herb yogurt.',[5,6,3],[6,'Serve when @ has toasted the bread.']]
]},
{title:'Veggie Fried Rice',time:16,ingredients:['500 g cooked rice, chilled (or 2 ready-cooked pouches)','3 eggs','150 g frozen peas','1 carrot','3 spring onions','2 garlic cloves','2 cm fresh ginger','2 tbsp soy sauce','1 tsp toasted sesame oil','2 tbsp neutral oil','1 pinch of salt','1 tsp sesame seeds','½ lime'],gear:'Wok or large skillet, small nonstick skillet, knife, cutting board, fine grater, fork, 2 small bowls, spatula and two bowls for serving',
steps:[
[0,4,'Prep the aromatics','Peel and finely grate the garlic and ginger. Slice the spring onions, keeping the whites and greens apart.',[]],
[1,4,'Prep the carrot and rice','Peel and finely dice the carrot. Break up the rice with your fingers so no clumps remain.',[]],
[1,3,'Scramble the eggs','Beat the eggs with the salt. Heat 1 tsp of the oil in the small skillet over medium heat and softly scramble them. Tip onto a plate.',[1]],
[0,5,'Fry the vegetables','Heat the remaining oil in the wok over high heat. Stir-fry the carrot and spring onion whites for 2 minutes, then add the garlic, ginger and peas for 1 minute more.',[0,1],[1,'Start frying when @ has diced the carrot.']],
[1,2,'Mix the sauce','Stir the soy sauce and sesame oil together. Cut the lime into wedges and set out two bowls.',[2]],
[0,5,'Fry the rice','Add the rice to the wok and stir-fry until piping hot and starting to crisp in places.',[3]],
[1,2,'Toss and serve','Pour the sauce over the rice, add the eggs and toss for 1 minute. Scatter over the spring onion greens and sesame seeds and serve with lime.',[5,2,4],[5,'Add the sauce and eggs when @ says the rice is hot.']]
]},
{title:'Peanut Noodle Bowls',time:21,ingredients:['150 g dried udon or wholewheat noodles','200 g firm tofu','1 tbsp cornstarch','2 tbsp neutral oil','1 red bell pepper','½ cucumber','1 carrot','2 spring onions','2 tbsp smooth peanut butter','2 tbsp soy sauce','1 tbsp rice vinegar','1 tsp honey or maple syrup','1 garlic clove','1 lime','20 g roasted peanuts','10 g cilantro','1 pinch of salt','2 L water'],gear:'Large pot with lid, skillet, colander, knife, cutting board, fine grater, paper towels, small bowl, whisk or fork and two bowls',
steps:[
[0,9,'Boil the water and prep tofu','Bring 2 liters of water to a boil in a covered pot. Meanwhile pat the tofu dry, cut it into 2 cm cubes and toss with the cornstarch and salt.',[]],
[1,6,'Cut the vegetables','Wash the vegetables. Cut the pepper, cucumber and carrot into thin matchsticks and slice the spring onions.',[]],
[1,4,'Whisk the peanut sauce','Grate the garlic. Whisk it with the peanut butter, soy sauce, vinegar, honey, juice of half the lime and 3 tbsp warm water until smooth.',[1]],
[0,8,'Crisp the tofu','Heat the oil in the skillet over medium-high heat. Fry the tofu, turning every couple of minutes, until golden on all sides.',[0]],
[1,6,'Cook the noodles','Add the noodles to the boiling water and cook following the packet time. Drain and rinse briefly under warm water.',[0,2],[0,'Cook the noodles when @ says the water is boiling.']],
[0,2,'Chop the garnish','Roughly chop the peanuts and cilantro. Cut the remaining lime half into wedges.',[3]],
[1,3,'Toss the noodles','Toss the noodles with the peanut sauce and divide between two bowls. Arrange the vegetables on top.',[4]],
[0,2,'Top the bowls','Add the crispy tofu, peanuts and cilantro. Serve with the lime wedges.',[5,6],[6,'Top the bowls when @ has filled them.']]
]})
