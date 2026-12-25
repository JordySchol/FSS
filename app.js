(() => {
  'use strict';
  // DOM HELPERS AND SETTINGS: shortcuts, survey assets, publication metadata and current UI state.
  const $ = selector => document.querySelector(selector);
  const app = $('#app');
  const PDF_DIR = 'assets/questionnaires/';
  const DOI = '10.3389/fsurg.2025.1547829';
  const DOI_URL = `https://doi.org/${DOI}`;
  const surveyData = window.FSS_QUESTIONS;
  const literature = window.FSS_LITERATURE || {status:'not_synced',works:[],lastUpdated:null};
  const state = {locale:'en', index:0, answers:{}, finished:false, pubSearch:''};
  let triedLiveCitations = false;
  // Consent is opt-in for optional external publication metrics.
  const CONSENT_KEY='fss-optional-metrics-consent-v1';
  let metricsConsent='unset';
  try {const stored=window.localStorage.getItem(CONSENT_KEY);if(stored==='accepted'||stored==='rejected')metricsConsent=stored;} catch(_err){}
  function metricsAllowed(){return metricsConsent==='accepted';}
  function consentBanner(){
    return '<section class="fss-consent" id="fss-consent" role="region" aria-label="Privacy preferences">'+
      '<div class="fss-consent-copy"><strong>Privacy preferences</strong><p>Optional Altmetric and Dimensions services show publication impact. Your questionnaire answers stay on your device. You can decline these external metrics and change your choice later.</p><a href="#/privacy">Privacy &amp; cookies</a></div>'+
      '<div class="fss-consent-actions"><button type="button" id="fss-consent-reject" class="fss-consent-secondary">Reject optional services</button><button type="button" id="fss-consent-accept" class="fss-consent-primary">Accept optional services</button></div></section>';
  }
  function showConsentBanner(force=false){
    const existing=document.getElementById('fss-consent');if(existing)existing.remove();
    if(metricsConsent!=='unset'&&!force)return;
    document.body.insertAdjacentHTML('beforeend',consentBanner());
  }
  function setMetricsConsent(choice){
    metricsConsent=choice;
    try{window.localStorage.setItem(CONSENT_KEY,choice);}catch(_err){}
    const banner=document.getElementById('fss-consent');if(banner)banner.remove();
    // Revocation stops further optional badge initialization; network calls already made cannot be undone.
    if(choice!=='accepted')document.querySelectorAll('script[data-fss-badge]').forEach(script=>script.remove());
    if((location.hash||'#/').startsWith('#/publications')){
      const box=document.getElementById('publication-results');
      if(box){box.innerHTML=publicationResults();if(metricsAllowed())loadBadges();}
    }
    if((location.hash||'#/')==='#/privacy')render();
  }


  // TEAM PROFILES: edit names, order, affiliations and biographies displayed on the Team pages.
  const people = [
    {
      id:'luca-ambrosio',researchGate:'https://www.researchgate.net/profile/Luca-Ambrosio',photo:'https://assets.foleon.com/eu-central-1/de-uploads-7e3kk3/50386/ambrosio.4769f6c54f7b.png?ext=webp',photoFlip:false,linkedin:'https://www.linkedin.com/in/lucambrosio/',name:'Luca Ambrosio',initials:'LA',label:'Questionnaire developer · Co-first author',
      institution:'Campus Bio-Medico University of Rome, Italy',focus:'Clinical spine research & patient outcomes',
      bio:'Luca Ambrosio is affiliated with the orthopedic research and clinical teams at Università Campus Bio-Medico di Roma and Fondazione Policlinico Universitario Campus Bio-Medico. He co-developed the original FSS questionnaire with Jordy Schol and shares first authorship of its study protocol.',
      contribution:'He contributes to the Italian clinical and academic collaboration developing the FSS as a patient-reported outcome measure after lumbar spine fusion.',
      link:'https://doi.org/10.3389/fsurg.2025.1547829'
    },
    {
      id:'jordy-schol',researchGate:'https://www.researchgate.net/profile/Jordy-Schol',photo:'assets/team/jordy-schol-headshot.jpg',photoFlip:false,linkedin:'https://www.linkedin.com/in/jordyschol/',name:'Jordy Schol',initials:'JS',label:'Questionnaire developer · Co-first author',
      institution:'Tokai University School of Medicine, Japan',focus:'Patient-reported outcomes & translational spine research',
      bio:'Jordy Schol is a researcher in the Department of Orthopaedic Surgery at Tokai University School of Medicine in Isehara, Japan. He co-developed the Forgotten Spine Score questionnaire and shares first authorship of the original 2025 study protocol with Luca Ambrosio.',
      contribution:'His contribution connects the development of a patient-centered questionnaire with the Japanese arm of the international FSS research collaboration.',
      link:'https://doi.org/10.3389/fsurg.2025.1547829'
    },
    {
      id:'gianluca-vadala',researchGate:'https://www.researchgate.net/profile/Gianluca-Vadala',photo:'https://i1.rgstatic.net/ii/profile.image/272426873389082-1441963036942_Q512/Gianluca-Vadala.jpg',photoFlip:true,linkedin:'https://www.linkedin.com/in/gianluca-vadal%C3%A0-b7465b22/',name:'Gianluca Vadalà',initials:'GV',label:'Senior investigator · Corresponding author',
      institution:'Campus Bio-Medico University of Rome, Italy',focus:'Orthopaedic surgery & international clinical research',
      bio:'Gianluca Vadalà is an orthopedic surgeon and investigator affiliated with Campus Bio-Medico in Rome. He is a senior and corresponding author of the original FSS protocol and contributes research leadership to the Italian arm of the initiative.',
      contribution:'His involvement supports the clinical rationale, international collaboration and development of evidence for the FSS in spinal fusion patients.',
      link:'https://doi.org/10.3389/fsurg.2025.1547829'
    },
    {
      id:'daisuke-sakai',researchGate:'https://www.researchgate.net/profile/Daisuke-Sakai-2',photo:'https://static.emedevents.com/uploads/speakers/200/193efda0d8372bdfa9b7a4445d00928c.png',photoFlip:true,linkedin:'https://www.linkedin.com/in/daisuke-sakai-4b61283a/',name:'Daisuke Sakai',initials:'DS',label:'Senior investigator · Corresponding author',
      institution:'Tokai University School of Medicine, Japan',focus:'Orthopaedic surgery & spine research',
      bio:'Daisuke Sakai is a senior orthopedic spine researcher at Tokai University School of Medicine. He is a senior and corresponding author of the original FSS protocol and contributes research leadership to the Japanese arm of the initiative.',
      contribution:'His role includes leadership of the Japanese research collaboration, advancing patient-centered measurement in spine surgery.',
      link:'https://doi.org/10.3389/fsurg.2025.1547829'
    }
  ];
  // RESEARCH INSTITUTIONS: organizations shown on the collaboration pages.
  const institutions = [
    {name:'Campus Bio-Medico',logo:'https://www.logotypes101.com/logos/790/2A98F920CAA55D650F9FBC6BF56A9D5E/campus_biomedico_di_roma.png',detail:'University of Rome · Italy',url:'https://www.unicampus.it/en/'},
    {name:'Tokai University',logo:'https://i.pinimg.com/736x/a5/61/3b/a5613b75f659ff7e4b583adaf0c94f71.jpg',detail:'School of Medicine · Japan',url:'https://www.u-tokai.ac.jp/'},
    {name:'Juntendo University',logo:'https://www.juntendo.ac.jp/assets/thumbnails/thumb-2000xauto-12278-file.png',detail:'Graduate School of Medicine · Japan',url:'https://en.juntendo.ac.jp/'}
  ];
  // SCIENTIFIC SOCIETIES: funding and outreach acknowledgements, kept separate from institutions.
  const societies = [
    {name:'ISSLS',logo:'https://pbs.twimg.com/profile_images/438546562264731649/IuyyeZhZ_400x400.png',fullName:'International Society for the Study of the Lumbar Spine',role:'Research funder',detail:'Supported the original FSS research through the 2024 Clinical Science Research Grant awarded to Luca Ambrosio and Jordy Schol.',url:'https://www.issls.org/issls-clinical-science-research-grant'},
    {name:'AO Spine',logo:'https://pbs.twimg.com/profile_images/1180111386959110144/HqA4pjpE.jpg',fullName:'AO Spine Knowledge Forum',role:'International outreach & translation',detail:'Collaboration through the AO Spine Knowledge Forum network supports international dissemination, translation, cultural adaptation and validation of the FSS.',url:'https://www.aofoundation.org/spine'}
  ];
  // OFFICIAL PUBLICATIONS: manually curated publications and foundational references.
  const official = [
    {id:'protocol-2025',kind:'Original study protocol',title:'The forgotten spine score: study protocol for a novel patient-centered outcome measure in lumbar spine fusion surgery',authors:'Ambrosio L, Schol J, Otani Y, et al.',venue:'Frontiers in Surgery',year:'2025',doi:DOI,url:DOI_URL,detail:'Peer-reviewed study protocol · 22 May 2025',languages:['English','Italian','Japanese'],languageContext:'Survey languages included in the study protocol; this does not imply completed validation'},
    {id:'validation-abstract-2026',kind:'Conference abstract',title:'The Forgotten Spine Score: Validation of a Novel Patient-Centered Outcome Measure for Lumbar Spine Fusion in Italian and Japanese Patients',authors:'Ambrosio L, Schol J, Otani Y, et al.',venue:'Journal of Spine Research · 17(3):185',year:'2026',doi:'',url:'https://jglobal.jst.go.jp/en/detail?JGLOBAL_ID=202602266407722390',detail:'Conference abstract, not a full peer-reviewed validation article',languages:['Italian','Japanese'],languageContext:'Patient cohorts identified in the abstract title'}
  ];
  // LANGUAGE LABELS: indicate surveyed languages, not proof of validation.
  // English uses the UK flag as a visual label, not a claim about the study country.
  const languageLabels={
    English:{flag:'🇬🇧',short:'EN'},
    Italian:{flag:'🇮🇹',short:'IT'},
    Japanese:{flag:'🇯🇵',short:'JP'}
  };
  function languageBadges(item){
    if(!Array.isArray(item.languages)||!item.languages.length)return '';
    return `<div class="pub-languages" aria-label="Survey languages"><span class="pub-languages-label">Survey languages</span>
      ${item.languages.map(lang=>`<span class="pub-language" title="${safe(lang)} survey language"><span aria-hidden="true">${languageLabels[lang]?.flag||'🌐'}</span> ${safe(lang)}</span>`).join('')}
      <span class="pub-language-help" tabindex="0" role="button" aria-label="The language labels indicate which FSS questionnaire versions are reported in this publication." aria-describedby="language-help-${safe(item.id||item.doi||item.title).replace(/[^a-zA-Z0-9]/g,'-')}">ⓘ<span class="pub-language-tooltip" role="tooltip" id="language-help-${safe(item.id||item.doi||item.title).replace(/[^a-zA-Z0-9]/g,'-')}">The language labels indicate which FSS questionnaire versions are reported in this publication.</span></span></div>`;
  }
  // SHARED HTML HELPERS: escape untrusted text and create common reusable page elements.
  function safe(value){return String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function external(url){return `href="${safe(url)}" target="_blank" rel="noopener noreferrer"`;}
  function openPath(path){location.hash='#'+path;}
  function labelTop(tag){return `<span class="eyebrow">${safe(tag)}</span>`;}
  function pageHero(tag,title,description){return `<section class="page-hero"><div class="container">${labelTop(tag)}<h1>${title.replace(/^([^<]+?)\s+(<span class="blue">)/,'<span class="heading-phrase">$1</span> $2')}</h1><p>${description}</p></div></section>`;}
  function partnerStrip(){return `<div class="partner-strip"><div class="container partner-wrap"><div class="partner-title">An international<br>research collaboration</div>${institutions.map(inst=>`<a class="partner-logo" ${external(inst.url)}>${safe(inst.name)}<small>${safe(inst.detail)}</small></a>`).join('')}<a class="partner-logo issls" href="#/team">Societies &amp; support<small>ISSLS · AO Spine</small></a></div></div>`;}
  // The hero mark is a small, sequentially drawn echo of the dots in the FSS logo.
  // HOMEPAGE LOGO DOTS: creates the small animated visual above the fold.
  function vizMorph(){
    const dots=Array.from({length:20},(_,i)=>`<circle class="hero-morph-particle ${[3,8,13,18].includes(i)?'is-blue':''} ${[5,11,16].includes(i)?'is-bright':''}" data-hero-dot="${i}" style="--i:${i}" cx="220" cy="150" r="${[7,9,11,13,10][i%5]}" />`).join('');
    return `<div class="morph-viz" aria-hidden="true"><svg class="hero-morph-svg" viewBox="0 0 440 320" preserveAspectRatio="xMidYMid meet" focusable="false"><defs><radialGradient id="hero-core-gradient"><stop offset="0%" stop-color="#5c80ff" stop-opacity=".28"/><stop offset="100%" stop-color="#5c80ff" stop-opacity="0"/></radialGradient></defs><circle class="hero-morph-glow" cx="220" cy="160" r="112" fill="url(#hero-core-gradient)"/><g class="hero-morph-axis"><path d="M220 44V276"/><path d="M90 160H350"/></g><g class="hero-morph-rings"><circle cx="220" cy="160" r="82"/><circle cx="220" cy="160" r="124"/></g><g class="hero-morph-particles">${dots}</g></svg></div>`;
  }
  // Each circle is drawn independently and animated by motion.js on scroll.
  // The exact input questionnaires and the rest of the website are unchanged.
  // HOMEPAGE SCROLL STORY: creates the larger dot scene and its accompanying text.
  function motionStory(){
    const chapters=[
      {step:'01',tag:'THE SIGNAL',title:'The spine is <em>front of mind.</em>',copy:'After lumbar fusion, even familiar activities may draw your attention to your operated spine.'},
      {step:'02',tag:'THE PATTERN',title:'Awareness takes <em>shape.</em>',copy:'The Forgotten Spine Score explores that awareness across 18 moments of everyday life.'},
      {step:'03',tag:'THE PERSPECTIVE',title:'And life takes <em>center stage.</em>',copy:'What if recovery could also be understood by how often you can simply get on with your day?'}
    ];
    const circles=Array.from({length:29},(_,i)=>`<circle class="motion-particle ${[4,11,19,25].includes(i)?'is-blue':''}" data-dot="${i}" cx="500" cy="400" r="${[10,13,16,21,17,13,12][i%7]}" />`).join('');
    return `<section class="motion-story" id="motion-story" aria-label="An interactive illustration of the FSS concept">
      <div class="motion-pin">
        <div class="container motion-layout">
          <div class="motion-narrative">
            <div class="motion-meta"><span class="motion-signal"></span> THE SCIENCE OF NOTICING <span class="motion-count">01 / 03</span></div>
            <div class="motion-chapters">${chapters.map((c,i)=>`<article class="motion-chapter ${i===0?'is-visible':''}" data-motion-chapter="${i}"><span class="motion-chapter-index">${c.step} / ${c.tag}</span><h2>${c.title}</h2><p>${c.copy}</p></article>`).join('')}</div>
            <div class="motion-narrative-foot"><a href="#/concept" class="motion-text-link">Explore the FSS concept <span aria-hidden="true">↗</span></a><span class="motion-scroll-cue">SCROLL TO EXPLORE <span aria-hidden="true">↓</span></span></div>
          </div>
          <div class="motion-art" aria-hidden="true">
            <div class="motion-art-orbit orbit-one"></div><div class="motion-art-orbit orbit-two"></div>
            <div class="motion-art-meta"><span>FSS / VISUAL STUDY 001</span><span class="motion-scene-label">UNSTRUCTURED</span></div>
            <svg class="motion-svg" viewBox="0 0 1000 800" preserveAspectRatio="xMidYMid meet" focusable="false">
              <defs><radialGradient id="motion-core-gradient"><stop offset="0%" stop-color="#3a5dff" stop-opacity=".36"/><stop offset="100%" stop-color="#3a5dff" stop-opacity="0"/></radialGradient></defs>
              <circle class="motion-soft-glow" cx="505" cy="397" r="325" fill="url(#motion-core-gradient)"/>
              <path class="motion-path" d="M 674 152 C 537 32 335 100 326 223 C 312 372 699 330 674 489 C 649 649 445 696 320 590" fill="none" stroke="rgba(165,186,255,.35)" stroke-width="1.6" stroke-dasharray="3 12" />
              <g class="motion-coordinates"><path d="M 145 400 H 860 M 500 72 V 710" stroke="rgba(164,184,247,.11)" stroke-width="1"/><circle cx="500" cy="400" r="240" fill="none" stroke="rgba(157,179,255,.1)" stroke-width="1"/><circle cx="500" cy="400" r="350" fill="none" stroke="rgba(157,179,255,.07)" stroke-width="1"/></g>
              <g class="motion-particles">${circles}</g>
            </svg>
            <div class="motion-art-foot"><span><b class="motion-foot-dot"></b> THE FSS IN MOTION</span><span class="motion-art-numeral">01</span></div>
          </div>
        </div>
        <div class="motion-bottom"><div class="container motion-bottom-inner"><span>FROM AWARENESS TO EVERYDAY LIFE</span><div class="motion-rail" aria-hidden="true"><div class="motion-rail-fill"></div></div><span class="motion-bottom-right">18 QUESTIONS <span>·</span> 4 DOMAINS</span></div></div>
      </div>
    </section>`;
  }
  function feature(icon,title,text,path,action){return `<article class="feature-card"><div class="feature-icon" aria-hidden="true">${icon}</div><h3>${title}</h3><p>${text}</p><a class="text-link" href="#${path}">${action} <span aria-hidden="true">↗</span></a></article>`;}
  // Four survey groupings are aligned with the 18 official questionnaire items.
  function domainCard(number,title,description,count){
    return `<article class="feature-card domain-card"><div class="feature-icon" aria-hidden="true">${number}</div><h3>${title}</h3><p>${description}</p><span class="domain-count">${count}</span></article>`;
  }
  // HOME PAGE: edit the introduction, landing sections and feature cards here.
  function home(){
    return `<section class="hero"><div class="container hero-grid"><div class="hero-copy">${labelTop('The Forgotten Spine Score')}<h1><span class="heading-phrase">When your spine feels</span> <span class="blue">forgotten.</span></h1><p class="lead">A new way of understanding recovery after lumbar spine fusion, by asking a simple question: how often do you notice your operated spine in everyday life?</p><div class="actions"><a class="btn btn-primary" href="#/survey">Take the free questionnaire <span aria-hidden="true">↗</span></a><a class="btn btn-ghost" href="#/concept">Explore the concept <span aria-hidden="true">→</span></a></div><div class="hero-caption"><span class="caption-chip"><span class="circle"></span>18 patient-centered questions</span><span class="caption-chip"><span class="circle"></span>3 languages available</span><span class="caption-chip"><span class="circle"></span>3–4 minutes</span></div></div><div class="hero-visual" role="img" aria-label="Animated dots morphing into an S, a spine, a brain and a smiling face"><div class="visual-top"><span>FSS / RESEARCH INITIATIVE</span><span class="visual-pulse"><i></i><i></i><i></i></span></div>${vizMorph()}<div class="visual-bottom"><strong>Life, without the<br>constant reminder.</strong></div></div></div></section>
    ${partnerStrip()}
    ${motionStory()}
    <section class="section"><div class="container"><div class="heading-row"><div>${labelTop('What you will find here')}<h2><span class="heading-phrase">One score.</span> <span class="blue">A more human perspective.</span></h2></div><p>Questionnaires, research and resources for patients, clinicians and researchers.</p></div><div class="card-grid">${feature('◎','Understand the FSS','Discover why awareness of an operated spine can offer a complementary perspective to pain and disability.','/concept','Read the science')}${feature('↧','Find your language','Download the full original questionnaires in English, Italian or Japanese, directly from the source documents.','/questionnaires','Browse questionnaires')}${feature('↗','Explore the evidence','See official FSS publications and available citation records from OpenAlex.','/publications','Explore publications')}</div></div></section>
    <section class="section-sm section-soft"><div class="container two-col"><div>${labelTop('Patient-centered by design')}<h2>Recovery is more than a reduction in symptoms.</h2><p class="lead">Traditional questionnaires ask about pain or disability. The Forgotten Spine Score looks at the degree to which your spine returns to the background of daily life.</p><a href="#/concept" class="btn btn-ghost">The thinking behind FSS <span aria-hidden="true">→</span></a></div><div class="abstract-panel"><div class="contrast"><div class="contrast-item"><span>Conventional outcomes often ask</span><strong>“How much does it hurt?”</strong></div><div class="contrast-item highlight"><span>FSS explores</span><strong>“How often do you notice your fused spine?”</strong></div></div></div></div></section>
    <section class="section"><div class="container">${labelTop('Accessible to everyone')}<h2>Your language. Your experience.</h2><div class="number-strip"><div><strong>18</strong><span>Questions covering daily life</span></div><div><strong>03</strong><span>PDF questionnaire languages</span></div><div><strong>5</strong><span>Ongoing translation and validation projects</span></div><div><strong>2024</strong><span>ISSLS Clinical Science Research Grant</span></div></div><div class="actions"><a href="#/survey" class="btn btn-primary">Try the self-assessment ↗</a><a href="#/team" class="btn btn-ghost">Meet the team →</a></div></div></section>
    <section class="section-sm section-soft"><div class="container"><div class="heading-row"><div>${labelTop('News & milestones')}<h2><span class="heading-phrase">From research idea to</span> <span class="blue">international initiative.</span></h2></div><div><a class="text-link" href="#/news">See all FSS news ↗</a></div></div><div class="news-grid news-grid-home">${fssNews.map(newsCard).join('')}</div></div></section>
    <section class="section-sm"><div class="container"><div class="quote-banner">${labelTop('A new perspective on surgical success')}<h2>“What if a successful spine operation is one you can almost forget?”</h2><p>The FSS is being developed to complement existing outcome tools in patients who have undergone lumbar spinal fusion, not to replace clinical evaluation.</p><div class="actions"><a class="btn btn-white" href="#/publications">See the published research ↗</a></div></div></div></section>`;
  }
  // CONCEPT PAGE: explains what spine awareness means and why the FSS was developed.
  function concept(){return `${pageHero('About the measure','A different question about <span class="blue">recovery.</span>','The Forgotten Spine Score (FSS) is a patient-reported outcome measure designed to evaluate awareness of the fused spine during everyday activities following lumbar spine fusion.')}
  <section class="section"><div class="container two-col"><div>${labelTop('Where the idea comes from')}<h2><span class="heading-phrase">From disability to</span> <span class="blue">spine awareness.</span></h2><p class="lead">Inspired by the Forgotten Joint Score, the FSS explores the extent to which a person is conscious of their surgically fused spinal segment during daily life.</p><p>The Oswestry Disability Index (ODI) and other measures remain important for measuring symptoms and function. The FSS addresses a related but distinct question: to what extent can people go through ordinary activities without actively thinking about their operated spine?</p><a ${external(DOI_URL)} class="btn btn-ghost">Read the original study protocol ↗</a></div><div class="abstract-panel"><div class="contrast"><div class="contrast-item"><span>Symptom-centered measures</span><strong>How much pain or limitation remains?</strong></div><div class="contrast-item highlight"><span>The Forgotten Spine Score</span><strong>How naturally does daily life feel after fusion?</strong></div></div></div></div></section>
  <section class="section section-soft"><div class="container"><div class="heading-row"><div>${labelTop('18 items, four activity domains')}<h2>Designed around real life.</h2></div><p>From everyday movement to household tasks and social participation.</p></div><div class="card-grid domain-grid">
      ${domainCard('01','Everyday awareness','Lying down, sitting, standing, stairs, washing, dressing, walking and transportation.','7 items')}
      ${domainCard('02','Movement & household activities','Household tasks, bending to put on socks or shoes, picking up objects and getting up.','4 items')}
      ${domainCard('03','Lifting & carrying','Walking with a bag, lifting heavy objects and carrying medium-weight items for extended periods.','3 items')}
      ${domainCard('04','Social life & activities','Visible surgical scars, social gatherings, sports or exercise, and intimate activities.','4 items')}
    </div><div class="domain-cta"><a class="btn btn-primary" href="#/questionnaires">See the full questionnaire <span aria-hidden="true">↗</span></a></div></div></section>
  <section class="section"><div class="container two-col"><div>${labelTop('Scientific development')}<h2>An international effort.</h2><p class="lead">The FSS protocol was developed through collaboration between teams in Italy and Japan. The initial research focuses on adults following lumbar spine fusion for degenerative disorders.</p><p>English, Italian and Japanese questionnaire versions 1.0 (2026) are available on this website. Translation availability does not, by itself, establish cross-cultural validation or authorize clinical use.</p></div><div class="check-list"><div class="check-line"><span class="check-symbol">✓</span>Questionnaire developed and reported in a peer-reviewed 2025 study protocol.</div><div class="check-line"><span class="check-symbol">✓</span>Research sites at Campus Bio-Medico, Tokai University and Juntendo University.</div><div class="check-line"><span class="check-symbol">✓</span>Research supported in part by the 2024 ISSLS Clinical Science Research Grant.</div><div class="check-line"><span class="check-symbol">✓</span>Longitudinal responsiveness and broader clinical applications require further evaluation.</div></div></div></section>`;}
  // QUESTIONNAIRES PAGE: links to downloadable original PDFs and their preview images.
  // INTERNATIONAL TRANSLATION AND VALIDATION: ongoing collaborations, not released questionnaires.
  function internationalProjects(){
    const projects=[
      ['🇮🇳','India','Tamil','Translation & cultural adaptation'],
      ['🇹🇭','Thailand','Thai','Translation & cultural adaptation'],
      ['🇰🇷','South Korea','Korean','Translation & cultural adaptation'],
      ['🇩🇪 🇦🇹','Germany & Austria','German','Translation & cultural adaptation'],
      ['🇦🇺 🇺🇸 🇬🇧','Australia, USA & UK (anticipated)','English','Validation of the original version']
    ];
    return `<section class="section section-soft" id="international-projects"><div class="container"><div class="heading-row"><div>${labelTop('International collaboration')}<h2><span class="heading-phrase">Expanding the</span> <span class="blue">FSS worldwide.</span></h2></div><p>Ongoing translation and validation projects through the AO Spine Knowledge Forum network.</p></div><div class="international-grid">${projects.map(([flag,region,language,activity])=>`<article class="pub-card international-card"><span class="international-flags" aria-hidden="true">${flag}</span><div><span class="small muted">${safe(region)}</span><h3>${safe(language)}</h3><span class="small muted">${safe(activity)}</span></div><span class="tag">In progress</span></article>`).join('')}</div><p class="society-note">These projects are ongoing. New language versions are not yet listed as available or validated; further details will be added as the projects progress.</p></div></section>`;
  }
  function questionnaires(){
    const forms=[{code:'EN',name:'English',label:'Original English version',file:'FSS-English-1.0-2026.pdf',preview:'FSS-English-preview.webp'},
                 {code:'IT',name:'Italiano',label:'Italian language version',file:'FSS-Italian-1.0-2026.pdf',preview:'FSS-Italian-preview.webp'},
                 {code:'JP',name:'日本語',label:'Japanese language version',file:'FSS-Japanese-1.0-2026.pdf',preview:'FSS-Japanese-preview.webp'}];
    const archivedForms=[]; // Add verified superseded questionnaire PDFs here with language, version, year and file.
    return `${pageHero('Official questionnaire files','The FSS, <span class="blue">in your language.</span>','Access the complete 18-item questionnaire in English, Italian and Japanese. These downloadable PDFs are the exact version 1.0 (2026) files provided by the questionnaire developers.')}
    <section class="section"><div class="container"><div class="pdf-grid">${forms.map(f=>`<article class="pdf-card"><div class="pdf-thumb"><img src="${PDF_DIR}${f.preview}" alt="Preview of the ${safe(f.name)} FSS questionnaire" loading="lazy"></div><div class="pdf-body"><span class="lang-code">${f.code}</span><h3>${safe(f.name)}</h3><p>${safe(f.label)} · 18 items · 3–4 minutes</p><div class="pdf-meta"><span class="pdf-status">Version 1.0 · 2026</span><span>PDF · A4</span></div>${f.code==='EN'?`<div style="margin-top:14px;padding:10px 12px;border:1px solid #e9d5a5;border-radius:12px;background:#fff9ed;color:#795414;font-size:12px;line-height:1.5"><strong>Not yet validated</strong><br>English-language validation is in progress.</div>`:''}<div class="actions"><a class="btn btn-primary btn-sm" href="${PDF_DIR}${f.file}" download>Download PDF ↓</a><a class="btn btn-ghost btn-sm" href="${PDF_DIR}${f.file}" target="_blank" rel="noopener noreferrer">Preview ↗</a></div></div></article>`).join('')}</div><div class="notice" style="margin-top:32px"><strong>Availability is not the same as validation.</strong> The three language versions are available as developer-provided questionnaires. Formal validation status should be checked against published evidence before research or clinical use. The English form has not been represented here as an independently validated English-language measure.</div></div></section>
    <section class="section-sm" style="padding-top:0"><div class="container"><details class="research-accordion-item"><summary><div class="research-accordion-copy"><span class="research-accordion-label">Version history</span><h2 class="research-accordion-title">Questionnaire <span class="blue">archive.</span></h2><span class="research-accordion-desc">Previous versions of the FSS questionnaires for reference and research reproducibility.</span></div><span class="research-accordion-arrow" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span></summary><div class="research-accordion-content"><p class="small muted">Archived questionnaires are retained for reference. For new studies, use the current version unless your protocol requires a specific earlier version.</p>${archivedForms.length?`<div class="pub-list">${archivedForms.map(f=>`<article class="pub-card"><h3>${safe(f.language)} · Version ${safe(f.version)}</h3><p class="small muted">${safe(f.year)} · Archived version</p><a class="btn btn-ghost btn-sm" href="${PDF_DIR}${safe(f.file)}" download>Download PDF ↓</a></article>`).join('')}</div>`:'<p class="metric-note">No earlier questionnaire versions are currently available in the archive.</p>'}</div></details></div></section>
    ${internationalProjects()}
    <section class="section-sm section-soft"><div class="container two-col"><div>${labelTop('Prefer to complete it on screen?')}<h2>Same questionnaire. Simpler experience.</h2><p class="lead">Our free digital self-assessment walks through all 18 questions one at a time, with large answer targets and an exportable summary.</p><a href="#/survey" class="btn btn-primary">Start digital FSS ↗</a></div><div class="abstract-panel"><div class="contrast"><div class="contrast-item"><span>Languages</span><strong>English · Italiano · 日本語</strong></div><div class="contrast-item highlight"><span>Designed for privacy</span><strong>No account. Your answers stay local.</strong></div></div></div></div></section>`;
  }
  // PUBLICATION IMPACT BADGES: optional Altmetric and Dimensions embeds by DOI.
  function badgeBlock(doi){
    if(!doi) return `<div class="badge-stack"><span class="badge-placeholder">Badges unavailable without a DOI</span></div>`;
    if(!metricsAllowed())return `<div class="badge-stack"><span class="badge-placeholder">Optional Altmetric and Dimensions badges are off. <button type="button" class="fss-badge-enable" data-open-consent>Enable badges</button></span></div>`;
    return `<div class="badge-stack" aria-label="Impact badges for DOI ${safe(doi)}"><div><span class="badge-label">Altmetric attention</span><div class="badge-item"><div class="altmetric-embed" data-badge-type="donut" data-doi="${safe(doi)}"></div></div></div><div><span class="badge-label">Dimensions citations</span><div class="badge-item"><span class="__dimensions_badge_embed__" data-doi="${safe(doi)}" data-style="small_circle"></span></div></div></div>`;
  }
  function publicationShare(href,title){
    if(!/^https?:\/\//i.test(href)) return '';
    const u=encodeURIComponent(href), t=encodeURIComponent(title||'FSS research');
    const links=[['LinkedIn','https://www.linkedin.com/sharing/share-offsite/?url='+u],['X','https://twitter.com/intent/tweet?text='+t+'&url='+u],['Facebook','https://www.facebook.com/sharer/sharer.php?u='+u],['Reddit','https://www.reddit.com/submit?url='+u+'&title='+t],['Bluesky','https://bsky.app/intent/compose?text='+encodeURIComponent((title||'FSS research')+' '+href)]];
    return `<details class="pub-share" style="display:contents"><summary class="btn btn-ghost btn-sm" style="width:max-content;list-style:none;color:var(--blue)"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 11 6-4M9 13l6 4"/></svg> Share</summary><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:2px;flex:0 0 100%">${links.map(([name,url])=>`<a class="btn btn-ghost btn-sm" ${external(url)}>${name}</a>`).join('')}<a class="btn btn-ghost btn-sm" href="mailto:?subject=${t}&amp;body=${u}">Email</a><button type="button" class="btn btn-ghost btn-sm" data-pub-copy="${safe(href)}" aria-live="polite">Copy link</button></div></details>`;
  }
  function publicationCard(item){
    const href=(item.doi && /^10\.\d{4,9}\//.test(item.doi))?`https://doi.org/${encodeURI(item.doi)}`:(item.url||'');
    return `<article class="pub-card"><div class="pub-row"><div class="pub-main"><span class="tag ${item.kind==='Conference abstract'?'outline':''}">${safe(item.kind||'Citing publication')}</span><h3><a ${external(href)}>${safe(item.title||'Untitled publication')} ↗</a></h3><p class="pub-meta"><span>${safe(item.authors||'')}</span><span>· ${safe(item.venue||'Journal not indexed')}</span><span>· ${safe(item.year||'')}</span></p>${item.detail?`<p class="small muted">${safe(item.detail)}</p>`:''}${languageBadges(item)}${item.kind==='Citing publication'&&item.citesOfficial?.length?`<p class="small muted pub-cites">Cites: ${item.citesOfficial.map(id=>safe(official.find(source=>source.id===id)?.kind||'Official FSS research')).join(' · ')}</p>`:''}<div class="pub-link-actions" style="display:flex;align-items:flex-start;flex-wrap:wrap;gap:10px 16px;margin-top:12px">${item.doi?`<a class="pub-doi" style="padding-block:10px;min-width:0" ${external(href)}>DOI: ${safe(item.doi)}</a>`:''}${item.kind==='Conference abstract'?'':publicationShare(href,item.title)}</div></div>${badgeBlock(item.doi)}</div></article>`;
  }
  // CITATION DATA: adapt OpenAlex records into consistent publication cards.
  function normalizeCiting(work){
    return {kind:'Citing publication',title:work.title||work.display_name||'',authors:work.authors||'',venue:work.venue||'',year:work.year||work.publication_year||'',doi:(work.doi||'').replace(/^https?:\/\/(dx\.)?doi\.org\//i,''),url:work.url||work.id||'',openalex_id:work.openalex_id||work.id||'',firstDetectedAt:work.firstDetectedAt||'',detail:'',authorDetails:work.authorDetails||[],countries:work.countries||[],citesOfficial:work.citesOfficial||[]};
  }
  function filterPubl(items){
    const q=state.pubSearch.trim().toLowerCase();
    const matches=i=>[i.title,i.authors,i.venue,i.doi,i.year,i.kind,...(i.languages||[]),
      ...(i.languages||[]).map(lang=>languageLabels[lang]?.short||'')].some(val=>String(val||'').toLowerCase().includes(q));
    return items.filter(matches);
  }
  function publicationResults(){
    const officialItems=filterPubl(official);
    const citingItems=filterPubl((literature.works||[]).map(normalizeCiting).filter(w=>w.doi?.toLowerCase()!==DOI.toLowerCase()));
    const last=literature.lastUpdated?new Date(literature.lastUpdated).toLocaleDateString('en-GB',{year:'numeric',month:'long',day:'numeric'}):null;
    const hasData=literature.status==='ok' || literature.status==='partial';
    const sourceCoverage=Array.isArray(literature.sourceCoverage)?literature.sourceCoverage:[];
    const indexedSources=sourceCoverage.filter(src=>src.indexed).length;
    const coverageText=sourceCoverage.length?` · ${indexedSources}/${official.length} official sources indexed`:'';
    const citationStatus=hasData?`<span class="status-dot live"></span>Updated ${safe(last||'recently')} · ${safe(literature.totalReported ?? citingItems.length)} citing records · OpenAlex${literature.truncated?' · first page shown':''}`:`<span class="status-dot"></span>${literature.status==='loading'?'Checking citations to all official publications...':literature.status==='unavailable'?'Automatic citation data unavailable':'Automatic index not yet synchronized'}`;
    const coverageNotice=sourceCoverage.some(src=>!src.indexed)?`<p class="metric-note"><strong>Coverage note:</strong> Some official outputs could not be matched to OpenAlex (including abstracts without a DOI). Only indexed sources can contribute to the citation list. ${safe(sourceCoverage.filter(src=>!src.indexed).map(src=>src.title).join('; '))}.</p>`:'';

    return `<div class="section-sm" style="padding-top:0"><div class="container"><div class="heading-row"><div>${labelTop('Primary publications')}<h2><span class="heading-phrase">Official research</span> <span class="blue">& studies.</span></h2></div><p>Peer-reviewed publications and conference abstracts.</p></div><div class="pub-list">${officialItems.length?officialItems.map(publicationCard).join(''):'<div class="empty-list">No official publications match your search.</div>'}</div>
      <p class="metric-note" style="margin-top:16px">Missing a publication? If you have published a translation, validation study or other research involving the FSS, please <a href="#/researchers" style="color:var(--blue);font-weight:600">contact us</a> so we can keep this list up to date.</p>
      <div class="heading-row" style="margin-top:75px;display:flex;flex-direction:column;align-items:flex-start;gap:12px"><div style="width:100%;max-width:none">${labelTop('Growing scientific impact')}<h2 style="max-width:none;margin-bottom:0"><span class="heading-phrase">Research citing</span> <span class="blue">the FSS.</span></h2></div><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;width:100%"><div class="status-line">${citationStatus}</div><a class="btn btn-ghost btn-sm" href="#/citation-monitor">Statistics ↗</a></div></div><div class="pub-list">${citingItems.length?citingItems.map(publicationCard).join(''):hasData?`<div class="empty-list"><strong>${state.pubSearch?'No papers match your search.':'No citing records returned yet.'}</strong><p>OpenAlex citation coverage varies by source and indexing date.</p></div>`:`<div class="empty-list"><strong>${literature.status==='loading'?'Checking citation records...':'Citation data is not yet available.'}</strong><p>Citation data will appear when the index is available.</p><div class="actions" style="justify-content:center"><a class="btn btn-ghost btn-sm" ${external('https://openalex.org/')}>Explore OpenAlex ↗</a></div></div>`}</div>
      ${coverageNotice}<p class="metric-note">Citation discovery includes all official research outputs that OpenAlex can match. The list is deduplicated and excludes official papers themselves. Attention indicators: Altmetric. Citation badges: Dimensions. Coverage and update times differ across providers. An absent badge does not necessarily mean zero impact.</p></div></div>`;
  }
  // PUBLICATIONS PAGE: combine official publications and the citing-paper index.
  function publications(){
    return `${pageHero('Research & impact','The evidence, <span class="blue">all in one place.</span>','Explore the original study, related FSS publications and citation records when available from OpenAlex. Optional live impact badges can be enabled for publications with a DOI.')}
    <section class="section" style="padding-bottom:16px"><div class="container"><div class="pub-header"><div class="notice dark" style="flex:1">The citation index is sourced from OpenAlex and maintained by an optional daily GitHub Actions workflow. It is not a manually edited bibliography.</div><label class="pub-search"><span class="sr-only" style="position:absolute;clip:rect(0,0,0,0)">Search publications</span><input id="pub-search" type="search" placeholder="Search title, author, year or language..." value="${safe(state.pubSearch)}" aria-label="Search publications by title, author, year or survey language"></label></div></div></section><div id="publication-results">${publicationResults()}</div>`;
  }

  // NEWS CONTENT: chronologically ordered milestones. Event dates and publication dates differ.
  const fssNews = [
    {id:'protocol-2025',date:'2025-05',when:'May 2025',type:'Publication',
     title:'The Forgotten Spine Score study protocol is published',
     intro:'Our international team published the study protocol for a new patient-centered outcome measure after lumbar spine fusion.',
     image:null,source:'https://doi.org/10.3389/fsurg.2025.1547829',sourceLabel:'Read the open-access article',
     paragraphs:[
       'Published in Frontiers in Surgery, the article introduces the Forgotten Spine Score (FSS), an 18-item questionnaire designed to examine how often patients remain aware of their operated spine in everyday activities.',
       'Inspired by the Forgotten Joint Score, the FSS complements established pain and disability measures by exploring a distinct aspect of recovery. The protocol describes development, patient feedback and a multi-institutional validation study in Italy and Japan, including comparison with the Oswestry Disability Index.',
       'Luca Ambrosio and Jordy Schol share first authorship; Daisuke Sakai and Gianluca Vadalà are corresponding authors. This is a publication of the study protocol, rather than the final validation results.'
     ]},
    {id:'issls-grant-2024',date:'2024-05',when:'May 2024',type:'Research funding',
     title:'The FSS project receives the 2024 ISSLS Clinical Science Research Grant',
     intro:'Luca Ambrosio and Jordy Schol received the ISSLS Clinical Science Research Grant, sponsored by Medtronic, to develop a new patient-centered outcome measure for lumbar fusion surgery.',
     image:'assets/news/issls-clinical-grant-2024.webp',
     source:'https://www.issls.org/issls-clinical-science-research-grant',sourceLabel:'View the ISSLS grant',
     paragraphs:[
       'The International Society for the Study of the Lumbar Spine (ISSLS) awarded its 2024 Clinical Science Research Grant to Luca Ambrosio and Jordy Schol for the proposal “The ‘forgotten spine’ as the ultimate goal in fusion surgery: towards the development of a patient-centered outcome measure.” The grant was sponsored by Medtronic.',
       'The grant was announced during the ISSLS Fellowship Awards Ceremony at the May 2024 annual meeting in Milan, Italy. The research brings together collaborators in Rome, Italy, and Japan.',
       'The funded work aims to establish the Forgotten Spine Score as a patient-reported measure of awareness of the operated spine during everyday life, complementing conventional assessments of pain and disability.'
     ]}
  ];
  // Visuals are locally hosted where possible. The protocol gets a CSS illustration.
  function newsVisual(n,interactive=false){
    return n.image
      ? (interactive ? awardPhoto(n) : '<img class="news-photo" src="'+safe(n.image)+'" alt="ISSLS 2024 award recipients" loading="lazy">')
      : '<div class="news-publication-art" aria-hidden="true"><span class="news-paper-mark">FSS <span>18</span></span><span class="news-paper-type">FRONTIERS IN SURGERY · 2025</span><span class="news-paper-title">The Forgotten<br>Spine Score</span><span class="news-paper-doi">10.3389/fsurg.2025.1547829</span></div>';
  }
  function newsCard(n){
    return '<article class="news-card"><a class="news-card-link" href="#/news/'+safe(n.id)+'">'+
      '<div class="news-media">'+newsVisual(n)+'</div><div class="news-card-body"><div class="news-meta">'+
      '<time datetime="'+safe(n.date)+'">'+safe(n.when)+'</time><span>'+safe(n.type)+'</span></div>'+
      '<h3>'+safe(n.title)+'</h3><p>'+safe(n.intro)+'</p><span class="news-more">Read announcement ↗</span></div></a></article>';
  }
  function newsPage(id){
    if(id){
      const n=fssNews.find(x=>x.id===id);
      if(!n)return notFound();
      return '<section class="news-article-section"><div class="container news-article">'+
        '<a class="news-back" href="#/news">← All FSS news</a>'+
        '<div class="news-meta"><time datetime="'+safe(n.date)+'">'+safe(n.when)+'</time><span>'+safe(n.type)+'</span></div>'+
        '<h1>'+safe(n.title)+'</h1><p class="news-intro">'+safe(n.intro)+'</p>'+
        '<div class="news-article-media">'+newsVisual(n,true)+'</div>'+
        (n.image?'<p class="news-caption">ISSLS 2024 Fellowship Awards Ceremony, Milan, Italy.</p>':'')+
        '<div class="news-article-copy">'+n.paragraphs.map(p=>'<p>'+safe(p)+'</p>').join('')+
        '<div class="news-actions"><a class="btn btn-primary" '+external(n.source)+'>'+safe(n.sourceLabel)+' ↗</a>'+
        (n.id==='issls-grant-2024'?'<a class="btn btn-ghost" '+external('https://www.issls.org/news')+'>ISSLS news ↗</a>':'<a class="btn btn-ghost" href="#/publications">All publications →</a>')+
        '</div></div></div></section>';
    }
    return pageHero('News & milestones','The FSS journey, <span class="blue">as it unfolds.</span>','Funding milestones, published research and updates from the international Forgotten Spine Score collaboration.')+
      '<section class="section news-section"><div class="container"><div class="heading-row"><div>'+
      labelTop('Research updates')+'<h2><span class="heading-phrase">Latest</span> <span class="blue">announcements.</span></h2></div>'+
      '<p>Follow the development of a patient-centered approach to measuring recovery after lumbar spine fusion.</p></div>'+
      '<div class="news-grid">'+fssNews.map(newsCard).join('')+'</div>'+
      '<p class="news-note">Dates describe the historical event or original publication, not when this webpage was created.</p>'+
      '</div></section>';
  }

  // TEAM PAGE AND PROFILES: generate people cards and individual biographies.
  function teamCard(p){
    return `<article class="person-card">
      <a class="person-card-main" href="#/team/${safe(p.id)}" aria-label="View profile of ${safe(p.name)}">
        <div class="person-avatar" ${p.id==='luca-ambrosio'?'style="background:#fff"':''} aria-hidden="true">
          <span>${safe(p.initials)}</span>
          <img class="team-photo ${p.photoFlip?'team-photo-flip':''}" src="${safe(p.photo)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">
        </div>
        <div class="person-body">
          <div class="role">${safe(p.label)}</div><h3>${safe(p.name)}</h3>
          <p>${safe(p.institution)}</p><span class="text-link">View profile ↗</span>
        </div>
      </a>
    </article>`;
  }
  // ADDITIONAL CONTRIBUTORS: acknowledged below the four founding team members.
  // These are compact mentions rather than individual profile pages.
  const contributors=[
    {name:'Elisabetta de Rinaldis',initials:'ER',detail:'Research collaborator',linkedin:'https://www.linkedin.com/in/elisabetta-de-rinaldis-106364222/'},
    {name:'Shota Tamagawa',initials:'ST',detail:'Research collaborator',linkedin:'https://www.linkedin.com/in/shota-tamagawa-b96885355/'},
    {name:'Koichi Seto',initials:'KS',detail:'Supporting contributor',linkedin:''}
  ];
  function contributorSection(){
    return `<section class="section-sm contributor-section"><div class="container">
      <div class="heading-row"><div>${labelTop('With appreciation')}<h2><span class="heading-phrase">Contributors</span> <span class="blue">& collaborators.</span></h2></div>
      <p>We also acknowledge people who have supported the wider FSS initiative. These mentions are distinct from the four founding researcher roles above.</p></div>
      <div class="contributor-grid">${contributors.map(p=>`<article class="contributor-card">
        <div class="contributor-initials" aria-hidden="true">${p.photo?`<img class="contributor-photo" src="${safe(p.photo)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`:safe(p.initials)}</div>
        <div class="contributor-copy"><h3>${safe(p.name)}</h3><span>${safe(p.detail)}</span></div>
        ${p.linkedin?`<a href="${safe(p.linkedin)}" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile for ${safe(p.name)}">LinkedIn ↗</a>`:''}
      </article>`).join('')}</div>
      </div></section>`;
  }

  // SERVERLESS FSS CONTACT: starts a local mail draft, never receives messages.
  // Address character arrays deter simple email scraping, but cannot prevent
  // determined scraping. For stronger protection a verified email relay is needed.
  const contactEmails={
    jordy:[115,99,104,111,108,46,106,111,114,100,121,64,103,109,97,105,108,46,99,111,109],
    luca:[108,46,97,109,98,114,111,115,105,111,64,112,111,108,105,99,108,105,110,105,99,111,99,97,109,112,117,115,46,105,116],
    gianluca:[103,46,118,97,100,97,108,97,64,112,111,108,105,99,108,105,110,105,99,111,99,97,109,112,117,115,46,105,116],
    sakai:[100,97,105,115,97,107,97,105,64,105,115,46,105,99,99,46,117,45,116,111,107,97,105,46,97,99,46,106,112]
  };
  function contactBox(context){
    return `<section class="section contact-section" id="contact-fss"><div class="container">
      <div class="contact-layout"><div class="contact-intro">
        ${labelTop('Contact the FSS team')}
        <h2><span class="heading-phrase">Have a question?</span> <span class="blue">Let’s collaborate.</span></h2>
        <p>Interested in using, translating or validating the Forgotten Spine Score? Contact the research team about partnerships, permissions or scientific questions.</p>
        <div class="contact-privacy"><strong>Private by design</strong><p>This form prepares an email in your own mail application. It does not submit or store anything on this website. You will review and send the message yourself.</p></div>
      </div>
      <form id="fss-contact-form" class="contact-form" data-origin="${safe(context)}">
        <label for="contact-recipient">Who would you like to contact?</label>
        <select id="contact-recipient" name="recipient" required>
          <option value="general" selected>General inquiries</option>
          <option value="jordy">Jordy Schol (Japan coordinator)</option>
          <option value="luca">Luca Ambrosio (Italy coordinator)</option>
          <option value="all">All four founding researchers</option>
        </select>
        <label for="contact-topic">Reason for getting in touch</label>
        <select id="contact-topic" name="topic" required>
          <option value="Collaboration inquiry">Research collaboration</option>
          <option value="Translation inquiry">Questionnaire translation</option>
          <option value="Permission inquiry">Permissions and use</option>
          <option value="Scientific question">Scientific question</option>
          <option value="General inquiry">Other question</option>
        </select>
        <div class="contact-two-fields">
          <div><label for="contact-name">Your name</label><input id="contact-name" name="name" required maxlength="100" autocomplete="name" placeholder="Name"></div>
          <div><label for="contact-email">Your email</label><input id="contact-email" name="email" type="email" required maxlength="150" autocomplete="email" placeholder="you@example.com"></div>
        </div>
        <label for="contact-message">Your message</label>
        <textarea id="contact-message" name="message" required minlength="10" maxlength="3000" rows="5" placeholder="Tell us a little about your inquiry..."></textarea>
        <div class="contact-trap" aria-hidden="true"><label for="contact-company-url">Leave this field blank</label><input id="contact-company-url" name="company_url" tabindex="-1" autocomplete="off"></div>
        <button class="btn btn-primary contact-submit" type="submit">Compose email ↗</button>
        <p class="contact-explainer">Your email app will open with the message and an [FSS website] subject prefix. Please press Send in your email app to deliver it.</p>
        <p id="contact-feedback" class="contact-feedback" role="status" aria-live="polite"></p>
      </form>
      </div></div></section>`;
  }
  function team(){return `${pageHero('Founding research team','The people behind <span class="blue">the FSS.</span>','Developed through a cross-border collaboration between Italy and Japan. Meet the two questionnaire developers and the senior investigators who have helped shape the initiative.').replace('class="page-hero"','class="page-hero team-page-hero"')}
    <section class="team-page-section section"><div class="container"><div class="heading-row"><div>${labelTop('FSS founding team')}<h2><span class="heading-phrase">International by nature.</span> <span class="blue">Patient-centered by purpose.</span></h2></div><p>Developed by Luca Ambrosio and Jordy Schol, with senior investigators Gianluca Vadalà and Daisuke Sakai.</p></div><div class="team-grid">${people.map(teamCard).join('')}</div></div></section>
    ${contributorSection()}
    <section class="team-page-section section section-soft"><div class="container"><div class="heading-row"><div>${labelTop('Collaborating institutions')}<h2><span class="heading-phrase">Research across</span> <span class="blue">Italy and Japan.</span></h2></div><p>Research sites and affiliations from the original study protocol.</p></div><div class="card-grid">${institutions.map(inst=>`<article class="feature-card"><div style="display:flex;align-items:center;gap:16px;margin-bottom:16px"><div class="institution-logo" style="width:80px;height:80px;flex:0 0 80px;margin:0;padding:5px" aria-hidden="true"><img style="width:100%;height:100%;max-width:none;max-height:none;object-fit:contain" src="${safe(inst.logo)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.display='none';this.parentElement.classList.add('logo-fallback')"></div><h3 style="margin:0;min-width:0;overflow-wrap:anywhere">${safe(inst.name)}</h3></div><p>${safe(inst.detail)} · FSS research collaboration</p><a class="text-link" ${external(inst.url)}>Institution website ↗</a></article>`).join('')}</div></div></section>
    <section class="team-page-section section" id="societies-support"><div class="container"><div class="heading-row"><div>${labelTop('Scientific societies & support')}<h2><span class="heading-phrase">Building the reach of</span> <span class="blue">the FSS.</span></h2></div></div><div class="society-grid">${societies.map(org=>`<article class="society-card"><div class="society-head society-aligned-head"><div class="society-logo" aria-hidden="true"><img style="width:100%;height:100%;max-width:none;max-height:none;object-fit:contain" src="${safe(org.logo)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.display='none';this.parentElement.classList.add('logo-fallback')"></div><div class="society-heading-copy"><h3>${safe(org.name)}</h3><p class="society-full">${safe(org.fullName)}</p><span class="society-role">${safe(org.role)}</span></div></div><p>${safe(org.detail)}</p><a class="text-link" ${external(org.url)}>Explore ${safe(org.name)} ↗</a></article>`).join('')}</div><p class="society-note">Funding, dissemination and translation support are distinct contributions. Listing a society does not imply approval or endorsement of every page or use of this website.</p></div></section>${internationalProjects()}${contactBox('team')}`;}
  function profile(id){const p=people.find(person=>person.id===id);if(!p)return notFound();return `<section class="profile-hero"><div class="container"><p><a href="#/team" class="small" style="color:var(--blue);font-weight:800">← Back to the team</a></p><div class="profile-grid"><div class="profile-avatar" ${p.id==='luca-ambrosio'?'style="background:#fff"':''}><span>${safe(p.initials)}</span><img class="team-photo ${p.photoFlip?'team-photo-flip':''}" src="${safe(p.photo)}" alt="Portrait of ${safe(p.name)}" decoding="async" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 20%;z-index:2;display:block;${p.photoFlip?'transform:scaleX(-1);':''}" onerror="this.remove()"></div><div><span class="role-tag">${safe(p.label)}</span><h1>${safe(p.name)}</h1><p class="profile-institution">${safe(p.institution)}</p><p>${safe(p.bio)}</p><div class="actions"><a class="btn btn-primary" ${external(p.link)}>View published FSS protocol ↗</a><a class="btn btn-ghost" href="${safe(p.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a><a class="btn btn-ghost" href="${safe(p.researchGate)}" target="_blank" rel="noopener noreferrer">ResearchGate ↗</a><a class="btn btn-ghost" href="#/team">Meet the full team →</a></div></div></div></div></section><section class="section"><div class="container profile-info"><div>${labelTop('Contribution to FSS')}<h2>People, science & patient outcomes.</h2><p class="lead">${safe(p.contribution)}</p><p>The first published FSS study protocol lists the four featured researchers within a broader multi-institutional author team. This page highlights their connection to the FSS, not a complete professional biography.</p></div><div>${labelTop('At a glance')}<div class="related-links" style="margin-top:20px"><a href="#/concept">About the FSS concept ↗</a><a href="#/publications">Explore the publications ↗</a><a href="#/questionnaires">Find the questionnaire ↗</a></div></div></div></section>`;}
  // FOR RESEARCHERS: scientific-use information and implementation cautions.
  function researcherFAQ(){
    const groups=[
  [
    "About the FSS",
    [
      [
        "What is the Forgotten Spine Score?",
        "The FSS is an 18-item patient-reported outcome measure developed to assess how frequently patients become aware of their operated spine during everyday life after lumbar fusion. It complements conventional measures of pain, disability and quality of life by focusing on the patient's awareness of the spine."
      ],
      [
        "Who is the FSS intended for?",
        "The original FSS was developed for patients following lumbar spine fusion surgery. Use in other spinal conditions, procedures or populations should be considered exploratory until appropriate evidence is available."
      ],
      [
        "How long does it take to complete?",
        "The questionnaire contains 18 items with a recurring question format and consistent response options. Completion generally takes only a few minutes. Patients should answer independently based on their own experience."
      ]
    ]
  ],
  [
    "Questionnaires and research use",
    [
      [
        "Which questionnaire languages are available?",
        "Official version 1.0 PDFs are available in English, Italian and Japanese. English-language validation is ongoing. Additional translations and cultural adaptations are being developed internationally. Availability of a questionnaire does not itself establish its validation status.",
        "#/questionnaires",
        "View questionnaires"
      ],
      [
        "Can I use the FSS in my study?",
        "Yes. The FSS is freely available for research use, and we encourage its inclusion in clinical and scientific studies. No prior permission or licensing fee is required for use of the questionnaire in your study. Please cite the original FSS publication and, when using a translated version, the corresponding language-specific validation study, where available. Select the appropriate version and consider its validation status when interpreting results."
      ],
      [
        "How should I cite the FSS?",
        "Please cite the original study protocol (Ambrosio et al., Frontiers in Surgery, 2025; DOI: 10.3389/fsurg.2025.1547829) and the relevant validation publication when available. Report the questionnaire language and version in your methods so that readers can identify the instrument used.",
        "#/publications",
        "Explore FSS publications"
      ],
      [
        "Can I modify the questionnaire or use it electronically?",
        "Electronic administration may be appropriate for research, provided the original wording, response options and instructions are preserved. Changes to the questionnaire content, response format or mode of administration may affect its measurement properties, and additional validation may be required to establish equivalence with the original instrument. Please feel free to contact us if you wish to discuss a proposed adaptation, electronic implementation or validation study. We would be happy to provide guidance.",
        "contact",
        "Contact the FSS team"
      ],
      [
        "Can I use the FSS alongside other outcome measures?",
        "Yes. The FSS can complement established measures of pain, disability, quality of life and patient satisfaction. It is not intended to replace these instruments automatically. Choose outcome measures that address your study objectives."
      ]
    ]
  ],
  [
    "Scoring and interpretation",
    [
      [
        "How should I calculate an FSS score?",
        "Please request the applicable scoring specification from the research team, including guidance on missing or non-applicable responses. The online exploratory 0–100 index is not an official validated score and should not be substituted for the research scoring methodology.",
        "contact",
        "Request scoring guidance"
      ],
      [
        "How should I interpret changes in FSS scores?",
        "Interpret changes in the context of the population, follow-up interval and available psychometric evidence. Do not assume that a particular change is clinically meaningful or apply diagnostic cutoffs without supporting validation evidence."
      ],
      [
        "Can the online self-assessment be used for clinical decisions?",
        "No. The public online assessment is educational and does not provide a diagnosis, treatment recommendation or validated clinical threshold. It may help patients reflect on their experience and discuss it with their healthcare team, but should not replace clinical assessment."
      ],
      [
        "Does the online assessment store patient responses?",
        "Responses remain in temporary browser memory and are not uploaded to a website database. Exports are handled on the user's device. Researchers collecting patient data should establish their own consent, ethics and secure data-management procedures."
      ]
    ]
  ],
  [
    "International collaboration",
    [
      [
        "Can I translate the FSS into another language?",
        "Yes! We encourage translation, cross-cultural adaptation and validation of the FSS across languages and populations. We welcome international collaborations and would be delighted to support your team throughout this process, from translation and cultural adaptation to psychometric validation. Please reach out to discuss your proposed project and coordinate with our international research network.",
        "contact",
        "Contact the FSS team"
      ],
      [
        "How should a new language version be validated?",
        "A new language version should undergo a structured translation and cultural adaptation process, including assessment of conceptual equivalence and patient comprehension. Psychometric evaluation should address relevant measurement properties, such as reliability, validity and responsiveness, as appropriate to the study design. We welcome discussion of proposed protocols.",
        "contact",
        "Discuss a validation project"
      ],
      [
        "How can I collaborate with the FSS research team?",
        "We welcome inquiries from clinicians, researchers and international research groups interested in validation, clinical applications or further development of the FSS. Please introduce your team, intended population and proposed research objectives through our contact form.",
        "contact",
        "Get in touch"
      ]
    ]
  ]
];
    return `<section class="section" id="researcher-faq"><div class="container"><div class="heading-row"><div>${labelTop('Research guidance')}<h2><span class="heading-phrase">Frequently asked</span> <span class="blue">questions.</span></h2></div></div><div class="faq-groups">${groups.map(([heading,items])=>`<div class="faq-group"><h3>${safe(heading)}</h3><div class="pub-list">${items.map(([q,a,url,label])=>`<details class="pub-card"><summary style="cursor:pointer;font-weight:750;color:var(--ink)">${safe(q)}</summary><p style="margin:14px 0 0;color:var(--secondary)">${safe(a)}</p>${url?`<p style="margin:12px 0 0"><a class="text-link" href="${url==='contact'?'#/researchers':safe(url)}" ${url==='contact'?'data-faq-contact':''}>${safe(label)} ↗</a></p>`:''}</details>`).join('')}</div></div>`).join('')}</div></div></section>`;
  }
  function researchers(){return `${pageHero('For clinicians & researchers','Advancing research. <span class="blue">Together.</span>','Everything you need to incorporate the Forgotten Spine Score into your research.')}
   <section class="section"><div class="container"><div class="research-panel"><div class="content-card"><div class="feature-icon">↧</div><h3>Download official questionnaire files</h3><p>Use the developer-supplied English, Italian and Japanese PDFs. Check questionnaire versions and language-specific validation evidence before study implementation.</p><a href="#/questionnaires">Access the files ↗</a></div><div class="content-card"><div class="feature-icon">◎</div><h3>Cite the original FSS study</h3><p>Ambrosio L, Schol J, et al. The forgotten spine score: study protocol for a novel patient-centered outcome measure in lumbar spine fusion surgery. <em>Front Surg.</em> 2025;12:1547829.</p><a ${external(DOI_URL)}>DOI: ${DOI} ↗</a><div class="actions" style="margin-top:12px"><button type="button" class="btn btn-ghost btn-sm" data-citation-copy="${safe('Ambrosio L, Schol J, et al. The forgotten spine score: study protocol for a novel patient-centered outcome measure in lumbar spine fusion surgery. Front Surg. 2025;12:1547829. https://doi.org/'+DOI)}" aria-live="polite">Copy citation</button></div></div><div class="content-card"><div class="feature-icon">◎</div><h3>Scoring guidance</h3><p>Contact our team for the applicable scoring specification, including handling of missing and non-applicable responses.</p><a href="#/researchers" data-faq-contact>Request scoring guidance ↗</a></div><div class="content-card"><div class="feature-icon">✓</div><h3>Free research use</h3><p>The FSS is freely available for research use without licensing fees or prior permission. Please cite the original publication and relevant language-specific validation studies.</p><a href="#/researchers" data-research-faq>Read the research FAQ ↗</a></div></div></div></section>
<section class="section section-soft"><div class="container"><div class="heading-row"><div>${labelTop('Instrument overview')}<h2><span class="heading-phrase">The FSS</span> <span class="blue">at a glance.</span></h2></div></div><dl class="research-facts">${[['Instrument type','Patient-reported outcome measure (PROM)'],['Primary construct','Awareness of the operated spine'],['Intended population','Patients following lumbar spine fusion'],['Number of items','18'],['Completion time','Approximately 3–4 minutes'],['Administration','Self-administered questionnaire'],['Response format','Ordinal frequency-based responses'],['Research use','Free'],['Available languages','English, Italian and Japanese'],['Validation','Language-specific evidence; English validation ongoing']].map(([k,v])=>`<div><dt>${safe(k)}</dt><dd>${safe(v)}</dd></div>`).join('')}</dl></div></section>
<section class="section"><div class="container"><div class="heading-row"><div>${labelTop('Scientific evidence')}<h2><span class="heading-phrase">Evidence and</span> <span class="blue">research applications.</span></h2><p>Explore the original study protocol and subsequent publications. Use the available evidence to guide study design and interpretation.</p></div></div><div class="research-panel"><article class="content-card"><h3>Established research context</h3><p>Postoperative lumbar fusion outcomes, longitudinal recovery, comparisons with established PROMs and associations with clinical characteristics.</p><a href="#/publications">Explore the research library ↗</a></article><article class="content-card"><h3>Further research opportunities</h3><p>Cross-cultural validation, responsiveness, clinically meaningful change and exploratory applications in other spinal conditions or surgical populations. These applications require appropriate supporting evidence.</p><a href="#/researchers" data-faq-contact>Discuss your research ↗</a></article></div></div></section>
<section class="section section-soft"><div class="container"><div class="heading-row"><div>${labelTop('Researcher toolkit')}<h2><span class="heading-phrase">Resources for</span> <span class="blue">your study.</span></h2></div></div><div class="research-panel"><article class="content-card"><h3>Questionnaire files</h3><p>Official language-specific PDFs with version and validation information.</p><a href="#/questionnaires">Download questionnaires ↗</a></article><article class="content-card"><h3>Reference and citation</h3><p>Access the original protocol and relevant scientific publications.</p><a href="#/publications">Publication library ↗</a></article><article class="content-card"><h3>Scoring and data collection</h3><p>Contact the team for scoring guidance and advice on research data collection. A public scoring calculator and standardized data template are not yet available.</p><a href="#/researchers" data-faq-contact>Request guidance ↗</a></article></div></div></section>
<section class="section"><div class="container"><div class="heading-row"><div>${labelTop('International collaboration')}<h2><span class="heading-phrase">Across languages.</span> <span class="blue">Across borders.</span></h2><p>We welcome international teams interested in translating, culturally adapting and validating the FSS.</p></div></div><ol class="research-steps">${['Contact the FSS team and coordinate your proposed project','Plan translation and cross-cultural adaptation','Assess conceptual equivalence and patient comprehension','Conduct appropriate psychometric validation','Publish the findings and coordinate release of the language version'].map(t=>`<li>${safe(t)}</li>`).join('')}</ol><div class="actions"><a class="btn btn-primary" href="#/researchers" data-faq-contact>Discuss a collaboration ↗</a><a class="btn btn-ghost" href="#/team">Meet the team ↗</a></div></div></section>
   <section class="section-sm section-soft"><div class="container two-col"><div>${labelTop('Digital assessment policy')}<h2>Private by default.</h2><p>The public survey is a self-assessment. It does not transmit answers to a server, create identifiable patient records or provide clinical advice.</p><p>Research data collection requires a separate protocol, appropriate consent, ethics review, secure storage and an approved scoring specification.</p></div><div class="notice"><strong>Scoring safeguard:</strong> The online 0–100 result is an <em>exploratory index</em>, not a validated official FSS score. Contact the team for research scoring and missing-response guidance. No diagnostic thresholds are applied.</div></div></section>${researcherFAQ()}${contactBox('researchers')}`;}
  function privacyPage(){
    const status=metricsConsent==='accepted'?'Enabled':metricsConsent==='rejected'?'Disabled':'Not yet selected';
    return pageHero('Privacy & cookies','Privacy built <span class="blue">around your choices.</span>','The FSS self-assessment works without an account or uploading your questionnaire answers.') +
      '<section class="section-sm"><div class="container fss-privacy-content">'+
      '<h2>Questionnaire answers</h2><p>Your questionnaire responses stay in temporary browser memory during the survey. They are not uploaded to our server or saved in a website database. CSV exports and printouts are handled on your device.</p>'+
      '<h2>Optional publication metrics</h2><p>The Publications page can load third-party Altmetric and Dimensions badges. These scripts and related requests are enabled only after your acceptance. Their providers may receive technical information including your IP address and browser data, and may use cookies or similar technologies.</p>'+
      '<p><strong>Current preference: '+safe(status)+'.</strong> <button type="button" class="fss-privacy-change" data-open-consent>Change privacy preferences</button></p>'+
      '<h2>Essential preference storage</h2><p>Local browser storage remembers your acceptance or rejection of optional publication metrics. It is used only to remember this choice, not to track visits. If local storage is blocked, you may be asked again on future visits.</p>'+
      '<h2>Other resources and contact</h2><p>The site is hosted by GitHub Pages, which may process normal connection logs. Some researcher photographs and institution logos come from external websites that receive browser requests when those images are loaded. The Publications page also requests citation records from OpenAlex when no stored citation index is available, regardless of your optional badge preference. OpenAlex can therefore receive normal request information. The site does not currently use Google Analytics or advertising trackers.</p>'+
      '<p>The contact form prepares an email in your own mail application. The website does not store your message; email providers process messages after sending.</p>'+
      '<p>Questions about privacy can be sent through the <a href="#/team">Team contact form</a>.</p>'+
      '<p class="small muted">Last updated December 2026. This notice should be reviewed when the site changes.</p></div></section>';
  }
  function notFound(){return `${pageHero('Page not found','We could not find <span class="blue">that page.</span>','The page may have moved or the address may be incorrect.')}<section class="section-sm"><div class="container"><a class="btn btn-primary" href="#/">Return to the homepage →</a></div></section>`;}

  // DIGITAL SURVEY: translations, question navigation, answers and completion progress.
  function getLocale(){return surveyData.locales[state.locale];}
  function surveyProgress(){const answered=Object.keys(state.answers).length;return `<div class="survey-progress"><div class="progress-line"><span>${answered} / ${surveyData.items.length} answered</span><span>${Math.round(answered/surveyData.items.length*100)}%</span></div><div class="progress-track" role="progressbar" aria-label="Questionnaire completion" aria-valuenow="${answered}" aria-valuemin="0" aria-valuemax="18"><div class="progress-fill" style="width:${answered/surveyData.items.length*100}%"></div></div></div>`;}
  // Official printable PDF version matching the digital survey language.
  const printableSurveys={
    en:{file:'FSS-English-1.0-2026.pdf',label:'Printable PDF'},
    it:{file:'FSS-Italian-1.0-2026.pdf',label:'PDF stampabile'},
    ja:{file:'FSS-Japanese-1.0-2026.pdf',label:'印刷用PDF'}
  };
  function printableSurveyLink(){
    const pdf=printableSurveys[state.locale]||printableSurveys.en;
    return `<a class="survey-printable" href="${PDF_DIR}${pdf.file}" target="_blank" rel="noopener noreferrer" type="application/pdf">${safe(pdf.label)} <span aria-hidden="true">↗</span></a>`;
  }
  function survey(){
    const loc=getLocale();
    if(state.finished) return summary();
    const q=surveyData.items[state.index];
    const response=state.answers[q.id];
    const options=loc.choices.map((choice,i)=>`<label class="response-option"><input type="radio" name="fss-response" value="${i}" ${response===i?'checked':''} aria-label="${safe(choice)}"><span>${safe(choice)}</span></label>`).join('');
    return `<section class="container"><div class="survey-shell"><div class="survey-top"><div>${labelTop('Free · private · multilingual')}<h1>${safe(loc.pageTitle)}</h1><p class="survey-intro">${safe(loc.instruction)}</p></div><div class="survey-tools"><select id="survey-language" class="survey-language" aria-label="Questionnaire language"><option value="en" ${state.locale==='en'?'selected':''}>English</option><option value="it" ${state.locale==='it'?'selected':''}>Italiano</option><option value="ja" ${state.locale==='ja'?'selected':''}>日本語</option></select>${printableSurveyLink()}</div></div>${surveyProgress()}<div class="question-box"><div class="q-id">${safe(loc.groupNames[q.group])} · ${safe(q.id)} · ${state.index+1} / 18</div><p class="question-stem">${safe(loc.stems[q.group])}</p><h2 class="question-text" lang="${state.locale}">${safe(q[state.locale])}</h2><fieldset style="border:0;padding:0;margin:0"><legend class="small muted" style="margin-bottom:12px;font-weight:750">${safe(loc.subtitle)}</legend><div class="response-grid">${options}</div></fieldset><div id="survey-error" class="survey-errors" role="alert" aria-live="assertive"></div><div class="survey-controls"><button type="button" class="btn btn-ghost" id="survey-back" ${state.index===0?'disabled':''}>← ${safe(loc.back)}</button><button type="button" class="btn btn-primary" id="survey-next">${safe(state.index===17?loc.finish:loc.next)} →</button></div></div><div class="privacy-line"><span aria-hidden="true">◈</span>${safe(loc.privacy)}</div></div></section>`;
  }
  // DEMONSTRATION INDEX ONLY: not an officially validated clinical FSS score.
  function getIndex(){const valid=Object.values(state.answers).filter(n=>n>=0&&n<5);return valid.length?Math.round(valid.reduce((total,n)=>total+(4-n)*25,0)/valid.length):null;}
  function summary(){
    const loc=getLocale();const valid=Object.values(state.answers).filter(n=>n>=0&&n<5);const nas=Object.values(state.answers).filter(n=>n===5).length;const index=getIndex();
    return `<section class="container"><div class="survey-shell">${labelTop('Private FSS self-assessment')}<h1 style="font-size:clamp(2rem,4vw,3.3rem);margin:14px 0">${safe(loc.summary)}</h1><p class="lead">${safe(loc.complete)} · ${safe(surveyData.version)}</p><div class="summary-index"><span class="summary-label">${safe(loc.label)} · NOT AN OFFICIAL FSS SCORE</span><div class="summary-number">${index===null?'N/A':index}<span class="unit">${index===null?'':' / 100'}</span></div><p class="small" style="margin:8px 0 0">${safe(loc.higher)}</p><p class="small" style="margin:7px 0 0">${valid.length} answered with frequency · ${nas} N/A</p></div><div class="notice"><strong>Important:</strong> ${safe(loc.caution)} This result is for education and personal reflection only; it is not medical advice.</div><div class="actions"><button class="btn btn-primary" id="export-csv">${safe(loc.save)} ↓</button><button class="btn btn-ghost" id="print-survey">${safe(loc.print)} ↗</button><button class="btn btn-ghost" id="restart-survey">${safe(loc.restart)} ↺</button></div><h2 style="font-size:26px;margin:47px 0 16px">Responses · ${safe(loc.languageName)}</h2><div class="summary-detail"><table class="summary-table"><thead><tr><th>Item</th><th>Question</th><th>Response</th></tr></thead><tbody>${surveyData.items.map(q=>`<tr><td>${safe(q.id)}</td><td lang="${state.locale}">${safe(q[state.locale])}</td><td>${safe(loc.choices[state.answers[q.id]])}</td></tr>`).join('')}</tbody></table></div><p class="privacy-line">◈ ${safe(loc.privacy)}</p></div></section>`;
  }
  // SURVEY EXPORT: the user's browser generates a CSV file without sending responses to a server.
  function exportCSV(){
    const loc=getLocale();const rows=[['Question ID','Language','Question','Response','Response value (0=never, 4=always; blank=N/A)']];
    surveyData.items.forEach(q=>{const response=state.answers[q.id];rows.push([q.id,state.locale,loc.stems[q.group]+' '+q[state.locale],loc.choices[response],response===5?'':response]);});
    rows.push(['Illustrative index (not official FSS)', '', '',String(getIndex()??'N/A'),'']);
    const csv='\ufeff'+rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`FSS-self-assessment-${state.locale}-${new Date().toISOString().slice(0,10)}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  // OPTIONAL LIVE CITATIONS: try an OpenAlex refresh if the stored snapshot is unavailable.
  // LIVE CITATION PREVIEW: consult every official publication as an incoming-citation source.
  // The scheduled Python index is authoritative; this keyless browser lookup is a fallback.
  // Conference abstracts without a DOI are resolved conservatively by exact title and year.
  async function tryLiveCitations(){
    if(triedLiveCitations || literature.status!=='not_synced')return;
    triedLiveCitations=true;
    literature.status='loading';
    // Do not rewrite publication cards here: the badge providers have already
    // rendered into those DOM nodes and destroying them makes badges flash away.
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    try{
      const getJson=async url=>{
        const response=await fetch(url,{signal:controller.signal});
        if(!response.ok)throw new Error('OpenAlex request unavailable');
        return response.json();
      };
      const normalizeTitle=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
        .toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
      const findSource=async item=>{
        const result={id:item.id,title:item.title,indexed:false,openalexId:null};
        try{
          let record;
          if(item.doi){
            record=await getJson('https://api.openalex.org/works/doi:'+encodeURIComponent(item.doi));
          }else{
            const u=new URL('https://api.openalex.org/works');
            u.searchParams.set('search',item.title);
            u.searchParams.set('filter','publication_year:'+item.year);
            u.searchParams.set('per_page','25');
            const data=await getJson(u.toString());
            record=(data.results||[]).find(w=>Number(w.publication_year)===Number(item.year)
              && normalizeTitle(w.display_name)===normalizeTitle(item.title));
          }
          const id=(record?.id||'').split('/').pop();
          if(/^W[0-9]+$/.test(id)){result.indexed=true;result.openalexId=id;}
        }catch(_err){/* A missing source must not prevent querying the others. */}
        return result;
      };
      const coverage=await Promise.all(official.map(findSource));
      const ids=[...new Set(coverage.filter(s=>s.indexed).map(s=>s.openalexId))];
      if(!ids.length)throw new Error('No official FSS work was resolved');
      const query=new URL('https://api.openalex.org/works');
      query.searchParams.set('filter','cites:'+ids.join('|'));
      query.searchParams.set('sort','publication_date:desc');
      query.searchParams.set('per_page','100');
      query.searchParams.set('select','id,display_name,publication_year,publication_date,doi,authorships,primary_location,referenced_works');
      const payload=await getJson(query.toString());
      const excludeIds=new Set(ids);
      const excludeDois=new Set(official.map(w=>w.doi?.toLowerCase()).filter(Boolean));
      const seen=new Set();
      const works=(payload.results||[]).filter(w=>{
        const id=(w.id||'').split('/').pop();
        const doi=(w.doi||'').replace(/^https?:\/\/(dx\.)?doi.org\//i,'').toLowerCase();
        const key=doi||id;
        if(!key||seen.has(key)||excludeIds.has(id)||excludeDois.has(doi))return false;
        seen.add(key);
        return true;
      }).map(w=>({
        title:w.display_name||'',
        authors:(w.authorships||[]).slice(0,5).map(a=>a.author?.display_name).filter(Boolean).join(', ')+(w.authorships?.length>5?' et al.':''),
        authorDetails:(w.authorships||[]).filter(a=>a.author?.display_name).map(a=>({id:a.author.id||'',name:a.author.display_name})),countries:[...new Set((w.authorships||[]).flatMap(a=>[...(a.countries||[]),...(a.institutions||[]).map(i=>i.country_code)]).filter(Boolean))],year:w.publication_year||'',venue:w.primary_location?.source?.display_name||'',
        doi:(w.doi||'').replace(/^https?:\/\/(dx\.)?doi.org\//i,''),
        url:w.doi||w.id||'',publication_date:w.publication_date||'',
        citesOfficial:coverage.filter(s=>s.indexed && (w.referenced_works||[]).some(ref=>ref.endsWith('/'+s.openalexId))).map(s=>s.id)
      }));
      literature.works=works;
      literature.status=coverage.some(s=>!s.indexed)?'partial':'ok';
      literature.sourceIds=official.map(s=>s.id);
      literature.sourceCoverage=coverage;
      literature.lastUpdated=new Date().toISOString();
      literature.totalReported=payload.meta?.count??works.length;
      literature.truncated=literature.totalReported>works.length;
    }catch(err){literature.status='unavailable';}
    finally{
      clearTimeout(timeout);
      if(location.hash==='#/citation-monitor')render();
      if((location.hash||'#/').startsWith('#/publications')){
        const target=$('#publication-results');
        if(target)target.innerHTML=publicationResults();
        loadBadges();
      }
    }
  }
  // THIRD-PARTY BADGES: load publication impact scripts where available.
  // THIRD-PARTY BADGES: load each provider only once. Both providers expose
  // methods for initializing badges added after SPA navigation / search updates.
  // Reinjecting scripts on every refresh caused badges to briefly appear and vanish.
  function loadBadges(){
    if(!metricsAllowed())return;
    if(!document.querySelector('#publication-results .altmetric-embed'))return;
    const refresh=()=>{
      try{
        if(typeof window._altmetric_embed_init==='function')
          window._altmetric_embed_init(document.getElementById('publication-results'));
      }catch(err){console.warn('Altmetric badges could not refresh:',err);}
      try{
        if(typeof window.__dimensions_embed?.addBadges==='function')
          window.__dimensions_embed.addBadges();
      }catch(err){console.warn('Dimensions badges could not refresh:',err);}
    };
    const sources=[
      ['altmetric','https://embed.altmetric.com/assets/embed.js'],
      ['dimensions','https://integration-badge.dimensions.ai/static/ai/badge.js']
    ];
    for(const [provider,url] of sources){
      if(document.querySelector('script[data-fss-badge="'+provider+'"]'))continue;
      const script=document.createElement('script');
      script.async=true;
      script.src=url;
      script.dataset.fssBadge=provider;
      script.addEventListener('load',refresh,{once:true});
      script.addEventListener('error',()=>console.warn(provider+' badges could not load'),{once:true});
      document.body.append(script);
    }
    refresh();
  }
  // ROUTER: decides which page to draw from the #/ URL and restarts relevant animations.
  function linkJordyMentions(root){
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
    for(const node of nodes){
      if(!node.nodeValue.includes('Jordy Schol')||node.parentElement.closest('a,button,select,option,textarea,script,style,label'))continue;
      const parts=node.nodeValue.split('Jordy Schol'),fragment=document.createDocumentFragment();
      parts.forEach((part,i)=>{if(i){const a=document.createElement('a');a.href='https://jordyschol.com/';a.target='_blank';a.rel='noopener noreferrer';a.className='jordy-name-link';a.textContent='Jordy Schol';fragment.append(a);}fragment.append(document.createTextNode(part));});
      node.replaceWith(fragment);
    }
    root.querySelectorAll('.person-card-main').forEach(a=>{const h=a.querySelector('h3');if(h?.textContent.trim()==='Jordy Schol'){a.href='https://jordyschol.com/';a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label','Visit Jordy Schol’s website');}});
  }
  function awardPhoto(n){
    const entries=[
      ['Prof. Gianluca Vadalà','Campus Bio-Medico University of Rome, Italy',people.find(p=>p.id==='gianluca-vadala')?.linkedin,0,17],
      ['Dr. Clara Ruiz-Fernández','Tokai University, Japan','https://www.linkedin.com/in/clara-ruiz-fern%C3%A1ndez-68953b196/',17,10],
      ['Dr. Luca Ambrosio','Campus Bio-Medico University of Rome, Italy · Tokai University, Japan',people.find(p=>p.id==='luca-ambrosio')?.linkedin,27,15],
      ['Prof. Daisuke Sakai','Tokai University School of Medicine, Japan',people.find(p=>p.id==='daisuke-sakai')?.linkedin,42,14],
      ['Dr. Shota Tamagawa','Juntendo University, Japan','https://www.linkedin.com/in/shota-tamagawa-b96885355/',56,16],
      ['Jordy Schol','Tokai University School of Medicine, Japan',people.find(p=>p.id==='jordy-schol')?.linkedin,72,16],
      ['Hazuki Soma','Tokai University School of Medicine, Japan','',88,12]
    ];
    return `<div class="award-photo"><img class="news-photo" src="${safe(n.image)}" alt="ISSLS 2024 award recipients, with interactive researcher labels" loading="lazy">${entries.map(([name,aff,url,left,width])=>`<div class="award-person" style="left:${left}%;width:${width}%"><button type="button" class="award-trigger" aria-label="${safe(name+' — '+aff)}" onclick="this.parentElement.classList.toggle('is-open')"></button><div class="award-tooltip"><strong>${safe(name)}</strong><span>${safe(aff)}</span>${url?`<a ${external(url)}>LinkedIn ↗</a>`:''}${name==='Jordy Schol'?'<a href="https://jordyschol.com/" target="_blank" rel="noopener noreferrer">Website ↗</a>':''}</div></div>`).join('')}</div><p class="award-caption">Hover or tap a researcher to see their name and affiliation (2024).</p>`;
  }
  function citationHistoryChart(){
    const h=window.FSS_CITATION_HISTORY||[];
    if(!h.length)return '<p class="metric-note">Waiting for the first successful Friday snapshot (18:00 JST).</p>';
    const series=[{name:'Unique citing works',color:'#1234d9',values:h.map(v=>v.researchUnique??null)},...official.filter(o=>o.kind!=='Conference abstract').map((o,i)=>({name:o.kind,color:['#008b83','#b36b15','#7b56aa'][i%3],values:h.map(v=>v.counts[o.id]??null)}))];
    const max=Math.max(1,...series.flatMap(s=>s.values.filter(v=>v!==null)));
    const x=i=>55+(h.length===1?320:i*640/(h.length-1)),y=v=>220-v/max*190;
    const lines=series.map(s=>{let d='',prev=false;for(let i=0;i<h.length;i++){const v=s.values[i];if(v===null){prev=false;continue;}d+=(prev?' L':' M')+x(i)+' '+y(v);prev=true;}return '<path d="'+d+'" fill="none" stroke="'+s.color+'" stroke-width="2"/>'+s.values.map((v,i)=>v===null?'':'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="3" fill="'+s.color+'"><title>'+safe(h[i].date+' '+s.name+': '+v+(h[i].partial?' (partial coverage)':''))+'</title></circle>').join('');}).join('');
    return '<div style="overflow-x:auto"><svg viewBox="0 0 750 255" width="100%" style="min-width:320px" role="img" aria-label="Weekly citation history">'+[0,1,2,3,4].map(i=>{const v=max*i/4;return '<line x1="55" x2="695" y1="'+y(v)+'" y2="'+y(v)+'" stroke="#dce3ef"/><text x="45" y="'+(y(v)+4)+'" text-anchor="end" font-size="11" fill="#64748b">'+Number(v.toFixed(1))+'</text>';}).join('')+lines+'<text x="55" y="245" font-size="11" fill="#64748b">'+safe(h[0].date)+'</text><text x="695" y="245" text-anchor="end" font-size="11" fill="#64748b">'+safe(h[h.length-1].date)+'</text></svg></div><p class="metric-note">'+series.map(s=>'<span style="color:'+s.color+'">●</span> '+safe(s.name)).join(' &nbsp; ')+'</p><p class="metric-note">Friday snapshots of loaded external citing works. Partial coverage may undercount citations. Latest weekly change: '+(h.length>1?(h.at(-1).researchUnique!=null&&h.at(-2).researchUnique!=null?h.at(-1).researchUnique-h.at(-2).researchUnique:'Not yet available'):'Not yet available')+'.</p>';
  }
  function citationDashboard(){
    const tracked=official.filter(o=>o.kind!=='Conference abstract');
    const trackedIds=new Set(tracked.map(o=>o.id));
    const rows=(literature.works||[]).map(normalizeCiting).filter(w=>w.citesOfficial.some(id=>trackedIds.has(id))).sort((a,b)=>Number(b.year)-Number(a.year));
    const isNew=w=>{const key=w.doi.toLowerCase()||w.openalex_id.split('/').pop();const date=w.firstDetectedAt||literature.firstSeen?.[key];const age=Date.now()-Date.parse(date||'');return age>=0&&age<60*86400000;};
    const coverage=literature.sourceCoverage||[];
    const ready=['ok','partial'].includes(literature.status);
    const venues=new Set(rows.map(w=>w.venue).filter(Boolean));
    const countryName=code=>{try{return new Intl.DisplayNames(['en'],{type:'region'}).of(code)||code;}catch{return code;}};
    const countries=new Map(),authors=new Map();
    for(const w of rows){for(const c of new Set(w.countries))countries.set(c,(countries.get(c)||0)+1);const seen=new Set();for(const a of w.authorDetails){const key=a.id||a.name;if(!key||seen.has(key))continue;seen.add(key);const v=authors.get(key)||{name:a.name,count:0};v.count++;authors.set(key,v);}}
    const rankTable=items=>'<table><thead><tr><th>Name</th><th>Citing works</th></tr></thead><tbody>'+ (items.sort((a,b)=>b[1]-a[1]).map(([n,c])=>'<tr><td>'+safe(n)+'</td><td>'+c+'</td></tr>').join('')||'<tr><td colspan="2">Awaiting enriched citation data.</td></tr>')+'</tbody></table>';
    
    return `<section class="section-sm"><div class="container citation-dashboard"><h1>FSS citation monitor</h1><p>OpenAlex · ${safe(literature.lastUpdated?new Date(literature.lastUpdated).toLocaleString():'Not synchronized')} · ${safe(literature.status)}</p><div class="citation-kpis"><div><strong>${tracked.length}</strong>Research publications</div><div><strong>${ready?rows.length:'—'}</strong>Unique citing works loaded</div><div><strong>${ready?venues.size:'—'}</strong>Publication venues</div></div><h2>Weekly citation history</h2>${citationHistoryChart()}<h2>Citations by FSS publication</h2><div class="citation-table-wrap"><table><thead><tr><th>Publication</th><th>Year</th><th>Citing works loaded</th></tr></thead><tbody>${tracked.map(w=>`<tr><td><a ${external(w.url)}>${safe(w.title)}</a></td><td>${safe(w.year)}</td><td>${coverage.find(c=>c.id===w.id)?.indexed?rows.filter(r=>r.citesOfficial.includes(w.id)).length:'Not indexed / unknown'}</td></tr>`).join('')}</tbody></table></div><h2>Countries and authors</h2><p class="metric-note">Countries reflect author affiliations, not nationality. Each country and author is counted once per citing work. Author metadata: ${rows.filter(w=>w.authorDetails.length).length}/${rows.length} works; country metadata: ${rows.filter(w=>w.countries.length).length}/${rows.length} works.</p><div class="research-panel"><div><h3>Countries (${countries.size})</h3>${rankTable([...countries].map(([c,n])=>[countryName(c),n]))}</div><div><h3>Authors (${authors.size})</h3>${rankTable([...authors.values()].map(a=>[a.name,a.count]))}</div></div><h2>Who is citing us?</h2><p class="metric-note">NEW indicates a publication first detected within the last 60 days. Existing records without a reliable detection date are not labeled.</p><div class="citation-table-wrap"><table><thead><tr><th>Year</th><th>Citing publication</th><th>Authors</th><th>Journal / venue</th></tr></thead><tbody>${rows.map(w=>`<tr><td>${safe(w.year)}</td><td>${w.doi?`<a ${external('https://doi.org/'+w.doi)}>${safe(w.title)}</a>`:safe(w.title)}${isNew(w)?' <span title="First detected within the last 60 days" style="display:inline-block;font-size:10px;font-weight:700;color:#1234d9;background:#edf2ff;border-radius:4px;padding:2px 5px;vertical-align:middle">NEW</span>':''}</td><td>${safe(w.authorDetails.length?w.authorDetails.map(a=>a.name).join(', '):w.authors||'Not available')}</td><td>${safe(w.venue||'Not available')}</td></tr>`).join('')||'<tr><td colspan="4">No citation records loaded.</td></tr>'}</tbody></table></div><p class="metric-note">Counts reflect loaded, deduplicated external citing records, not lifetime citation totals. Official FSS outputs are excluded from the citing list. ${literature.truncated?'The source results are truncated. ':''}OpenAlex coverage may be incomplete, for tracked research publications. Older records may have abbreviated author lists and missing countries until the next successful sync. This unlisted page is public to anyone with its URL.</p></div></section>`;
  }
  function render(){
    const path=(location.hash.slice(1)||'/').replace(/\/+$/,'')||'/';
    const [route,sub] = path.replace(/^\//,'').split('/');
    let html,active=route||'home';
    if(path==='/')html=home();
    else if(route==='concept')html=concept();
    else if(route==='questionnaires')html=questionnaires();
    else if(route==='publications')html=publications();
    else if(route==='citation-monitor')html=citationDashboard();
    else if(route==='privacy')html=privacyPage();
    else if(route==='news')html=newsPage(sub);
    else if(route==='team')html=sub?profile(sub):team();
    else if(route==='survey')html=survey();
    else if(route==='researchers')html=researchers();
    else {html=notFound();active='';}
    if(window.FSSMotion) window.FSSMotion.unmount();
    app.innerHTML=html;
    const faqSection=app.querySelector('#researcher-faq');
    if(faqSection){
      const sections=[...app.querySelectorAll('section')];
      const titles=['The FSS at a glance.','Evidence and research applications.','Resources for your study.','Across languages. Across borders.','Private by default.','Frequently asked questions.'];
      const descriptions=['Key questionnaire characteristics, intended population and validation status.','Current literature and opportunities for further research.','Questionnaire files, citations and scoring guidance.','A structured pathway for translation and cultural adaptation.','Data privacy and scoring safeguards.','15 detailed questions organized into four categories.'];
      const labels=['Instrument overview','Scientific evidence','Researcher toolkit','International collaboration','Digital assessment policy','Research guidance'];
      const matches=sections.map(section=>({section,index:titles.indexOf(section.querySelector('h2')?.textContent.trim())})).filter(x=>x.index>=0);
      if(matches.length===6){
        const wrapper=document.createElement('div');wrapper.className='container research-accordion';
        matches[0].section.before(wrapper);
        for(const {section,index} of matches){
          const details=document.createElement('details');details.className='research-accordion-item';
          const summary=document.createElement('summary');
          const copy=document.createElement('div');copy.className='research-accordion-copy';
          const label=document.createElement('span');label.className='research-accordion-label';label.textContent=labels[index];
          const title=section.querySelector('h2');title.classList.add('research-accordion-title');
          const desc=document.createElement('span');desc.className='research-accordion-desc';desc.textContent=descriptions[index];
          copy.append(label,title,desc);summary.append(copy);
          const arrow=document.createElement('span');arrow.className='research-accordion-arrow';arrow.setAttribute('aria-hidden','true');arrow.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';summary.append(arrow);
          const heading=section.querySelector('.heading-row');if(heading)heading.remove();
          if(index===4){const eyebrow=section.querySelector('.eyebrow,.label-top,.section-label');if(eyebrow)eyebrow.remove();}
          section.classList.add('research-accordion-content');details.append(summary,section);wrapper.append(details);
        }
        app.querySelectorAll('[data-research-faq]').forEach(link=>link.addEventListener('click',()=>{const d=faqSection.closest('details.research-accordion-item');if(d)d.open=true;},true));
      }
    }

    app.querySelectorAll('[data-research-faq]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();document.getElementById('researcher-faq')?.scrollIntoView({behavior:'smooth'});}));
    app.querySelectorAll('[data-faq-contact]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();document.getElementById('contact-fss')?.scrollIntoView({behavior:'smooth'}); }));
    linkJordyMentions(app);
    if(path==='/' && window.FSSMotion) window.FSSMotion.mount();
    document.querySelectorAll('[data-nav]').forEach(a=>{const selected=a.dataset.nav===active; a.classList.toggle('active',selected);if(selected)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    $('#primary-nav').classList.remove('open');$('#menu-toggle').setAttribute('aria-expanded','false');
    document.documentElement.lang=route==='survey'?state.locale:'en';
    document.title=(path==='/'?'Forgotten Spine Score':route.charAt(0).toUpperCase()+route.slice(1)+' | Forgotten Spine Score');
    if(route==='publications'){loadBadges();tryLiveCitations();}
    if(route==='citation-monitor')tryLiveCitations();
    window.scrollTo({top:0,behavior:'auto'});
  }
  // INTERACTION HANDLERS: buttons, internal navigation, survey choices and exports.
  document.addEventListener('click', e=>{
    const copy=e.target.closest('[data-pub-copy], [data-citation-copy]');
    if(copy){
      const url=copy.dataset.pubCopy||copy.dataset.citationCopy; const originalLabel=copy.textContent;
      const fallback=()=>window.prompt('Copy text:',url);
      if(navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(()=>{copy.textContent='Copied!';setTimeout(()=>{copy.textContent=originalLabel;},2000);}).catch(fallback);
      else fallback();
      return;
    }
    if(e.target.closest('#fss-consent-accept')){setMetricsConsent('accepted');return;}
    if(e.target.closest('#fss-consent-reject')){setMetricsConsent('rejected');return;}
    if(e.target.closest('[data-open-consent]')){showConsentBanner(true);return;}
    if(e.target.closest('#skip-to-content')){e.preventDefault();app.focus();return;}
    if(e.target.closest('#menu-toggle')){const nav=$('#primary-nav');const open=!nav.classList.contains('open');nav.classList.toggle('open',open);$('#menu-toggle').setAttribute('aria-expanded',String(open));return;}
    if(e.target.closest('#survey-back')){if(state.index>0){state.index--;render();}return;}
    if(e.target.closest('#survey-next')){
      const q=surveyData.items[state.index];
      if(state.answers[q.id]===undefined){$('#survey-error').textContent=getLocale().unanswered;return;}
      if(state.index<17){state.index++;render();}else {state.finished=true;render();}
      return;
    }
    if(e.target.closest('#restart-survey')){state.answers={};state.index=0;state.finished=false;render();return;}
    if(e.target.closest('#export-csv')){exportCSV();return;}
    if(e.target.closest('#print-survey')){window.print();return;}
  });
  // CONTACT FORM: a mailto draft, not a server submission. Sender must press Send.
  document.addEventListener('submit',event=>{
    if(event.target.id!=='fss-contact-form')return;
    event.preventDefault();
    const form=event.target;
    const feedback=form.querySelector('#contact-feedback');
    const data=new FormData(form);
    if(String(data.get('company_url')||'').trim())return; // Hidden honeypot.
    const selected=String(data.get('recipient')||'general');
    const keys=selected==='general'?['jordy','luca']:selected==='all'?['jordy','luca','gianluca','sakai']:[selected];
    if(keys.some(key=>!contactEmails[key]))return;
    const to=keys.map(key=>contactEmails[key].map(c=>String.fromCharCode(c)).join('')).join(',');
    const topic=String(data.get('topic')||'Inquiry').slice(0,80);
    const senderName=String(data.get('name')||'').trim().slice(0,100);
    const senderEmail=String(data.get('email')||'').trim().slice(0,150);
    const message=String(data.get('message')||'').trim().slice(0,3000);
    if(!senderName||!senderEmail||message.length<10){feedback.textContent='Please complete all fields.';return;}
    const origin='https://jordyschol.github.io/FSS/#/'+(form.dataset.origin==='team'?'team':'researchers');
    const subject='[FSS website] '+topic;
    const body=['FSS website inquiry', '', 'From: '+senderName, 'Reply to: '+senderEmail,
      'Topic: '+topic,'',message,'','Source: '+origin,'','Please reply to the sender address above.'].join('\n');
    feedback.textContent='Your email application should open with a draft. Please review and send it there. If nothing happens, check your browser’s default email handler.';
    const ccKey=selected==='jordy'?'luca':selected==='luca'?'jordy':null;
    const cc=ccKey?contactEmails[ccKey].map(c=>String.fromCharCode(c)).join(''):'';
    window.location.href='mailto:'+to+'?subject='+encodeURIComponent(subject)+(cc?'&cc='+encodeURIComponent(cc):'')+'&body='+encodeURIComponent(body);
  });

  document.addEventListener('change',e=>{
    if(e.target.matches('#survey-language')){state.locale=e.target.value;render();return;}
    if(e.target.matches('input[name="fss-response"]')){state.answers[surveyData.items[state.index].id]=Number(e.target.value);$('#survey-error').textContent='';return;}
  });
  document.addEventListener('input',e=>{
    if(e.target.matches('#pub-search')){state.pubSearch=e.target.value;const box=$('#publication-results');if(box){box.innerHTML=publicationResults();loadBadges();}}
  });
  // INITIALIZATION: redraw after URL changes and render the first page.
  window.addEventListener('hashchange',render);
  if(!window.FSS_QUESTIONS){app.innerHTML='<p>Questionnaire data could not be loaded. Check that data/questionnaires.js is present.</p>';return;}
  render();
  showConsentBanner();
})();