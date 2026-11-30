"use strict";

// Formulário de voluntariado: validação, consulta de CEP (ViaCEP) e envio das inscrições ao servidor (planilha Excel)

const formulario = document.querySelector("#form-voluntario");
const campos = Array.from(formulario.querySelectorAll("input"));
const campoCep = document.querySelector("#cep");
const avisoCep = document.querySelector("#consulta-cep");
const mensagemFinal = document.querySelector("#resultado-form");

// Campos de endereço preenchidos automaticamente (chave = nome do campo na resposta do ViaCEP)
const camposEndereco = {
  logradouro: document.querySelector("#rua"),
  bairro: document.querySelector("#bairro"),
  localidade: document.querySelector("#cidade"),
  uf: document.querySelector("#uf")
};

const SIGLAS_UF = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
const FORMATO_CEP = /^\d{5}-?\d{3}$/;
const FORMATO_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// DDD (11 a 99) + celular (começa com 9 e tem 9 dígitos) ou fixo (começa com 2 a 5 e tem 8 dígitos)
const FORMATO_TELEFONE = /^[1-9][1-9](9\d{8}|[2-5]\d{7})$/;
const TEMPO_LIMITE_CEP_MS = 8000;

// Situação da consulta de CEP: "inicial" | "buscando" | "encontrado" | "inexistente" | "indisponivel"
let situacaoCep = "inicial";
let consultaCepAtual; // AbortController da consulta em andamento
const valoresPreenchidosAuto = new Map(); // campo -> valor colocado pelo ViaCEP (para desfazer se o CEP mudar)

/* ---------- Envio da inscrição ao servidor (servidor.py grava no Excel) ---------- */

const URL_API_VOLUNTARIOS = "/api/voluntarios";
const ERRO_SERVIDOR = "Não foi possível salvar. Abra o site pelo servidor do projeto (py servidor.py).";

// Envia a inscrição em JSON; lança um Error com a mensagem a mostrar se algo falhar
async function enviarInscricao(inscricao) {
  let resposta;
  try {
    resposta = await fetch(URL_API_VOLUNTARIOS, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(inscricao)
    });
  } catch {
    throw new Error(ERRO_SERVIDOR); // servidor desligado ou sem rede
  }
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok || dados?.ok !== true) {
    throw new Error(dados?.erro || ERRO_SERVIDOR);
  }
}

/* ---------- Máscara do telefone ---------- */

