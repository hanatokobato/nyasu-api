import { CardFields } from '../ai/cardText';

export interface Skill {
  key: string;
  name: string;
  fields: CardFields;
  // What the skill does in the Pokémon games. In our battles, every skill is
  // one hit.
  effect: { sentence: string; translate: string };
}

// The word is the skill's name in small letters: "take down" is the skill Take
// Down, with the key "take-down", also the name of its sound on the site.
const skill = (
  word: string,
  translate: string,
  spelling: string,
  effect: string,
  effectTranslate: string,
  sentence: string,
  sentenceTranslate: string
): Skill => ({
  key: word.replace(' ', '-'),
  name: word.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()),
  fields: {
    word,
    translate,
    spelling,
    example: { sentence, translate: sentenceTranslate },
  },
  effect: { sentence: effect, translate: effectTranslate },
});

// Skill names as English words to learn (SPEC-pokemon-skills.md). The example is
// a trainer talking to their Pokémon, and the meaning is the word's meaning in
// that example. Many Pokémon share a skill, so the example names none. The
// spelling follows the accent of the word's recording. No two meanings may read
// alike, because they can be answers to one question. What a skill does comes
// from PokeAPI's data, in our own words.
export const SKILLS: readonly Skill[] = [
  skill(
    'absorb',
    '(v) hút, hấp thụ',
    '/əbˈzɔːrb/',
    'It sucks energy out of the enemy and gets some health back.',
    'Hút năng lượng của đối thủ và hồi lại một ít máu.',
    'Stay close and **absorb** its energy like a sponge!',
    'Áp sát rồi hút năng lượng của nó như miếng bọt biển đi!'
  ),
  skill(
    'acid',
    '(n) a-xít',
    '/ˈæsɪd/',
    'It sprays strong acid at the enemies. Their defense may get weaker.',
    'Phun a-xít mạnh vào đối thủ, có thể làm phòng thủ của chúng yếu đi.',
    'Spray your **acid** on its armor and burn a hole in it!',
    'Phun a-xít lên lớp giáp của nó, đốt thủng một lỗ đi!'
  ),
  skill(
    'agility',
    '(n) sự nhanh nhẹn',
    '/əˈdʒɪləti/',
    'It relaxes its body and becomes much faster.',
    'Thả lỏng cơ thể và trở nên nhanh hơn nhiều.',
    "It's strong but slow, so use your speed and **agility** to win!",
    'Nó khỏe nhưng chậm, nên hãy dùng tốc độ và sự nhanh nhẹn để thắng!'
  ),
  skill(
    'amnesia',
    '(n) chứng mất trí nhớ',
    '/æmˈniːʒə/',
    'It empties its mind and forgets its worries. Some attacks then hurt it much less.',
    'Để đầu óc trống rỗng, quên hết lo lắng. Sau đó một số đòn gây ít sát thương hơn nhiều.',
    'Forget all your worries, as if you had **amnesia**!',
    'Hãy quên hết mọi lo lắng, như thể bị mất trí nhớ vậy!'
  ),
  skill(
    'astonish',
    '(v) làm kinh ngạc',
    '/əˈstɑːnɪʃ/',
    'It attacks with a sudden loud shout. The enemy may miss its turn.',
    'Bất ngờ hét to rồi tấn công, có thể làm đối thủ mất lượt.',
    'Surprise it! Jump out with a loud shout to **astonish** it!',
    'Làm nó bất ngờ đi! Nhảy ra hét thật to để nó kinh ngạc!'
  ),
  skill(
    'barrier',
    '(n) rào chắn',
    '/ˈbæriər/',
    'It puts up a strong wall. Its defense goes up a lot.',
    'Dựng lên một bức tường chắc chắn, phòng thủ tăng mạnh.',
    'Put up a **barrier** as hard as a wall, so nothing gets through!',
    'Dựng một rào chắn cứng như tường để không gì lọt qua được!'
  ),
  skill(
    'bite',
    '(v) cắn',
    '/baɪt/',
    'It bites the enemy with very sharp teeth. The enemy may miss its turn.',
    'Dùng răng rất sắc cắn đối thủ, có thể làm đối thủ mất lượt.',
    "Use your teeth to **bite** its tail, and don't let go!",
    'Dùng răng cắn vào đuôi nó và đừng nhả ra!'
  ),
  skill(
    'blizzard',
    '(n) trận bão tuyết',
    '/ˈblɪzərd/',
    'It hits the enemies with a wild snowstorm. They may freeze.',
    'Gọi bão tuyết dữ dội ập vào đối thủ, có thể làm chúng đóng băng.',
    'Cover the whole field in snow and ice with a **blizzard**!',
    'Dùng một trận bão tuyết phủ kín cả sân đấu bằng băng tuyết đi!'
  ),
  skill(
    'block',
    '(v) chắn, cản lối',
    '/blɑːk/',
    "It opens its arms wide, so the enemy can't run away.",
    'Dang rộng tay cản đường, đối thủ không thể bỏ chạy.',
    'It wants to run away, so stand at the door and **block** its way!',
    'Nó muốn bỏ chạy, hãy đứng ở cửa và chắn đường nó!'
  ),
  skill(
    'bounce',
    '(v) nảy lên',
    '/baʊns/',
    'It jumps very high, then lands on the enemy in the next turn. The enemy may become unable to move.',
    'Nhảy lên thật cao, lượt sau rơi xuống đầu đối thủ, có thể làm đối thủ tê liệt.',
    'Jump up and down like a ball and **bounce** over its head!',
    'Nhảy lên nhảy xuống như quả bóng và nảy qua đầu nó đi!'
  ),
  skill(
    'bubble',
    '(n) bong bóng',
    '/ˈbʌbəl/',
    'It blows lots of bubbles at the enemies. They may become slower.',
    'Phun thật nhiều bong bóng vào đối thủ, có thể làm chúng chậm lại.',
    'Blow a big **bubble** of water and pop it in its face!',
    'Thổi một bong bóng nước thật to rồi cho nó vỡ vào mặt đối thủ!'
  ),
  skill(
    'bulk up',
    '(phr) tăng cơ',
    '/ˌbʌlk ˈʌp/',
    'It makes its muscles bigger. Its attack and defense go up.',
    'Gồng cho cơ bắp to lên, sức tấn công và phòng thủ đều tăng.',
    'Make your muscles bigger! You must **bulk up** to beat this one!',
    'Làm cơ bắp to lên! Phải tăng cơ mới thắng được con này!'
  ),
  skill(
    'charge',
    '(v) sạc điện',
    '/tʃɑːrdʒ/',
    'It stores electricity. Its electric attack in the next turn is stronger.',
    'Tích điện trong người. Đòn hệ Điện ở lượt sau sẽ mạnh hơn.',
    'Your power is low, so **charge** your body with electricity first!',
    'Năng lượng sắp hết rồi, hãy sạc đầy điện cho cơ thể trước đã!'
  ),
  skill(
    'charm',
    '(n) sức quyến rũ',
    '/tʃɑːrm/',
    "It looks at the enemy in a cute way. The enemy's attacks become much weaker.",
    'Nhìn đối thủ thật dễ thương, làm đòn đánh của đối thủ yếu đi nhiều.',
    "Smile and use your **charm**, so it won't want to hurt you!",
    'Cười lên và dùng sức quyến rũ để nó không nỡ làm đau cậu!'
  ),
  skill(
    'confusion',
    '(n) sự bối rối',
    '/kənˈfjuːʒən/',
    'It hits the enemy with the power of its mind. The enemy may get confused.',
    'Dùng sức mạnh tinh thần đánh đối thủ, có thể làm đối thủ bị rối loạn.',
    'Make its head spin, and in its **confusion** it will hit itself!',
    'Làm đầu óc nó quay cuồng, trong lúc bối rối nó sẽ tự đánh mình!'
  ),
  skill(
    'counter',
    '(v) phản đòn',
    '/ˈkaʊntə/',
    'If the enemy hits it with a body attack, it hits back twice as hard.',
    'Nếu bị đối thủ đánh trực tiếp, nó đánh trả mạnh gấp đôi.',
    'Let it hit you first, then **counter** with an even harder punch!',
    'Cứ để nó đánh trước, rồi phản đòn bằng một cú đấm còn mạnh hơn!'
  ),
  skill(
    'crunch',
    '(v) nhai rào rạo',
    '/krʌntʃ/',
    "It crushes the enemy with its sharp teeth. The enemy's defense may go down.",
    'Dùng răng sắc nghiến đối thủ, có thể làm giảm phòng thủ của đối thủ.',
    'Let me hear you **crunch** its hard shell like a potato chip!',
    'Cho tôi nghe tiếng cậu nhai rào rạo cái vỏ cứng của nó như khoai tây lát nào!'
  ),
  skill(
    'detect',
    '(v) phát hiện',
    '/dɪˈtekt/',
    'It sees every attack coming, so nothing can hit it this turn.',
    'Nhìn thấu mọi đòn đánh, nên lượt này không đòn nào trúng được.',
    'Use your eyes and ears to **detect** its attack before it comes!',
    'Dùng mắt và tai để phát hiện đòn của nó trước khi nó ra tay!'
  ),
  skill(
    'dig',
    '(v) đào',
    '/dɪɡ/',
    'It goes under the ground, then attacks in the next turn.',
    'Chui xuống lòng đất, rồi lượt sau mới tấn công.',
    'Quick, **dig** a hole in the ground and hide in it!',
    'Nhanh lên, đào một cái hố dưới đất rồi trốn vào đó!'
  ),
  skill(
    'disable',
    '(v) vô hiệu hóa',
    '/dɪsˈeɪbəl/',
    "The enemy can't use its last skill again for four turns.",
    'Trong bốn lượt, đối thủ không dùng lại được kỹ năng vừa dùng.',
    'Switch it off! If you **disable** its fire skill, we are safe!',
    'Tắt nó đi! Nếu cậu vô hiệu hóa kỹ năng lửa của nó thì ta sẽ an toàn!'
  ),
  skill(
    'dive',
    '(v) lặn',
    '/daɪv/',
    'It goes deep under the water, then attacks in the next turn.',
    'Lặn sâu xuống nước, rồi lượt sau mới tấn công.',
    'Jump into the lake and **dive** deep under the water!',
    'Nhảy xuống hồ và lặn thật sâu dưới nước đi!'
  ),
  skill(
    'earthquake',
    '(n) trận động đất',
    '/ˈɜːrθkweɪk/',
    'It shakes the ground and hits every Pokémon around it.',
    'Làm rung chuyển mặt đất, đánh trúng mọi Pokémon xung quanh.',
    'Shake the ground under its feet with a big **earthquake**!',
    'Làm rung mặt đất dưới chân nó bằng một trận động đất lớn đi!'
  ),
  skill(
    'ember',
    '(n) cục than hồng',
    '/ˈembər/',
    'It shoots small flames at the enemy. The enemy may get burned.',
    'Bắn những ngọn lửa nhỏ vào đối thủ, có thể làm đối thủ bị bỏng.',
    'Spit a hot **ember** at it, like a piece of burning coal!',
    'Phun vào nó một cục than hồng, như mẩu than đang cháy!'
  ),
  skill(
    'encore',
    '(n) tiết mục diễn thêm',
    '/ˈɑːnkɔːr/',
    'It makes the enemy use the same skill again for three turns.',
    'Bắt đối thủ dùng lại đúng kỹ năng vừa rồi trong ba lượt.',
    'What a show! Clap and ask for an **encore**, so it does it again!',
    'Màn diễn hay quá! Vỗ tay đòi một tiết mục diễn thêm để nó làm lại đi!'
  ),
  skill(
    'endure',
    '(v) chịu đựng',
    '/ɪnˈdʊr/',
    "Even a very strong attack can't knock it out this turn.",
    'Lượt này, dù trúng đòn mạnh đến đâu cũng không bị hạ gục.',
    'I know it hurts, but **endure** the pain and stay on your feet!',
    'Tôi biết là đau, nhưng hãy chịu đựng và đứng vững!'
  ),
  skill(
    'explosion',
    '(n) vụ nổ',
    '/ɪkˈsploʊʒən/',
    'It explodes and hits everything around it. Then it faints.',
    'Phát nổ, đánh trúng mọi thứ xung quanh, rồi ngất đi.',
    'Boom! Fill the field with fire and smoke in one big **explosion**!',
    'Bùm! Làm cả sân đấu ngập lửa và khói bằng một vụ nổ lớn đi!'
  ),
  skill(
    'flail',
    '(v) vung vẩy loạn xạ',
    '/fleɪl/',
    'It swings its body around wildly. The less health it has, the harder it hits.',
    'Vùng vẫy loạn xạ để tấn công. Càng ít máu, đòn đánh càng mạnh.',
    "Don't give up! Just **flail** your body wildly in every direction!",
    'Đừng bỏ cuộc! Cứ vung vẩy loạn xạ về mọi hướng đi!'
  ),
  skill(
    'flash',
    '(n) ánh sáng lóe lên',
    '/flæʃ/',
    "It makes a bright light. The enemy can't see well and misses more often.",
    'Phát ra ánh sáng chói, làm đối thủ khó nhìn và dễ đánh trượt hơn.',
    'Make a bright **flash** of light, so it has to close its eyes!',
    'Tạo một ánh sáng lóe lên để nó phải nhắm mắt lại đi!'
  ),
  skill(
    'flatter',
    '(v) nịnh',
    '/ˈflætər/',
    "It says sweet words that confuse the enemy, but they also make the enemy's special attacks stronger.",
    'Nói lời ngon ngọt làm đối thủ rối loạn, nhưng đòn đặc biệt của đối thủ lại mạnh lên.',
    "Say nice things that aren't true! Just **flatter** it and smile!",
    'Nói những lời hay ho không có thật đi! Cứ nịnh nó và mỉm cười!'
  ),
  skill(
    'growl',
    '(v) gầm gừ',
    '/ɡraʊl/',
    "It growls at the enemy. The enemy's attacks become weaker.",
    'Gầm gừ với đối thủ, làm đòn đánh của đối thủ yếu đi.',
    'Show your teeth and **growl** at it like an angry dog!',
    'Nhe răng ra và gầm gừ với nó như một con chó đang giận đi!'
  ),
  skill(
    'growth',
    '(n) sự phát triển',
    '/ɡroʊθ/',
    'Its body suddenly grows. Its attacks become stronger.',
    'Cơ thể bỗng lớn vọt lên, các đòn tấn công mạnh hơn.',
    'The sun is good for your **growth**, so stand there and get taller!',
    'Nắng tốt cho sự phát triển của cậu, hãy đứng đó mà cao lên nào!'
  ),
  skill(
    'gust',
    '(n) cơn gió giật',
    '/ɡʌst/',
    'It makes a strong wind with its wings and hits the enemy.',
    'Đập cánh tạo gió mạnh đánh vào đối thủ.',
    'Move your wings and push it back with a sudden **gust** of wind!',
    'Vỗ cánh đi, dùng một cơn gió giật bất ngờ đẩy lùi nó!'
  ),
  skill(
    'harden',
    '(v) làm cứng lại',
    '/ˈhɑːdən/',
    'It makes its whole body stiff and hard. Its defense goes up.',
    'Làm cả cơ thể cứng lại, phòng thủ tăng lên.',
    "Your body is still soft, so **harden** it until it's like a rock!",
    'Người cậu còn mềm lắm, hãy làm nó cứng lại như đá đi!'
  ),
  skill(
    'heat wave',
    '(n) đợt nắng nóng',
    '/ˈhiːt weɪv/',
    'It blows very hot air at the enemies. They may get burned.',
    'Thổi hơi rất nóng vào đối thủ, có thể làm chúng bị bỏng.',
    'Make it sweat! Turn this cold day into a **heat wave**!',
    'Làm nó toát mồ hôi đi! Biến ngày lạnh này thành một đợt nắng nóng!'
  ),
  skill(
    'helping hand',
    '(n) sự giúp đỡ',
    '/ˌhelpɪŋ ˈhænd/',
    "It helps a friend in the battle. The friend's attack becomes stronger.",
    'Giúp đồng đội trong trận, làm đòn đánh của đồng đội mạnh hơn.',
    "Your friend can't win alone, so give it a **helping hand**!",
    'Bạn cậu không thắng một mình được, hãy ra giúp một tay đi!'
  ),
  skill(
    'hurricane',
    '(n) cơn bão lớn',
    '/ˈhʌrɪkeɪn/',
    'It hits the enemy with a wild storm wind. The enemy may get confused.',
    'Dùng gió bão dữ dội đánh đối thủ, có thể làm đối thủ bị rối loạn.',
    'Bring wind and rain from the sea, and hit it with a **hurricane**!',
    'Gọi gió và mưa từ biển về, đánh nó bằng một cơn bão lớn đi!'
  ),
  skill(
    'hypnosis',
    '(n) thuật thôi miên',
    '/hɪpˈnoʊsɪs/',
    "It controls the enemy's mind and makes it fall into a deep sleep.",
    'Điều khiển tâm trí đối thủ, làm đối thủ ngủ thật say.',
    'Look into its eyes and use **hypnosis** to make it sleep!',
    'Nhìn vào mắt nó và dùng thuật thôi miên cho nó ngủ đi!'
  ),
  skill(
    'last resort',
    '(n) biện pháp cuối cùng',
    '/ˌlɑːst rɪˈzɔːt/',
    'This attack is very strong, but it works only after all the other skills have been used.',
    'Đòn này rất mạnh, nhưng chỉ dùng được khi đã dùng hết các kỹ năng khác.',
    'Nothing else works, so use your strongest attack as a **last resort**!',
    'Không còn cách nào khác, hãy dùng đòn mạnh nhất làm biện pháp cuối cùng!'
  ),
  skill(
    'lick',
    '(v) liếm',
    '/lɪk/',
    'It licks the enemy with its long tongue. The enemy may become unable to move.',
    'Dùng lưỡi dài liếm đối thủ, có thể làm đối thủ tê liệt.',
    'Put out your long tongue and **lick** its face!',
    'Thè cái lưỡi dài ra và liếm mặt nó đi!'
  ),
  skill(
    'lunge',
    '(v) lao tới',
    '/lʌndʒ/',
    "It jumps at the enemy with all its power. The enemy's attacks become weaker.",
    'Dồn toàn lực lao vào đối thủ, làm đòn đánh của đối thủ yếu đi.',
    'Reach it in one jump: **lunge** at it like a hungry snake!',
    'Chỉ một cú bật là tới: hãy lao tới nó như một con rắn đói!'
  ),
  skill(
    'meditate',
    '(v) ngồi thiền',
    '/ˈmedɪteɪt/',
    'It sits quietly and wakes up the power inside it. Its attack goes up.',
    'Ngồi yên đánh thức sức mạnh bên trong, sức tấn công tăng.',
    'Sit still, think of nothing and **meditate** like a monk!',
    'Ngồi yên, đừng nghĩ gì cả và thiền như một nhà sư đi!'
  ),
  skill(
    'mimic',
    '(v) bắt chước',
    '/ˈmɪmɪk/',
    'It copies the last skill that the enemy used.',
    'Sao chép kỹ năng mà đối thủ vừa dùng.',
    'Watch what it does, then **mimic** every move like a parrot!',
    'Xem nó làm gì rồi bắt chước từng động tác như con vẹt đi!'
  ),
  skill(
    'minimize',
    '(v) giảm thiểu',
    '/ˈmɪnɪmaɪz/',
    'It makes its body look smaller, so it is much harder to hit.',
    'Thu nhỏ cơ thể nên khó bị đánh trúng hơn nhiều.',
    'Make yourself tiny to **minimize** the chance that it hits you!',
    'Thu người thật nhỏ để giảm thiểu khả năng bị nó đánh trúng!'
  ),
  skill(
    'mist',
    '(n) màn sương',
    '/mɪst/',
    "It covers its team in white mist. For five turns, the enemy can't make them weaker.",
    'Phủ sương trắng quanh đội mình. Trong năm lượt, đối thủ không thể làm họ yếu đi.',
    'Hide us in a thin white **mist**, like a lake in the early morning!',
    'Giấu chúng ta trong màn sương trắng mỏng, như mặt hồ sáng sớm đi!'
  ),
  skill(
    'moonlight',
    '(n) ánh trăng',
    '/ˈmuːnlaɪt/',
    'It gets health back from the light of the moon. The weather decides how much.',
    'Hồi máu nhờ ánh trăng, nhiều hay ít là tùy thời tiết.',
    'The night is clear, so stand in the **moonlight** and get well!',
    'Đêm nay trời quang, hãy đứng dưới ánh trăng mà hồi sức!'
  ),
  skill(
    'nightmare',
    '(n) cơn ác mộng',
    '/ˈnaɪtmer/',
    'A sleeping enemy has a bad dream and loses health every turn.',
    'Đối thủ đang ngủ gặp ác mộng và mất máu mỗi lượt.',
    "It's asleep, so give it a **nightmare** about a giant ghost!",
    'Nó ngủ rồi, hãy cho nó gặp ác mộng về một con ma khổng lồ đi!'
  ),
  skill(
    'overheat',
    '(v) bị quá nóng',
    '/ˌəʊvəˈhiːt/',
    'It attacks with all its fire. After that, its special attacks are much weaker.',
    'Dồn hết lửa để tấn công. Sau đó các đòn đặc biệt của nó yếu đi nhiều.',
    'Stop using fire for a moment, or your body will **overheat**!',
    'Ngừng dùng lửa một lát, kẻo cơ thể cậu bị quá nóng!'
  ),
  skill(
    'peck',
    '(v) mổ (bằng mỏ)',
    '/pek/',
    'It hits the enemy with its sharp beak or horn.',
    'Dùng mỏ hoặc sừng nhọn đâm đối thủ.',
    'Fly down and **peck** it on the head with your beak!',
    'Bay xuống và dùng mỏ mổ vào đầu nó đi!'
  ),
  skill(
    'poison sting',
    '(n) ngòi độc',
    '/ˈpɔɪzən stɪŋ/',
    'It stabs the enemy with a poison needle. The enemy may get poisoned.',
    'Đâm đối thủ bằng ngòi độc, có thể làm đối thủ trúng độc.',
    'Stab it with the **poison sting** in your tail to make it sick!',
    'Đâm nó bằng ngòi độc ở đuôi để nó bị trúng độc đi!'
  ),
  skill(
    'pound',
    '(v) nện, đập liên tiếp',
    '/paʊnd/',
    'It hits the enemy hard with its tail or its hand.',
    'Dùng đuôi hoặc tay nện mạnh vào đối thủ.',
    'Make a fist and **pound** on it again and again, like a drum!',
    'Nắm tay lại và nện nó liên tiếp như đánh trống đi!'
  ),
  skill(
    'protect',
    '(v) bảo vệ',
    '/prəˈtekt/',
    'It keeps itself safe. No attack can hit it this turn.',
    'Tự giữ an toàn cho mình. Lượt này không đòn nào đánh trúng.',
    'Hold up your shield to **protect** yourself from its fire!',
    'Giơ khiên lên để bảo vệ mình khỏi lửa của nó!'
  ),
  skill(
    'psychic',
    '(adj) ngoại cảm',
    '/ˈsaɪkɪk/',
    "It hits the enemy with a very strong power from its mind. The enemy's defense may go down.",
    'Dùng sức mạnh tinh thần cực mạnh đánh đối thủ, có thể làm giảm phòng thủ của đối thủ.',
    'Use your **psychic** power to lift that rock without touching it!',
    'Dùng năng lực ngoại cảm nhấc tảng đá đó lên mà không chạm vào nó đi!'
  ),
  skill(
    'punishment',
    '(n) hình phạt',
    '/ˈpʌnɪʃmənt/',
    'The stronger the enemy has made itself, the harder this attack hits.',
    'Đối thủ càng tự tăng sức mạnh thì đòn này đánh càng đau.',
    'It broke the rules again, so give it the **punishment** it deserves!',
    'Nó lại phạm luật rồi, hãy cho nó hình phạt thích đáng!'
  ),
  skill(
    'pursuit',
    '(n) sự truy đuổi',
    '/pərˈsuːt/',
    'It hits twice as hard if the enemy is leaving the battle.',
    'Đánh mạnh gấp đôi nếu đối thủ đang rút khỏi trận.',
    "It's running away! Go in **pursuit** of it and catch it!",
    'Nó đang bỏ chạy! Hãy truy đuổi và bắt lấy nó!'
  ),
  skill(
    'rage',
    '(n) cơn thịnh nộ',
    '/reɪdʒ/',
    'Each time the enemy hits it, it gets angrier and its attack goes up.',
    'Mỗi lần bị đánh trúng, nó càng giận và sức tấn công càng tăng.',
    'It hurt your friend! Get red in the face with **rage** and attack!',
    'Nó làm bạn cậu đau kìa! Hãy đỏ mặt vì thịnh nộ mà tấn công đi!'
  ),
  skill(
    'recover',
    '(v) hồi phục',
    '/rɪˈkʌvər/',
    'It heals its own body and gets half of its health back.',
    'Tự chữa lành cơ thể và hồi lại một nửa máu.',
    'Heal your wounds! You need to **recover** from that last attack!',
    'Chữa lành vết thương đi! Cậu cần hồi phục sau đòn vừa rồi!'
  ),
  skill(
    'recycle',
    '(v) tái chế',
    '/ˌriːˈsaɪkəl/',
    'It gets back an item that it used in the battle, so it can use it again.',
    'Lấy lại món đồ đã dùng trong trận để dùng thêm lần nữa.',
    "Don't throw your used items away, **recycle** them for later!",
    'Đừng vứt đồ đã dùng đi, hãy tái chế chúng để dùng sau!'
  ),
  skill(
    'reflect',
    '(v) phản chiếu',
    '/rɪˈflekt/',
    'It makes a wall of light. For five turns, body attacks hurt only half as much.',
    'Tạo bức tường ánh sáng. Trong năm lượt, đòn đánh trực tiếp chỉ gây một nửa sát thương.',
    'Be like a mirror and **reflect** the light back into its eyes!',
    'Hãy như một tấm gương, phản chiếu ánh sáng ngược vào mắt nó đi!'
  ),
  skill(
    'refresh',
    '(v) làm tỉnh táo lại',
    '/rɪˈfreʃ/',
    'It rests and heals itself if it is burned, poisoned or unable to move.',
    'Nghỉ ngơi để tự chữa khỏi bỏng, trúng độc hoặc tê liệt.',
    'You look tired. Drink some cold water to **refresh** yourself!',
    'Trông cậu mệt rồi. Uống chút nước lạnh cho tỉnh táo lại đi!'
  ),
  skill(
    'rest',
    '(v) nghỉ ngơi',
    '/rest/',
    'It sleeps for two turns and gets all its health back.',
    'Ngủ hai lượt và hồi đầy máu.',
    'After that long battle, sit down and **rest** your tired legs!',
    'Sau trận đấu dài vừa rồi, ngồi xuống cho đôi chân mỏi nghỉ ngơi đi!'
  ),
  skill(
    'revenge',
    '(n) sự trả thù',
    '/rɪˈvendʒ/',
    'It hits twice as hard if the enemy hurt it first in the same turn.',
    'Đánh mạnh gấp đôi nếu vừa bị đối thủ đánh trong cùng lượt.',
    "It hurt you last time, so now it's time to take **revenge**!",
    'Lần trước nó làm cậu đau, giờ là lúc trả thù!'
  ),
  skill(
    'roar',
    '(n) tiếng gầm vang',
    '/rɔːr/',
    'It scares the enemy away, and a different Pokémon has to come out.',
    'Dọa đối thủ chạy mất, một Pokémon khác phải ra thay.',
    'Be a lion! Let the whole forest hear your loud **roar**!',
    'Hãy làm sư tử! Cho cả khu rừng nghe tiếng gầm vang của cậu đi!'
  ),
  skill(
    'round',
    '(n) hiệp đấu',
    '/raʊnd/',
    'It attacks with a song. If friends sing too, the attack gets stronger.',
    'Tấn công bằng bài hát. Nếu đồng đội cùng hát, đòn đánh sẽ mạnh hơn.',
    'Get up! The bell is ringing for the second **round**!',
    'Đứng dậy đi! Chuông báo hiệp đấu thứ hai vang lên rồi!'
  ),
  skill(
    'scratch',
    '(v) cào',
    '/skrætʃ/',
    'It scratches the enemy with hard, sharp claws.',
    'Dùng móng vuốt cứng và sắc cào đối thủ.',
    'Be an angry cat! Use your nails to **scratch** its nose!',
    'Hãy làm một con mèo giận dữ! Dùng móng cào vào mũi nó đi!'
  ),
  skill(
    'sharpen',
    '(v) mài sắc',
    '/ˈʃɑːpən/',
    'It makes its edges sharper. Its attack goes up.',
    'Làm các cạnh của mình sắc hơn, sức tấn công tăng.',
    "Your claws can't cut anything, so **sharpen** them on that rock!",
    'Móng vuốt của cậu chẳng cắt được gì, mài sắc vào tảng đá kia đi!'
  ),
  skill(
    'sing',
    '(v) hát',
    '/sɪŋ/',
    'It sings a soft song, and the enemy falls into a deep sleep.',
    'Hát một bài êm dịu làm đối thủ ngủ thật say.',
    'Use your sweet voice and **sing** it a song until it falls asleep!',
    'Dùng giọng ngọt ngào hát cho nó nghe đến khi nó ngủ đi!'
  ),
  skill(
    'slack off',
    '(phr) lơ là, lười biếng',
    '/ˌslæk ˈɔːf/',
    'It takes it easy and gets half of its health back.',
    'Thong thả lười biếng và hồi lại một nửa máu.',
    "Don't be lazy! If you **slack off** in training, we will lose!",
    'Đừng lười! Nếu cậu lơ là luyện tập thì ta sẽ thua đấy!'
  ),
  skill(
    'slam',
    '(v) quật mạnh',
    '/slæm/',
    'It hits the enemy hard with its long tail or vines.',
    'Dùng đuôi dài hoặc dây leo quật mạnh đối thủ.',
    'Lift it up high and **slam** it down onto the ground!',
    'Nhấc nó lên cao rồi quật mạnh nó xuống đất đi!'
  ),
  skill(
    'slash',
    '(v) chém',
    '/slæʃ/',
    'It cuts the enemy with claws or blades, and often hits extra hard.',
    'Dùng móng vuốt hoặc lưỡi sắc chém đối thủ, dễ ra đòn chí mạng.',
    'Swing your arm like a sword and **slash** it!',
    'Vung tay như một thanh kiếm và chém nó đi!'
  ),
  skill(
    'smog',
    '(n) khói bụi ô nhiễm',
    '/smɒɡ/',
    'It blows dirty gas at the enemy. The enemy may get poisoned.',
    'Phun khí bẩn vào đối thủ, có thể làm đối thủ trúng độc.',
    'Fill the air with dirty **smog**, like a city full of old cars!',
    'Làm không khí đầy khói bụi ô nhiễm, như thành phố toàn xe cũ đi!'
  ),
  skill(
    'smokescreen',
    '(n) màn hỏa mù',
    '/ˈsmoʊkskriːn/',
    "It blows out a dark cloud of smoke. The enemy can't see well and often misses.",
    'Phun ra đám khói đen, làm đối thủ khó nhìn và hay đánh trượt.',
    'Blow out black smoke and hide behind the **smokescreen**!',
    'Phun khói đen ra rồi nấp sau màn hỏa mù đi!'
  ),
  skill(
    'snore',
    '(v) ngáy',
    '/snɔːr/',
    'It works only while the Pokémon sleeps. The loud noise hurts the enemy, which may miss its turn.',
    'Chỉ dùng được khi đang ngủ. Tiếng ngáy to gây sát thương và có thể làm đối thủ mất lượt.',
    "Sleep on your back and **snore** so loudly that it can't think!",
    'Nằm ngửa ngủ và ngáy thật to cho nó không nghĩ được gì đi!'
  ),
  skill(
    'soak',
    '(v) làm ướt sũng',
    '/səʊk/',
    'It shoots lots of water at the enemy. The enemy becomes a Water type.',
    'Phun thật nhiều nước vào đối thủ, biến đối thủ thành hệ Nước.',
    'Keep pouring water on it and **soak** it until nothing is dry!',
    'Cứ dội nước lên, làm nó ướt sũng đến khi không còn chỗ nào khô!'
  ),
  skill(
    'spark',
    '(n) tia lửa',
    '/spɑːrk/',
    'It runs into the enemy with electricity on its body. The enemy may become unable to move.',
    'Mang dòng điện trên người lao vào đối thủ, có thể làm đối thủ tê liệt.',
    'One small electric **spark** from your body is enough to shock it!',
    'Chỉ một tia lửa điện nhỏ từ người cậu là đủ làm nó giật nảy lên!'
  ),
  skill(
    'splash',
    '(v) làm nước bắn tung tóe',
    '/splæʃ/',
    'It jumps and splashes around, but nothing happens.',
    'Nhảy và quẫy tung tóe, nhưng không có gì xảy ra.',
    'Jump into the pool and **splash** water in its face!',
    'Nhảy xuống hồ và làm nước bắn tung tóe vào mặt nó đi!'
  ),
  skill(
    'stomp',
    '(v) giẫm mạnh',
    '/stɑːmp/',
    'It puts its big foot down hard on the enemy. The enemy may miss its turn.',
    'Dùng bàn chân to giẫm mạnh lên đối thủ, có thể làm đối thủ mất lượt.',
    'Lift your big foot and **stomp** on it!',
    'Nhấc bàn chân to lên và giẫm mạnh lên nó đi!'
  ),
  skill(
    'strength',
    '(n) sức mạnh',
    '/streŋθ/',
    'It hits the enemy with a punch as hard as it can.',
    'Dồn hết sức đấm đối thủ một cú.',
    'Use all the **strength** in your arms to lift it off the ground!',
    'Dùng hết sức mạnh của đôi tay nhấc bổng nó lên đi!'
  ),
  skill(
    'string shot',
    '(n) phát bắn tơ',
    '/ˈstrɪŋ ʃɑːt/',
    'It shoots silk from its mouth and ties up the enemies. They become much slower.',
    'Phun tơ từ miệng trói đối thủ lại, làm chúng chậm đi nhiều.',
    'Tie its legs together with one sticky **string shot**!',
    'Trói chân nó lại bằng một phát bắn tơ thật dính đi!'
  ),
  skill(
    'superpower',
    '(n) siêu năng lực',
    '/ˈsuːpərpaʊər/',
    'It attacks with great power. After that, its own attack and defense go down.',
    'Tấn công bằng sức mạnh cực lớn, rồi sức tấn công và phòng thủ của chính nó giảm.',
    'Movie heroes can fly, and you also have a **superpower**, so use it!',
    'Anh hùng trong phim biết bay, còn cậu cũng có siêu năng lực, hãy dùng nó đi!'
  ),
  skill(
    'surf',
    '(v) lướt sóng',
    '/sɜːrf/',
    'It hits everything around it with a giant wave.',
    'Tạo một con sóng khổng lồ ập vào mọi thứ xung quanh.',
    'Stand on that big wave and **surf** straight at it!',
    'Đứng lên con sóng lớn kia và lướt sóng thẳng vào nó đi!'
  ),
  skill(
    'swallow',
    '(v) nuốt',
    '/ˈswɑːloʊ/',
    'It swallows the power it saved before, and gets some health back.',
    'Nuốt sức mạnh đã tích từ trước để hồi máu.',
    'Open your mouth very wide and **swallow** it whole!',
    'Há miệng thật to và nuốt chửng nó đi!'
  ),
  skill(
    'swift',
    '(adj) nhanh, mau lẹ',
    '/swɪft/',
    'It shoots rays shaped like stars. They never miss.',
    'Bắn ra những tia sáng hình ngôi sao, không bao giờ trượt.',
    "It's slow, so one **swift** kick will hit it before it moves!",
    'Nó chậm lắm, một cú đá nhanh sẽ trúng nó trước khi nó kịp cử động!'
  ),
  skill(
    'tackle',
    '(v) lao vào vật ngã',
    '/ˈtækəl/',
    'It runs at the enemy and hits it with its whole body.',
    'Lao vào đối thủ và húc bằng cả thân mình.',
    'Run at it and **tackle** it to the ground like a rugby player!',
    'Chạy tới và vật ngã nó xuống đất như cầu thủ bóng bầu dục đi!'
  ),
  skill(
    'take down',
    '(phr) hạ gục',
    '/ˌteɪk ˈdaʊn/',
    'It runs into the enemy very hard, but it also hurts itself a little.',
    'Lao cực mạnh vào đối thủ, nhưng chính nó cũng bị đau một chút.',
    "It's falling! One more hit will **take down** this giant!",
    'Nó sắp ngã rồi! Thêm một đòn nữa là hạ gục con khổng lồ này!'
  ),
  skill(
    'taunt',
    '(v) chế nhạo',
    '/tɔːnt/',
    'It makes the enemy so angry that it can only attack for three turns.',
    'Chọc đối thủ tức đến mức trong ba lượt chỉ biết tấn công.',
    'Call it a weak baby to **taunt** it until it gets angry!',
    'Gọi nó là em bé yếu đuối để chế nhạo đến khi nó nổi giận đi!'
  ),
  skill(
    'teleport',
    '(v) dịch chuyển tức thời',
    '/ˈteləpɔːrt/',
    'It changes places with a teammate. A wild Pokémon uses it to run away.',
    'Đổi chỗ cho đồng đội. Pokémon hoang dã dùng nó để bỏ chạy.',
    'Disappear from here and **teleport** behind it in one second!',
    'Biến mất khỏi đây và dịch chuyển tức thời ra sau lưng nó trong một giây đi!'
  ),
  skill(
    'thunder',
    '(n) tiếng sấm',
    '/ˈθʌndər/',
    'It drops huge lightning on the enemy. The enemy may become unable to move.',
    'Giáng tia sét cực lớn xuống đối thủ, có thể làm đối thủ tê liệt.',
    'Make the sky so loud with **thunder** that it covers its ears!',
    'Làm trời vang tiếng sấm to đến mức nó phải bịt tai lại đi!'
  ),
  skill(
    'thunderbolt',
    '(n) tia sét',
    '/ˈθʌndərboʊlt/',
    'It hits the enemy with strong electricity. The enemy may become unable to move.',
    'Đánh đối thủ bằng luồng điện mạnh, có thể làm đối thủ tê liệt.',
    'Hit it from the sky with a bright **thunderbolt**, like in a storm!',
    'Đánh nó từ trên trời bằng một tia sét sáng chói như trong cơn giông đi!'
  ),
  skill(
    'tickle',
    '(v) cù lét',
    '/ˈtɪkəl/',
    "It makes the enemy laugh. The enemy's attack and defense go down.",
    'Cù cho đối thủ cười, làm sức tấn công và phòng thủ của đối thủ giảm.',
    'Touch its feet softly and **tickle** it until it laughs!',
    'Chạm nhẹ vào chân nó và cù lét đến khi nó bật cười đi!'
  ),
  skill(
    'toxic',
    '(adj) độc hại',
    '/ˈtɑːksɪk/',
    'It poisons the enemy badly. The poison hurts more every turn.',
    'Làm đối thủ trúng độc nặng, càng về sau mỗi lượt càng mất nhiều máu.',
    'Throw **toxic** mud at it, and the poison will make it sick!',
    'Ném bùn độc hại vào nó, chất độc sẽ làm nó ốm!'
  ),
  skill(
    'transform',
    '(v) biến hình',
    '/trænsˈfɔːrm/',
    'It changes into a copy of the enemy and can use the same skills.',
    'Biến thành bản sao của đối thủ và dùng được các kỹ năng y hệt.',
    'Change your shape and **transform** into a copy of the enemy!',
    'Thay đổi hình dạng và biến hình thành bản sao của đối thủ đi!'
  ),
  skill(
    'trick',
    '(n) trò lừa',
    '/trɪk/',
    'It fools the enemy and swaps their items.',
    'Đánh lừa đối thủ để tráo món đồ của hai bên.',
    'Play a **trick** on it: point behind it, then swap your items!',
    'Chơi nó một trò lừa: chỉ ra sau lưng nó rồi tráo đồ của hai bên!'
  ),
  skill(
    'waterfall',
    '(n) thác nước',
    '/ˈwɔːtərfɔːl/',
    'It rushes at the enemy with the power of water. The enemy may miss its turn.',
    'Dùng sức nước lao vào đối thủ, có thể làm đối thủ mất lượt.',
    'Swim up the **waterfall**, then come down on its head!',
    'Bơi ngược lên thác nước rồi lao xuống đầu nó đi!'
  ),
  skill(
    'whirlpool',
    '(n) xoáy nước',
    '/ˈwɜːlpuːl/',
    'It traps the enemy in spinning water and hurts it for four or five turns.',
    'Nhốt đối thủ trong dòng nước xoáy và gây sát thương trong bốn đến năm lượt.',
    'Turn the water round and round, and trap it in a **whirlpool**!',
    'Khuấy nước quay vòng vòng và nhốt nó trong xoáy nước đi!'
  ),
  skill(
    'whirlwind',
    '(n) cơn lốc xoáy',
    '/ˈwɜːrlwɪnd/',
    'It blows the enemy away, and a different Pokémon has to come out.',
    'Thổi bay đối thủ, một Pokémon khác phải ra thay.',
    'Spin the air round and round, and blow it away in a **whirlwind**!',
    'Làm không khí quay vòng vòng, thổi bay nó trong cơn lốc xoáy đi!'
  ),
  skill(
    'wish',
    '(n) điều ước',
    '/wɪʃ/',
    'It makes a wish. One turn later, it or its teammate gets health back.',
    'Ước một điều. Một lượt sau, nó hoặc đồng đội ra thay được hồi máu.',
    'Look at that falling star, close your eyes and make a **wish**!',
    'Nhìn ngôi sao băng kia, nhắm mắt lại và ước một điều đi!'
  ),
  skill(
    'withdraw',
    '(v) rút lui, rút vào',
    '/wɪðˈdrɔː/',
    'It hides inside its hard shell. Its defense goes up.',
    'Thu mình vào chiếc vỏ cứng, phòng thủ tăng lên.',
    "It's too strong, so **withdraw** into your shell and wait!",
    'Nó mạnh quá, hãy rút vào trong vỏ và chờ đi!'
  ),
  skill(
    'wrap',
    '(v) quấn quanh',
    '/ræp/',
    'It holds the enemy tight with its long body or vines for four or five turns.',
    'Dùng thân dài hoặc dây leo quấn chặt đối thủ trong bốn đến năm lượt.',
    'Quick, **wrap** your body around it like a snake and hold it tight!',
    'Nhanh lên, quấn quanh người nó như một con rắn và siết thật chặt!'
  ),
  skill(
    'yawn',
    '(v) ngáp',
    '/jɔːn/',
    'It gives a big yawn. The enemy falls asleep in the next turn.',
    'Ngáp một cái thật to, làm đối thủ ngủ thiếp đi ở lượt sau.',
    "You're tired! Open your mouth wide and **yawn**, so it gets sleepy too!",
    'Cậu mệt rồi! Há to miệng mà ngáp để nó cũng buồn ngủ theo đi!'
  ),
];

