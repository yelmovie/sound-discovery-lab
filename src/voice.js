// Character voice lines. Every line is ElevenLabs eleven_v4 (see docs/VOICE-FILL-20261118.json, VOICE-FILL-20261217.json, VOICE-FILL-20261222.json, VOICE-FILL-20261224.json, VOICE-FILL-20261225.json and NPC-DIALOGUE-20261112.json):
// one voice per character — Pio = Aria, reader = sena, villain speaker = Harry.
// One line chain plays at a time; a new chain, a screen change, a closed popup or a hidden tab stops it.
// Text stays on screen, so a blocked or failed play never stops the activity.
const dir='/media/audio/voices/';
// Pio's 13 older lines were recorded about 3 LU quieter than the rest, so they play from level-matched copies
// (el-<id>-20261205.mp3, −16.8 LUFS like the others; earshot 2026-12-05). The original files stay as they are.
// Lines whose words changed on 2026-12-24 (docs/VOICE-FILL-20261224.json) play from new files too, so no cached recording says the old words.
// Line volume stays 1: the voice-to-music balance is the shared value of the 16 projects (decided 2026-12-05).
const matched=new Set(['guide-1','guide-2','guide-3','guide-4','story-1','story-2','story-3','welcome','restored-1','restored-2','restored-3','restored-4','restored-5']);
const redone=new Set(['stage-done','villain-1-1','villain-1-3','villain-1-5','melody-miss-2','two-drums-1','two-drums-2','two-drums-hint-2','two-drums-hint-3','two-drums-miss-1','two-drums-again','cheer-cue-calm','cheer-hint-2','cheer-good-1','cheer-good-2','cheer-good-3','cheer-far-quiet','cheer-mid-quiet','cheer-near-loud','cheer-mid-loud','cheer-try-3','cheer-try-3-calm']);
// 2026-12-25: request endings tell what happened and leave the reason to the learner, plus the lines of the sentence board.
const today=new Set(['rhythm-good','signal-good-1','signal-good-2','signal-good-3','cheer-round','melody-good','mix-good-1','sensor-good-1','sensor-good-2','sensor-good-3','care-chair-good','care-music-good','care-drum-good','care-cheer-good','sentence-ask','sentence-look-1','sentence-look-3','sentence-look-4','sentence-look-5','hint-16-2','hint-16-3','way-bar-2','way-point','way-ask','way-again','way-bar-good']);
// Worded again the same day; a new file name, so no browser plays the older recording from its cache.
const again=new Set(['sentence-ask-2','sentence-look-2','way-bar-1','way-phone-1','way-phone-2']);
export const voiceLines=Object.fromEntries([
 ['title-bubble','같이 도시를 깨우자!'],
 ['welcome','소리 탐험을 시작해 볼까? 소리가 날 때 물체가 어떻게 떨리는지 관찰하고, 소리의 크기와 높낮이를 직접 비교해 보자.'],
 ['story-1','소리 코어가 멈췄어!'],
 ['story-2','물체를 울리고, 조건을 바꾸며 소리의 비밀을 찾아 줘. 네가 모은 증거 20개로 다섯 시설을 복구하면 주민들의 축제가 다시 열려!'],
 ['story-3','시설마다 관찰 → 비교 → 응용 → 주민 의뢰를 해결해. 배지와 탐구 기록이 남아.'],
 ['guide-1','나는 울림새 삐오야!'],
 ['guide-2','방향키나 화면 화살표로 길 위를 자유롭게 걸어 봐. 길을 누르면 그곳까지 걸어가고, 시설 이름을 누르면 시설로 가. 내가 뒤를 따라갈게.'],
 ['guide-3','‘손으로 둘러보기’를 켜고 지도를 끌거나 ‘지도 한눈에 보기’로 마을 전체를 볼 수 있어. 다시 걸으면 탐험가에게 돌아와.'],
 ['guide-4','각 시설의 활동 네 개를 마치면 16초 개념 영상과 복구 배지가 기다려!'],
 ['mission-1','멈춘 연구소에 소리를 되찾아 줘.'],
 ['mission-2','멀리 있는 친구에게 신호를 보내 줘.'],
 ['mission-3','공방의 뒤섞인 멜로디를 고쳐 줘.'],
 ['mission-4','끊어진 도시의 통신을 되살려 줘.'],
 ['mission-5','모두가 편안한 도서관을 만들어 줘.'],
 ['mission-core','다섯 시설을 복구했어! 소리 코어로 가자.'],
 ['restored-1','연구소의 실험 장치가 다시 움직여!'],
 ['restored-2','친구들에게 경기 시작 신호가 들려!'],
 ['restored-3','공방에서 다시 멜로디가 흘러나와!'],
 ['restored-4','물속과 땅 위의 친구들이 연결됐어!'],
 ['restored-5','책 읽는 친구들이 편안해졌어!'],
 ['reader-complaint','“같은 줄을 자꾸 다시 읽게 돼.”'],
 ['lesson-done','활동을 마쳤어! 다음 활동으로 가자.'],
 ['stage-done','활동을 모두 마쳤어! 시설 복구를 눌러 봐.'],
 ['quest-done','주민의 의뢰를 모두 해결했어!'],
 ['retry','관찰한 떨림과 소리를 다시 떠올려 봐. 선택을 바꾸고 다시 확인할 수 있어.'],
 ['final-title','우리의 증거로 축제를 열자!'],
 ['final-core','다섯 발견이 모이면 축제가 시작돼!'],
 ['ending-1','울림도시가 다시 깨어났어!'],
 ['finale-thanks','우리가 해냈어! 함께 탐험해 줘서 고마워, 소리 탐험가!'],
 ['ending-2','소리의 떨림, 크기, 높낮이, 전달을 탐구하고 함께 사는 친구들을 배려하는 방법을 발견했어.'],
 // 2026-11-18 ElevenLabs fill (docs/VOICE-FILL-20261118.json): concept-film cues, learning bridges, coach hints, map villain.
 ["concept-vibration-1","물체를 울리면 떨림이 시작돼."],
 ["concept-vibration-2","떨리는 동안 소리가 나."],
 ["concept-vibration-3","손으로 잡으면 떨림이 멈춰."],
 ["concept-vibration-4","떨림이 멈추면 소리도 멈춰."],
 ["concept-volume-1","같은 북을 약하게 쳐 봐."],
 ["concept-volume-2","세게 치면 더 크게 떨려."],
 ["concept-volume-3","높낮이는 같고, 소리 크기가 달라."],
 ["concept-volume-4","치는 세기로 소리 크기를 조절해."],
 ["concept-pitch-1","같은 자를 같은 힘으로 튕겨 봐."],
 ["concept-pitch-2","긴 부분은 천천히 떨려 낮은 소리."],
 ["concept-pitch-3","짧은 부분은 빠르게 떨려 높은 소리."],
 ["concept-pitch-4","길이로 높낮이, 힘으로 크기를 바꿔."],
 ["concept-travel-1","북과 귀 사이의 공기를 따라."],
 ["concept-travel-2","물속 종과 감지기 사이의 물을 따라."],
 ["concept-travel-3","탁자와 감지기 사이의 고체를 따라."],
 ["concept-travel-4","세 물질 모두 소리를 전달할 수 있어."],
 ["concept-care-1","누가, 언제, 어디에서 불편할까?"],
 ["concept-care-2","음량을 줄이고 의자에 패드를 붙여."],
 ["concept-care-3","연습 시간과 장소도 바꿀 수 있어."],
 ["concept-care-4","필요한 안내는 들리게, 서로 배려해."],
 ["bridge-1","떨림이 소리를 만들었어. 이번에는 같은 북의 소리 크기를 바꿔 볼까?"],
 ["bridge-2","소리 크기를 바꿨어. 이번에는 높은 소리와 낮은 소리를 만들어 볼까?"],
 ["bridge-3","크기와 높낮이를 조절했어. 이 소리는 무엇을 통해 친구에게 전해질까?"],
 ["bridge-4","소리가 전해지는 길을 찾았어. 친구가 불편한 소리는 어떻게 줄일까?"],
 ["bridge-5","다섯 가지 발견으로 필요한 소리는 살리고 모두가 즐거운 축제를 열어 보자!"],
 ["hint-1-1","물체를 두 가지 이상 울려 보고 공통점을 골라 봐."],
 ["hint-1-2","물체를 다시 울려서 소리가 날 때 움직이는 곳을 봐."],
 ["hint-1-3","두 물체를 번갈아 눌러 봐. 소리가 날 때와 멈췄을 때 뭐가 다를까?"],
 ["hint-2-1","소리굽쇠를 울리고 소리가 나는 동안 눌러 봐."],
 ["hint-2-2","멈추기 전과 뒤에 소리와 그림이 어떻게 달라지는지 봐."],
 ["hint-2-3","다시 울려서 멈추는 순간을 봐. 두 모습에 맞는 설명을 골라 봐."],
 ["hint-3-1","북을 쳐서 첫 번째 소리를 담아 봐."],
 ["hint-3-2","치는 세기 손잡이만 바꿔서 북을 다시 쳐 봐."],
 ["hint-3-3","A와 B에 표시된 세기를 봐. 같다면 한쪽 세기만 바꿔 다시 쳐 봐."],
 ["hint-4-1","A와 B를 각각 듣고 소리의 크기를 비교해 봐."],
 ["hint-4-2","A와 B의 친 세기와 소리 그림도 나란히 봐."],
 ["hint-4-3","A 듣기와 B 듣기를 번갈아 눌러 봐. 들은 차이를 아래 보기와 비교해."],
 ["hint-5-3","소리가 나는 동안 그림을 봐. 그대로인 부분과 움직이는 부분을 비교해."],
 ["hint-6-1","울리기와 쉼을 눌러 목표와 같은 신호를 만들어 봐."],
 ["hint-6-2","목표 신호와 내 신호를 왼쪽부터 맞춰 읽어 봐."],
 ["hint-6-3","내 신호 다음 빈칸과 같은 자리의 목표 표시를 봐. 물결이면 울리기, 평평한 선이면 쉼이야."],
 ["hint-7-1","주민이 요청한 소리의 크기를 읽어 봐."],
 ["hint-7-2","북을 아래로 쓸어 쳐 봐. 쓸어내린 길이와 들린 크기를 함께 살펴봐."],
 ["hint-7-3","요청 카드와 세기 표시를 비교해. 짧게·중간·길게 쓸어 소리 크기를 들어 봐."],
 ["hint-8-1","세 상자를 듣고 놓을 칸을 골라 봐."],
 ["hint-8-2","헷갈리는 두 상자를 번갈아 눌러 들어 봐."],
 ["hint-8-3","상자 A·B·C를 다시 들어 봐. 두 소리를 비교한 다음 상자와 놓을 칸을 눌러 봐."],
 ["hint-9-1","떨리는 길이 손잡이를 움직여 두 소리를 들어 봐."],
 ["hint-9-2","같은 자에서 길이만 바꿔 들었을 때 무엇이 달라지는지 봐."],
 ["hint-9-3","짧은 쪽과 긴 쪽을 한 번씩 들어 봐. 길이 표시와 높낮이를 짝지어 비교해."],
 ["hint-10-1","목표 신호를 듣고 자를 눌러 따라 연주해 봐."],
 ["hint-10-2","목표와 내가 누른 자의 소리를 같은 자리끼리 비교해 봐."],
 ["hint-10-3","목표 신호 듣기를 다시 눌러 봐. 헷갈린 자리의 소리를 자 버튼의 소리와 비교해."],
 ["hint-11-1","목표 듣기를 누르고 자를 칸에 끌어다 놓아 멜로디를 만들어 봐."],
 ["hint-11-2","목표의 높고 낮은 선과 내 칸의 자를 같은 자리끼리 비교해 봐."],
 ["hint-11-3","목표 다시 듣기를 눌러 봐. 헷갈린 칸을 눌러 비우고, 자 카드의 소리와 하나씩 비교해 봐."],
 ["hint-12-1","요청 카드의 높낮이와 크기를 읽어 봐."],
 ["hint-12-2","한 손잡이씩 움직여 어느 소리가 달라지는지 들어 봐."],
 ["hint-12-3","연주하기를 눌러 요청과 비교해. 길이와 세기 중 비교할 손잡이를 골라 봐."],
 ["hint-13-1","세 전달 실험의 듣기 버튼을 한 번씩 눌러 봐."],
 ["hint-13-2","소리를 내는 곳과 감지기 사이를 그림에서 찾아봐."],
 ["hint-14-1","상황 그림을 읽고 소리가 지난 물질을 골라 봐."],
 ["hint-14-2","소리가 난 곳과 듣는 곳을 먼저 찾아봐."],
 ["hint-14-3","상황 탭을 다시 봐. 두 곳 사이가 무엇으로 이어지는지 아래 보기와 비교해."],
 ["hint-15-1","그림을 보고 감지기를 소리가 지나온 물질에 놓아 봐."],
 ["hint-15-2","소리가 난 곳부터 듣는 곳까지 그림에서 손가락으로 따라가 봐."],
 ["hint-15-3","두 곳 사이에 공기·물·고체 중 무엇이 있는지 그림에서 찾아 감지기를 놓아 봐."],
 ["hint-16-2","이었을 때와 끊었을 때 그림에서 무엇이 달라지는지 봐."],
 ["hint-16-3","소리를 내는 친구와 듣는 친구 사이를 손가락으로 따라가 봐."],
 ["hint-17-1","현장 소리 듣기를 누르고 현장 제보를 읽어 봐."],
 ["hint-17-2","그림에서 소리가 난 곳과 소리를 들은 사람을 찾아봐."],
 ["hint-17-3","현장 소리 듣기를 다시 눌러 봐. 그림과 제보에서 장소·시간·사람의 단서를 비교해."],
 ["hint-18-1","적용 전과 적용 후의 소리를 비교해 봐."],
 ["hint-18-2","지금 선택한 방법이 어느 소리를 바꾸는지 들어 봐."],
 ["hint-18-3","적용 전 듣기와 적용 후 듣기를 번갈아 눌러 봐. 달라진 점과 그대로인 점을 찾아봐."],
 ["hint-19-1","현장 그림을 보고 알맞은 도구를 눌러 봐."],
 ["hint-19-2","누가, 어디에서, 언제 불편한지 그림에서 찾아봐."],
 ["hint-19-3","도구를 누르면 적용 전과 후 소리가 이어서 나와. 소리가 줄지 않았다면 다른 도구를 골라 봐."],
 ["hint-20-1","주민 요청을 읽고 전체 듣기를 눌러 봐."],
 ["hint-20-2","두 손잡이와 의자 도구를 한 번에 하나씩 바꿔 봐."],
 ["hint-20-3","전체 듣기를 다시 눌러 봐. 소리마다 주민 요청과 맞는지 비교하고, 어긋난 곳을 다시 조절해."],
 ["villain-1-1","떨림을 멈추면 소리도 멈추는 걸 알아냈어? 내 스피커가 조용해지잖아!"],
 ["villain-1-2","둥둥! 그래도 내 배는 아직 떨린다!"],
 ["villain-1-3","둥! 스피커 막이 떨려!"],
 ["villain-1-4","쉿! 떨림을 잡으니 조용해지잖아!"],
 ["villain-1-5","쳇, 스피커 전원은 꺼 줄게!"],
 ["villain-2-1","같은 북으로 큰 소리와 작은 소리를 만들었어? 내 볼륨 눈금은 숨겼는데!"],
 ["villain-2-2","쿵! 내 발소리는 무조건 최고 볼륨이다!"],
 ["villain-2-3","앗, 볼륨 손잡이가 돌아가!"],
 ["villain-2-4","내 큰 소리가 속삭임이 됐잖아!"],
 ["villain-2-5","흥, 경기장 볼륨은 적당히 맞출게!"],
 ["villain-3-1","긴 자랑 짧은 자로 멜로디를 맞췄어? 솔미라를 뒤집어 놨는데!"],
 ["villain-3-2","내 테마곡은 제일 낮게 시작해서 끝까지 삑!"],
 ["villain-3-3","삑! 내 음판이 한 칸 움직였어!"],
 ["villain-3-4","높고 낮은 소리가 다시 맞았잖아!"],
 ["villain-3-5","쳇, 음판은 네가 정해. 나는 삑 하고 퇴장!"],
 ["villain-4-1","공기랑 물, 탁자에서도 소리를 찾아냈어? 나는 선만 뽑으면 끝인 줄!"],
 ["villain-4-2","이젠 내 비밀 계획도 탁자에 들리겠군!"],
 ["villain-4-3","앗, 끊어 둔 신호가 연결됐어!"],
 ["villain-4-4","물속 감지기까지 깜빡이잖아!"],
 ["villain-4-5","흥, 전달 네트워크는 돌려줄게!"],
 ["villain-5-1","독서 시간에 북소리를 줄였어? 내 소음 공연은 어디서 하라고!"],
 ["villain-5-2","좋아, 앙코르는 아무도 없는 연습실이다!"],
 ["villain-5-3","앗, 북 아래 패드가 떨림을 잡았어!"],
 ["villain-5-4","소리 대신 책 넘기는 소리만 나잖아!"],
 ["villain-5-5","쉿! 여긴 도서관이니까 조용히 퇴장할게!"],
 // 2026-12-17 ElevenLabs fill (docs/VOICE-FILL-20261217.json): the volume arena (activities 5-8) and the coach lines every activity shares.
 ["predict-first","해 보기 전에 먼저 예측을 하나 골라 봐. 맞고 틀린 답은 없어."],
 ["basis-ask","좋아! 네가 관찰한 것에서 골라 봐."],
 ["basis-wrong","그건 네가 관찰한 것과 달라. 다시 살펴보고 골라 봐."],
 ["slow-down","천천히! 하나씩 살펴보고 골라 봐."],
 ["beans-ask","북 위에 콩알을 올렸어. 북을 더 세게 치면 콩알은 어떻게 될까?"],
 ["beans-1","북을 눌러 첫 소리를 담아 봐."],
 ["beans-2","치는 세기 손잡이를 움직여 다른 세기로 바꿔 봐."],
 ["beans-3","이제 북을 눌러 두 번째 소리를 담아 봐."],
 ["beans-a","A에 첫 소리를 담았어. 세기를 바꿔 한 번 더 쳐 봐."],
 ["beans-same","A와 같은 세기야. 다른 세기로 쳐서 B와 비교해 봐."],
 ["beans-equal","A와 B가 같아졌어. 다른 세기로 다시 쳐 봐."],
 ["beans-b","B에 새 소리를 담았어! 콩알이 튄 높이를 비교해 봐."],
 ["two-drums-1","유리방이라 소리는 안 들려. 북이 떨리는 모습을 하나씩 봐."],
 ["two-drums-2","떨림만 보고, 소리가 더 클 북을 골라 봐."],
 ["two-drums-hint-2","콩알이 얼마나 높이 튀는지, 북 가죽이 얼마나 크게 움직이는지 봐."],
 ["two-drums-hint-3","북 1과 북 2를 번갈아 눌러 봐. 더 크게 떨리는 북은 어느 쪽이야?"],
 ["two-drums-miss-1","두 북이 떨리는 모습을 다시 보고 비교해 봐."],
 ["two-drums-miss-2","콩알이 튄 높이를 비교해 봐. 더 높이 튄 북은 어느 쪽이야?"],
 ["two-drums-miss-3","지금 고른 북이 정말 더 컸다면 콩알도 더 높이 튀었어야 해. 두 높이 표시를 견주어 봐."],
 ["two-drums-again","두 북이 떨리는 모습을 모두 다시 보고 골라 봐."],
 ["signal-ask-1","바로 옆 친구가 놀라지 않게 보내 줘"],
 ["signal-ask-2","멀리 있는 친구도 듣게 보내 줘"],
 ["signal-ask-3","가운데 친구에게 딱 맞게 보내 줘"],
 ["signal-cue","요청에 맞는 크기로 북을 쓸어 쳐 봐."],
 ["signal-good-1","가까운 친구에게 딱 알맞게 들렸어! 친구가 활짝 웃었어."],
 ["signal-good-2","멀리 있는 친구에게 딱 알맞게 들렸어! 친구가 활짝 웃었어."],
 ["signal-near-loud","가까운 친구가 깜짝 놀랐어. 소리가 너무 컸나 봐."],
 ["signal-far-quiet","멀리 있는 친구가 잘 못 들었대. 소리가 너무 작았나 봐."],
 ["signal-mid-quiet","가운데 친구가 잘 못 들었대. 소리가 너무 작았나 봐."],
 ["signal-mid-loud","가운데 친구가 깜짝 놀랐어. 소리가 너무 컸나 봐."],
 ["signal-try-2","북을 쓸어내리는 길이를 바꿔서 다시 쳐 봐."],
 ["signal-try-3","쳐 본 세기에는 표시를 해 뒀어. 아직 안 쳐 본 세기가 있어?"],
 ["cheer-cue","세기 표시가 알맞은 칸에 들어온 순간 ‘둥! 지금 치기’를 눌러 줘."],
 ["cheer-cue-calm","무대에 나온 동물에게 어울리는 세기를 골라 북을 쳐 줘."],
 ["cheer-hint-2","무대에 나온 동물의 몸집을 먼저 봐. 몸집이 크면 큰 발소리가 어울려."],
 ["cheer-good-1","좋아! 생쥐가 살금살금 지나갔어. 다음은 누구 발소리일까?"],
 ["cheer-good-2","좋아! 강아지가 타박타박 지나갔어. 다음은 누구 발소리일까?"],
 ["cheer-good-3","좋아! 코끼리가 쿵쿵 지나갔어. 다음은 누구 발소리일까?"],
 ["cheer-round","발소리 연주 성공! 동물 친구들이 무대를 모두 지나갔어."],
 ["cheer-far-quiet","코끼리 발소리가 너무 작아. 북이 너무 작게 떨렸나 봐."],
 ["cheer-mid-quiet","강아지 발소리가 너무 작아. 북이 너무 작게 떨렸나 봐."],
 ["cheer-near-loud","생쥐 발소리가 너무 커. 북이 너무 크게 떨렸나 봐."],
 ["cheer-mid-loud","강아지 발소리가 너무 커. 북이 너무 크게 떨렸나 봐."],
 ["cheer-try-2","표시가 다른 세기 칸에 들어왔을 때 쳐 봐."],
 ["cheer-try-3","몸집이 작으면 살살, 몸집이 크면 세게 쳐야 어울려. 표시가 그 칸에 들어오는 순간을 기다려 봐."],
 ["cheer-try-2-calm","다른 세기로 쳐 봐."],
 ["cheer-try-3-calm","몸집이 작으면 살살, 몸집이 크면 세게 쳐야 어울려. 그 세기를 골라 다시 쳐 봐."],
 ["guess-higher","내 예측: 더 높이 튈 거야."],
 ["guess-same","내 예측: 똑같이 튈 거야."],
 ["guess-unsure","내 예측: 잘 모르겠어."],
 ["guess-go","이제 직접 해 보고 확인하자."],
 // 2026-12-17, second fill (same ledger): the other four facilities — guidance, misses, stories and the 3D run.
 ["shake-ask","울리기 전에 예측해 봐. 소리가 나는 동안 물체는 어떻게 될까?"],
 ["shake-first","울리기 전에 먼저 예측을 하나 골라 봐. 맞고 틀린 답은 없어."],
 ["shake-cue","악기 버튼을 눌러 떨림을 관찰해 봐."],
 ["shake-pick","떨림 그림을 떠올리며 골라 봐."],
 ["shake-more","아직 안 울려 본 물체를 눌러. 먼저 본 물체와 움직임을 비교해 봐."],
 ["shake-miss-1","울리는 동안 어디가 움직이는지 다시 봐."],
 ["shake-miss-2","아직 안 울려 본 물체도 울려 봐. 큰 물체와 작은 물체의 떨림 그림을 비교해."],
 ["shake-miss-3","‘큰 물체만’이 맞다면 작은 물체의 떨림 그림은 가만히 있어야 해. 작은 물체를 울려서 확인해 봐."],
 ["shake-again","물체 두 개를 다시 울려 보고 골라 봐."],
 ["fork-cue","‘소리굽쇠 울리기’를 눌러 소리와 그림을 살펴봐."],
 ["fork-stop","‘잡아서 멈추기’를 눌러 소리와 떨림이 어떻게 바뀌는지 봐."],
 ["parts-cue","‘울려 보기’를 눌러 그림과 소리를 살펴봐."],
 ["parts-look","울리는 동안 그림을 보고 골라 봐."],
 ["parts-first","먼저 ‘울려 보기’를 눌러 어디가 먼저 떨리기 시작하는지 관찰해 봐."],
 ["parts-hint-2","‘다시 울리기’를 눌러 번호가 붙은 세 곳을 비교해 봐."],
 ["parts-body","몸통도 뒤따라 함께 울려. 그런데 손가락으로 직접 튕긴 곳은 어디였을까? ‘다시 울리기’를 눌러 먼저 움직이는 곳을 봐."],
 ["parts-miss-1","‘다시 울리기’를 눌러. 직접 튕기거나 두드린 곳이 어디인지, 어디가 먼저 움직이는지 비교해 봐."],
 ["parts-miss-2","소리가 나는 동안 번호가 붙은 세 곳을 비교해 봐. 가만히 있는 곳과 흔들리는 곳이 달라."],
 ["parts-miss-3","골라 본 곳에는 표시를 해 뒀어. ‘다시 울리기’를 누르고 번호가 붙은 곳을 하나씩 봐."],
 ["parts-good-1","맞아! 팽팽한 줄이 먼저 떨리기 시작했어. 나무 몸통은 줄의 떨림을 받아 뒤따라 함께 울려."],
 ["parts-good-2","맞아! 삼각형 쇠막대가 먼저 떨리기 시작했어."],
 ["parts-again","다시 울려 보고 골라 봐."],
 ["rhythm-first","먼저 울려야 떨림을 멈출 수 있어."],
 ["rhythm-miss-1","목표 신호와 내 신호의 같은 자리를 비교해 봐. 앞서 만든 신호는 그대로야."],
 ["rhythm-miss-2-2","목표 신호를 왼쪽부터 세어 봐. 지금은 2번째 칸 차례야."],
 ["rhythm-miss-2-4","목표 신호를 왼쪽부터 세어 봐. 지금은 4번째 칸 차례야."],
 // Cut from el-rhythm-miss-3-2.mp3 (0–5.3 s, 5.5 s–end): the question is read once the signal was looked at again.
 ["rhythm-rest-2","2번째 칸은 평평한 선이야. 평평한 선은 떨림이 멈췄다는 뜻이야."],
 ["rhythm-which","어느 단추를 눌러야 할까?"],
 ["rhythm-miss-3-4","4번째 칸은 평평한 선이야. 평평한 선은 떨림이 멈췄다는 뜻이야. 어느 단추를 눌러야 할까?"],
 ["rhythm-good","신호가 도착했어! 울림새가 똑같이 노래했어."],
 ["rhythm-stopped","소리가 멈췄어. 처음부터를 눌러 신호를 다시 연주해 봐."],
 ["run-rhythm-1","위 화살표를 눌러 첫 북에 다가가 봐."],
 ["run-jump","위 화살표를 누른 채 점프해 봐."],
 ["run-ring","뛰어 밟았더니 북이 떨리면서 소리가 나!"],
 ["run-rhythm-2","다음 북에는 걸어서 올라가 봐. 무엇이 달라질까?"],
 ["run-rest","살며시 올랐더니 이 북은 떨리지 않아. 소리 없이 쉼!"],
 ["run-rhythm-3","좋아! 이제 북에 그려진 신호대로 징검다리를 건너 봐."],
 ["run-rhythm-play","북에 그려진 신호대로 건너 봐. 울림 북은 점프, 쉼 북은 걸어서!"],
 ["run-rhythm-skip","북을 하나씩 차례로 밟아 줘."],
 ["run-fall","괜찮아! 방금 서 있던 곳에서 다시 가 보자."],
 ["run-rhythm-restart","소리가 멈췄어. 이 구간을 처음부터 다시 건너 보자."],
 ["run-rhythm-hint","북에 그려진 신호와 내가 밟은 방법을 비교해 봐. 뛰어 밟으면 북이 떨려서 소리가 나고, 살며시 걸어 오르면 떨리지 않아."],
 ["run-melody-1","연습: 길이가 다른 세 발판을 모두 밟아 소리를 비교해 봐."],
 ["run-melody-2","좋아! 짧은 발판과 긴 발판의 소리가 어떻게 달랐지?"],
 ["run-melody-3","목표 듣기를 눌러 멜로디를 들어 봐."],
 ["run-melody-play","목표를 듣고, 줄마다 발판 하나를 골라 밟아 봐."],
 ["run-melody-skip","앞줄 발판부터 차례로 밟아 줘."],
 ["run-melody-retry","목표와 다른 발판이 있어. 목표를 다시 듣고 첫 줄부터 골라 봐."],
 ["run-note-6","짧은 자(6 cm)를 밟았더니 높은 소리가 났어."],
 ["run-note-12","중간 자(12 cm)를 밟았더니 중간 높이의 소리가 났어."],
 ["run-note-18","긴 자(18 cm)를 밟았더니 낮은 소리가 났어."],
 ["run-melody-hint","목표를 다시 듣고, 연습 발판에서 들은 소리와 비교해 봐. 발판 길이에 따라 높낮이가 달라."],
 ["run-closed","3D 달리기를 열지 못해 기존 방식으로 진행해. 지금까지 만든 신호는 그대로야."],
 ["ruler-ask","튕겨 보기 전에 예측해 봐. 자의 떨리는 부분을 짧게 하면 소리는 어떻게 될까?"],
 ["guess-pitch-up","내 예측: 더 높아질 거야."],
 ["guess-pitch-down","내 예측: 더 낮아질 거야."],
 ["ruler-cue","길이 손잡이를 움직여 두 소리를 비교해 봐."],
 ["tune-cue","목표 신호 듣기를 눌러 음 높이를 들어 봐."],
 ["tune-first","먼저 목표 신호를 들어 봐."],
 ["tune-miss","목표 신호 듣기를 다시 눌러. 헷갈린 자리의 소리를 비교하고 연주해 봐."],
 ["melody-cue","목표 듣기를 눌러 음 높이를 들어 봐."],
 ["melody-first","목표 멜로디를 먼저 듣고 만들어 줘."],
 ["melody-other","목표와 다른 칸이 있어."], // cut from melody-miss-1 (0–1.82 s), not a new recording
 ["melody-miss-1","목표와 다른 칸이 있어. 칸을 눌러 비우거나 다른 자를 끌어다 바꿔 봐."],
 ["melody-miss-2","목표 그림에서 삐오가 높이 앉을수록 높은 소리야. 자를 하나씩 눌러 긴 자와 짧은 자의 소리를 비교해 봐."],
 ["melody-miss-3","목표와 같은 칸만 남겨 뒀어. 목표를 다시 듣고 빈칸에 들어갈 자를 골라 봐."],
 ["melody-good","멜로디 편지가 도착했어! 친구가 똑같은 멜로디를 들었어."],
 ["mix-order-1","높낮이 높음 크기 작게"],
 ["mix-order-2","높낮이 낮음 크기 크게"],
 ["mix-order-3","높낮이 높음 크기 크게"],
 ["mix-cue-1","길이 손잡이를 움직여 높낮이를 비교해 봐."],
 ["mix-cue-2","세기 손잡이를 움직여 소리 크기를 비교해 봐."],
 ["mix-cue-3","연주하기를 눌러 주문한 소리와 비교해 봐."],
 ["mix-compare-pitch","세기는 그대로 두고 긴 자, 짧은 자를 차례로 들었어. 무엇이 달라졌어?"],
 ["mix-compare-force","길이는 그대로 두고 약하게, 세게 차례로 들었어. 무엇이 달라졌어?"],
 ["mix-miss-1","주문 카드와 방금 낸 소리를 비교해 봐. 높낮이와 크기 가운데 무엇이 달랐어?"],
 ["mix-miss-2","‘길이만 바꿔 듣기’와 ‘세기만 바꿔 듣기’를 눌러 봐. 어느 쪽이 높낮이를 바꾸는지 들어 봐."],
 ["mix-off-both","높낮이와 크기가 모두 주문과 달라."],
 ["mix-off-pitch","크기는 맞았어. 높낮이가 주문과 달라."],
 ["mix-off-force","높낮이는 맞았어. 크기가 주문과 달라."],
 ["mix-off-next","그 소리를 바꾸는 손잡이를 찾아 움직여 봐."],
 ["mix-good-1","주문대로 났어! 주민이 고개를 끄덕였어."],
 ["demo-stopped","자동실험을 멈췄어. 내 설정으로 돌아왔으니 직접 조절하고 조작해 봐."],
 ["travel-ask","실험하기 전에 예측해 봐. 물속에서도 소리가 들릴까?"],
 ["guess-heard","내 예측: 들릴 거야."],
 ["guess-silent","내 예측: 안 들릴 거야."],
 ["case-story-1","열린 문 밖 친구의 목소리가 귀에 들려. 사이에 있는 것은?"],
 ["case-story-2","물속 돌 두 개를 부딪칠 때, 물속 감지기에 소리가 전해져."],
 ["case-story-3","탁자 한쪽을 살짝 두드렸더니, 탁자에 댄 귀로 들렸어."],
 ["case-good-1","맞아! 공기를 통해 전달됐어. 두 친구 사이에는 공기가 있었지."],
 ["case-good-2","맞아! 물을 통해 전달됐어. 돌과 감지기가 모두 물속에 있었지."],
 ["case-good-3","맞아! 고체를 통해 전달됐어. 단단한 탁자가 손에서 귀까지 이어져 있었지."],
 ["path-air","공기를 골랐구나. 소리가 지나간 길이 정말 공기로만 채워져 있었는지 그림을 다시 봐."],
 ["path-water","물을 골랐구나. 소리가 지나간 길에 물이 있었는지 그림에서 다시 찾아봐."],
 ["path-solid","고체를 골랐구나. 소리가 지나간 길에 단단한 물체가 이어져 있었는지 그림을 다시 봐."],
 ["path-miss-2","그림에서 소리가 난 곳과 들은 곳을 손가락으로 이어 봐. 그 사이를 채우고 있는 것은 무엇일까?"],
 ["path-miss-3","골라 본 것에는 표시를 해 뒀어. 소리가 지나간 길을 그림에서 따라가 봐."],
 ["look-again","그림을 눌러 다시 살펴보고 골라 봐."],
 ["sensor-story-1","선생님의 호루라기 소리가 멀리 있는 친구들에게 들려."],
 ["sensor-story-2","돌고래 소리를 수조 안 물속 마이크로 들었어."],
 ["sensor-story-3","옆방에서 벽에 못을 박자, 벽에 귀를 댄 친구에게 소리가 들려."],
 ["sensor-good-1","공기로 도착했어! 친구들이 호루라기 소리를 들었어."],
 ["sensor-good-2","물로 도착했어! 마이크에 돌고래 소리가 들어왔어."],
 ["story-concert","작은 음악회에서 친구의 노랫소리가 관객의 귀에 들려."],
 ["story-river","물속 마이크로 강바닥 돌이 부딪치는 소리를 들었어."],
 ["story-concert-good","공기로 도착했어! 노래하는 친구와 관객 사이에는 공기가 있었지."],
 ["story-river-good","물로 도착했어! 돌과 마이크가 모두 물속에 있었지."],
 ["scene-ask","들어 보기 전에 예측해 봐. 신나는 북소리는 누구에게나 듣기 좋을까?"],
 ["guess-all-like","내 예측: 누구에게나 좋을 거야."],
 ["guess-some-mind","내 예측: 불편한 사람도 있을 거야."],
 ["scene-clue","그림과 제보에서 단서를 찾아 골라 봐."],
 ["scene-clue-again","그림과 제보를 다시 살펴보고 골라 봐."],
 ["scene-again","현장 소리를 다시 듣고 골라 봐."],
 ["quiet-before","적용 전 듣기를 눌러 지금 들리는 소리를 기억해 봐."],
 ["quiet-choose","해결 방법 하나를 고르고 적용 후 듣기를 눌러 봐."],
 ["quiet-why","소리가 줄어든 까닭을 네가 한 일에서 골라 봐."],
 ["quiet-tool-pad","「북 아래 패드」 도구를 썼어."],
 ["quiet-tool-volume","「더 작은 세기로」 도구를 썼어."],
 ["quiet-tool-time","「연습 시간 바꾸기」 도구를 썼어."],
 ["quiet-after","‘적용 후 듣기’를 눌러 달라진 점을 들어 봐."],
 ["quiet-less","도구 하나를 뺐어. ‘적용 후 듣기’를 눌러 다시 들어 봐."],
 ["quiet-none","도구를 모두 뺐어. 쓸 도구를 골라 봐."],
 ["quiet-reading","지금은 독서 시간이어서 조용해. 북 연습은 독서가 끝난 뒤에 해."],
 ["quiet-reason-miss","그 까닭은 네가 쓴 도구와 맞지 않아. 적용한 도구를 보고 적용 후 소리를 다시 들어 봐."],
 ["quiet-again","적용 전과 후를 둘 다 다시 듣고 골라 봐."],
 ["care-cue","현장에 맞는 도구를 눌러 봐."],
 ["care-chair-title","의자를 끌 때마다 드르륵!"],
 ["care-chair-scene","책 읽는 친구 옆에서 의자를 옮기고 있어."],
 ["care-chair-volume","의자에는 소리를 줄이는 손잡이가 없어."],
 ["care-chair-time","의자는 지금 옮겨야 해서 나중으로 미룰 수 없어."],
 ["care-chair-place","의자는 이 자리에서 써야 해서 다른 곳으로 가져갈 수 없어."],
 ["care-chair-good","해결! 옆 친구가 편하게 책을 읽어."],
 ["care-music-title","복도 음악이 너무 커!"],
 ["care-music-scene","옆 교실에서 발표하는 말이 잘 안 들려."],
 ["care-music-pad","패드는 바닥에 긁히는 소리를 줄여. 스피커에서 나오는 음악에는 맞지 않아."],
 ["care-music-time","발표는 지금 하고 있어서 기다릴 수 없어."],
 ["care-music-place","큰 스피커는 무거워서 다른 곳으로 옮기기 어려워."],
 ["care-music-good","해결! 옆 교실에서 발표가 잘 들려."],
 ["care-drum-title","독서 시간과 북 연습이 겹쳐!"],
 ["care-drum-scene","연습도 하고 싶고, 조용히 책도 읽고 싶어."],
 ["care-drum-pad","패드를 깔면 소리가 조금 줄지만, 조용히 책을 읽기에는 아직 커."],
 ["care-drum-volume","북을 살살 치기만 하면 연습을 제대로 할 수 없어."],
 ["care-drum-place","북 연습실과 독서실은 자리가 정해져 있어 옮길 수 없어."],
 ["care-drum-good","해결! 북 연습도, 독서도 모두 즐겁게 했어."],
 ["care-cheer-title","교실 문 바로 앞에서 응원해!"],
 ["care-cheer-scene","응원 장소를 옮길 수 있는 넓은 운동장이 있어."],
 ["care-cheer-pad","응원 소리는 바닥이 아니라 목소리에서 나."],
 ["care-cheer-volume","응원은 힘차게 해야 해서 작게 하기 어려워."],
 ["care-cheer-time","수업은 지금 하고 있어서 응원 시간을 바꿀 수 없어."],
 ["care-try-1","다른 도구를 골라 봐."],
 ["care-try-2","그림에서 소리를 내는 것이 무엇인지, 무엇을 바꿀 수 있는지 살펴봐."],
 ["care-try-3","골라 본 도구에는 표시를 해 뒀어. 그림에서 바꿀 수 있는 것을 찾아봐."],
 ["festival-ask-1","음악이 조금 작으면 좋겠어"],
 ["festival-ask-2","안내 방송이 잘 들려야 해"],
 ["festival-ask-3","의자 끄는 소리가 불편해"],
 ["festival-off","음악이 꺼지면 축제가 심심해. 조금만 줄여 봐."],
 ["festival-again","체크 안 된 요청을 읽고 다시 들어 봐."],
 ["record-first-drum","관찰 활동에서 기록 만들기를 눌러. 북 치는 세기를 바꿔 비교할 두 소리를 담아 봐."],
 // 2026-12-22: arcade lane runs (세기 북 · 소리 길 징검다리), the run's own rhythm finish line and the two last-round lines.
 ["run-signal-how","세기가 다른 북으로 점프해서 쳐 봐!"],
 ["run-signal-hint","물결이 어디까지 퍼졌는지 봐. 북을 치는 세기를 바꾸면 소리 물결이 달라져."],
 ["run-sensor-how","소리가 지나온 물질 발판으로 점프해 봐!"],
 ["run-sensor-hint","그림에서 소리가 난 곳과 들은 곳 사이를 채운 것을 찾아봐."],
 ["signal-good-3","가운데 친구에게 딱 알맞게 들렸어! 친구가 활짝 웃었어."],
 ["sensor-good-3","고체로 도착했어! 친구가 못 박는 소리를 들었어."],
 ["run-solutions-how","소리를 줄일 도구 발판으로 점프해 봐!"],
 ["care-cheer-good","해결! 교실도 운동장도 모두 신이 났어."],
 ["record-first-scene","관찰 활동에서 기록 만들기를 눌러. 현장 소리를 듣고 상황을 살펴봐."],
 // 2026-12-25 (docs/VOICE-FILL-20261225.json): the learner's own sentence at the end of each facility.
 ["sentence-ask","낱말 카드 두 장을 골라 네가 알아낸 것을 한 문장으로 만들어 봐."],
 ["sentence-ask-2","둘째 카드를 골라 네가 알아낸 것을 한 문장으로 만들어 봐."],
 ["sentence-look-1","울리던 소리굽쇠를 손으로 잡았을 때를 떠올려 봐."],
 ["sentence-look-2","살살 칠 때와 세게 칠 때 콩알과 소리가 어떻게 달랐는지 떠올려 봐."],
 ["sentence-look-3","긴 자와 짧은 자를 튕겼을 때의 소리를 떠올려 봐."],
 ["sentence-look-4","소리가 난 곳과 들은 곳 사이에 무엇이 있었는지 떠올려 봐."],
 ["sentence-look-5","도구를 쓰기 전과 쓴 뒤에 무엇이 달라졌는지 떠올려 봐."],
 ["way-bar-1","한 친구가 한쪽을 살살 두드려. 반대쪽 친구를 눌러 귀를 붙여 봐."],
 ["way-bar-2","친구에게 소리가 들려! 이번에는 친구를 눌러 귀를 떼어 봐."],
 ["way-phone-1","누가 가운데를 꽉 잡고 있어. 손을 눌러 놓아 봐."],
 ["way-phone-2","친구에게 소리가 들려! 이번에는 가운데를 눌러 다시 잡아 봐."],
 ["way-point","소리가 뚝 끊겼어! 소리가 지나간 곳을 그림에서 눌러 봐."],
 ["way-ask","소리가 지나가던 길이 어디였을까?"],
 ["way-again","골라 본 곳에는 표시를 해 뒀어. 한 번 더 이었다 끊어 보며 살펴봐."],
 ["way-bar-good","소리가 철봉을 지나 친구 귀까지 갔어!"]
].map(([id,text])=>[id,{text,src:`${dir}el-${id}${again.has(id)?'-20261225b':matched.has(id)?'-20261205':today.has(id)?'-20261225':redone.has(id)?'-20261224':''}.mp3`}]));
export const voiceAssets=Object.values(voiceLines).map(line=>line.src.slice(1));
const byText=new Map(Object.entries(voiceLines).map(([id,line])=>[line.text,id]));
/** The voice line whose words match this on-screen text exactly, if there is one. */
export function voiceFor(text){return byText.get(String(text||'').trim())||null;}
/** The lines that read this on-screen text: one, or two when a coach message is a reaction followed by what to do next. */
export function voicesFor(text){
 const words=String(text||'').trim(),whole=voiceFor(words);if(whole)return [whole];
 // A request card has no full stop; in a line with two sentences it gets one.
 for(const [start,id] of byText)for(const gap of [' ','. ']){const rest=words.startsWith(start+gap)&&voiceFor(words.slice(start.length+gap.length));if(rest)return [id,rest];}
 return [];
}
/** Reads the visible request-completion heading before its next-step cue. */
export function voiceCue(id,requestComplete=false){return requestComplete&&['lesson-done','stage-done'].includes(id)?['quest-done',id]:[id];}

