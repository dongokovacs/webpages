const themes = {
  asymmetric:{brand:"OFFSET",kicker:"Új tér, új ritmus",title:"Ne legyen minden középre igazítva.",lede:"Az eltolás, a negatív tér és az önálló kézi kompozíció teszi a tartalmat emlékezetessé.",cta:"Felfedezés",alt:"Aszimmetrikus kreatív kompozíció",image:"https://picsum.photos/seed/asymmetric-01/900/1100",metric:"A+",metricLabel:"Kompozíció"},
  minimal:{brand:"NORTH/01",kicker:"Rendes tárgyak",title:"Kevesebb, de jobban.",lede:"A tiszta forma, a precíz arány és a nyugodt tér teszi a terméket főszereplővé.",cta:"Böngéss tovább",alt:"Letisztult minimalista termékfotó",image:"https://picsum.photos/seed/north-minimal/900/1100",metric:"01",metricLabel:"Kiemelt darab"},
  editorial:{brand:"KITE MŰHELY",kicker:"Személyes kiadás 2026",title:"Az ötletnek van súlya.",lede:"Kutatás, forma és történet egyetlen, gondosan rendezett oldalrendszerben.",cta:"A kiadvány",alt:"Szerkesztői stílusú műhelyfotó",image:"https://picsum.photos/seed/editorial-studio/900/1200",metric:"38",metricLabel:"Kész darab"},
  kinetic:{brand:"MOTION LAB",kicker:"Mozgásminták",title:"LÁTNI, AHOGY MOZOG.",lede:"A tipográfia nem címke, hanem maga a fő vizuális elem.",cta:"Munkák",alt:"Kinetikus formatervezés",image:"https://picsum.photos/seed/kinetic-form/900/700",metric:"4X",metricLabel:"Sebesség"},
  bento:{brand:"FIELD",kicker:"Digitális műhely",title:"Egy nézetben minden fontos.",lede:"Ritmusos, aszimmetrikus panelek egy összefüggő termékvilághoz.",cta:"Felfedezés",alt:"Modern műhelyrendszer",image:"https://picsum.photos/seed/bento-space/900/900",metric:"12",metricLabel:"Aktív projekt"},
  brutalist:{brand:"RAW SYSTEM",kicker:"Nyílt terv 05",title:"Nincs szépítés.",lede:"Erős keretek, közvetlen szöveg és látható szerkezet. Az építőelem maga lesz a stílus.",cta:"Terv megnyitása",alt:"Nyers, geometrikus tér",image:"https://picsum.photos/seed/raw-system/900/1100",metric:"100%",metricLabel:"Nyílt"},
  glass:{brand:"ATMOS",kicker:"Könnyű rendszer",title:"Az anyag is a felület.",lede:"Átlátszó rétegek és finom fények egy tágas, technikai világban.",cta:"Nézd meg",alt:"Üvegszerű modern épület",image:"https://picsum.photos/seed/atmos-glass/900/1100",metric:"-18%",metricLabel:"Fogyasztás"},
  clay:{brand:"SOFTFORM",kicker:"Érzéki digitális tárgyak",title:"Puha, mégis pontos.",lede:"Tömör formák, lágy árnyékok és személyes hangulat modern termékhez.",cta:"Megismerem",alt:"Puha, gömbölyű tárgy",image:"https://picsum.photos/seed/clay-form/900/1100",metric:"24",metricLabel:"Új forma"},
  neumorphic:{brand:"QUIET",kicker:"Nyugodt interfész",title:"A felület reagál.",lede:"Finom tónusok és mélység vezeti a tekintetet, nem a dekoráció.",cta:"Belépés",alt:"Lágyan modellezett eszköz",image:"https://picsum.photos/seed/soft-ui/900/1100",metric:"98",metricLabel:"Kényelem"},
  aurora:{brand:"NOVA",kicker:"Jövőbeli hangok",title:"Színek a sötétben.",lede:"Dinamikus fények, erős kontraszt és intuitív mozgás egy célirányos élményhez.",cta:"Indulás",alt:"Világító, absztrakt forma",image:"https://picsum.photos/seed/nova-light/900/1100",metric:"9.1",metricLabel:"Teljesítmény"},
  cinematic:{brand:"SILENT SEA",kicker:"Egy hely a messzeségből",title:"Hagyd, hogy lassuljon.",lede:"Látvány, tempó és tér egy nyugodt utazási pillanathoz.",cta:"Felfedezem",alt:"Cinematikus óceán",image:"https://picsum.photos/seed/cinematic-ocean/1800/1100",metric:"07",metricLabel:"Úti állomás"},
  luxury:{brand:"MAISON SEUIL",kicker:"Limitált sorozat",title:"Csendes jelenlét.",lede:"A kézműves részletek és az arányok adják a luxus valódi mércéjét.",cta:"A kollekció",alt:"Elegáns, kézzel készített tárgy",image:"https://picsum.photos/seed/luxury-object/900/1200",metric:"27",metricLabel:"Darab"},
  ethereal:{brand:"ORBITAL",kicker:"Digitális atmoszféra",title:"Formák a fénnyel.",lede:"A keret mögött lebegő rétegek és finoman világító felületek.",cta:"Belépés",alt:"Átlátszó futurisztikus forma",image:"https://picsum.photos/seed/ethereal-orbit/900/1100",metric:"360°",metricLabel:"Nézet"},
  soft:{brand:"ATELIER 04",kicker:"Társas tér",title:"Derűs szerkezet.",lede:"Világos felületek és lágy kontúrok adják a terek emberi ritmusát.",cta:"Részletek",alt:"Lágy belső tér",image:"https://picsum.photos/seed/soft-space/900/1100",metric:"42",metricLabel:"Négyzetméter"},
  skeuomorphic:{brand:"CARVED",kicker:"Valódi anyagok",title:"Az érzet számít.",lede:"Textúrák, rétegek és finom árnyékok adják vissza a kézzel készített tárgyak hangulatát.",cta:"A folyamat",alt:"Természetes anyagú kézműves tárgy",image:"https://picsum.photos/seed/craft-object/900/1100",metric:"8",metricLabel:"Kézmunka"},
  flat:{brand:"POPPY",kicker:"Egyszerűen világos",title:"Szín. Forma. Cél.",lede:"Élénk színek, tiszta ikonok és rövid információ teszik a tartalmat könnyűvé.",cta:"Kezdjük",alt:"Színes modern felület",image:"https://picsum.photos/seed/flat-colors/900/1100",metric:"3",metricLabel:"Lépés"},
  split:{brand:"OFFSET",kicker:"Design in motion",title:"Két oldal, egy gondolat.",lede:"Az erős színtömb mellett tiszta, funkcionális információ mozog.",cta:"Megnézem",alt:"Színes kreatív stúdió",image:"https://picsum.photos/seed/split-studio/1100/1200",metric:"21",metricLabel:"Projekt"},
  manifesto:{brand:"VISIBLE",kicker:"Manifesto 2026",title:"A láthatóbb út a fontosabb.",lede:"Közvetlen mondatok, erős hangsúly és bátor tér.",cta:"Olvasd tovább",alt:"Szürke városi részlet",image:"https://picsum.photos/seed/manifesto-city/900/1100",metric:"",metricLabel:""},
  masonry:{brand:"CASEBOOK",kicker:"Válogatott munkák",title:"Rendszer, amelybe a változatosság belefér.",lede:"A különböző méretű képek önálló ritmust adnak a galériának.",cta:"Teljes galéria",alt:"Változatos kreatív munka",image:"https://picsum.photos/seed/masonry-01/900/1000",metric:"64",metricLabel:"Munka"},
  accordion:{brand:"PANORAMA",kicker:"Négy nézet",title:"",lede:"",cta:"",alt:"",image:"",metric:"",metricLabel:""}
};