// Each Pokémon's skills, in the order shown: up to four that it learns by level
// in the games (from PokeAPI), with a real recording of the whole name. Poison
// Sting and String Shot have none, but Weedle would have no skill without them.
const SKILL_KEYS: Readonly<Record<number, readonly string[]>> = {
  1: ['tackle', 'growl', 'take-down', 'growth'],
  2: ['tackle', 'growl', 'take-down', 'growth'],
  3: ['tackle', 'take-down', 'growth', 'amnesia'],
  4: ['ember', 'scratch', 'growl', 'slash'],
  5: ['ember', 'scratch', 'slash', 'rage'],
  6: ['heat-wave', 'ember', 'slash', 'rage'],
  7: ['tackle', 'bubble', 'bite', 'withdraw'],
  8: ['bubble', 'bite', 'protect', 'withdraw'],
  9: ['bubble', 'bite', 'protect', 'withdraw'],
  10: ['tackle', 'string-shot'],
  11: ['harden'],
  12: ['whirlwind', 'confusion', 'harden', 'tackle'],
  13: ['poison-sting', 'string-shot'],
  14: ['harden'],
  15: ['rage', 'agility', 'pursuit', 'harden'],
  16: ['tackle', 'gust', 'agility', 'whirlwind'],
  17: ['gust', 'agility', 'whirlwind', 'hurricane'],
  18: ['agility', 'whirlwind', 'hurricane', 'heat-wave'],
  19: ['tackle', 'bite', 'crunch', 'pursuit'],
  20: ['bite', 'crunch', 'counter', 'pursuit'],
  21: ['peck', 'growl', 'agility', 'pursuit'],
  22: ['peck', 'agility', 'pursuit', 'take-down'],
  23: ['wrap', 'bite', 'acid', 'swallow'],
  24: ['wrap', 'acid', 'swallow', 'toxic'],
  25: ['thunderbolt', 'agility', 'growl', 'slam'],
  26: ['thunderbolt', 'growl', 'slam', 'encore'],
  27: ['scratch', 'dig', 'protect', 'swift'],
  28: ['scratch', 'dig', 'protect', 'earthquake'],
  29: ['scratch', 'bite', 'toxic', 'helping-hand'],
  30: ['bite', 'toxic', 'helping-hand', 'flatter'],
  31: ['superpower', 'counter', 'helping-hand', 'flatter'],
  32: ['peck', 'tackle', 'toxic', 'helping-hand'],
  33: ['peck', 'toxic', 'helping-hand', 'flatter'],
  34: ['peck', 'toxic', 'helping-hand', 'counter'],
  35: ['sing', 'moonlight', 'minimize', 'encore'],
  36: ['sing', 'moonlight', 'charm', 'minimize'],
  37: ['ember', 'roar', 'tackle', 'disable'],
  38: ['ember', 'roar', 'hypnosis', 'disable'],
  39: ['sing', 'rest', 'mimic', 'round'],
  40: ['sing', 'rest', 'round', 'wish'],
  41: ['bite', 'absorb', 'swift', 'astonish'],
  42: ['bite', 'absorb', 'astonish', 'toxic'],
  43: ['absorb', 'growth', 'acid', 'moonlight'],
  44: ['absorb', 'growth', 'toxic', 'moonlight'],
  45: ['absorb', 'acid', 'toxic', 'moonlight'],
  46: ['scratch', 'absorb', 'growth', 'slash'],
  47: ['scratch', 'absorb', 'growth', 'slash'],
  48: ['tackle', 'confusion', 'psychic', 'disable'],
  49: ['confusion', 'psychic', 'disable', 'gust'],
  50: ['dig', 'scratch', 'growl', 'astonish'],
  51: ['dig', 'scratch', 'astonish', 'earthquake'],
  52: ['scratch', 'bite', 'growl', 'taunt'],
  53: ['scratch', 'bite', 'taunt', 'swift'],
  54: ['confusion', 'amnesia', 'surf', 'scratch'],
  55: ['confusion', 'amnesia', 'surf', 'soak'],
  56: ['scratch', 'taunt', 'pursuit', 'punishment'],
  57: ['rage', 'taunt', 'pursuit', 'punishment'],
  58: ['bite', 'roar', 'ember', 'helping-hand'],
  59: ['roar', 'ember', 'helping-hand', 'agility'],
  60: ['bubble', 'hypnosis', 'pound', 'amnesia'],
  61: ['bubble', 'hypnosis', 'pound', 'amnesia'],
  62: ['bubble', 'hypnosis', 'bulk-up', 'superpower'],
  63: ['teleport'],
  64: ['teleport', 'psychic', 'flash', 'recover'],
  65: ['teleport', 'psychic', 'recover', 'trick'],
  66: ['bulk-up', 'strength', 'tackle', 'revenge'],
  67: ['bulk-up', 'strength', 'revenge', 'superpower'],
  68: ['strength', 'superpower', 'revenge', 'counter'],
  69: ['growth', 'wrap', 'acid', 'slam'],
  70: ['growth', 'wrap', 'acid', 'slam'],
  71: ['growth', 'wrap', 'acid', 'swallow'],
  72: ['bubble', 'wrap', 'acid', 'surf'],
  73: ['wrap', 'acid', 'surf', 'barrier'],
  74: ['tackle', 'harden', 'earthquake', 'explosion'],
  75: ['tackle', 'take-down', 'earthquake', 'explosion'],
  76: ['harden', 'take-down', 'earthquake', 'explosion'],
  77: ['stomp', 'ember', 'agility', 'bounce'],
  78: ['stomp', 'agility', 'bounce', 'take-down'],
  79: ['yawn', 'rest', 'surf', 'slack-off'],
  80: ['yawn', 'surf', 'withdraw', 'slack-off'],
  81: ['tackle', 'thunder', 'thunderbolt', 'spark'],
  82: ['thunder', 'thunderbolt', 'spark', 'swift'],
  83: ['peck', 'slash', 'agility', 'gust'],
  84: ['peck', 'agility', 'rage', 'pursuit'],
  85: ['peck', 'agility', 'rage', 'growl'],
  86: ['growl', 'rest', 'dive', 'encore'],
  87: ['rest', 'dive', 'encore', 'waterfall'],
  88: ['toxic', 'harden', 'minimize', 'smog'],
  89: ['toxic', 'harden', 'smog', 'pound'],
  90: ['tackle', 'protect', 'withdraw', 'whirlpool'],
  91: ['barrier', 'protect', 'withdraw', 'whirlpool'],
  92: ['lick', 'hypnosis', 'smog', 'astonish'],
  93: ['lick', 'hypnosis', 'astonish', 'nightmare'],
  94: ['lick', 'hypnosis', 'nightmare', 'toxic'],
  95: ['slam', 'dig', 'harden', 'earthquake'],
  96: ['hypnosis', 'meditate', 'confusion', 'psychic'],
  97: ['hypnosis', 'meditate', 'psychic', 'nightmare'],
  98: ['bubble', 'protect', 'harden', 'stomp'],
  99: ['bubble', 'protect', 'slam', 'stomp'],
  100: ['tackle', 'charge', 'spark', 'explosion'],
  101: ['charge', 'thunderbolt', 'swift', 'explosion'],
  102: ['confusion', 'hypnosis', 'reflect', 'absorb'],
  103: ['confusion', 'hypnosis', 'reflect', 'stomp'],
  104: ['growl', 'rage', 'tackle', 'detect'],
  105: ['growl', 'rage', 'tackle', 'detect'],
  106: ['meditate', 'endure', 'revenge', 'tackle'],
  107: ['counter', 'agility', 'swift', 'detect'],
  108: ['lick', 'wrap', 'stomp', 'refresh'],
  109: ['smog', 'toxic', 'tackle', 'explosion'],
  110: ['smog', 'toxic', 'heat-wave', 'explosion'],
  111: ['tackle', 'stomp', 'take-down', 'earthquake'],
  112: ['stomp', 'take-down', 'counter', 'earthquake'],
  113: ['sing', 'minimize', 'refresh', 'helping-hand'],
  114: ['absorb', 'growth', 'tickle', 'slam'],
  115: ['bite', 'rage', 'endure', 'last-resort'],
  116: ['bubble', 'waterfall', 'agility', 'smokescreen'],
  117: ['waterfall', 'agility', 'smokescreen', 'disable'],
  118: ['peck', 'agility', 'soak', 'waterfall'],
  119: ['peck', 'agility', 'soak', 'waterfall'],
  120: ['swift', 'recover', 'harden', 'minimize'],
  121: ['swift', 'recover', 'harden', 'surf'],
  122: ['mimic', 'barrier', 'encore', 'trick'],
  123: ['slash', 'agility', 'pursuit', 'lunge'],
  124: ['lick', 'psychic', 'sing', 'blizzard'],
  125: ['thunder', 'thunderbolt', 'charge', 'swift'],
  126: ['ember', 'smog', 'smokescreen', 'tackle'],
  127: ['superpower', 'strength', 'harden', 'revenge'],
  128: ['rage', 'tackle', 'stomp', 'take-down'],
  129: ['splash', 'tackle', 'flail'],
  130: ['splash', 'tackle', 'rage', 'waterfall'],
  131: ['sing', 'surf', 'mist', 'blizzard'],
  132: ['transform'],
  133: ['swift', 'charm', 'wish', 'helping-hand'],
  134: ['surf', 'mist', 'charm', 'helping-hand'],
  135: ['thunder', 'agility', 'swift', 'helping-hand'],
  136: ['ember', 'charm', 'helping-hand', 'last-resort'],
  137: ['sharpen', 'recover', 'recycle', 'charge'],
  138: ['bite', 'protect', 'withdraw', 'tickle'],
  139: ['crunch', 'protect', 'withdraw', 'tickle'],
  140: ['absorb', 'harden', 'scratch', 'endure'],
  141: ['slash', 'absorb', 'harden', 'endure'],
  142: ['roar', 'bite', 'take-down', 'agility'],
  143: ['rest', 'snore', 'yawn', 'block'],
  144: ['blizzard', 'mist', 'reflect', 'hurricane'],
  145: ['thunder', 'thunderbolt', 'peck', 'charge'],
  146: ['heat-wave', 'ember', 'overheat', 'hurricane'],
  147: ['wrap', 'slam', 'agility', 'tackle'],
  148: ['wrap', 'slam', 'agility', 'take-down'],
  149: ['wrap', 'slam', 'agility', 'hurricane'],
  150: ['psychic', 'teleport', 'recover', 'barrier'],
  151: ['transform', 'psychic', 'mimic', 'swift'],
  10091: ['tackle', 'bite', 'crunch', 'pursuit'],
  10092: ['bite', 'crunch', 'counter', 'pursuit'],
  10100: ['psychic', 'thunderbolt', 'agility', 'growl'],
  10101: ['scratch', 'slash', 'swift', 'blizzard'],
  10102: ['scratch', 'counter', 'blizzard', 'slash'],
  10103: ['roar', 'tackle', 'mist', 'blizzard'],
  10104: ['tackle', 'mist', 'blizzard', 'hypnosis'],
  10105: ['dig', 'scratch', 'agility', 'astonish'],
  10106: ['dig', 'agility', 'astonish', 'earthquake'],
  10107: ['scratch', 'bite', 'charm', 'taunt'],
  10108: ['scratch', 'bite', 'charm', 'swift'],
  10109: ['tackle', 'take-down', 'charge', 'explosion'],
  10110: ['tackle', 'charge', 'spark', 'explosion'],
  10111: ['take-down', 'charge', 'spark', 'explosion'],
  10112: ['bite', 'crunch', 'minimize', 'toxic'],
  10113: ['crunch', 'harden', 'minimize', 'toxic'],
  10114: ['confusion', 'hypnosis', 'absorb', 'reflect'],
  10115: ['growl', 'rage', 'tackle', 'detect'],
  10161: ['scratch', 'growl', 'slash', 'taunt'],
  10162: ['stomp', 'psychic', 'agility', 'confusion'],
  10163: ['stomp', 'psychic', 'agility', 'take-down'],
  10164: ['yawn', 'slack-off', 'acid', 'surf'],
  10165: ['yawn', 'slack-off', 'acid', 'withdraw'],
  10166: ['peck', 'slam', 'detect', 'agility'],
  10167: ['smog', 'toxic', 'heat-wave', 'explosion'],
  10168: ['mimic', 'encore', 'reflect', 'recycle'],
  10169: ['hurricane', 'hypnosis', 'recover', 'reflect'],
  10170: ['bulk-up', 'counter', 'detect', 'agility'],
  10171: ['hurricane', 'endure', 'gust', 'agility'],
};

const BY_KEY = new Map(SKILLS.map((entry) => [entry.key, entry]));

export const skillByKey = (key: string): Skill | undefined => BY_KEY.get(key);

export const skillsOf = (pokemonId: number): readonly Skill[] =>
  (SKILL_KEYS[pokemonId] ?? []).map((key) => BY_KEY.get(key)!);
