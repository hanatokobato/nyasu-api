import { CardFields } from '../ai/cardText';

export interface Skill {
  key: string;
  name: string;
  fields: CardFields;
}

// The word is the skill's name in small letters: "take down" is the skill Take
// Down, with the key "take-down", also the name of its sound on the site.
const skill = (
  word: string,
  translate: string,
  spelling: string,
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
});

// Skill names as English words to learn (SPEC-pokemon-skills.md): the meaning
// is the everyday one, not what the skill does in the game. The spelling
// follows the accent of the word's recording. No two meanings may read alike,
// because they can be answers to one question.
export const SKILLS: readonly Skill[] = [
  skill(
    'absorb',
    '(v) thấm hút',
    '/əbˈzɔːrb/',
    'This towel can **absorb** a lot of water.',
    'Chiếc khăn này thấm hút được rất nhiều nước.'
  ),
  skill(
    'acid',
    '(n) a-xít',
    '/ˈæsɪd/',
    'Lemon juice contains a weak **acid**.',
    'Nước chanh chứa một loại a-xít yếu.'
  ),
  skill(
    'agility',
    '(n) sự nhanh nhẹn',
    '/əˈdʒɪləti/',
    'He is strong but slow, so he trains for speed and **agility**.',
    'Anh ấy khỏe nhưng chậm, nên anh ấy luyện tốc độ và sự nhanh nhẹn.'
  ),
  skill(
    'amnesia',
    '(n) chứng mất trí nhớ',
    '/æmˈniːʒə/',
    "She couldn't remember her own name because she had **amnesia**.",
    'Cô ấy không nhớ nổi tên mình vì bị mất trí nhớ.'
  ),
  skill(
    'astonish',
    '(v) làm kinh ngạc',
    '/əˈstɑːnɪʃ/',
    'The size of this whale will **astonish** you.',
    'Kích thước của con cá voi này sẽ làm bạn kinh ngạc.'
  ),
  skill(
    'barrier',
    '(n) rào chắn',
    '/ˈbæriər/',
    'Wait at the **barrier** until the train has passed.',
    'Hãy chờ ở rào chắn cho đến khi tàu chạy qua.'
  ),
  skill(
    'bite',
    '(v) cắn',
    '/baɪt/',
    'Some snakes **bite** people when they are scared.',
    'Một số loài rắn cắn người khi chúng hoảng sợ.'
  ),
  skill(
    'blizzard',
    '(n) trận bão tuyết',
    '/ˈblɪzərd/',
    'The **blizzard** buried the cars in deep snow.',
    'Trận bão tuyết vùi những chiếc xe dưới lớp tuyết dày.'
  ),
  skill(
    'block',
    '(v) chắn, cản lối',
    '/blɑːk/',
    'Big trucks often **block** the street, and nobody can pass.',
    'Xe tải lớn thường chắn ngang đường, không ai đi qua được.'
  ),
  skill(
    'bounce',
    '(v) nảy lên',
    '/baʊns/',
    "This old ball doesn't **bounce** very well.",
    'Quả bóng cũ này nảy không tốt lắm.'
  ),
  skill(
    'bubble',
    '(n) bong bóng',
    '/ˈbʌbəl/',
    'The girl blew a big **bubble** with her gum.',
    'Cô bé dùng kẹo cao su thổi một bong bóng thật to.'
  ),
  skill(
    'bulk up',
    '(phr) tăng cơ',
    '/ˌbʌlk ˈʌp/',
    'He lifts weights and eats a lot of eggs to **bulk up**.',
    'Anh ấy tập tạ và ăn nhiều trứng để tăng cơ.'
  ),
  skill(
    'charge',
    '(v) sạc pin',
    '/tʃɑːrdʒ/',
    'The battery is low, so I need to **charge** my phone.',
    'Sắp hết pin rồi nên tôi cần sạc điện thoại.'
  ),
  skill(
    'charm',
    '(n) nét quyến rũ',
    '/tʃɑːrm/',
    'The old town has a special **charm** at night.',
    'Phố cổ có một nét quyến rũ đặc biệt về đêm.'
  ),
  skill(
    'confusion',
    '(n) sự nhầm lẫn',
    '/kənˈfjuːʒən/',
    'There was some **confusion** about the meeting time.',
    'Đã có chút nhầm lẫn về giờ họp.'
  ),
  skill(
    'counter',
    '(n) quầy thu ngân',
    '/ˈkaʊntə/',
    'Put your basket on the **counter** and pay the cashier.',
    'Đặt giỏ hàng lên quầy thu ngân rồi trả tiền cho nhân viên.'
  ),
  skill(
    'crunch',
    '(v) nhai rào rạo',
    '/krʌntʃ/',
    'I can hear you **crunch** those chips from the next room.',
    'Ở phòng bên tôi vẫn nghe thấy bạn nhai khoai tây lát rào rạo.'
  ),
  skill(
    'detect',
    '(v) phát hiện',
    '/dɪˈtekt/',
    'This alarm can **detect** smoke and wake you up.',
    'Chuông báo này có thể phát hiện khói và đánh thức bạn.'
  ),
  skill(
    'dig',
    '(v) đào',
    '/dɪɡ/',
    'Our dog loves to **dig** holes in the garden.',
    'Con chó nhà tôi rất thích đào hố trong vườn.'
  ),
  skill(
    'disable',
    '(v) vô hiệu hóa',
    '/dɪsˈeɪbəl/',
    'Enter this code to **disable** the alarm before it rings.',
    'Nhập mã này để vô hiệu hóa chuông báo động trước khi nó kêu.'
  ),
  skill(
    'dive',
    '(v) lặn',
    '/daɪv/',
    'We want to **dive** deep and see the coral.',
    'Chúng tôi muốn lặn sâu xuống để ngắm san hô.'
  ),
  skill(
    'earthquake',
    '(n) trận động đất',
    '/ˈɜːrθkweɪk/',
    'The **earthquake** measured 6.5 on the Richter scale.',
    'Trận động đất mạnh 6,5 độ Richter.'
  ),
  skill(
    'ember',
    '(n) cục than hồng',
    '/ˈembər/',
    'One **ember** in the fireplace was still hot the next morning.',
    'Sáng hôm sau, một cục than hồng trong lò sưởi vẫn còn nóng.'
  ),
  skill(
    'encore',
    '(n) tiết mục diễn thêm',
    '/ˈɑːnkɔːr/',
    'The crowd shouted for an **encore**.',
    'Đám đông hò reo đòi một tiết mục diễn thêm.'
  ),
  skill(
    'endure',
    '(v) chịu đựng',
    '/ɪnˈdʊr/',
    'She had to **endure** the pain all night.',
    'Cô ấy phải chịu đựng cơn đau suốt đêm.'
  ),
  skill(
    'explosion',
    '(n) vụ nổ',
    '/ɪkˈsploʊʒən/',
    'The gas leak caused an **explosion**.',
    'Vụ rò rỉ khí ga đã gây ra một vụ nổ.'
  ),
  skill(
    'flail',
    '(v) vung vẩy loạn xạ',
    '/fleɪl/',
    "The boy couldn't swim and began to **flail** his arms wildly.",
    'Cậu bé không biết bơi và bắt đầu vung vẩy tay loạn xạ.'
  ),
  skill(
    'flash',
    '(n) ánh sáng lóe lên',
    '/flæʃ/',
    'There was a **flash** of lightning, and then it started to rain.',
    'Một ánh chớp lóe lên, rồi trời bắt đầu mưa.'
  ),
  skill(
    'flatter',
    '(v) nịnh',
    '/ˈflætər/',
    'Is my hair really nice, or do you just want to **flatter** me?',
    'Tóc tôi đẹp thật không, hay bạn chỉ muốn nịnh tôi?'
  ),
  skill(
    'growl',
    '(v) gầm gừ',
    '/ɡraʊl/',
    'The dog will **growl** and show its teeth if you come closer.',
    'Con chó sẽ gầm gừ và nhe răng nếu bạn lại gần.'
  ),
  skill(
    'growth',
    '(n) sự phát triển',
    '/ɡroʊθ/',
    "The doctor measures the baby's height to check its **growth**.",
    'Bác sĩ đo chiều cao của em bé để theo dõi sự phát triển.'
  ),
  skill(
    'gust',
    '(n) cơn gió giật',
    '/ɡʌst/',
    'A **gust** of wind blew my hat away.',
    'Một cơn gió giật thổi bay mũ của tôi.'
  ),
  skill(
    'harden',
    '(v) cứng lại',
    '/ˈhɑːdən/',
    'Melted chocolate will **harden** again in the fridge.',
    'Sô-cô-la đã chảy sẽ cứng lại trong tủ lạnh.'
  ),
  skill(
    'heat wave',
    '(n) đợt nắng nóng',
    '/ˈhiːt weɪv/',
    'It was over 40 degrees every day during the **heat wave**.',
    'Suốt đợt nắng nóng, ngày nào cũng trên 40 độ.'
  ),
  skill(
    'helping hand',
    '(n) sự giúp đỡ',
    '/ˌhelpɪŋ ˈhænd/',
    'My neighbor gave me a **helping hand** with the heavy boxes.',
    'Hàng xóm đã giúp tôi một tay bê những chiếc hộp nặng.'
  ),
  skill(
    'hurricane',
    '(n) cơn bão lớn',
    '/ˈhʌrɪkeɪn/',
    'The **hurricane** brought strong winds and heavy rain from the sea.',
    'Cơn bão lớn từ biển mang theo gió mạnh và mưa to.'
  ),
  skill(
    'hypnosis',
    '(n) thuật thôi miên',
    '/hɪpˈnoʊsɪs/',
    'Some people try **hypnosis** to stop smoking.',
    'Một số người thử thuật thôi miên để bỏ thuốc lá.'
  ),
  skill(
    'last resort',
    '(n) biện pháp cuối cùng',
    '/ˌlɑːst rɪˈzɔːt/',
    'Use this medicine only as a **last resort**.',
    'Chỉ dùng thuốc này như biện pháp cuối cùng.'
  ),
  skill(
    'lick',
    '(v) liếm',
    '/lɪk/',
    'The cat uses its tongue to **lick** its fur clean.',
    'Con mèo dùng lưỡi liếm sạch bộ lông của mình.'
  ),
  skill(
    'lunge',
    '(v) lao tới',
    '/lʌndʒ/',
    'Stay back, that snake can suddenly **lunge** at you.',
    'Lùi lại đi, con rắn đó có thể bất ngờ lao tới bạn.'
  ),
  skill(
    'meditate',
    '(v) ngồi thiền',
    '/ˈmedɪteɪt/',
    'The monk taught us how to sit still and **meditate**.',
    'Nhà sư dạy chúng tôi cách ngồi yên và thiền định.'
  ),
  skill(
    'mimic',
    '(v) bắt chước',
    '/ˈmɪmɪk/',
    "He can **mimic** his teacher's voice so well that everyone laughs.",
    'Cậu ấy bắt chước giọng thầy giáo giống đến mức ai cũng cười.'
  ),
  skill(
    'minimize',
    '(v) giảm thiểu',
    '/ˈmɪnɪmaɪz/',
    'The nurse uses a very thin needle to **minimize** the pain.',
    'Y tá dùng một cây kim rất mảnh để giảm thiểu cơn đau.'
  ),
  skill(
    'mist',
    '(n) màn sương',
    '/mɪst/',
    'A thin white **mist** covered the lake early in the morning.',
    'Sáng sớm, một màn sương trắng mỏng bao phủ mặt hồ.'
  ),
  skill(
    'moonlight',
    '(n) ánh trăng',
    '/ˈmuːnlaɪt/',
    'We walked home by **moonlight** because there were no street lights.',
    'Chúng tôi đi bộ về nhà dưới ánh trăng vì không có đèn đường.'
  ),
  skill(
    'nightmare',
    '(n) cơn ác mộng',
    '/ˈnaɪtmer/',
    'I had a **nightmare** about ghosts last night.',
    'Đêm qua tôi gặp ác mộng về ma.'
  ),
  skill(
    'overheat',
    '(v) bị quá nóng',
    '/ˌəʊvəˈhiːt/',
    "Don't leave your phone in the sun, or it will **overheat**.",
    'Đừng để điện thoại ngoài nắng, kẻo nó bị quá nóng.'
  ),
  skill(
    'peck',
    '(v) mổ (bằng mỏ)',
    '/pek/',
    'Hens use their beaks to **peck** at the rice.',
    'Gà mái dùng mỏ để mổ thóc.'
  ),
  skill(
    'poison sting',
    '(n) ngòi độc',
    '/ˈpɔɪzən stɪŋ/',
    'A scorpion has a **poison sting** in its tail.',
    'Con bọ cạp có ngòi độc ở đuôi.'
  ),
  skill(
    'pound',
    '(n) đồng bảng Anh',
    '/paʊnd/',
    'This old book cost only one **pound**.',
    'Cuốn sách cũ này giá chỉ một bảng Anh.'
  ),
  skill(
    'protect',
    '(v) bảo vệ',
    '/prəˈtekt/',
    'A helmet will **protect** your head if you fall.',
    'Mũ bảo hiểm sẽ bảo vệ đầu bạn nếu bạn bị ngã.'
  ),
  skill(
    'psychic',
    '(n) nhà ngoại cảm',
    '/ˈsaɪkɪk/',
    'The **psychic** said I would be rich one day.',
    'Nhà ngoại cảm nói một ngày nào đó tôi sẽ giàu.'
  ),
  skill(
    'punishment',
    '(n) hình phạt',
    '/ˈpʌnɪʃmənt/',
    'He was late for school, and his **punishment** was to clean the classroom.',
    'Cậu ấy đi học muộn, và hình phạt là phải dọn lớp học.'
  ),
  skill(
    'pursuit',
    '(n) sự theo đuổi',
    '/pərˈsuːt/',
    'He spent his whole life in **pursuit** of money.',
    'Ông ấy dành cả đời để theo đuổi tiền bạc.'
  ),
  skill(
    'rage',
    '(n) cơn thịnh nộ',
    '/reɪdʒ/',
    'He broke the plate in a fit of **rage**.',
    'Anh ấy đập vỡ cái đĩa trong cơn thịnh nộ.'
  ),
  skill(
    'recover',
    '(v) bình phục',
    '/rɪˈkʌvər/',
    'It took her a month to **recover** from the flu.',
    'Cô ấy mất một tháng để bình phục sau trận cúm.'
  ),
  skill(
    'recycle',
    '(v) tái chế',
    '/ˌriːˈsaɪkəl/',
    'We **recycle** glass and plastic instead of throwing them away.',
    'Chúng tôi tái chế thủy tinh và nhựa thay vì vứt chúng đi.'
  ),
  skill(
    'reflect',
    '(v) phản chiếu',
    '/rɪˈflekt/',
    'The calm lake can **reflect** the mountains like a mirror.',
    'Mặt hồ phẳng lặng phản chiếu núi non như một tấm gương.'
  ),
  skill(
    'refresh',
    '(v) làm mới, tải lại',
    '/rɪˈfreʃ/',
    'Try to **refresh** the page and log in again.',
    'Hãy thử tải lại trang rồi đăng nhập lại.'
  ),
  skill(
    'rest',
    '(v) nghỉ ngơi',
    '/rest/',
    "My legs are tired, so let's **rest** under this tree.",
    'Chân tôi mỏi rồi, mình nghỉ dưới gốc cây này đi.'
  ),
  skill(
    'revenge',
    '(n) sự trả thù',
    '/rɪˈvendʒ/',
    "The hero wants to take **revenge** on his father's killer.",
    'Người anh hùng muốn trả thù kẻ đã giết cha mình.'
  ),
  skill(
    'roar',
    '(n) tiếng gầm vang',
    '/rɔːr/',
    "A lion's **roar** can be heard from eight kilometers away.",
    'Cách xa tám ki-lô-mét vẫn có thể nghe thấy tiếng gầm vang của sư tử.'
  ),
  skill(
    'round',
    '(n) vòng đấu',
    '/raʊnd/',
    'Our team lost in the final **round**.',
    'Đội chúng tôi thua ở vòng đấu cuối cùng.'
  ),
  skill(
    'scratch',
    '(v) gãi',
    '/skrætʃ/',
    'Try not to **scratch** that mosquito bite.',
    'Cố đừng gãi vết muỗi đốt đó.'
  ),
  skill(
    'sharpen',
    '(v) gọt nhọn, mài sắc',
    '/ˈʃɑːpən/',
    'The cook uses a stone to **sharpen** his knives.',
    'Người đầu bếp dùng đá để mài sắc dao.'
  ),
  skill(
    'sing',
    '(v) hát',
    '/sɪŋ/',
    'She likes to **sing** English songs in the shower.',
    'Cô ấy thích hát những bài tiếng Anh trong lúc tắm.'
  ),
  skill(
    'slack off',
    '(phr) lơ là, chểnh mảng',
    '/ˌslæk ˈɔːf/',
    'He studied hard at first, then began to **slack off** and got bad grades.',
    'Lúc đầu cậu ấy học chăm, rồi bắt đầu lơ là và bị điểm kém.'
  ),
  skill(
    'slam',
    '(v) đóng sầm',
    '/slæm/',
    "Don't **slam** the door, just close it softly.",
    'Đừng đóng sầm cửa, hãy khép nhẹ thôi.'
  ),
  skill(
    'slash',
    '(v) cắt giảm mạnh',
    '/slæʃ/',
    'Shops often **slash** prices after Christmas.',
    'Các cửa hàng thường giảm giá mạnh sau Giáng sinh.'
  ),
  skill(
    'smog',
    '(n) khói bụi ô nhiễm',
    '/smɒɡ/',
    'The **smog** was so thick that we wore masks.',
    'Khói bụi ô nhiễm dày đến mức chúng tôi phải đeo khẩu trang.'
  ),
  skill(
    'smokescreen',
    '(n) màn hỏa mù',
    '/ˈsmoʊkskriːn/',
    'The soldiers threw smoke bombs to create a **smokescreen**.',
    'Những người lính ném bom khói để tạo ra màn hỏa mù.'
  ),
  skill(
    'snore',
    '(v) ngáy',
    '/snɔːr/',
    'My dad falls asleep on his back and starts to **snore**.',
    'Bố tôi nằm ngửa ngủ thiếp đi rồi bắt đầu ngáy.'
  ),
  skill(
    'soak',
    '(v) ngâm',
    '/səʊk/',
    'You should **soak** the beans in water overnight.',
    'Bạn nên ngâm đậu trong nước qua đêm.'
  ),
  skill(
    'spark',
    '(n) tia lửa',
    '/spɑːrk/',
    'A **spark** jumped from the wire and burned my finger.',
    'Một tia lửa bắn ra từ dây điện làm bỏng ngón tay tôi.'
  ),
  skill(
    'splash',
    '(v) làm nước bắn tung tóe',
    '/splæʃ/',
    'The kids **splash** water everywhere when they jump into the pool.',
    'Bọn trẻ làm nước bắn tung tóe khắp nơi khi nhảy xuống hồ bơi.'
  ),
  skill(
    'stomp',
    '(v) giậm chân',
    '/stɑːmp/',
    "Don't **stomp** your feet, the baby is asleep.",
    'Đừng giậm chân, em bé đang ngủ.'
  ),
  skill(
    'strength',
    '(n) sức mạnh',
    '/streŋθ/',
    'You need a lot of **strength** to lift this heavy box.',
    'Bạn cần rất nhiều sức mạnh để nhấc cái hộp nặng này.'
  ),
  skill(
    'string shot',
    '(n) phát bắn tơ',
    '/ˈstrɪŋ ʃɑːt/',
    'The spider fired a **string shot** and tied up the fly.',
    'Con nhện tung một phát bắn tơ rồi trói chặt con ruồi.'
  ),
  skill(
    'superpower',
    '(n) siêu năng lực',
    '/ˈsuːpərpaʊər/',
    'My favorite hero has a **superpower**: she can fly.',
    'Nữ anh hùng tôi thích nhất có một siêu năng lực: cô ấy biết bay.'
  ),
  skill(
    'surf',
    '(v) lướt sóng',
    '/sɜːrf/',
    'You need a board and big waves to **surf**.',
    'Bạn cần một tấm ván và sóng lớn để lướt sóng.'
  ),
  skill(
    'swallow',
    '(v) nuốt',
    '/ˈswɑːloʊ/',
    'This pill is too big to **swallow**.',
    'Viên thuốc này to quá, không nuốt được.'
  ),
  skill(
    'swift',
    '(adj) nhanh chóng',
    '/swɪft/',
    'Thank you for your **swift** reply.',
    'Cảm ơn bạn đã trả lời nhanh chóng.'
  ),
  skill(
    'tackle',
    '(v) giải quyết',
    '/ˈtækəl/',
    "It's time to stop talking and **tackle** the problem.",
    'Đã đến lúc thôi bàn suông và giải quyết vấn đề.'
  ),
  skill(
    'take down',
    '(phr) gỡ xuống',
    '/ˌteɪk ˈdaʊn/',
    'Use the ladder to **take down** the old sign.',
    'Hãy dùng thang để gỡ tấm biển cũ xuống.'
  ),
  skill(
    'taunt',
    '(v) chế nhạo',
    '/tɔːnt/',
    "Don't **taunt** the losing team by laughing at them.",
    'Đừng chế nhạo đội thua bằng cách cười vào mặt họ.'
  ),
  skill(
    'teleport',
    '(v) dịch chuyển tức thời',
    '/ˈteləpɔːrt/',
    'If I could **teleport**, I would be in Paris in one second.',
    'Nếu dịch chuyển tức thời được, chỉ một giây là tôi đã ở Paris.'
  ),
  skill(
    'thunder',
    '(n) tiếng sấm',
    '/ˈθʌndər/',
    'The dog hides when it hears **thunder**.',
    'Con chó trốn đi khi nghe tiếng sấm.'
  ),
  skill(
    'thunderbolt',
    '(n) tia sét',
    '/ˈθʌndərboʊlt/',
    'In the storm, a **thunderbolt** hit the tree and set it on fire.',
    'Trong cơn giông, một tia sét đánh trúng cái cây làm nó bốc cháy.'
  ),
  skill(
    'tickle',
    '(v) cù lét',
    '/ˈtɪkəl/',
    'He laughs when I **tickle** his feet with a feather.',
    'Cậu ấy bật cười khi tôi dùng lông vũ cù lét chân cậu ấy.'
  ),
  skill(
    'toxic',
    '(adj) độc hại',
    '/ˈtɑːksɪk/',
    'The fire filled the room with **toxic** smoke.',
    'Đám cháy làm căn phòng đầy khói độc hại.'
  ),
  skill(
    'transform',
    '(v) biến đổi hoàn toàn',
    '/trænsˈfɔːrm/',
    'A caterpillar will **transform** into a butterfly.',
    'Sâu bướm sẽ biến đổi hoàn toàn thành bướm.'
  ),
  skill(
    'trick',
    '(n) trò ảo thuật',
    '/trɪk/',
    'He showed us a clever card **trick**.',
    'Anh ấy cho chúng tôi xem một trò ảo thuật bài rất hay.'
  ),
  skill(
    'waterfall',
    '(n) thác nước',
    '/ˈwɔːtərfɔːl/',
    'At this **waterfall**, the river drops fifty meters.',
    'Tại thác nước này, dòng sông đổ xuống từ độ cao năm mươi mét.'
  ),
  skill(
    'whirlpool',
    '(n) xoáy nước',
    '/ˈwɜːlpuːl/',
    'The water turned round and round in a **whirlpool**.',
    'Nước quay vòng vòng trong xoáy nước.'
  ),
  skill(
    'whirlwind',
    '(n) cơn lốc xoáy',
    '/ˈwɜːrlwɪnd/',
    'A **whirlwind** spun the dry leaves round and round in the air.',
    'Một cơn lốc xoáy cuốn lá khô quay vòng vòng trên không.'
  ),
  skill(
    'wish',
    '(n) điều ước',
    '/wɪʃ/',
    'Close your eyes and make a **wish**.',
    'Hãy nhắm mắt lại và ước một điều.'
  ),
  skill(
    'withdraw',
    '(v) rút (tiền)',
    '/wɪðˈdrɔː/',
    'I need to **withdraw** some money from the ATM.',
    'Tôi cần rút ít tiền ở cây ATM.'
  ),
  skill(
    'wrap',
    '(v) gói lại',
    '/ræp/',
    'Can you **wrap** this gift in red paper for me?',
    'Bạn gói giúp tôi món quà này bằng giấy đỏ được không?'
  ),
  skill(
    'yawn',
    '(v) ngáp',
    '/jɔːn/',
    'When people are tired, they open their mouths and **yawn**.',
    'Khi mệt, người ta há miệng ra và ngáp.'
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
