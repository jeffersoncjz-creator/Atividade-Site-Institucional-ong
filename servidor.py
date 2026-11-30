"""Servidor local do projeto Patinhas do Bem de Cajazeiras.

Faz duas coisas:
  1. Serve o site (HTML, CSS, JS, imagens) como o "py -m http.server" fazia;
  2. Recebe as inscrições de voluntários (POST /api/voluntarios) e acrescenta
     uma linha na planilha dados/voluntarios.xlsx, dentro da pasta do projeto.

Como usar (uma única vez): py -m pip install openpyxl
Para iniciar:               py servidor.py   -> http://localhost:8000/
"""

import json
import re
import shutil
import threading
from datetime import datetime
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from openpyxl import Workbook, load_workbook

PASTA_PROJETO = Path(__file__).resolve().parent
ARQUIVO_PLANILHA = PASTA_PROJETO / "dados" / "voluntarios.xlsx"
ENDERECO, PORTA = "127.0.0.1", 8000  # só aceita acessos do próprio computador
TAMANHO_MAXIMO_CORPO = 10_000  # bytes
TAMANHO_MAXIMO_CAMPO = 200  # caracteres

COLUNAS = ["Data e hora", "Nome", "E-mail", "Telefone", "CEP", "Rua", "Bairro", "Cidade", "UF"]
CAMPOS = ["nome", "email", "telefone", "cep", "rua", "bairro", "cidade", "uf"]  # ordem das colunas após a data

