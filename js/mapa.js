"use strict";

// Mapa de Cajazeiras (Leaflet + OpenStreetMap)

const COORDENADAS_CAJAZEIRAS = [-6.89, -38.56]; // [latitude, longitude]
const ZOOM_INICIAL = 13;

function iniciarMapa() {
  const avisoMapa = document.querySelector("#status-mapa");

  // Se o Leaflet não carregou (ex.: arquivo ausente), mantém só o link alternativo
  if (!window.L) {
    avisoMapa.textContent = "Mapa indisponível. Use o link para consultar a cidade.";
    return;
  }

  // Ícones do marcador servidos localmente, na pasta do Leaflet
  L.Icon.Default.imagePath = "vendor/leaflet/images/";

  // Zoom pela roda do mouse desligado para não atrapalhar a rolagem da página
  const mapa = L.map("mapa", { scrollWheelZoom: false }).setView(COORDENADAS_CAJAZEIRAS, ZOOM_INICIAL);

  // Camada com as imagens das ruas
  const camadaRuas = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(mapa);

  // Avisa o visitante se alguma imagem do mapa falhar (ex.: sem internet)
  let houveFalha = false;
  camadaRuas.on("loading", () => (houveFalha = false));
  camadaRuas.on("tileerror", () => (houveFalha = true));
  camadaRuas.on("load", () => {
    avisoMapa.textContent = houveFalha
      ? "Parte do mapa não carregou. Confira a conexão ou abra o link abaixo."
      : "";
  });

  // Marcador da cidade com balão de texto ao clicar
  L.marker(COORDENADAS_CAJAZEIRAS, { title: "Cajazeiras – PB", alt: "Cajazeiras – PB" })
    .addTo(mapa)
    .bindPopup("Cajazeiras – Paraíba");
}

iniciarMapa();
