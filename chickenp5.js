/**
 * CHICKEN P5 GENERATOR
 * Handles the artistic "Save as Chicken" export.
 */

let imgWidth = 800;
let ratio = 1.4142;
let imgHeight = imgWidth * ratio;
let images = [];
let chickenFont, xanReg, xanMed, xanBol, xanXBol;
let frontolina;

function preload() {
  // Caricamento Risorse - Assicurati che i percorsi siano corretti rispetto a index.html
  try {
      chickenFont = loadFont("resources/ChickenPixel-Regular.otf");
      xanReg = loadFont("resources/Xanti-Regular.otf");
      xanMed = loadFont("resources/Xanti-Medium.otf");
      xanBol = loadFont("resources/Xanti-Bold.otf");
      xanXBol = loadFont("resources/Xanti-ExtraBold.otf");
      
      images = [
        loadImage("resources/bgs/bg1.png"),
        loadImage("resources/bgs/bg2.png"),
        loadImage("resources/bgs/bg3.png"),
        loadImage("resources/bgs/bg4.png"),
        loadImage("resources/bgs/bg5.png"),
        loadImage("resources/bgs/bg6.png"),
        loadImage("resources/bgs/bg7.png")
      ];
      
      frontolina = loadImage("resources/sfondolina.jpg");
  } catch (e) {
      console.error("Errore caricamento risorse p5:", e);
  }
}

function setup() {
  // Creiamo un canvas ma lo nascondiamo, serve solo per l'export
  let c = createCanvas(100, 100);
  c.parent('viewport'); // Lo attacchiamo da qualche parte
  c.style('display', 'none');
  noLoop();
}

// Funzione chiamata dal bottone "Save as Chicken"
function salvaComposizione(numnum = "", numstring = "", cans = []) {
  
  // Parametri padding e layout
  let paddingB = 0.05; 
  let paddingC = 0.18; 
  let cellWidthShift = 2; 
  let cellHeightShift = 0;
  let cellSizeFactor = 1; 
  
  // Nota: Nel nuovo sistema "inactive" non esiste sui canoni perché li rimuoviamo dalla lista
  // Quindi factor base è 1, o logica adattata se vuoi simulare canoni vuoti.
  // Manteniamo 1 per ora.

  // Crea canvas temporaneo grafico "A"
  let pg = createGraphics(imgWidth, imgHeight);
  pg.background(255);
  pg.imageMode(CENTER);

  // Sfondo
  if(frontolina) pg.image(frontolina, imgWidth / 2, imgHeight / 2, imgWidth, imgHeight);

  // Scegli immagine B random
  let imgB = random(images);
  if (imgB) {
      let usableAB = (1 - 2 * paddingB) * min(imgWidth, imgHeight);
      let scaleB = min(usableAB / imgB.width, usableAB / imgB.height);
      let drawnBW = imgB.width * scaleB;
      let drawnBH = imgB.height * scaleB;
      
      // Recupera il testo dal DOM di Chickenverse
      // Nota: #chicken-coop contiene il testo generato con \n
      let txt = document.getElementById("chicken-coop").innerText.trim();
      
      // Calcolo dimensione lato basato sulle righe (assumendo quadrato)
      let lines = txt.split('\n');
      let side = lines.length; // Numero di righe
      
      // Area utile per C
      let usableCW = drawnBW * (1 - 2 * paddingC);
      let usableCH = drawnBH * (1 - 2 * paddingC);
      
      // Dimensione cella
      let cellSize = (min(usableCW, usableCH) + 1) / side;

      // Stile testo griglia
      pg.textAlign(CENTER, CENTER);
      pg.fill(0);
      pg.noStroke();
      if(chickenFont) pg.textFont(chickenFont);
      pg.textSize(cellSize);
      pg.textLeading(cellSize); // Importante per l'interlinea quadrata

      var yshift = 35;
      // Disegno Pattern + Immagine B
      // (Logica "verse" semplificata a 1 per coerenza visuale, o randomizzala se vuoi)
      let verse = 1; 

      if(verse){
        pg.image(imgB, imgWidth / 2 , imgHeight / 2 + cellSize * cellHeightShift / cellSizeFactor + yshift, drawnBW, drawnBH);
        pg.text(txt, imgWidth / 2 , imgHeight / 2 + cellSize * cellHeightShift / cellSizeFactor + yshift);
      } else {
        pg.push();
        pg.scale(-1,1);
        pg.image(imgB, -imgWidth / 2 + cellSize * cellWidthShift / cellSizeFactor, imgHeight / 2 + cellSize * cellHeightShift / cellSizeFactor, drawnBW, drawnBH);
        pg.text(txt, -imgWidth / 2 + cellSize * cellWidthShift / cellSizeFactor, imgHeight / 2 + cellSize * cellHeightShift / cellSizeFactor);
        pg.pop();
      }
  }

  // Formattazione stringa binaria (spazi ogni 4 bit)
  let formattedBin = "";
  for(let i = 0; i < numstring.length; i++) {
      formattedBin += numstring[i];
      if((i+1) % 4 === 0) formattedBin += " ";
  }

  // Testi Informativi (Rosso/Nero)
  pg.textAlign(LEFT, TOP);
  if(xanMed) pg.textFont(xanMed);
  pg.fill(255, 0, 0); // Rosso
  pg.textSize(60);
  pg.text(numnum, 65, 55);

  if(xanBol) pg.textFont(xanBol);
  pg.fill(0); // Nero
  pg.textSize(15);
  pg.text(formattedBin, 68, 125);

  // Lista Canoni
  var yzero = 175;
  var lineheight = 24;

  for(var i=0; i<cans.length; i++){
    if(xanXBol) pg.textFont(xanXBol);
    pg.fill(255,0,0);
    pg.text(i+1 ,68,yzero + lineheight*i);
    
    if(xanBol) pg.textFont(xanBol);
    pg.fill(0);
    pg.text(cans[i] ,85,yzero + lineheight*i);
  }

  // Footer
  yzero = 74;
  var xzero = 485;

  pg.textAlign(LEFT,TOP);
  if(xanXBol) pg.textFont(xanXBol);
  pg.fill(255,0,0);
  pg.text("Look at that chicken!", xzero, yzero);
  
  if(xanBol) pg.textFont(xanBol);
  pg.fill(0);
  pg.text("Designing Playgrounds", xzero, yzero+lineheight);
  pg.text("for Complexity", xzero, yzero+lineheight*2);

  // Save
  save(pg, "chicken-" + numnum + ".png");
}

function simplePNG(){
        const txt = $('#chicken-coop').text();
        const lines = txt.split('\n');
        const side = lines.length > 0 ? lines[0].length : 0;
        if(side === 0) return;

        const scale = 20; // px per carattere
        const pg = createGraphics(side * scale, (lines.length - 1) * scale);
        pg.background(255);
        pg.fill(0);
        pg.noStroke();
        pg.textFont(chickenFont); // Fallback font o caricare quello custom
        pg.textSize(scale);
        pg.textAlign(LEFT, TOP);
        pg.textLeading(scale);
        pg.text(txt, 0, 0);
        save(pg, 'chicken-pattern.png');
}