FORMATO_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
FORMATO_CEP = re.compile(r"^\d{5}-?\d{3}$", re.ASCII)
FORMATO_TELEFONE = re.compile(r"^[1-9][1-9](9\d{8}|[2-5]\d{7})$", re.ASCII)  # DDD + celular ou fixo
SIGLAS_UF = set("AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split())
TEXTO_EXCEL = re.compile(r"[\x20-\uD7FF\uE000-\uFFFD\U00010000-\U0010FFFF]+")

trava_planilha = threading.Lock()  # evita duas gravações ao mesmo tempo


class ErroDeValidacao(Exception):
    """Dados recebidos inválidos (devolve HTTP 400 com a mensagem)."""


def validar(dados):
    """Confere os dados recebidos (o navegador já valida, mas nunca confie só nele)."""
    if not isinstance(dados, dict):
        raise ErroDeValidacao("Formato de dados inválido.")
    limpos = {}
    for campo in CAMPOS:
        valor = dados.get(campo)
        if not isinstance(valor, str) or not valor.strip():
            raise ErroDeValidacao(f"Campo obrigatório ausente: {campo}.")
        valor = valor.strip()
        if not TEXTO_EXCEL.fullmatch(valor):
            raise ErroDeValidacao(f"Caractere inválido: {campo}.")
        if len(valor) > (100 if campo == "nome" else TAMANHO_MAXIMO_CAMPO):
            raise ErroDeValidacao(f"Campo muito longo: {campo}.")
        limpos[campo] = valor
    if not FORMATO_EMAIL.match(limpos["email"]):
        raise ErroDeValidacao("E-mail inválido.")
    digitos = re.sub(r"[ ()-]", "", limpos["telefone"])
    if not FORMATO_TELEFONE.fullmatch(digitos):
        raise ErroDeValidacao("Telefone inválido.")
    if not FORMATO_CEP.match(limpos["cep"]):
        raise ErroDeValidacao("CEP inválido.")
    limpos["uf"] = limpos["uf"].upper()
    if limpos["uf"] not in SIGLAS_UF:
        raise ErroDeValidacao("UF inválida.")
    return limpos


def proteger_formula(texto):
    """Evita que o Excel execute como fórmula um texto iniciado por = + - @."""
    return "'" + texto if texto[:1] in ("=", "+", "-", "@") else texto


def salvar_na_planilha(inscricao):
    """Acrescenta uma linha em dados/voluntarios.xlsx (cria o arquivo se não existir)."""
    with trava_planilha:
        ARQUIVO_PLANILHA.parent.mkdir(exist_ok=True)
        livro = None
        if ARQUIVO_PLANILHA.exists():
            livro = load_workbook(ARQUIVO_PLANILHA)
            aba = livro.active
            if [celula.value for celula in aba[1]] != COLUNAS:
                copia = ARQUIVO_PLANILHA.with_name(f"voluntarios_antiga_{datetime.now():%Y%m%d_%H%M%S_%f}.xlsx")
                shutil.copy2(ARQUIVO_PLANILHA, copia)
                livro.close()
                livro = None
        if livro is None:
            livro = Workbook()
            aba = livro.active
            aba.title = "Voluntários"
            aba.append(COLUNAS)
            for letra, largura in zip("ABCDEFGHI", (20, 28, 32, 18, 12, 32, 22, 22, 6)):
                aba.column_dimensions[letra].width = largura
        linha = [datetime.now().strftime("%d/%m/%Y %H:%M:%S")]
        linha += [proteger_formula(inscricao[campo]) for campo in CAMPOS]
        aba.append(linha)
        temporario = ARQUIVO_PLANILHA.with_suffix(".tmp")
        try:
            livro.save(temporario)
            temporario.replace(ARQUIVO_PLANILHA)
        finally:
            livro.close()
            temporario.unlink(missing_ok=True)


class Manipulador(SimpleHTTPRequestHandler):
    def responder_json(self, status, conteudo):
        corpo = json.dumps(conteudo, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def send_head(self):
        # GET e HEAD só têm acesso aos arquivos públicos do site.
        raiz = Path(self.directory).resolve()
        arquivo = Path(self.translate_path(self.path)).resolve()
        if arquivo == raiz:
            self.path = "/index.html"
            return super().send_head()
        pastas_publicas = ("css", "js", "imagens", "videos", "vendor")
        if arquivo != raiz / "index.html" and not any(
            raiz / pasta in arquivo.parents for pasta in pastas_publicas
        ):
            self.send_error(HTTPStatus.NOT_FOUND)
            return None
        if not arquivo.is_file():
            self.send_error(HTTPStatus.NOT_FOUND)
            return None
        return super().send_head()

    def do_POST(self):
        if self.path != "/api/voluntarios":
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        if self.headers.get_content_type() != "application/json":
            self.responder_json(HTTPStatus.UNSUPPORTED_MEDIA_TYPE, {"erro": "Envie os dados em JSON."})
            return
        try:
            try:
                tamanho = int(self.headers.get("Content-Length", 0))
            except ValueError:
                raise ErroDeValidacao("Tamanho da requisição inválido.")
            if not 0 < tamanho <= TAMANHO_MAXIMO_CORPO:
                raise ErroDeValidacao("Tamanho da requisição inválido.")
            try:
                dados = json.loads(self.rfile.read(tamanho))
            except ValueError:
                raise ErroDeValidacao("JSON inválido.")
            salvar_na_planilha(validar(dados))
        except ErroDeValidacao as erro:
            self.responder_json(HTTPStatus.BAD_REQUEST, {"erro": str(erro)})
        except PermissionError:
            self.responder_json(HTTPStatus.SERVICE_UNAVAILABLE,
                                {"erro": "Feche o arquivo voluntarios.xlsx no Excel e tente de novo."})
        except Exception as erro:  # qualquer outra falha de gravação
            print("Erro ao salvar inscrição:", erro)
            self.responder_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"erro": "Erro ao salvar a inscrição."})
        else:
            self.responder_json(HTTPStatus.CREATED, {"ok": True})


if __name__ == "__main__":
    servidor = ThreadingHTTPServer((ENDERECO, PORTA), partial(Manipulador, directory=str(PASTA_PROJETO)))
    print(f"Site no ar em http://localhost:{PORTA}/  (Ctrl+C para encerrar)")
    print(f"Inscrições serão salvas em: {ARQUIVO_PLANILHA}")
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor encerrado.")
