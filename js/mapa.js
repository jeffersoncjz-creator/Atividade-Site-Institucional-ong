"use strict";

function mostrarMapa() {
  const aviso = document.querySelector("#status-mapa");
  if (!window.L) {
    aviso.textContent = "Mapa indisponível. Use o link para consultar a cidade.";
    return;
  }
  const cidade = [-6.89, -38.56];
  const mapa = L.map("mapa", { scrollWheelZoom: false }).setView(cidade, 13);
  const ruas = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  });
  let houveFalha = false;
  ruas.on("loading", () => { houveFalha = false; });
  ruas.on("tileerror", () => { houveFalha = true; });
  ruas.on("load", () => {
    aviso.textContent = houveFalha ? "Parte do mapa não carregou. Confira a conexão ou abra o link abaixo." : "";
  });
  ruas.addTo(mapa);
  L.marker(cidade, { title: "Cajazeiras – PB", alt: "Cajazeiras – PB" })
    .addTo(mapa)
    .bindPopup("Cajazeiras – Paraíba");
}
mostrarMapa();
