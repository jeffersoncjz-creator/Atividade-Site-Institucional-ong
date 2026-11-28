"use strict";

const formulario = document.querySelector("#form-voluntario");
const campos = Array.from(formulario.querySelectorAll("input"));
const cep = document.querySelector("#cep");
const avisoCep = document.querySelector("#consulta-cep");
const resultado = document.querySelector("#resultado-form");
const endereco = {
  logradouro: document.querySelector("#rua"),
  bairro: document.querySelector("#bairro"),
  localidade: document.querySelector("#cidade"),
  uf: document.querySelector("#uf")
};
const ufs = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
const formatoCep = /^\d{5}-?\d{3}$/;
let estadoCep = "inicial";
let consultaAtual;
const valoresAutomaticos = new Map();

function mensagemCampo(campo) {
  const texto = campo.value.trim();
  if (!texto) return "Preencha este campo.";
  switch (campo.id) {
    case "email":
      return campo.validity.typeMismatch || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(texto)
        ? "Informe um e-mail como nome@exemplo.com." : "";
    case "senha":
      return campo.value.length < 8 ? "Use pelo menos 8 caracteres." : "";
    case "cep":
      if (!formatoCep.test(texto)) return "Digite os 8 números do CEP, com ou sem hífen.";
      return estadoCep === "inexistente" ? "CEP não encontrado. Confira os números." : "";
    case "uf":
      return ufs.includes(texto.toUpperCase()) ? "" : "Informe uma UF brasileira, como PB.";
    default:
      return "";
  }
}

function validar(campo) {
  const mensagem = mensagemCampo(campo);
  campo.setAttribute("aria-invalid", String(Boolean(mensagem)));
  document.getElementById("erro-" + campo.id).textContent = mensagem;
  return !mensagem;
}

async function consultarCep() {
  consultaAtual?.abort();
  consultaAtual = undefined;
  estadoCep = "inicial";
  avisoCep.textContent = "";
  for (const [campo, valor] of valoresAutomaticos) {
    if (campo.value === valor) {
      campo.value = "";
      campo.removeAttribute("aria-invalid");
      document.getElementById("erro-" + campo.id).textContent = "";
    }
  }
  valoresAutomaticos.clear();

  if (!formatoCep.test(cep.value.trim())) return;
  const numero = cep.value.trim().replace("-", "");
  const controle = new AbortController();
  consultaAtual = controle;
  estadoCep = "buscando";
  avisoCep.textContent = "Buscando endereço no ViaCEP…";
  const prazo = setTimeout(() => controle.abort(), 8000);
  try {
    const resposta = await fetch("https://viacep.com.br/ws/" + numero + "/json/", {
      signal: controle.signal
    });
    if (!resposta.ok) throw new Error("Consulta indisponível");
    const dados = await resposta.json();
    if (consultaAtual !== controle) return;
    if (dados.erro) {
      estadoCep = "inexistente";
      avisoCep.textContent = "";
      validar(cep);
      return;
    }
    if (!dados.localidade || !dados.uf) throw new Error("Resposta incompleta");

    for (const [chave, campo] of Object.entries(endereco)) {
      if (!campo.value.trim() && dados[chave]) {
        campo.value = dados[chave];
        valoresAutomaticos.set(campo, campo.value);
        validar(campo);
      }
    }
    estadoCep = "encontrado";
    avisoCep.textContent = "CEP encontrado. Confira o endereço e complete os campos em branco.";
  } catch {
    if (consultaAtual !== controle) return;
    estadoCep = "indisponivel";
    avisoCep.textContent = "ViaCEP indisponível. Preencha o endereço manualmente para continuar.";
  } finally {
    clearTimeout(prazo);
  }
}

for (const campo of campos) {
  campo.addEventListener("input", () => {
    resultado.textContent = "";
    if (campo === cep) consultarCep();
    if (campo.id === "uf") campo.value = campo.value.toUpperCase();
    validar(campo);
  });
  campo.addEventListener("blur", () => validar(campo));
}

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const invalidos = campos.filter((campo) => !validar(campo));
  if (invalidos.length) {
    resultado.textContent = "Revise os campos indicados para continuar.";
    invalidos[0].focus();
    return;
  }
  if (estadoCep === "buscando") {
    resultado.textContent = "Aguarde a consulta do CEP e valide a inscrição novamente.";
    return;
  }
  formulario.reset();
  valoresAutomaticos.clear();
  estadoCep = "inicial";
  avisoCep.textContent = "";
  for (const campo of campos) campo.removeAttribute("aria-invalid");
  resultado.textContent = "Inscrição de exemplo validada. Os dados foram descartados.";
});
formulario.querySelector('[type="submit"]').disabled = false;
