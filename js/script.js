"use strict";

const entradaValor = document.querySelector("#valor");
const impacto = document.querySelector("#impacto");
const sugestoes = document.querySelectorAll("[data-valor]");
const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const custoSemanalCentavos = 2500;

function atualizarImpacto() {
  const valor = entradaValor.valueAsNumber;
  const centavos = Math.round(valor * 100);
  const valido = entradaValor.validity.valid && centavos > 0 && Number.isSafeInteger(centavos * 7);
  entradaValor.setAttribute("aria-invalid", String(!valido));
  for (const botao of sugestoes) {
    botao.setAttribute("aria-pressed", String(valido && valor === Number(botao.dataset.valor)));
  }
  if (!valido) {
    impacto.textContent = "Informe um valor positivo em reais, com até duas casas decimais.";
    return;
  }

  const dias = Math.floor(centavos * 7 / custoSemanalCentavos);
  const semanas = Math.floor(dias / 7);
  const restantes = dias % 7;
  const periodos = [];
  if (semanas) periodos.push(semanas === 1 ? "1 semana" : semanas + " semanas");
  if (restantes) periodos.push(restantes === 1 ? "1 dia" : restantes + " dias");
  const duracao = periodos.join(" e ") || "parte de um dia";
  impacto.textContent = reais.format(valor) + " ajudam a alimentar um filhote por " + duracao + ".";
}

for (const botao of sugestoes) {
  botao.addEventListener("click", () => {
    entradaValor.value = botao.dataset.valor;
    atualizarImpacto();
  });
}
entradaValor.addEventListener("input", atualizarImpacto);
atualizarImpacto();

const voltar = document.querySelector(".voltar");
function atualizarTopo() {
  voltar.hidden = window.scrollY < window.innerHeight;
}
window.addEventListener("scroll", atualizarTopo, { passive: true });
atualizarTopo();
