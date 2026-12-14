import { rarity, getTierFor } from "../lib/score";
console.log(getTierFor(rarity(0, 0, 0.005)));   // expect 小眾
console.log(getTierFor(rarity(0, 0, 0.12)));    // expect 常見