/* B&B - bulmacaları arka planda üretir, oyun ekranı takılmasın diye. */
importScripts('engines.js');
var E = self.BBEngines;
onmessage = function (e) {
  var m = e.data, p = null;
  try {
    p = m.seed != null
      ? E.seeded(m.seed, function () { return E.make(m.g, m.l); })
      : E.make(m.g, m.l);
  } catch (err) {
    p = null;
  }
  postMessage({ id: m.id, p: p });
};
