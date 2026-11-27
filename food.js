// Ingredient parsing, scaling, and nutrition estimates.
// FOODS rows: aliases | kcal,protein,carbs,fat,fiber,sugar,sodium(mg) per 100g | grams per cup | grams each
const FOODS_RAW = `
all-purpose flour,flour,plain flour,self-rising flour|364,10.3,76.3,1,2.7,0.3,2|125|
bread flour|361,12,72.5,1.7,2.4,0.3,2|127|
whole wheat flour|340,13.2,72,2.5,10.7,0.4,2|120|
almond flour|571,21,21,50,11,4,0|96|
cornstarch,corn starch|381,0.3,91,0.1,0.9,0,9|128|
cornmeal|370,8,79,3.6,7,0.6,35|157|
oats,rolled oats,oatmeal,quick oats|379,13,68,6.5,10,1,6|81|
sugar,granulated sugar,white sugar,caster sugar|387,0,100,0,0,100,1|200|
brown sugar,light brown sugar,dark brown sugar|380,0.1,98,0,0,97,28|220|
powdered sugar,icing sugar,confectioners sugar|389,0,100,0,0,98,2|120|
honey|304,0.3,82,0,0.2,82,4|340|
maple syrup|260,0,67,0.1,0,60,12|315|
corn syrup|286,0,78,0,0,78,62|328|
molasses|290,0,75,0.1,0,75,37|337|
baking soda|0,0,0,0,0,0,27360|220|
baking powder|53,0,28,0,0.2,0,10600|220|
yeast,active dry yeast,instant yeast|325,40,41,7.6,27,0,51|128|7
salt,sea salt,kosher salt,table salt|0,0,0,0,0,0,38758|292|
black pepper,pepper,ground pepper|251,10,64,3.3,25,0.6,20|116|
cinnamon|247,4,81,1.2,53,2.2,10|125|
vanilla extract,vanilla|288,0.1,12.7,0.1,0,12.7,9|208|
cocoa powder,cocoa,unsweetened cocoa|228,19.6,58,13.7,37,1.8,21|86|
chocolate chips,chocolate,semisweet chocolate,dark chocolate,milk chocolate|490,4.2,63,25,6,54,11|170|
butter,salted butter|717,0.9,0.1,81,0,0.1,643|227|
unsalted butter|717,0.9,0.1,81,0,0.1,11|227|
margarine|717,0.2,0.7,80,0,0,700|227|
olive oil,extra virgin olive oil|884,0,0,100,0,0,2|216|
vegetable oil,canola oil,oil,coconut oil,sesame oil,avocado oil,sunflower oil|884,0,0,100,0,0,0|218|
shortening|884,0,0,100,0,0,0|205|
milk,whole milk|61,3.2,4.8,3.3,0,5,43|244|
skim milk,nonfat milk|34,3.4,5,0.1,0,5,42|245|
2% milk|50,3.3,4.8,2,0,5,47|244|
almond milk|15,0.6,0.6,1.1,0.2,0,72|240|
oat milk|48,1,7,2.5,0.8,4,42|240|
coconut milk|197,2,2.8,21,0,2.8,13|240|
heavy cream,whipping cream,heavy whipping cream,cream,double cream|340,2.8,2.7,36,0,2.9,27|238|
half and half,half-and-half|131,3.1,4.3,11.5,0,4.1,61|242|
sour cream|198,2.4,4.6,19,0,3.4,31|230|
cream cheese|342,6,4,34,0,3.2,321|232|
yogurt,plain yogurt|61,3.5,4.7,3.3,0,4.7,46|245|
greek yogurt|73,10,3.9,1.9,0,3.6,34|227|
buttermilk|40,3.3,4.8,0.9,0,4.8,105|245|
sweetened condensed milk,condensed milk|321,7.9,54,8.7,0,54,127|306|
evaporated milk|134,6.8,10,7.6,0,10,106|252|
egg,eggs|143,12.6,0.7,9.5,0,0.4,142|243|50
egg white,egg whites|52,10.9,0.7,0.2,0,0.7,166|243|33
egg yolk,egg yolks|322,15.9,3.6,26.5,0,0.6,48|243|17
cheese,cheddar,cheddar cheese,shredded cheese,colby jack,monterey jack|403,23,3.1,33,0,0.5,653|113|28
mozzarella,mozzarella cheese|280,27.5,3.1,17,0,1.1,627|113|28
parmesan,parmesan cheese,parmigiano|431,38,4,29,0,0.9,1529|100|
feta,feta cheese|264,14,4,21,0,4,1116|150|
ricotta,ricotta cheese|174,11,3,13,0,0.3,84|246|
american cheese|371,18,5,31,0,4,1671||21
chicken breast,chicken breasts,chicken|120,22.5,0,2.6,0,0,45|140|200
chicken thigh,chicken thighs|121,19.7,0,4.1,0,0,95|140|110
ground beef,hamburger|254,17.2,0,20,0,0,66|225|
beef,steak,stew meat,chuck roast|187,19,0,12,0,0,57|225|
ground turkey|149,19.7,0,8.3,0,0,69|225|
turkey|114,23,0,1.5,0,0,55|140|
pork,pork chop,pork chops,pork loin,pork shoulder|143,21,0,6,0,0,62|225|150
bacon|417,13,1.4,40,0,0,833||28
sausage,italian sausage,breakfast sausage|301,12,2,27,0,1,749||75
ham|145,21,1.5,6,0,0,1200|140|28
pepperoni|504,19,1.2,46,0,0,1582||2
salmon|208,20,0,13,0,0,59||170
shrimp,prawns|85,20,0,0.5,0,0,119|145|
tuna|116,25.5,0,0.8,0,0,338|154|142
white fish,cod,tilapia|90,19,0,1.5,0,0,60||150
tofu|76,8,1.9,4.8,0.3,0.6,7|248|
rice,white rice,jasmine rice,basmati rice,long grain rice|365,7.1,80,0.7,1.3,0.1,5|185|
cooked rice|130,2.7,28,0.3,0.4,0,1|158|
brown rice|370,7.9,77,2.9,3.5,0.9,7|190|
quinoa|368,14,64,6,7,0,5|170|
pasta,spaghetti,penne,macaroni,noodles,fettuccine,linguine,rigatoni,rotini,lasagna noodles,egg noodles,elbow macaroni|371,13,75,1.5,3.2,2.7,6|100|
ramen,ramen noodles|440,10,60,17,2.4,1,1100||85
bread,white bread,sandwich bread|265,9,49,3.2,2.7,5,491||28
breadcrumbs,bread crumbs,panko|395,13,72,5.3,4.5,6,732|108|
tortilla,tortillas,flour tortilla,flour tortillas|306,8,50,8,3.5,2,600||45
corn tortilla,corn tortillas|218,5.7,45,2.9,6.3,0.9,45||26
graham crackers,graham cracker|430,6.7,77,10.6,3.4,24,457|84|14
marshmallows,marshmallow|318,1.8,81,0.2,0.1,58,80|50|7
potato,potatoes,russet potatoes,yukon gold potatoes|77,2,17,0.1,2.2,0.8,6|150|213
sweet potato,sweet potatoes|86,1.6,20,0.1,3,4.2,55|133|130
onion,onions,yellow onion,red onion,white onion,shallot,shallots|40,1.1,9.3,0.1,1.7,4.2,4|160|110
green onion,green onions,scallion,scallions|32,1.8,7.3,0.2,2.6,2.3,16|100|15
garlic,garlic cloves|149,6.4,33,0.5,2.1,1,17|136|3
carrot,carrots|41,0.9,9.6,0.2,2.8,4.7,69|128|61
celery|16,0.7,3,0.2,1.6,1.3,80|101|40
bell pepper,bell peppers,red pepper,green pepper,red bell pepper,green bell pepper|31,1,6,0.3,2.1,4.2,4|149|119
jalapeno,jalapenos,jalapeño|29,0.9,6.5,0.4,2.8,4.1,3|90|14
tomato,tomatoes,cherry tomatoes|18,0.9,3.9,0.2,1.2,2.6,5|180|123
diced tomatoes,crushed tomatoes,canned tomatoes|32,1.6,7,0.3,1.9,4.4,186|240|411
tomato sauce,marinara,marinara sauce,pasta sauce|50,1.5,8,1.5,2,6,450|250|680
tomato paste|82,4.3,19,0.5,4.1,12,59|262|170
spinach|23,2.9,3.6,0.4,2.2,0.4,79|30|
lettuce,romaine,mixed greens|15,1.4,2.9,0.2,1.3,0.8,28|47|
kale|35,2.9,4.4,1.5,4.1,1,53|21|
cabbage|25,1.3,5.8,0.1,2.5,3.2,18|89|
broccoli|34,2.8,6.6,0.4,2.6,1.7,33|91|
cauliflower|25,1.9,5,0.3,2,1.9,30|107|
zucchini|17,1.2,3.1,0.3,1,2.5,8|124|196
mushroom,mushrooms|22,3.1,3.3,0.3,1,2,5|70|18
corn|86,3.3,19,1.4,2,6.3,15|145|
peas|81,5.4,14.5,0.4,5.7,5.7,5|145|
green beans|31,1.8,7,0.2,2.7,3.3,6|110|
cucumber|15,0.7,3.6,0.1,0.5,1.7,2|119|300
avocado,avocados|160,2,8.5,14.7,6.7,0.7,7|150|150
lemon juice,lime juice|22,0.4,6.9,0.2,0.3,2.5,1|244|
lemon zest,lime zest,orange zest|47,1.5,16,0.3,10.6,4.2,6|96|
lemon,lemons|29,1.1,9.3,0.3,2.8,2.5,2||84
lime,limes|30,0.7,10.5,0.2,2.8,1.7,2||67
apple,apples|52,0.3,13.8,0.2,2.4,10.4,1|125|182
banana,bananas|89,1.1,22.8,0.3,2.6,12.2,1|150|118
strawberry,strawberries|32,0.7,7.7,0.3,2,4.9,1|152|12
blueberries|57,0.7,14.5,0.3,2.4,10,1|148|
raspberries|52,1.2,12,0.7,6.5,4.4,1|123|
orange,oranges|47,0.9,11.8,0.1,2.4,9.4,0||131
orange juice|45,0.7,10.4,0.2,0.2,8.4,1|248|
raisins|299,3.1,79,0.5,3.7,59,11|145|
black beans,kidney beans,beans,pinto beans,white beans,cannellini beans|91,6,16.6,0.3,6,0.3,240|172|260
chickpeas,garbanzo beans|139,7,22.5,2.6,6.4,0,246|164|260
lentils|352,24.6,63,1.1,10.7,2,6|192|
peanut butter|588,25,20,50,6,9.2,429|258|
nutella|539,6.3,57.5,31,5.4,56,41|296|
almonds|579,21,22,50,12.5,4.4,1|143|
walnuts|654,15,14,65,6.7,2.6,2|117|
pecans|691,9.2,14,72,9.6,4,0|109|
peanuts|567,26,16,49,8.5,4,18|146|
sesame seeds|573,17.7,23,50,11.8,0.3,11|144|
coconut,shredded coconut,coconut flakes|660,6.9,24,64,16,7.4,37|80|
jam,jelly,preserves|278,0.4,69,0.1,1,49,32|320|
soy sauce|53,8.1,4.9,0.6,0.8,0.4,5493|255|
mayonnaise,mayo|680,1,0.6,75,0,0.6,635|220|
ketchup|101,1,27,0.1,0.3,22,907|240|
mustard,dijon mustard,yellow mustard|60,3.7,5.8,3.3,4,0.9,1135|250|
bbq sauce,barbecue sauce|172,0.8,41,0.6,0.9,33,1027|286|
hot sauce|11,0.5,1.8,0.4,0.3,1.3,2643|240|
sriracha|93,1.9,19,0.9,2.2,15,2124|240|
worcestershire sauce|78,0,19.5,0,0,10,980|275|
fish sauce|35,5,3.6,0,0,3.6,7851|240|
salsa|36,1.5,7,0.2,1.9,4,430|259|
vinegar,white vinegar,apple cider vinegar,rice vinegar,red wine vinegar|18,0,0.04,0,0,0.04,2|239|
balsamic vinegar|88,0.5,17,0,0,15,23|255|
chicken broth,chicken stock,broth,stock,vegetable broth,vegetable stock,beef broth,beef stock|6,0.6,0.4,0.2,0,0.3,343|240|
water,ice,ice water,hot water,warm water|0,0,0,0,0,0,0|240|
paprika,smoked paprika|282,14,54,13,35,10,68|109|
cumin|375,18,44,22,10.5,2.3,168|96|
chili powder|282,13.5,50,14,35,7,1640|128|
oregano,basil,thyme,italian seasoning,rosemary,parsley,dill,bay leaf,bay leaves,sage,herbs|265,9,69,4.3,42,4,25|48|1
cilantro,fresh parsley,fresh basil,mint|23,2.1,3.7,0.5,2.8,0.9,46|16|
garlic powder|331,16.6,73,0.7,9,2.4,60|155|
onion powder|341,10,79,1,15,6.6,73|110|
ginger,ground ginger,fresh ginger|80,1.8,18,0.8,2,1.7,13|96|
nutmeg|525,6,49,36,21,3,16|112|
red pepper flakes,crushed red pepper,cayenne,cayenne pepper|318,12,57,17,27,10,30|85|
gelatin|335,86,0,0.1,0,0,196|150|
chia seeds,chia,chia seed|486,16.5,42,30.7,34.4,0,16|192|
flaxseed,flax seeds,flax seed,ground flaxseed,flax meal,flaxseed meal|534,18.3,29,42,27.3,1.6,30|130|
hemp seeds,hemp hearts|553,31.6,8.7,48.8,4,1.5,5|160|
pumpkin seeds,pepitas|559,30,10.7,49,6,1.4,7|129|
sunflower seeds|584,20.8,20,51.5,8.6,2.6,9|140|
poppy seeds|525,18,28,42,19.5,3,26|140|
cashews|553,18,30,44,3.3,5.9,12|137|
pistachios|560,20,27.5,45,10.6,7.7,1|123|
hazelnuts|628,15,16.7,61,9.7,4.3,0|135|
macadamia nuts,macadamia|718,7.9,13.8,75.8,8.6,4.6,5|134|
almond butter|614,21,19,56,10.3,4.4,7|256|
protein powder,whey protein,whey|380,78,8,5,0,4,300|100|30
granola|471,10,64,20,7,24,20|122|
cottage cheese|98,11,3.4,4.3,0,2.7,364|226|
goat cheese|364,22,2.5,30,0,2.5,515|150|
swiss cheese,swiss|380,27,1.4,30,0,0.3,192|108|28
provolone|351,25.6,2.1,26.6,0,0.6,876|132|28
brie|334,20.8,0.5,27.7,0,0.5,629|144|
blue cheese|353,21.4,2.3,28.7,0,0.5,1146|135|
mascarpone|429,4.6,4.6,44,0,3,40|240|
whipped cream,cool whip,whipped topping|257,3.2,12.5,22,0,8,40|60|
ice cream,vanilla ice cream|207,3.5,24,11,0.7,21,80|132|
chocolate syrup|279,2.1,65,1.1,2.6,50,72|300|
caramel,caramel sauce|382,4.6,77,8,0,65,245|300|
white chocolate,white chocolate chips|539,5.9,59,32,0.2,59,90|170|
frosting|400,0,64,16,0,58,180|240|
oreos,oreo,oreo cookies|480,5,69,20,3,38,370||11
cake mix,boxed cake mix|420,4,78,9,1,45,650||432
brownie mix|430,4.5,76,12,2.5,55,330||520
pancake mix,bisquick|380,8,72,6,2,10,1200|120|
oat flour|404,15,66,9,6.5,1,19|92|
coconut flour|443,17,60,13,39,20,250|112|
rice flour|366,6,80,1.4,2.4,0.1,0|158|
cream of tartar|258,0,61.5,0,0.2,0,52|240|
agave,agave nectar|310,0.1,76,0.5,0.2,68,4|336|
coconut sugar|375,1,92,0.5,0,80,40|150|
food coloring,food colouring,gel food coloring|0,0,0,0,0,0,0|240|
coffee,brewed coffee,espresso,cold brew|2,0.3,0,0,0,0,2|237|
tea,black tea,green tea|1,0,0.3,0,0,0,3|237|
matcha,matcha powder|324,30,39,5,38,0,6|120|
wine,white wine,red wine|83,0.1,2.6,0,0,0.6,5|236|
soda,cola,sprite|37,0,9.6,0,0,9,4|248|
sparkling water,club soda,seltzer|0,0,0,0,0,0,21|240|
lemonade|40,0.1,10.4,0,0,9.9,4|248|
apple juice|46,0.1,11.3,0.1,0.2,9.6,4|248|
coconut water|19,0.7,3.7,0.2,1.1,2.6,105|240|
coconut cream|330,3.6,6.7,34.7,2.2,0,4|240|
mango,mangoes|60,0.8,15,0.4,1.6,13.7,1|165|336
pineapple|50,0.5,13,0.1,1.4,10,1|165|
peach,peaches|39,0.9,9.5,0.3,1.5,8.4,0|154|150
pear,pears|57,0.4,15,0.1,3.1,9.8,1|140|178
grapes|69,0.7,18,0.2,0.9,15.5,2|151|5
cherries,cherry|63,1.1,16,0.2,2.1,12.8,0|154|8
blackberries|43,1.4,9.6,0.5,5.3,4.9,1|144|
berries,mixed berries,frozen berries|50,0.7,12,0.3,3,8,1|145|
cranberries,fresh cranberries|46,0.5,12,0.1,3.6,4,2|100|
dried cranberries,craisins|308,0.2,82,1.4,5.3,65,5|120|
dates,medjool dates|277,1.8,75,0.2,6.7,66,1|147|24
kiwi|61,1.1,14.7,0.5,3,9,3|180|69
watermelon|30,0.6,7.6,0.2,0.4,6.2,1|152|
pumpkin puree,pumpkin,canned pumpkin|34,1.1,8,0.3,2.9,3.3,5|245|425
applesauce,apple sauce|42,0.2,11,0.1,1.1,9.4,2|244|
eggplant|25,1,5.9,0.2,3,3.5,2|82|458
asparagus|20,2.2,3.9,0.1,2.1,1.9,2|134|16
brussels sprouts|43,3.4,9,0.3,3.8,2.2,25|88|19
butternut squash,squash|45,1,11.7,0.1,2,2.2,4|140|
beets,beet|43,1.6,9.6,0.2,2.8,6.8,78|136|82
edamame|121,11.9,8.9,5.2,5.2,2.2,6|155|
olives,black olives,kalamata olives|115,0.8,6,10.7,3.2,0,735|134|4
pickles,pickle|11,0.3,2.3,0.2,1.2,1.3,808|143|35
kimchi|15,1.1,2.4,0.5,1.6,1.1,498|150|
nori,seaweed|35,5.8,5.1,0.3,0.3,0.5,48||3
radishes,radish|16,0.7,3.4,0.1,1.6,1.9,39|116|5
arugula|25,2.6,3.7,0.7,1.6,2.1,27|20|
lamb|282,16.6,0,23.4,0,0,59|225|
ground pork|263,16.9,0,21.2,0,0,56|225|
chorizo|455,24,1.9,38,0,0,1235|225|
hot dogs,hot dog|290,10,4,26,0,1.5,1090||45
deli turkey,deli meat,lunch meat|104,17,4,1.7,0,3,1015||28
rotisserie chicken,cooked chicken,shredded chicken|190,27,0,8.3,0,0,300|140|
tempeh|192,20,7.6,10.8,0,0,9|166|
couscous|376,12.8,77,0.6,5,0,10|173|
barley|354,12.5,73.5,2.3,17.3,0.8,12|200|
bagel,bagels|257,10,50,1.7,2.2,5,445||105
english muffin,english muffins|227,8.9,44,1.7,3.6,3.5,425||57
hamburger buns,hot dog buns,buns,burger buns|279,9.5,50,4.3,2.1,6.6,480||52
pita,pita bread|275,9.1,55.7,1.2,2.2,1.3,536||60
naan|310,9,50,8,2,5,560||90
pizza dough|250,8,48,3,2,1,500||450
pie crust|470,5,52,27,1.5,4,500||200
puff pastry|558,7.4,45.7,38.5,1.5,0.7,253||245
crackers,saltines,ritz|421,9.5,71,8.6,3,1.5,1000||3
potato chips,chips|536,7,53,35,4.4,0.3,525|28|
tortilla chips|489,7,63,24,4.8,1,330|28|
pretzels|380,10,80,2.6,3,2.8,1240|45|
popcorn|387,13,78,4.5,15,0.9,8|8|
ranch,ranch dressing|430,1.4,6,44,0,4.7,900|240|
teriyaki sauce,teriyaki|89,5.9,15.6,0,0.1,14,3833|255|
hoisin sauce,hoisin|220,3.3,44,3.4,2.8,27,1600|255|
oyster sauce|51,1.4,11,0.3,0.3,0,2733|255|
pesto|380,5,6,38,1.5,1,600|255|
alfredo sauce,alfredo|180,3,4,17,0,1,600|250|
hummus|166,7.9,14.3,9.6,6,0.3,379|246|
guacamole|155,2,8.6,14,6,1,240|240|
tahini|595,17,21,54,9.3,0.5,115|240|
miso,miso paste|198,12,26,6,5.4,6.2,3728|275|
turmeric|312,9.7,67,3.3,22.7,3.2,27|150|
allspice,ground cloves,cardamom,pumpkin pie spice,apple pie spice,garam masala|290,6,70,8,25,5,80|100|
curry powder|325,14,56,14,53,2.8,52|100|
`;

