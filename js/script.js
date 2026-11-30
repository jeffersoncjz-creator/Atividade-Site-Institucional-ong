"use strict";

// Calculadora de impacto da doação e botão "Topo"

/* ---------- Calculadora de impacto ---------- */

const campoValor = document.querySelector("#valor");
const textoImpacto = document.querySelector("#impacto");
const botoesSugestao = document.querySelectorAll("[data-valor]");

const formatoReal = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

const DIAS_POR_SEMANA = 7;
const CUSTO_SEMANAL_CENTAVOS = 2500; // R$ 25 alimentam um filhote por uma semana

// Converte o valor doado em "semanas e dias" de alimentação e mostra na tela
function atualizarImpacto() {
  const valor = campoValor.valueAsNumber;
  const centavos = Math.round(valor * 100); // trabalha em centavos para evitar erros de ponto flutuante
  const valido = campoValor.validity.valid && centavos > 0 && Number.isSafeInteger(centavos * DIAS_POR_SEMANA);

  campoValor.setAttribute("aria-invalid", String(!valido));

  // Destaca o botão de sugestão que corresponde ao valor digitado
  for (const botao of botoesSugestao) {
    botao.setAttribute("aria-pressed", String(valido && valor === Number(botao.dataset.valor)));
  }

  if (!valido) {
    textoImpacto.textContent = "Informe um valor positivo em reais, com até duas casas decimais.";
    return;
  }

  const totalDias = Math.floor((centavos * DIAS_POR_SEMANA) / CUSTO_SEMANAL_CENTAVOS);
  const semanas = Math.floor(totalDias / DIAS_POR_SEMANA);
  const dias = totalDias % DIAS_POR_SEMANA;

  const partes = [];
  if (semanas) partes.push(semanas === 1 ? "1 semana" : `${semanas} semanas`);
  if (dias) partes.push(dias === 1 ? "1 dia" : `${dias} dias`);
  const duracao = partes.join(" e ") || "parte de um dia";

  textoImpacto.textContent = `${formatoReal.format(valor)} ajudam a alimentar um filhote por ${duracao}.`;
}

// Clique nos botões R$ 25 / R$ 50 / R$ 100 preenche o campo
for (const botao of botoesSugestao) {
  botao.addEventListener("click", () => {
    campoValor.value = botao.dataset.valor;
    atualizarImpacto();
  });
}
campoValor.addEventListener("input", atualizarImpacto);
atualizarImpacto();

/* ---------- Botão "Topo" ---------- */

const botaoTopo = document.querySelector(".voltar");

// Só aparece depois de rolar pelo menos uma altura de tela
function atualizarBotaoTopo() {
  botaoTopo.hidden = window.scrollY < window.innerHeight;
}
window.addEventListener("scroll", atualizarBotaoTopo, { passive: true });
atualizarBotaoTopo();
