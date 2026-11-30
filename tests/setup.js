const mongoose=require('mongoose');const {MongoMemoryReplSet}=require('mongodb-memory-server');
let replSet;
beforeAll(async()=>{replSet=await MongoMemoryReplSet.create({replSet:{count:1},binary:{version:process.env.MONGOMS_VERSION||'7.0.14'}});process.env.MONGODB_URI=replSet.getUri('nutrimarket_test');process.env.JWT_SECRET='test-secret-key-at-least-32-characters';process.env.NODE_ENV='test';await mongoose.connect(process.env.MONGODB_URI);},60000);
afterEach(async()=>{for(const collection of Object.values(mongoose.connection.collections)){await collection.deleteMany({});}});
afterAll(async()=>{await mongoose.disconnect();if(replSet)await replSet.stop();},30000);
