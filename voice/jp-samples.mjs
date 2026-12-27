export const O = 'E:/Project AI/date-receipt/voice/output/';
export const lines = {
  rin: [['リンです。時計の修理をしています。火曜と土曜は、誰かのデート相手です。', 'calm, polite, neutral, clear'], ['お会いできて、うれしいです。今日は一日中、待っていました。', 'cheerful, bright smile, polished and rehearsed'], ['いいえ、私が見るのを忘れていました。…この一分は、誰にも雇われていません。お金、取らないでくださいね。', 'shy, hesitant, softer and slower, honest']],
  mina: [['あたし、ミーナ！朝は子どもに水泳を教えて、夕方は誰かの彼女。バランス最高でしょ？', 'playful, energetic'], ['うん…今のは、冗談じゃないよ。まだ拍手しないで。', 'shy, quiet, sincere, slower']],
  khwankhao: [['クワンカオです。孤独についての論文を書いています。先生に三回、突き返されました。', 'polite, earnest'], ['誰かに見られてるって気づいて、つい背筋を伸ばしちゃいました。…だめですね。', 'embarrassed, shy, softer']],
  jane: [['ジェーンよ。実物は、思ったより背が低いでしょ？みんなそう言うの。', 'dry, confident'], ['合わせてくれたのね。ありがとう。…手が、すごく震えてた。', 'shy, vulnerable, softer and slower']],
  nuan: [['ヌアンです。おたくの会社が、電車をまるごと借りたんですよ。今夜は、試しに走ってみましょう。', 'relaxed, gentle'], ['いいえ。毎晩、家の明かりが全部消えるのを見てるから…全部、私のものみたいな気がするんです。', 'wistful, tender, a little sad']],
};
const anime = (s) => `Japanese anime voice actress, ${s}, clean dry studio recording`;
export const styles = {
  mina: { a: anime('genki sporty girl, bright high cheerful voice, bouncy and loud, big grin'), b: anime('tomboyish older-sister type, warm lively mezzo voice, teasing and friendly'), c: anime('cute mischievous girl, sweet high voice, playful giggly tone, quick rhythm') },
  khwankhao: { a: anime('shy bookish girl with glasses, small soft high voice, gentle and timid'), b: anime('kuudere girl, flat calm quiet voice, deadpan, precise and slow'), c: anime('sweet dreamy girl, warm mellow voice, slow and kind, innocent') },
  jane: { a: anime('elegant grown-up boss lady, low smooth mature voice, confident and cool'), b: anime('tsundere office lady, sharp clear voice, crisp and proud, slightly impatient'), c: anime('graceful mature woman, rich warm alto voice, calm, amused and teasing') },
  nuan: { a: anime('cool boyish girl, low relaxed androgynous voice, laid back and kind'), b: anime('sleepy gentle girl, soft slow voice, calm like a lullaby'), c: anime('mysterious quiet young woman, clear low voice, serene, slightly melancholic') },
};
