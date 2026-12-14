import question from "../data/questions/question-1.json";
import { normalize } from "../lib/normalize";
import { redis } from "../lib/redis";
import {todayTaipei} from "../lib/date";
import {qkeys} from "../lib/keys";

const TTL = 60 * 60 * 24 * 3; //3 days

const date = process.argv[2] || todayTaipei();
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`bad date: ${date}`);

const aliasObj: Record<string, string> = {};
const canonicalObj: Record<string, string> = {};
const priorObj: Record<string, number> = {};
let totalPrior = 0;

for (const ans of question.answers) {
  for (const alias of [ans.canonical, ...ans.aliases]) {
    const normalized = normalize(alias);

    const exist = aliasObj[normalized];
    if (exist !== undefined && exist !== ans.id) {
      console.warn(`collision: "${normalized}" is both ${exist} and ${ans.id}`);
    }

    aliasObj[normalized] = ans.id;
  }
  canonicalObj[ans.id] = ans.canonical;
  priorObj[ans.id] = ans.prior;
  totalPrior += ans.prior;
}

const EPS = 1e-9;
if (totalPrior > 1 + EPS) throw new Error(`priors sum to ${totalPrior}, not 1`);

const k = qkeys(date, 1);
const tx = redis.multi();
tx.del(k.text, k.aliases, k.canonical, k.prior);
tx.set(k.text, question.question);
tx.hset(k.aliases, aliasObj); //plural, multiple aliases can map to the same answer id
tx.hset(k.canonical, canonicalObj); //sigular, only one canonical name per answer id
tx.hset(k.prior, priorObj); //sigular, only one prior per answer id
tx.expire(k.text, TTL); //expire in 3 days
tx.expire(k.aliases, TTL); //expire in 3 days
tx.expire(k.canonical, TTL); //expire in 3 days
tx.expire(k.prior, TTL); //expire in 3 days
await tx.exec();

console.log(`seeded ${k.aliases}: ${Object.keys(aliasObj).length} aliases`);