const FOODS = FOODS_RAW.trim().split('\n').map(line => {
  const [names, n, cup, each] = line.split('|');
  const v = n.split(',').map(Number);
  return { names: names.split(',').map(s => s.trim()), per100: v, cup: +cup || 0, each: +each || 0 };
});
const FOOD_MATCHERS = FOODS.flatMap(f => f.names.map(a => ({
  f, len: a.length,
  re: new RegExp('(^|[^a-z])' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(e?s)?(?![a-z])'),
}))).sort((a, b) => b.len - a.len);

// ---------- quantities ----------
const UF = { '½': .5, '⅓': 1/3, '⅔': 2/3, '¼': .25, '¾': .75, '⅛': .125, '⅜': .375, '⅝': .625, '⅞': .875, '⅕': .2 };
const UFC = '½⅓⅔¼¾⅛⅜⅝⅞⅕';
const NUM = `(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?(?:\\s*[${UFC}])?|[${UFC}])`;
const QTY_RE = new RegExp(`^(\\s*)(${NUM})(?:(\\s*(?:-|–|to)\\s*)(${NUM}))?`);

function toNum(s){
  s = s.trim();
  let total = 0;
  const u = s.match(new RegExp(`[${UFC}]`));
  if (u) { total += UF[u[0]]; s = s.replace(u[0], '').trim(); }
  if (!s) return total;
  const parts = s.split(/\s+/);
  for (const p of parts) {
    if (p.includes('/')) { const [a, b] = p.split('/').map(Number); total += b ? a / b : 0; }
    else total += parseFloat(p) || 0;
  }
  return total;
}

function parseQty(line){
  const m = line.match(QTY_RE);
  if (!m) return null;
  const a = toNum(m[2]), b = m[4] ? toNum(m[4]) : null;
  return { lead: m[1], a, b, sep: m[3] || '', rest: line.slice(m[0].length) };
}

const NICE = [[0, ''], [1/8, '⅛'], [1/4, '¼'], [1/3, '⅓'], [3/8, '⅜'], [1/2, '½'], [5/8, '⅝'], [2/3, '⅔'], [3/4, '¾'], [7/8, '⅞'], [1, '']];
function fmtQty(x, metric){
  if (metric) return x >= 10 ? String(Math.round(x)) : String(Math.round(x * 10) / 10);
  if (x >= 20) return String(Math.round(x));
  let whole = Math.floor(x), frac = x - whole;
  let best = NICE[0];
  for (const n of NICE) if (Math.abs(n[0] - frac) < Math.abs(best[0] - frac)) best = n;
  if (best[0] === 1) { whole++; best = NICE[0]; }
  if (!whole && !best[1]) return String(Math.round(x * 100) / 100);
  return (whole ? whole : '') + best[1];
}

function scaleLine(line, s){
  if (s === 1) return line;
  const q = parseQty(line);
  if (!q) return line;
  const metric = /^\s*(g|grams?|kg|ml|l|liters?|litres?)\b/i.test(q.rest);
  const a = fmtQty(q.a * s, metric);
  const b = q.b != null ? q.sep + fmtQty(q.b * s, metric) : '';
  const top = (q.b != null ? q.b : q.a) * s;
  const rest = q.rest.replace(/^(\s+)(cup|tablespoon|teaspoon|clove|stick|can|slice|pound|ounce|pinch|dash)(e?s)?(?![a-z])/i,
    (m, sp, word) => sp + word + (top > 1 ? (/(ch|sh)$/i.test(word) ? 'es' : 's') : ''));
  return q.lead + a + b + rest;
}

// ---------- units ----------
const UNIT_RE = /^\s*(fl\.?\s*oz|cups?|c\.|tablespoons?|tbsps?|tbs|tbl|teaspoons?|tsps?|grams?|g|kilograms?|kg|ounces?|oz|pounds?|lbs?|ml|milliliters?|millilitres?|liters?|litres?|l|pinch(?:es)?|dash(?:es)?|sticks?|cloves?|slices?|pieces?|cans?|jars?|box(?:es)?|scoops?|quarts?|qt|pints?|pt|gallons?|heads?|bunch(?:es)?|handfuls?|packages?|pkgs?|T|t|c)(?![a-z])\.?/i;
const SIZE_RE = /^\s*(large|medium|small|whole|extra[- ]large|big)(?![a-z])/i;
const VOL = { tsp: 5, tbsp: 15, cup: 240, floz: 30, ml: 1, l: 1000, qt: 946, pt: 473, gal: 3785, pinch: 0.31, dash: 0.62 };
const WT = { g: 1, kg: 1000, oz: 28.35, lb: 453.6 };

function unitKey(raw){
  const u = raw.toLowerCase().replace(/\.$/, '').replace(/\s+/g, '');
  if (raw === 'T') return 'tbsp';
  if (raw === 't') return 'tsp';
  if (/^fl\.?oz$/.test(u)) return 'floz';
  if (/^(cups?|c)$/.test(u)) return 'cup';
  if (/^(tablespoons?|tbsps?|tbs|tbl)$/.test(u)) return 'tbsp';
  if (/^(teaspoons?|tsps?)$/.test(u)) return 'tsp';
  if (/^(grams?|g)$/.test(u)) return 'g';
  if (/^(kilograms?|kg)$/.test(u)) return 'kg';
  if (/^(ounces?|oz)$/.test(u)) return 'oz';
  if (/^(pounds?|lbs?)$/.test(u)) return 'lb';
  if (/^(ml|millilit(er|re)s?)$/.test(u)) return 'ml';
  if (/^(l|lit(er|re)s?)$/.test(u)) return 'l';
  if (/^pinch/.test(u)) return 'pinch';
  if (/^dash/.test(u)) return 'dash';
  if (/^sticks?$/.test(u)) return 'stick';
  if (/^(cans?|jars?|box(es)?)$/.test(u)) return 'can';
  if (/^scoops?$/.test(u)) return 'each';
  if (/^(quarts?|qt)$/.test(u)) return 'qt';
  if (/^(pints?|pt)$/.test(u)) return 'pt';
  if (/^gallons?$/.test(u)) return 'gal';
  if (/^(cloves?|slices?|pieces?)$/.test(u)) return 'each';
  return 'unknown'; // heads, bunches, handfuls, packages
}

function matchFood(text){
  const t = ' ' + text.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9%\s,-]/g, ' ') + ' ';
  for (const m of FOOD_MATCHERS) if (m.re.test(t)) return m.f;
  return null;
}

