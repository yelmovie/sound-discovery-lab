// Popups: resident lines, story films, settings, lesson completion and concept films (moved from app.js, unchanged).
import { portraitMarkup } from './npc-scene.js';
import { art, badgeArt } from './illustrations.js';
import { stages, introFilm, finaleFilm, LESSON_COUNT, lessons, achievements } from './data.js';
import { stageDone, evidenceCount } from './model.js';
import { voiceLines } from './voice.js';
import { filmLines } from './film-lines.js';
import { settingsContent as copy } from './settings-content.js';
import { APP_VERSION } from './version.js';
import { concepts, conceptView, emphasize, conceptTerms } from './concepts.js';
import { evidenceMatches } from './progress.js';
import { mySentence } from './my-sentence.js';
import { state, openModal, modalRoot, voice, sound, route, navigate, closeModal } from './app.js';
import { esc, voiceButton, button, icon } from './app-markup.js';

const pioPortrait=(hue=0)=>'<div class="npc-stage-art">'+portraitMarkup('/image/generated/dialogue/pio.webp',{hue})+'</div>';
function residentDialogue(stage){
 const data=stages[stage];if(!data||!stageDone(state,stage))return;
 const id='restored-'+(stage+1), name=data.name+' 주민';
 openModal(pioPortrait([-20,200,60,-55,150][stage])+'<div class="story-card"><p>'+esc(data.restored)+'</p></div>',name,voiceButton(id,name+' 목소리 다시 듣기',true)+button('닫기','close','','btn primary'),'npc');
 modalRoot.querySelector('dialog').dataset.voiceLines=id;voice.say(id);
}
// Story films (2026-11-21): full-screen like 1~8. The opening plays once on the first start (and from "도시 이야기 보기");
// the finale plays when the core is restored (and from "엔딩 다시 보기"). Captions, Pio's recorded lines and the theme music
// are inside the films, so the separate voice chains do not play. Voice or all sound off mutes the film (captions stay)
// and the background music keeps playing; with sound on the theme waits until the film stops. The same lines stay in
// the dialog for screen readers, and show on screen if the film cannot load.
const INTRO_SEEN='ullim-intro-seen';
function introSeen(){try{return localStorage.getItem(INTRO_SEEN)==='1';}catch{return false;}}
function openFilm(film,id,label,lines,footer,onEnd){
 const quiet=state.settings.muted||!state.settings.voice;
 openModal(`<div class="film-stage"><video id="${id}" playsinline preload="auto" poster="/${film.poster}" ${quiet?'muted':''} aria-label="${label} · ${film.seconds}초 영상, 자막 포함"><source src="/${film.src}" type="video/mp4"></video><div class="film-transcript sr-only"><p class="intro-fallback" role="status" hidden>영상을 불러오지 못했어. 이야기 글을 읽어 줘.</p><span class="npc-scene-name">울림새 삐오</span>${lines.map(l=>`<p>${esc(filmLines[l] ?? voiceLines[l].text)}</p>`).join('')}</div></div>`,label,footer,'film');
 voice.stop();
 const video=modalRoot.querySelector(`#${id}`);if(!video)return;
 video.addEventListener('playing',()=>{if(!video.muted)sound.holdBgm(film.seconds+2);});
 video.addEventListener('pause',()=>sound.releaseBgm());
 video.addEventListener('ended',()=>{sound.releaseBgm();if(video.isConnected)onEnd();});
 video.querySelector('source').addEventListener('error',()=>{const t=modalRoot.querySelector('.film-transcript');t?.classList.remove('sr-only');t?.querySelector('.intro-fallback')?.removeAttribute('hidden');video.hidden=true;sound.releaseBgm();});
 if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)void video.play().catch(()=>{});else video.controls=true;
}
function openIntro(next){try{localStorage.setItem(INTRO_SEEN,'1');}catch{}openFilm(introFilm,'intro-video','울림도시 이야기',['guide-1','story-1','story-2','title-bubble'],button(`건너뛰기 ${icon('arrow')}`,'goto',`data-route="${next}"`,'btn primary film-skip'),()=>navigate(next));}
function openFinale(){openFilm(finaleFilm,'finale-video','울림도시가 다시 깨어났어',['final-title','final-core','ending-1','ending-2','finale-thanks'],button(`인증서 보기 ${icon('arrow')}`,'close','','btn primary film-skip'),()=>closeModal());}
function showSettings(){const paragraphs=items=>items.map(x=>`<p>${esc(x)}</p>`).join('');const toggle=(label,key,action='sound-setting')=>`<div class="setting-row"><b>${label}</b><button class="switch ${state.settings[key]?'on':''}" role="switch" aria-checked="${state.settings[key]}" aria-label="${label}" data-action="${action}" data-key="${key}"><span></span></button></div>`;openModal(`<div data-science-settings class="science-settings-body"><div class="science-settings-audio">${toggle('배경 음악','bgm')}<div class="setting-row"><label for="bgm-volume">배경 음악 크기 <output id="bgm-value">${state.settings.bgmVolume}</output></label><input id="bgm-volume" type="range" min="0" max="100" step="5" value="${state.settings.bgmVolume}" ${state.settings.bgm?'':'disabled'}></div>${toggle('효과음','sfx')}<div class="setting-row"><label for="sfx-volume">효과음 크기 <output id="sfx-value">${state.settings.sfxVolume}</output></label><input id="sfx-volume" type="range" min="0" max="100" step="5" value="${state.settings.sfxVolume}" ${state.settings.sfx?'':'disabled'}></div>${toggle('실험 소리','experiments')}${toggle('목소리','voice')}</div><div class="settings-shortcuts science-settings-actions">${button('이 탐험을 하는 이유 다시 보기','story','','btn secondary settings-story')}<div class="settings-voice science-settings-full">${button('안내 목소리 듣기','guide-voice','aria-haspopup="dialog"','btn secondary')}<small>AI 생성 음성</small></div><p class="settings-progress">지금 기록 · 증거 ${evidenceCount(state)} / ${LESSON_COUNT} · 복구 배지 ${stages.filter((_,i)=>stageDone(state,i)).length} / 5</p>${state.restored?button('엔딩 다시 보기','ending','','btn quiet')+button('인증서 받기','certificate','','btn quiet'):''}</div><details><summary>앱 정보 · 배움과 보상</summary><p><b>탐험 목적</b> ${copy.purpose}</p><p><b>미션 보상</b> ${copy.reward}</p><p><b>남는 배움</b> ${copy.learning}</p><p>울림도시 대작전 v${APP_VERSION} · ${copy.signature}</p></details><details><summary>학생용 가이드</summary>${paragraphs([...copy.student,'방해 스피커 악당이 가까이 있을 때 원형 버튼이나 스페이스바로 공격해요.'])}</details><details><summary>교사용 가이드</summary>${paragraphs(copy.teacher)}<details><summary>성취기준</summary><p>${copy.curriculumIntro}</p>${paragraphs(copy.standards)}</details><details><summary>교사용 도구</summary>${toggle('실험 자동재생 허용','allowAutoplay','allow-autoplay')}<p>허용하면 이 브라우저의 활동 화면에 자동재생 버튼이 보여요.</p><p>버튼 하나로 모든 활동과 마무리를 열어요. 시연 중 조작·정답·완료 기록은 학생 기록에 저장하지 않아요.</p><p>열린 동안 화면 왼쪽 아래 ← → 버튼(키보드 방향키)으로 활동을 하나씩 넘기고, 오른쪽 아래 ‘다음 스테이지’로 다음 시설까지 바로 건너뛸 수 있어요.</p>${button(state.settings.admin?'모두 열림 · 다시 누르면 닫기':'모든 단계 한 번에 열기','admin',`aria-pressed="${state.settings.admin}"`,'btn secondary wide')}<p>수업 시연용이에요. 다시 누르거나 새로고침하면 학생의 원래 진행으로 돌아가요.</p></details></details><details><summary>이미지·소리·저작권 고지</summary>${paragraphs(copy.credits)}<details><summary>자료 출처 모아 보기</summary>${paragraphs(copy.sources)}</details>${paragraphs(copy.copyright)}</details></div>`,'설정',`${button('탐험 기록 초기화','reset-confirm','','btn danger')}${button('닫기','close','','btn primary')}`,'settings');}
function completion(i){
 if(!evidenceMatches(state,i))return;
 if(i%4===3&&!mySentence(state,lessons[i].stage))return;
 if(i%4===3&&stageDone(state,lessons[i].stage)){
  // 2026-12-24 (user request): a finished facility always leads back to the map, where its villain waits and the learner walks on.
  showConcept(lessons[i].stage,'map',true);
 }else navigate(`lesson/${i+1}`);
}
function showConcept(stage,next=null,reward=false){
 const c=concepts[stage];if(!c)return;
 sound.stop();sound.setScene('concept');
 const footer=next?button(`복구한 마을로 ${icon('arrow')}`,'goto',`data-route="${next}"`,'btn primary'):button(route==='result'?'인증서로 돌아가기':'활동으로 돌아가기','close','','btn primary');
 openModal(`${reward?`<div class="concept-reward">${art(badgeArt[stage],'','badge-art reward-badge')}<span>${achievements[stage].name} 배지 획득!</span><b>${stages[stage].restored}</b></div>`:''}${conceptView(stage,{compact:reward})}${reward?`<p class="learning-bridge">${emphasize(stages[stage].nextInquiry,conceptTerms[stage])}</p>`:''}`,`${reward?'시설 복구! · ':''}${c.title}`,`${button('처음부터 보기','replay-concept','','btn quiet')}${footer}`,'concept');
 const video=modalRoot.querySelector('video');video.muted=state.settings.muted||!state.settings.experiments;video.dataset.volume=String(c.volume??1);sound.mediaVolume(video,c.volume??1);
 // Full-screen film (2026-11-18): the sentences are burned into the picture, so while it really plays the side panel
 // and native controls step aside (panel text stays for screen readers); a tap pauses and brings them back.
 const dialog=modalRoot.querySelector('dialog'),panel=modalRoot.querySelector('.concept-panel');
 panel.prepend(...modalRoot.querySelectorAll('.concept-reward'));panel.append(...modalRoot.querySelectorAll('.learning-bridge'));
 const advance=dialog.querySelector('.modal-footer .primary'),doneLabel=advance.innerHTML;
 advance.textContent='건너뛰기';
 const playing=on=>{dialog.classList.toggle('concept-playing',on);video.controls=!on;if(on)advance.textContent='건너뛰기';};
 video.addEventListener('playing',()=>playing(true));['pause','ended','error'].forEach(t=>video.addEventListener(t,()=>playing(false)));
 video.addEventListener('click',()=>{if(!video.controls&&!video.paused)video.pause();});
 video.addEventListener('keydown',e=>{if(!video.controls&&!video.paused&&(e.key===' '||e.key==='Enter')){e.preventDefault();video.pause();}});
 // Pio reads each caption cue as it appears; the film itself keeps its own sound track.
 let spokenCue=-1;const bridge=()=>{if(reward)voice.say(`bridge-${stage+1}`,300);};
 video.addEventListener('timeupdate',()=>{const active=Math.min(3,Math.floor(video.currentTime/4));modalRoot.querySelectorAll('[data-cue]').forEach(el=>el.classList.toggle('active',Number(el.dataset.cue)===active));if(!video.paused&&active!==spokenCue){spokenCue=active;voice.say(`concept-${c.id}-${active+1}`);}});
 video.addEventListener('pause',()=>{spokenCue=-1;if(!video.ended)voice.stop();});
 video.addEventListener('ended',()=>{advance.innerHTML=doneLabel;void sound.effect('badge');modalRoot.querySelector('.modal-footer .primary')?.classList.add('ready-action');bridge();});
 const failed=()=>{modalRoot.querySelector('.concept-fallback').hidden=false;modalRoot.querySelector('.concept-transcript').open=true;};
 video.addEventListener('error',failed);video.querySelector('source').addEventListener('error',failed);
 if(reward)void video.play().catch(()=>{if(!dialog.open)return;video.muted=true;void video.play().catch(()=>{playing(false);});});else bridge();
}

export { introSeen, openIntro, showSettings, showConcept, openFinale, pioPortrait, completion, residentDialogue };