// wait(): milliseconds until the line may start (an experiment sound or an answer chime still playing). A voice
// never cuts them; the line starts once they have ended.
// Villain lines (map noise speakers) never cut another character: while one speaks the villain line waits up to
// 2 s for it, or is skipped. A guide line that arrives while a villain line plays waits up to 2 s for it to end.
const PATIENCE=2000;
const isVillain=id=>String(id).startsWith('villain-');
export function createVoice({enabled,quiet=()=>{},onSpeaking=()=>{},wait=()=>0}){
 let audio=null,chain=[],waiting=null,ticket=0,timer=null,current=null,held=null,heldId=null;
 function release(){onSpeaking(null);if(audio){audio.onended=null;audio.onerror=null;audio.pause();audio.removeAttribute('src');audio.load();audio=null;}}
 function drop(){if(held){const clip=held;held=null;heldId=null;clip.onended=null;clip.onerror=null;clip.pause();}}
 function stop(){ticket++;clearTimeout(timer);timer=null;chain=[];waiting=null;current=null;drop();release();quiet(false);}
 function next(id){
  const line=voiceLines[id];if(!line)return finish();
  current=id;release();const mine=ticket,clip=new Audio(line.src);audio=clip;clip.preload='auto';
  const active=()=>mine===ticket&&audio===clip;
  clip.addEventListener?.('playing',()=>{if(active())onSpeaking(id);});
  for(const event of ['waiting','pause'])clip.addEventListener?.(event,()=>{if(active())onSpeaking(null);});
  clip.onended=()=>{if(mine===ticket)finish();};
  clip.onerror=()=>{if(mine===ticket)finish();};
  clip.play().then(()=>{if(active())onSpeaking(id);}).catch(()=>{if(mine===ticket)stop();});
 }
 function finish(){const id=chain.shift();if(id)next(id);else{current=null;release();quiet(false);}}
 const speaking=()=>Boolean(audio&&current&&!audio.paused&&!audio.ended);
 /** Plays ids in order after an optional delay; anything playing stops first (villain lines: see above). */
 function say(ids,delay=0){
  const list=(Array.isArray(ids)?ids:[ids]).filter(id=>voiceLines[id]),villain=list.length>0&&list.every(isVillain);
  if(villain&&speaking()&&!isVillain(current)){
   if(!enabled())return;
   const asked=Date.now(),mine=ticket;
   const retry=()=>{if(mine!==ticket)return;if(!speaking()||isVillain(current))return say(list,0);if(Date.now()-asked<PATIENCE)setTimeout(retry,100);};
   setTimeout(retry,100);return;
  }
  // A villain line already playing is handed over, not cut: the new line waits for it (at most 2 s).
  const handOver=!villain&&list.length&&enabled()&&speaking()&&isVillain(current);
  if(handOver){drop();held=audio;heldId=current;audio=null;held.onerror=held.onended=()=>{held=null;heldId=null;};ticket++;clearTimeout(timer);timer=null;chain=[];current=null;onSpeaking(null);}
  else stop();
  if(!list.length||!enabled()||typeof document!=='undefined'&&document.hidden){if(handOver)stop();return;}
  const mine=ticket,asked=Date.now();
  const start=()=>{
   if(mine!==ticket)return;if(!enabled())return stop();
   if(held&&!held.paused&&!held.ended&&Date.now()-asked<PATIENCE){timer=setTimeout(start,100);return;}
   // Before the first tap or key the browser refuses to play: the line is not tried (the app asks again after that input).
   if(typeof navigator!=='undefined'&&navigator.userActivation?.hasBeenActive===false){stop();return;}
   drop();const left=wait();if(left>0){timer=setTimeout(start,left+60);return;}
   waiting=null;quiet(true);chain=list.slice(1);next(list[0]);
  };
  waiting=list;timer=setTimeout(start,delay);
 }
 /** Like say, but a line being read, or still waiting for a sound to end, is finished first. */
 function add(ids,delay=0){const queue=waiting||(speaking()?chain:null);if(!queue)return say(ids,delay);queue.push(...(Array.isArray(ids)?ids:[ids]).filter(id=>voiceLines[id]));}
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 if(typeof window!=='undefined')window.addEventListener('pagehide',stop);
 // While a guide waits for a villain to finish, the clip belongs to held, not current.
 const hasLine=id=>Boolean(id&&(id===current||id===heldId||waiting?.includes(id)));
 return {say,add,stop,hasLine,get playing(){return current;}};
}