// returns grams of food or null
function gramsFor(food, qty, unit){
  if (!unit) return food.each ? qty * food.each : null;
  if (WT[unit]) return qty * WT[unit];
  if (VOL[unit]) return qty * VOL[unit] * (food.cup ? food.cup / 240 : 1);
  if (unit === 'stick') return qty * 113;
  if (unit === 'can') return qty * (food.each || 400);
  if (unit === 'each') return food.each ? qty * food.each : null;
  return null;
}

const NKEYS = ['calories', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'sodium'];

// "2 tbsp chia seeds, divided" -> { qty: 2, unit: 'tbsp', unitText: 'tbsp', name: 'chia seeds' }
function parseLine(line){
  const q = parseQty(line);
  if (!q) return { qty: null, unit: null, unitText: '', name: line.trim() };
  let rest = q.rest, unit = null, unitText = '';
  rest = rest.replace(/^\s*\([^)]*\)/, '');
  rest = rest.replace(SIZE_RE, '');
  const um = rest.match(UNIT_RE);
  if (um) { unit = unitKey(um[1]); unitText = um[1]; rest = rest.slice(um[0].length); }
  rest = rest.replace(/^\s*of\s+/i, '');
  const name = rest.replace(/\([^)]*\)/g, ' ').split(',')[0].replace(/\s+/g, ' ').trim();
  return { qty: q.b != null ? (q.a + q.b) / 2 : q.a, unit, unitText, name };
}

