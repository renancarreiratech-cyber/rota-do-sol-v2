/* Janela exclusiva do card PRAIAS. Não modifica os demais conteúdos. */
const beachesDialog=document.querySelector('#beachesDialog');
let beachesPreviousOverflow='';
function openBeaches(){
 const content=document.querySelector('#beachesContent');
 content.innerHTML=curatedBeaches.map((b,i)=>`<article class="beach-entry"><button class="beach-photo" type="button" data-expand-beach="${i}" aria-expanded="false" aria-label="Ampliar foto de ${escapeHTML(b.name)}"><img src="${escapeHTML(b.photo)}" alt="${escapeHTML(b.name)}" loading="${i===0?'eager':'lazy'}"><span>Ampliar foto ⤢</span></button><div class="beach-copy"><h3>${escapeHTML(b.name)}</h3><p>${escapeHTML(b.description)}</p><p class="beach-location">⌖ ${escapeHTML(b.location)}</p><a class="primary" aria-label="Como chegar a ${escapeHTML(b.name)} pelo Google Maps (abre em nova aba)" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.mapQuery)}" target="_blank" rel="noopener">Como chegar ↗</a></div></article>`).join('')+`<footer class="beaches-notes"><p>Condições do mar variam. Observe a sinalização e as orientações locais.</p><details><summary>Fontes e créditos das fotos</summary><p>Textos preparados para revisão da equipe Rota do Sol. Referência: <a href="https://www.saquarema.rj.gov.br/turismo/" target="_blank" rel="noopener">Turismo de Saquarema ↗</a>. Fotos selecionadas pela equipe, com enquadramento na apresentação e ampliação da imagem completa.</p>${curatedBeaches.map(b=>`<p><b>${escapeHTML(b.name)}</b> · ${escapeHTML(b.credit.label)}</p>`).join('')}</details></footer>`;
 content.querySelectorAll('[data-expand-beach]').forEach(button=>button.onclick=()=>{const expanded=button.getAttribute('aria-expanded')==='true';button.setAttribute('aria-expanded',String(!expanded));button.classList.toggle('expanded',!expanded);button.querySelector('span').textContent=expanded?'Ampliar foto ⤢':'Reduzir foto ⤡';button.setAttribute('aria-label',(expanded?'Ampliar':'Reduzir')+' foto de '+curatedBeaches[Number(button.dataset.expandBeach)].name)});
  content.querySelectorAll('.beach-photo img').forEach(img => {
  const handleImageError = () => {
   const button = img.closest('.beach-photo');
   button.classList.add('image-unavailable');
   button.classList.remove('expanded');
   button.setAttribute('aria-expanded', 'false');
   button.setAttribute('aria-label', 'Fotografia temporariamente indisponível: ' + img.alt);
   button.disabled = true;
   img.hidden = true;
   button.querySelector('span').textContent = 'Fotografia temporariamente indisponível';
  };

  img.addEventListener('error', handleImageError);

  if (img.complete && img.naturalWidth === 0) {
   handleImageError();
  }
 });
 beachesPreviousOverflow=document.body.style.overflow;
 document.body.style.overflow='hidden';
 beachesDialog.showModal();
 beachesDialog.scrollTop=0;
}
beachesDialog.querySelector('.beaches-close').onclick=()=>beachesDialog.close();
beachesDialog.addEventListener('close',()=>{document.body.style.overflow=beachesPreviousOverflow});
