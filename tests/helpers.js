const User=require('../src/models/User');const Category=require('../src/models/Category');const Product=require('../src/models/Product');
async function makeUser(overrides={}){return User.create({name:'Test Client',email:`client-${Date.now()}-${Math.random()}@example.test`,password:'Password123!',role:'client',...overrides});}
async function makeAdmin(){return makeUser({name:'Test Admin',email:`admin-${Date.now()}-${Math.random()}@example.test`,role:'admin'});}
async function makeProduct(stock=10,overrides={}){const category=await Category.create({name:`Category ${Date.now()} ${Math.random()}`,slug:`category-${Date.now()}-${Math.floor(Math.random()*1e8)}`});return Product.create({sku:`SKU-${Date.now()}-${Math.floor(Math.random()*1e8)}`,name:'Protein Powder',category:category._id,price:25.5,stock,...overrides});}
module.exports={makeUser,makeAdmin,makeProduct};