// what family a unit belongs to, and how big it is inside that family
function unitAmount(unit){
  if (VOL[unit]) return ['ml', VOL[unit]];
  if (WT[unit]) return ['g', WT[unit]];
  if (unit === 'stick') return ['g', 113];
  if (unit === 'can') return ['can', 1];
  if (!unit || unit === 'each') return ['each', 1];
  return null;
}

// her own ingredients: { name, amount: "1 tbsp", n: {calories,...} } — nutrition is for that amount
let CUSTOM_FOODS = [];
function customMatch(text){
  const t = ' ' + text.toLowerCase() + ' ';
  return CUSTOM_FOODS
    .map(c => ({ c, len: c.name.length, re: new RegExp('(^|[^a-z])' + c.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(e?s)?(?![a-z])') }))
    .sort((a, b) => b.len - a.len)
    .find(m => m.re.test(t))?.c || null;
}
function customMultiplier(c, qty, unit){
  const p = parseLine(c.amount || '1');
  const a = unitAmount(unit), b = unitAmount(p.unit);
  if (!a || !b || a[0] !== b[0] || !p.qty) return null;
  return (qty * a[1]) / (p.qty * b[1]);
}

function estimateNutrition(lines, servings){
  const sum = NKEYS.map(() => 0);
  const missed = [];
  for (const line of lines) {
    if (/:\s*$/.test(line) || /^#/.test(line)) continue;
    const p = parseLine(line);
    if (p.qty == null || p.unit === 'unknown') { missed.push(line); continue; }
    const custom = customMatch(p.name);
    if (custom) {
      const mult = customMultiplier(custom, p.qty, p.unit);
      if (mult == null) { missed.push(line); continue; }
      NKEYS.forEach((k, i) => { sum[i] += (parseFloat(custom.n?.[k]) || 0) * mult; });
      continue;
    }
    const food = matchFood(p.name);
    if (!food) { missed.push(line); continue; }
    const g = gramsFor(food, p.qty, p.unit);
    if (g == null) { missed.push(line); continue; }
    food.per100.forEach((v, i) => { sum[i] += v * g / 100; });
  }
  const per = Math.max(1, servings || 1);
  const out = {};
  NKEYS.forEach((k, i) => {
    const v = sum[i] / per;
    out[k] = (k === 'calories' || k === 'sodium' || v >= 10) ? String(Math.round(v)) : String(Math.round(v * 10) / 10);
  });
  return { nutrition: out, missed };
}
