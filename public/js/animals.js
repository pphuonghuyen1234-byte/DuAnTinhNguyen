// 12 Thẻ hình: SVG tự vẽ, nhúng thẳng để không phải tải thêm tệp.
export const ANIMALS = [
 {
  "name": "Gấu Nâu",
  "bg": "#ecd9c6",
  "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><circle cx=\"24\" cy=\"28\" r=\"13\" fill=\"#8a5a3a\"/><circle cx=\"76\" cy=\"28\" r=\"13\" fill=\"#8a5a3a\"/><circle cx=\"24\" cy=\"28\" r=\"6\" fill=\"#d9a77f\"/><circle cx=\"76\" cy=\"28\" r=\"6\" fill=\"#d9a77f\"/><ellipse cx=\"50\" cy=\"55\" rx=\"35\" ry=\"32\" fill=\"#9b6843\"/><ellipse cx=\"50\" cy=\"67\" rx=\"16\" ry=\"12\" fill=\"#f0d5b8\"/><circle cx=\"36\" cy=\"50\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"64\" cy=\"50\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"37.4\" cy=\"48.6\" r=\"1.3\" fill=\"#fff\"/><circle cx=\"65.4\" cy=\"48.6\" r=\"1.3\" fill=\"#fff\"/><ellipse cx=\"50\" cy=\"64\" rx=\"5\" ry=\"3.6\" fill=\"#2a211c\"/><path d=\"M43 71q3.5 5 7 0q3.5 5 7 0\" fill=\"none\" stroke=\"#2a211c\" stroke-width=\"2.4\" stroke-linecap=\"round\"/></svg>"
 },
 {
  "name": "Chim Sẻ",
  "bg": "#d6eaf6",
  "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><path d=\"M72 60l22-14-4 14 6 4-22 10z\" fill=\"#2f74a8\"/><ellipse cx=\"48\" cy=\"54\" rx=\"32\" ry=\"32\" fill=\"#4f9bd0\"/><path d=\"M44 24c-2-10 6-14 10-14-2 5 2 6 8 5-2 6-8 10-12 10z\" fill=\"#2f74a8\"/><ellipse cx=\"42\" cy=\"66\" rx=\"19\" ry=\"17\" fill=\"#fff3da\"/><path d=\"M58 54c16-4 24 4 24 14-12 8-26 2-24-14z\" fill=\"#2f74a8\"/><path d=\"M27 48l-17 6 17 6z\" fill=\"#ee9b1f\"/><circle cx=\"38\" cy=\"44\" r=\"4.5\" fill=\"#2a211c\"/><circle cx=\"39.5\" cy=\"42.5\" r=\"1.4\" fill=\"#fff\"/><path d=\"M40 85v8m-5 0h10M54 85v8m-5 0h10\" stroke=\"#c77912\" stroke-width=\"3\" stroke-linecap=\"round\"/></svg>"
 },
 {
  "name": "Sóc Nhỏ",
  "bg": "#fbe3c0",
  "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><path d=\"M70 82c30 2 32-34 18-48-10-10-26 0-18 10 8 8-4 14-6 24z\" fill=\"#b9652a\"/><path d=\"M20 40L20 12l18 14zM62 26l18-14v28z\" fill=\"#cf7a37\"/><path d=\"M24 30l1-10 8 7zM67 27l8-7 1 10z\" fill=\"#f6d2ae\"/><ellipse cx=\"50\" cy=\"55\" rx=\"32\" ry=\"30\" fill=\"#d98543\"/><ellipse cx=\"37\" cy=\"66\" rx=\"14\" ry=\"13\" fill=\"#fff0dc\"/><ellipse cx=\"63\" cy=\"66\" rx=\"14\" ry=\"13\" fill=\"#fff0dc\"/><circle cx=\"36\" cy=\"50\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"64\" cy=\"50\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"37.4\" cy=\"48.6\" r=\"1.3\" fill=\"#fff\"/><circle cx=\"65.4\" cy=\"48.6\" r=\"1.3\" fill=\"#fff\"/><ellipse cx=\"50\" cy=\"62\" rx=\"5\" ry=\"3.6\" fill=\"#2a211c\"/><path d=\"M43 69q3.5 5 7 0q3.5 5 7 0\" fill=\"none\" stroke=\"#2a211c\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M46 73h8v7h-8z\" fill=\"#fff\" stroke=\"#2a211c\" stroke-width=\"1.6\"/></svg>"
 },
 {
  "name": "Thỏ Trắng",
  "bg": "#e4e8e6",
  "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><ellipse cx=\"36\" cy=\"24\" rx=\"9\" ry=\"23\" fill=\"#fff\" stroke=\"#b9c1bd\" stroke-width=\"2\"/><ellipse cx=\"64\" cy=\"24\" rx=\"9\" ry=\"23\" fill=\"#fff\" stroke=\"#b9c1bd\" stroke-width=\"2\"/><ellipse cx=\"36\" cy=\"25\" rx=\"4\" ry=\"15\" fill=\"#f5b5b5\"/><ellipse cx=\"64\" cy=\"25\" rx=\"4\" ry=\"15\" fill=\"#f5b5b5\"/><ellipse cx=\"50\" cy=\"63\" rx=\"31\" ry=\"28\" fill=\"#fff\" stroke=\"#b9c1bd\" stroke-width=\"2\"/><circle cx=\"27\" cy=\"70\" r=\"5\" fill=\"#f0917c\" opacity=\".5\"/><circle cx=\"73\" cy=\"70\" r=\"5\" fill=\"#f0917c\" opacity=\".5\"/><circle cx=\"36\" cy=\"60\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"64\" cy=\"60\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"37.4\" cy=\"58.6\" r=\"1.3\" fill=\"#fff\"/><circle cx=\"65.4\" cy=\"58.6\" r=\"1.3\" fill=\"#fff\"/><ellipse cx=\"50\" cy=\"70\" rx=\"5\" ry=\"3.6\" fill=\"#2a211c\"/><path d=\"M43 77q3.5 5 7 0q3.5 5 7 0\" fill=\"none\" stroke=\"#2a211c\" stroke-width=\"2.4\" stroke-linecap=\"round\"/></svg>"
 },
 {
  "name": "Hươu Con",
  "bg": "#f9ecc4",
  "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><path d=\"M36 30C30 22 30 14 32 6M34 20l-10-6M64 30c6-8 6-16 4-24M66 20l10-6\" fill=\"none\" stroke=\"#7a4e2d\" stroke-width=\"5\" stroke-linecap=\"round\"/><ellipse cx=\"18\" cy=\"44\" rx=\"13\" ry=\"7\" fill=\"#c08850\" transform=\"rotate(18 18 44)\"/><ellipse cx=\"82\" cy=\"44\" rx=\"13\" ry=\"7\" fill=\"#c08850\" transform=\"rotate(-18 82 44)\"/><path d=\"M24 48c0-30 52-30 52 0 0 22-12 42-26 42S24 70 24 48z\" fill=\"#cf9860\"/><ellipse cx=\"50\" cy=\"75\" rx=\"14\" ry=\"13\" fill=\"#fbe9d2\"/><circle cx=\"43\" cy=\"36\" r=\"2.6\" fill=\"#fbe9d2\"/><circle cx=\"57\" cy=\"36\" r=\"2.6\" fill=\"#fbe9d2\"/><circle cx=\"50\" cy=\"30\" r=\"2.6\" fill=\"#fbe9d2\"/><circle cx=\"36\" cy=\"53\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"64\" cy=\"53\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"37.4\" cy=\"51.6\" r=\"1.3\" fill=\"#fff\"/><circle cx=\"65.4\" cy=\"51.6\" r=\"1.3\" fill=\"#fff\"/><ellipse cx=\"50\" cy=\"72\" rx=\"5\" ry=\"3.6\" fill=\"#2a211c\"/><path d=\"M43 79q3.5 5 7 0q3.5 5 7 0\" fill=\"none\" stroke=\"#2a211c\" stroke-width=\"2.4\" stroke-linecap=\"round\"/></svg>"
 },
 {
  "name": "Voi Con",
  "bg": "#dbe4ef",
  "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><ellipse cx=\"19\" cy=\"48\" rx=\"18\" ry=\"24\" fill=\"#8c9db4\"/><ellipse cx=\"81\" cy=\"48\" rx=\"18\" ry=\"24\" fill=\"#8c9db4\"/><ellipse cx=\"20\" cy=\"49\" rx=\"11\" ry=\"16\" fill=\"#f1bcc0\"/><ellipse cx=\"80\" cy=\"49\" rx=\"11\" ry=\"16\" fill=\"#f1bcc0\"/><ellipse cx=\"50\" cy=\"46\" rx=\"28\" ry=\"29\" fill=\"#a3b2c6\"/><path d=\"M42 58c0 18-2 30 10 32 9 1 12-6 11-11-1-4-7-3-6 0-1 3-5 2-5-3V58z\" fill=\"#a3b2c6\" stroke=\"#8193ab\" stroke-width=\"2.4\" stroke-linejoin=\"round\"/><circle cx=\"36\" cy=\"44\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"64\" cy=\"44\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"37.4\" cy=\"42.6\" r=\"1.3\" fill=\"#fff\"/><circle cx=\"65.4\" cy=\"42.6\" r=\"1.3\" fill=\"#fff\"/></svg>"
 },
 {
  "name": "Nhím Nhỏ",
  "bg": "#eadfd3",
  "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><path d=\"M50 6l8 10 10-7 4 12 12-3-1 13 12 2-6 11 10 7-9 8 6 11-12 3 1 12H15l1-12-12-3 6-11-9-8 10-7-6-11 12-2-1-13 12 3 4-12 10 7z\" fill=\"#6d4a35\"/><ellipse cx=\"50\" cy=\"60\" rx=\"29\" ry=\"26\" fill=\"#f1cfa8\"/><circle cx=\"27\" cy=\"66\" r=\"5\" fill=\"#f0917c\" opacity=\".5\"/><circle cx=\"73\" cy=\"66\" r=\"5\" fill=\"#f0917c\" opacity=\".5\"/><circle cx=\"36\" cy=\"56\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"64\" cy=\"56\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"37.4\" cy=\"54.6\" r=\"1.3\" fill=\"#fff\"/><circle cx=\"65.4\" cy=\"54.6\" r=\"1.3\" fill=\"#fff\"/><ellipse cx=\"50\" cy=\"66\" rx=\"5\" ry=\"3.6\" fill=\"#2a211c\"/><path d=\"M43 73q3.5 5 7 0q3.5 5 7 0\" fill=\"none\" stroke=\"#2a211c\" stroke-width=\"2.4\" stroke-linecap=\"round\"/></svg>"
 },
 {
  "name": "Hổ Con",
  "bg": "#fdebb8",
  "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><circle cx=\"24\" cy=\"27\" r=\"12\" fill=\"#ec9a2c\"/><circle cx=\"76\" cy=\"27\" r=\"12\" fill=\"#ec9a2c\"/><circle cx=\"24\" cy=\"27\" r=\"5.5\" fill=\"#fff0d2\"/><circle cx=\"76\" cy=\"27\" r=\"5.5\" fill=\"#fff0d2\"/><ellipse cx=\"50\" cy=\"55\" rx=\"36\" ry=\"33\" fill=\"#f4a937\"/><path d=\"M50 23v13M40 25l2 9M60 25l-2 9M15 50l12 3M14 61l12-1M85 50l-12 3M86 61l-12-1\" stroke=\"#2a211c\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><ellipse cx=\"50\" cy=\"69\" rx=\"17\" ry=\"13\" fill=\"#fff6e4\"/><circle cx=\"36\" cy=\"50\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"64\" cy=\"50\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"37.4\" cy=\"48.6\" r=\"1.3\" fill=\"#fff\"/><circle cx=\"65.4\" cy=\"48.6\" r=\"1.3\" fill=\"#fff\"/><ellipse cx=\"50\" cy=\"65\" rx=\"5\" ry=\"3.6\" fill=\"#2a211c\"/><path d=\"M43 72q3.5 5 7 0q3.5 5 7 0\" fill=\"none\" stroke=\"#2a211c\" stroke-width=\"2.4\" stroke-linecap=\"round\"/></svg>"
 },
 {
  "name": "Cáo Nhỏ",
  "bg": "#fbdcc4",
  "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><path d=\"M14 14l24 18-20 18zM86 14L62 32l20 18z\" fill=\"#e0692a\"/><path d=\"M19 22l12 10-10 9zM81 22L69 32l10 9z\" fill=\"#5a2a17\"/><path d=\"M50 24c26 0 36 18 34 32-3 18-20 30-34 34-14-4-31-16-34-34-2-14 8-32 34-32z\" fill=\"#ec7a35\"/><path d=\"M17 58c12-2 24 4 33 18 9-14 21-20 33-18-5 18-21 28-33 32-12-4-28-14-33-32z\" fill=\"#fff4e6\"/><circle cx=\"36\" cy=\"52\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"64\" cy=\"52\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"37.4\" cy=\"50.6\" r=\"1.3\" fill=\"#fff\"/><circle cx=\"65.4\" cy=\"50.6\" r=\"1.3\" fill=\"#fff\"/><ellipse cx=\"50\" cy=\"75\" rx=\"5.500\" ry=\"4\" fill=\"#2a211c\"/></svg>"
 },
 {
  "name": "Rùa Con",
  "bg": "#dcebcf",
  "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><ellipse cx=\"54\" cy=\"56\" rx=\"33\" ry=\"25\" fill=\"#4f8a4a\"/><path d=\"M38 50l10-12h14l9 12-9 13H48z\" fill=\"#76b06b\"/><path d=\"M24 62h62q-6 14-32 14T24 62z\" fill=\"#3a6a3c\"/><rect x=\"32\" y=\"72\" width=\"13\" height=\"14\" rx=\"6\" fill=\"#8cc26f\"/><rect x=\"65\" y=\"72\" width=\"13\" height=\"14\" rx=\"6\" fill=\"#8cc26f\"/><circle cx=\"20\" cy=\"48\" r=\"16\" fill=\"#8cc26f\"/><circle cx=\"16\" cy=\"45\" r=\"3.600\" fill=\"#2a211c\"/><circle cx=\"17\" cy=\"44\" r=\"1.200\" fill=\"#fff\"/><path d=\"M9 54q5 5 11 1\" fill=\"none\" stroke=\"#2a211c\" stroke-width=\"2.400\" stroke-linecap=\"round\"/></svg>"
 },
 {
  "name": "Cú Nhỏ",
  "bg": "#e6dbf0",
  "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><path d=\"M20 14l16 12h28l16-12v40c0 24-14 36-30 36S20 78 20 54z\" fill=\"#7a5a43\"/><ellipse cx=\"50\" cy=\"70\" rx=\"18\" ry=\"17\" fill=\"#d9bd9b\"/><circle cx=\"36\" cy=\"42\" r=\"15\" fill=\"#fff6e4\"/><circle cx=\"64\" cy=\"42\" r=\"15\" fill=\"#fff6e4\"/><circle cx=\"36\" cy=\"42\" r=\"6.5\" fill=\"#2a211c\"/><circle cx=\"64\" cy=\"42\" r=\"6.5\" fill=\"#2a211c\"/><circle cx=\"37.4\" cy=\"40.6\" r=\"1.3\" fill=\"#fff\"/><circle cx=\"65.4\" cy=\"40.6\" r=\"1.3\" fill=\"#fff\"/><path d=\"M45 50h10l-5 10z\" fill=\"#ee9b1f\"/><path d=\"M42 68q4 4 8 0 4 4 8 0M42 76q4 4 8 0 4 4 8 0\" fill=\"none\" stroke=\"#7a5a43\" stroke-width=\"2.200\"/></svg>"
 },
 {
  "name": "Khỉ Con",
  "bg": "#efdfcb",
  "svg": "<svg viewBox=\"0 0 100 100\" aria-hidden=\"true\"><circle cx=\"16\" cy=\"50\" r=\"12\" fill=\"#8a5a3a\"/><circle cx=\"84\" cy=\"50\" r=\"12\" fill=\"#8a5a3a\"/><circle cx=\"16\" cy=\"50\" r=\"6\" fill=\"#eec39c\"/><circle cx=\"84\" cy=\"50\" r=\"6\" fill=\"#eec39c\"/><circle cx=\"50\" cy=\"50\" r=\"36\" fill=\"#8a5a3a\"/><path d=\"M50 36c6-10 26-6 24 12 8 20-8 36-24 36S18 68 26 48c-2-18 18-22 24-12z\" fill=\"#f1cda6\"/><circle cx=\"37\" cy=\"50\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"63\" cy=\"50\" r=\"4\" fill=\"#2a211c\"/><circle cx=\"38.4\" cy=\"48.6\" r=\"1.3\" fill=\"#fff\"/><circle cx=\"64.4\" cy=\"48.6\" r=\"1.3\" fill=\"#fff\"/><path d=\"M38 68q12 12 24 0\" fill=\"none\" stroke=\"#2a211c\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M47 60h.1M53 60h.1\" stroke=\"#2a211c\" stroke-width=\"3.500\" stroke-linecap=\"round\"/></svg>"
 }
];