// Transforma os dígitos digitados em (83) 99999-9999 (ou (83) 9999-9999 para fixo)
function formatarTelefone(valor) {
  const d = valor.replace(/\D/g, "").slice(0, 11);
  if (!d) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/* ---------- Validação ---------- */

// Mostra (ou limpa) a mensagem de erro de um campo e atualiza o estado de acessibilidade
function mostrarErro(campo, mensagem) {
  campo.setAttribute("aria-invalid", String(Boolean(mensagem)));
  document.getElementById("erro-" + campo.id).textContent = mensagem;
}

// Devolve a mensagem de erro do campo, ou "" quando o valor está correto
function obterMensagemErro(campo) {
  const texto = campo.value.trim();
  if (!texto) return "Preencha este campo.";

  switch (campo.id) {
    case "email":
      return campo.validity.typeMismatch || !FORMATO_EMAIL.test(texto)
        ? "Informe um e-mail como nome@exemplo.com."
        : "";
    case "telefone":
      return FORMATO_TELEFONE.test(texto.replace(/\D/g, ""))
        ? ""
        : "Informe o DDD e o número, como (83) 99999-9999.";
    case "cep":
      if (!FORMATO_CEP.test(texto)) return "Digite os 8 números do CEP, com ou sem hífen.";
      return situacaoCep === "inexistente" ? "CEP não encontrado. Confira os números." : "";
    case "uf":
      return SIGLAS_UF.includes(texto.toUpperCase()) ? "" : "Informe uma UF brasileira, como PB.";
    default:
      return "";
  }
}

// Valida um campo, mostra o erro (se houver) e devolve true quando está válido
function validar(campo) {
  const mensagem = obterMensagemErro(campo);
  mostrarErro(campo, mensagem);
  return !mensagem;
}

/* ---------- Consulta do CEP (ViaCEP) ---------- */

// Apaga o endereço que foi preenchido automaticamente por uma consulta anterior
function desfazerPreenchimentoAutomatico() {
  for (const [campo, valor] of valoresPreenchidosAuto) {
    if (campo.value === valor) {
      campo.value = ""; // só limpa se o usuário não tiver editado
      campo.removeAttribute("aria-invalid");
      document.getElementById("erro-" + campo.id).textContent = "";
    }
  }
  valoresPreenchidosAuto.clear();
}

async function consultarCep() {
  // Cancela a consulta anterior e reinicia o estado
  consultaCepAtual?.abort();
  consultaCepAtual = undefined;
  situacaoCep = "inicial";
  avisoCep.textContent = "";
  desfazerPreenchimentoAutomatico();

  const cep = campoCep.value.trim();
  if (!FORMATO_CEP.test(cep)) return;

  const controle = new AbortController();
  consultaCepAtual = controle;
  situacaoCep = "buscando";
  avisoCep.textContent = "Buscando endereço no ViaCEP…";
  const temporizador = setTimeout(() => controle.abort(), TEMPO_LIMITE_CEP_MS);

  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${cep.replace("-", "")}/json/`, {
      signal: controle.signal
    });
    if (!resposta.ok) throw new Error("Consulta indisponível");
    const dados = await resposta.json();

    // Ignora a resposta se o usuário já digitou outro CEP
    if (consultaCepAtual !== controle) return;

    if (dados.erro) {
      situacaoCep = "inexistente";
      avisoCep.textContent = "";
      validar(campoCep);
      return;
    }
    if (!dados.localidade || !dados.uf) throw new Error("Resposta incompleta");

    // Preenche apenas os campos que o usuário ainda não escreveu
    for (const [chave, campo] of Object.entries(camposEndereco)) {
      if (!campo.value.trim() && dados[chave]) {
        campo.value = dados[chave];
        valoresPreenchidosAuto.set(campo, campo.value);
        validar(campo);
      }
    }
    situacaoCep = "encontrado";
    avisoCep.textContent = "CEP encontrado. Confira o endereço e complete os campos em branco.";
  } catch {
    if (consultaCepAtual !== controle) return;
    situacaoCep = "indisponivel";
    avisoCep.textContent = "ViaCEP indisponível. Preencha o endereço manualmente para continuar.";
  } finally {
    clearTimeout(temporizador);
  }
}

/* ---------- Eventos ---------- */

for (const campo of campos) {
  // Ao digitar: valida na hora (e consulta o ViaCEP quando for o CEP)
  campo.addEventListener("input", () => {
    mensagemFinal.textContent = "";
    if (campo === campoCep) consultarCep();
    if (campo.id === "uf") campo.value = campo.value.toUpperCase();
    if (campo.id === "telefone") campo.value = formatarTelefone(campo.value);
    validar(campo);
  });
  // Ao sair do campo: valida também (pega campos deixados em branco)
  campo.addEventListener("blur", () => validar(campo));
}

// Envio: valida tudo e manda a inscrição ao servidor, que grava em dados/voluntarios.xlsx
formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const botaoEnviar = formulario.querySelector('[type="submit"]');
  if (botaoEnviar.disabled) return;

  const camposInvalidos = campos.filter((campo) => !validar(campo));
  if (camposInvalidos.length) {
    mensagemFinal.textContent = "Revise os campos indicados para continuar.";
    camposInvalidos[0].focus(); // leva o foco ao primeiro erro
    return;
  }
  if (situacaoCep === "buscando") {
    mensagemFinal.textContent = "Aguarde a consulta do CEP e valide a inscrição novamente.";
    return;
  }

  // Monta o registro que será gravado na planilha
  const inscricao = {};
  for (const campo of campos) {
    inscricao[campo.id] = campo.value.trim();
  }

  const grupos = formulario.querySelectorAll("fieldset");
  botaoEnviar.disabled = true;
  for (const grupo of grupos) grupo.disabled = true;
  mensagemFinal.textContent = "Salvando inscrição…";
  try {
    await enviarInscricao(inscricao);
    formulario.reset();
    valoresPreenchidosAuto.clear();
    situacaoCep = "inicial";
    avisoCep.textContent = "";
    for (const campo of campos) campo.removeAttribute("aria-invalid");
    mensagemFinal.textContent = "Inscrição salva com sucesso! Obrigado por se voluntariar.";
  } catch (erro) {
    mensagemFinal.textContent = erro.message;
  } finally {
    for (const grupo of grupos) grupo.disabled = false;
    botaoEnviar.disabled = false;
  }
});

// O botão nasce desabilitado no HTML e só é liberado quando o JavaScript carrega
formulario.querySelector('[type="submit"]').disabled = false;
