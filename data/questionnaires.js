/* Transcribed from the user-provided FSS English / Italian / Japanese version 1.0 (2026) PDFs.
   Keep official wording synchronized with the downloadable PDF masters. */
/* EDITING GUIDE
 * items: The 18 questionnaire questions, each with a unique ID and EN/IT/JA wording.
 * locales: Titles, answer choices and survey instructions for each language.
 * IMPORTANT: Match the official questionnaires exactly before editing or translating.
 */
window.FSS_QUESTIONS = {
  version: '1.0 (2026)',
  items: [
    {id:'G1', group:'general', en:'... lying down?', it:'...è disteso/a?', ja:'仰向けに横になっているとき'},
    {id:'G2', group:'general', en:'... sitting for longer than 15 minutes?', it:'...è seduto/a per più di 15 minuti?', ja:'15 分以上座っているとき'},
    {id:'G3', group:'general', en:'... standing for longer than 15 minutes?', it:'...è in piedi per più di 15 minuti?', ja:'15分以上立っているとき'},
    {id:'G4', group:'general', en:'... climbing the stairs?', it:'...sale le scale?', ja:'階段を上っているとき'},
    {id:'G5', group:'general', en:'... washing and dressing yourself?', it:'...si lava e/o si veste?', ja:'自分で身体を洗ったり服を着たりするとき'},
    {id:'G6', group:'general', en:'... walking or hiking?', it:'...cammina o fa hiking?', ja:'歩いているとき'},
    {id:'G7', group:'general', en:'... driving a car or taking (public) transportation?', it:"...è a bordo di un'auto o di un mezzo di trasporto pubblico?", ja:'車を運転や電車・バスに乗っているとき'},
    {id:'BT1', group:'bending', en:'... doing household activities? (for example cleaning, gardening, childcare)', it:'...svolge le faccende domestiche? (ad es., pulizie, giardinaggio, cura dei bambini)', ja:'家庭での活動をしているとき (例：掃除、庭仕事、子どもの世話など)'},
    {id:'BT2', group:'bending', en:'... bending down to put on socks or tie your shoes?', it:'...si piega per indossare le calze o allacciare le scarpe?', ja:'靴下をはいたり靴紐を結んだりするとき'},
    {id:'BT3', group:'bending', en:'... picking something up from the floor?', it:'...prende qualcosa dal pavimento?', ja:'床から何かを拾うとき'},
    {id:'BT4', group:'bending', en:'... standing up from a seated or lying position?', it:'...si solleva dalla posizione seduta o distesa?', ja:'座っているまたは寝ている状態から立ち上がるとき'},
    {id:'W1', group:'weight', en:'... walking with a bag or backpack?', it:'...cammina trasportando una borsa o uno zaino?', ja:'バッグを持ったり、リュックを背負って歩いているとき'},
    {id:'W2', group:'weight', en:'... lifting heavy (>10 kg) objects? (for example vacuum cleaner, packet of water bottles, children, luggage, etc.)', it:'...solleva oggetti pesanti (>10 kg)? (ad es., aspirapolvere, casse d’acqua, bambini, valigie, ecc.)', ja:'重い物（10kg 以上）を持ち上げるとき (例：スーツケース、掃除機、ペットボトルなど)'},
    {id:'W3', group:'weight', en:'... holding/carrying something of medium weight (>2 kg) for more than 15 min (for example groceries bags, laptop, books, etc)', it:'...sta mantenendo o trasportando qualcosa di peso intermedio (> 2kg) per più di 15 min? (per esempio, buste della spesa, computer, libri, ecc.)', ja:'中程度の重さ（2 kg以上）の物を15分以上持ち続けているとき (例：買い物袋、ノートパソコン、本など)'},
    {id:'S1', group:'social', en:'... participating in activities that may show surgical scars? (for example when swimming)', it:'...attività che potrebbero mettere in mostra le sue cicatrici? (ad es. nuoto)', ja:'手術の傷が見える可能性のある活動 (例：プールや温泉など)'},
    {id:'S2', group:'social', en:'... participating in social events, parties, or visiting friends and family?', it:'...eventi sociali, feste, o visite a parenti ed amici?', ja:'人との集まりやパーティー、友人や家族を訪ねるとき'},
    {id:'S3', group:'social', en:'... participating in sports activities or exercising?', it:'...attività sportive o esercizio fisico?', ja:'運動やスポーツをしているとき'},
    {id:'S4', group:'social', en:'... participating in sex or intimate activities?', it:'...attività sessuali o intime?', ja:'セックスや親密な活動'}
  ],
  locales: {
    en: {
      name:'English', flag:'EN', languageName:'English', subtitle:'Patient questionnaire · 18 items · about 3–4 minutes',
      instruction:'Please select one response per question that best describes your experience. Choose N/A when a question does not apply to you.',
      stems:{general:'Are you aware of your fused spine when you are...', bending:'Are you aware of your fused spine when you are...', weight:'Are you aware of your fused spine when you are...', social:'Has your fused spine made you refrain from ...'},
      groupNames:{general:'Everyday awareness', bending:'Movement & household activities', weight:'Lifting & carrying', social:'Social life & activities'},
      choices:['Never','Rarely','Sometimes','Often','Always','N/A'],
      next:'Continue', back:'Previous', finish:'View my summary', unanswered:'Please select a response or N/A to continue.',
      summary:'Your self-assessment summary', complete:'All 18 questions completed', label:'Exploratory awareness index', caution:'This is an illustrative 0–100 index, not an officially validated FSS score. No cutoffs or clinical interpretation have been established for this implementation.',
      higher:'Higher values indicate less reported awareness on answered questions. N/A responses are excluded from this descriptive index.',
      save:'Export responses (CSV)', print:'Print summary', restart:'Start again', privacy:'Your responses stay in this browser tab. This site does not collect or store your answers.',
      pageTitle:'Take the Forgotten Spine Score', selected:'Response selected'
    },
    it: {
      name:'Italiano', flag:'IT', languageName:'Italiano', subtitle:'Questionario per i pazienti · 18 domande · circa 3–4 minuti',
      instruction:'Per ogni domanda, selezioni una sola risposta che descriva meglio la Sua esperienza. Se una domanda non è pertinente, selezioni «Non si applica a me».',
      stems:{general:'Si accorge che la sua colonna è stabilizzata quando…', bending:'Si accorge che la sua colonna è stabilizzata quando…', weight:'Si accorge che la sua colonna è stabilizzata quando…', social:'La sua colonna stabilizzata le ha impedito di prender parte in…'},
      groupNames:{general:'Consapevolezza quotidiana', bending:'Movimenti e attività domestiche', weight:'Sollevamento e trasporto', social:'Vita sociale e attività'},
      choices:['Mai','Quasi mai','Talvolta','Spesso','Sempre','Non si applica a me'],
      next:'Continua', back:'Indietro', finish:'Visualizza il riepilogo', unanswered:'Selezioni una risposta oppure «Non si applica a me».',
      summary:'Riepilogo dell’autovalutazione', complete:'Tutte le 18 domande completate', label:'Indice esplorativo di consapevolezza', caution:'Questo è un indice illustrativo da 0 a 100, non un punteggio FSS validato ufficialmente. Non sono previste soglie o interpretazioni cliniche.',
      higher:'Valori più alti indicano una minore consapevolezza riferita. Le risposte non applicabili sono escluse.',
      save:'Esporta risposte (CSV)', print:'Stampa', restart:'Ricomincia', privacy:'Le risposte rimangono in questa scheda. Il sito non raccoglie né conserva le risposte.', pageTitle:'Compila il Forgotten Spine Score', selected:'Risposta selezionata'
    },
    ja: {
      name:'日本語', flag:'JP', languageName:'日本語', subtitle:'患者用アンケート · 全18項目 · 所要時間：約3〜4分',
      instruction:'各項目について、ご自身の状態に最も当てはまる回答を1つ選んでください。ご自身に当てはまらない項目は、「該当なし」を選んでください。',
      stems:{general:'手術後、背骨が気になることはありますか？', bending:'手術後、背骨が気になることはありますか？', weight:'手術後、背骨が気になることはありますか？', social:'普段の生活の中で、ご自身の背骨を意識することはありますか？'},
      groupNames:{general:'日常生活', bending:'動作・家事', weight:'持ち上げる・運ぶ', social:'社会生活・活動'},
      choices:['全くない','めったにない','時々ある','よくある','いつもある','該当なし'],
      next:'次へ', back:'戻る', finish:'結果を表示', unanswered:'回答または「該当なし」を選んでください。',
      summary:'セルフチェック結果', complete:'18項目すべて回答済み', label:'参考指標（非公式）', caution:'この0〜100の値は参考値であり、正式に検証されたFSSスコアではありません。臨床的な判定基準は設定されていません。',
      higher:'数値が高いほど回答項目で背骨を意識する頻度が低いことを示します。「該当なし」は計算から除外します。',
      save:'回答をCSVで保存', print:'結果を印刷', restart:'最初から', privacy:'回答はこのブラウザのタブ内だけに保存されます。サーバーへの送信や保存は行いません。', pageTitle:'Forgotten Spine Scoreに回答する', selected:'選択済み'
    }
  }
};