function mount(themeKey, className) {
  const data = themes[themeKey];
  const demo = document.querySelector(".demo");
  demo.className = `demo theme-${className}`;
  demo.innerHTML = `
    <a class="back" href="index.html">Minden téma</a>
    <nav class="nav">
      <div class="brand">${data.brand}</div>
      <div class="nav-links"><a href="#">Nézet</a><a href="#">Munkák</a><a class="nav-cta" href="#">Kapcsolat</a></div>
    </nav>
    ${renderHero(themeKey, data)}
  `;
}

function renderHero(themeKey, data) {
  if (themeKey === "bento") return `<main class="hero"><div class="hero-copy"><p class="kicker">${data.kicker}</p><h1>${data.title}</h1><p class="lede">${data.lede}</p><div class="actions"><a class="button" href="#">${data.cta}</a></div></div><div class="asset-grid"><figure class="asset"><img src="${data.image}" alt="${data.alt}"></figure><figure class="asset"></figure><figure class="asset"></figure></div></main>`;
  if (themeKey === "accordion") return `<main class="hero"><div class="accordion"><div class="panel"></div><div class="panel"></div><div class="panel"></div><div class="panel"></div></div><div class="hero-copy"><p class="kicker">Horizontális sorrend</p><h1>Négy pillanat.<br>Végigjárva.</h1><p class="lede">A tartalmak közötti váltás maga lesz az utazás.</p></div></main>`;
  if (themeKey === "masonry") return `<main class="hero"><div class="hero-copy"><p class="kicker">${data.kicker}</p><h1>${data.title}</h1><p class="lede">${data.lede}</p></div><div class="asset-grid"><figure class="asset"><img src="${data.image}" alt="${data.alt}"></figure><figure class="asset"><img src="https://picsum.photos/seed/masonry-02/900/1300" alt="Második válogatott munka"></figure><figure class="asset"><img src="https://picsum.photos/seed/masonry-03/900/1100" alt="Harmadik válogatott munka"></figure><figure class="asset"><img src="https://picsum.photos/seed/masonry-04/900/800" alt="Negyedik válogatott munka"></figure></div></main>`;
  if (themeKey === "manifesto") return `<main class="hero"><div class="hero-copy"><p class="kicker">${data.kicker}</p><h1>${data.title}</h1><p class="lede">${data.lede}</p><div class="actions"><a class="button" href="#">${data.cta}</a></div></div></main>`;
  if (themeKey === "marquee") return `<main class="hero"><div class="hero-copy"><p class="kicker">Közös ritmus</p><h1>A mozgás maga az üzenet.</h1><p class="lede">Egyetlen futó sáv ad hangsúlyt a márka kulcsszavainak.</p><div class="actions"><a class="button" href="#">Nézd végig</a></div></div><div class="strip"><span>TERVEZÉS • MOZGÁS • ANYAG • TÖRTÉNET • TERVEZÉS • MOZGÁS • ANYAG • TÖRTÉNET • </span></div></main>`;
  if (themeKey === "kinetic") return `<main class="hero"><div class="hero-copy"><p class="kicker">${data.kicker}</p><h1>${data.title}</h1><p class="lede">${data.lede}</p><div class="actions"><a class="button" href="#">${data.cta}</a></div></div><figure class="asset"><img src="${data.image}" alt="${data.alt}"><div class="metric"><strong>${data.metric}</strong><span>${data.metricLabel}</span></div></figure></main>`;
  if (themeKey === "cinematic") return `<main class="hero"><div class="hero-copy"><p class="kicker">${data.kicker}</p><h1>${data.title}</h1><p class="lede">${data.lede}</p><div class="actions"><a class="button" href="#">${data.cta}</a></div></div></main>`;

  return `<main class="hero"><div class="hero-copy"><p class="kicker">${data.kicker}</p><h1>${data.title}</h1><p class="lede">${data.lede}</p><div class="actions"><a class="button" href="#">${data.cta}</a><a class="button secondary" href="#">Megnézem</a></div></div><figure class="asset"><img src="${data.image}" alt="${data.alt}">${data.metric ? `<div class="metric"><strong>${data.metric}</strong><span>${data.metricLabel}</span></div>` : ""}</figure></main>`;
}

window.mount = mount;
