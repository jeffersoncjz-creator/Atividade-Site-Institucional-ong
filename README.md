# Patinhas do Bem de Cajazeiras

Site acadêmico de uma ONG fictícia de proteção animal em Cajazeiras (PB), desenvolvido por Jefferson. A versão `v2-javascript` mantém o conteúdo institucional, os perfis dos animais, o carrossel e o vídeo da primeira entrega. A página permite simular uma doação, experimentar o cadastro de voluntário e explorar a cidade no mapa.

## Executar no Windows

Abra a pasta que contém `index.html` no IntelliJ IDEA ou no VS Code. No terminal PowerShell dessa pasta, com Python 3.8 ou superior instalado, instale a dependência uma única vez e inicie o servidor do projeto.

```powershell
py -m pip install openpyxl
py servidor.py
```

Acesse [localhost na porta 8000](http://localhost:8000/) e use **Ctrl+C** para encerrar. O `servidor.py` entrega o site e grava as inscrições de voluntários na planilha `dados/voluntarios.xlsx`. O Live Server do VS Code e o `py -m http.server` mostram o site, mas **não salvam inscrições**. A consulta do CEP e o carregamento das ruas no mapa dependem de internet.

## O que foi implementado na versão 2 e como experimentar.

| Recurso                 | O que fazer                                                                                                                                        | O que acontece                                                                                                                                                                                                      |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Impacto da doação       | Em **Como ajudar**, escolha R$ 25, R$ 50 ou R$ 100, ou digite um valor.                                                                            | O texto e o botão selecionado mudam imediatamente. R$ 25 equivalem a uma semana de alimentação para um filhote. R$ 50 equivalem a duas semanas.                                                                     |
| Validação do voluntário | Em **Voluntariado**, use dados fictícios. Experimente um e-mail incompleto ou um telefone sem DDD.                                                 | Os eventos de digitação e saída do campo atualizam a borda, a mensagem e o estado de acessibilidade. Ao validar a inscrição, o foco vai ao primeiro campo com erro; se estiver tudo certo, ela é salva na planilha. |
| Endereço pelo CEP       | Digite, por exemplo, `01001-000` ou `01001000`.                                                                                                    | O navegador consulta o ViaCEP e distribui a resposta em rua, bairro, cidade e UF. Nesse exemplo, aparecem Praça da Sé, Sé, São Paulo e SP. Os campos continuam editáveis.                                           |
| Mapa interativo         | No final da página, em **Onde atuamos** (ou pelo link **Ver mapa** em **Contato**), use os controles de zoom, arraste o mapa e clique no marcador. | O Leaflet exibe a cidade de Cajazeiras sobre o mapa do OpenStreetMap. O marcador representa a cidade. A ONG é fictícia.                                                                                             |
| Rolagem                 | Role a página por pelo menos uma altura de tela e clique em **↑ Topo**.                                                                            | O JavaScript exibe o atalho e a âncora leva ao início. A navegação respeita a preferência de movimento reduzido do navegador.                                                                                       |

### Regras da calculadora

A simulação usa R$ 25 por sete dias para um filhote. O valor é convertido em centavos antes do cálculo. A página apresenta semanas e dias completos e, quando o valor cobre menos de um dia, indica “parte de um dia”. A regra de referência está em `CUSTO_SEMANAL_CENTAVOS`, em `js/script.js`. O projeto não processa pagamentos.

### Validação e integração com o ViaCEP

Todos os campos são obrigatórios. O formulário verifica o formato do e-mail, o telefone com DDD (aplicando a máscara `(83) 99999-9999` enquanto se digita), os oito dígitos do CEP e a sigla da UF. Use dados inventados para o teste.

Ao completar o CEP, `fetch` consulta `https://viacep.com.br/ws/{cep}/json/`. O código lê os campos JSON `logradouro`, `bairro`, `localidade` e `uf`. Uma mudança de CEP cancela a consulta anterior. Se o serviço devolver um CEP inexistente, a página pede a correção. Em caso de falha de rede ou demora superior a oito segundos, permite o preenchimento manual. CEPs gerais podem exigir que rua e bairro sejam completados.

O envio do formulário é tratado no navegador com `preventDefault()`. Após a validação, o navegador envia a inscrição ao `servidor.py` (`POST /api/voluntarios`), que confere os dados novamente e acrescenta uma linha em `dados/voluntarios.xlsx` (data e hora, nome, e-mail, telefone, CEP, rua, bairro, cidade e UF). Se a planilha existente for de uma versão anterior, com colunas diferentes, ela é copiada para um backup e uma nova é criada. Se o arquivo estiver aberto no Excel, o servidor pede para fechá-lo e a inscrição pode ser reenviada. A planilha não é entregue pelo navegador e está no `.gitignore`, pois contém dados pessoais. Fora a gravação local, apenas o CEP é enviado ao serviço de endereço.

### Mapa

A biblioteca Leaflet 1.9.4 é distribuída localmente na versão minificada. As imagens das ruas são carregadas do OpenStreetMap. A página mantém um link para consultar a cidade caso essas imagens estejam indisponíveis.

## Organização do repositório

| Caminho               | Conteúdo                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `index.html`          | Seções, formulário, controles da calculadora e, no final, a área do mapa. Os scripts são carregados por arquivo externo. |
| `css/estilo.css`      | Único arquivo de estilos: variáveis de cor, layout, componentes, responsividade e CSS enxuto do Leaflet.                 |
| `js/script.js`        | Calculadora, eventos dos botões e atalho de rolagem.                                                                     |
| `js/voluntariado.js`  | Validação, envio da inscrição ao servidor e consulta ao ViaCEP.                                                          |
| `servidor.py`         | Servidor local: entrega o site e grava as inscrições em Excel.                                                           |
| `dados/`              | Pasta da planilha `voluntarios.xlsx`, criada na primeira inscrição.                                                      |
| `js/mapa.js`          | Mapa, camada de ruas e marcador municipal.                                                                               |
| `vendor/leaflet/`     | Leaflet minificado, ícones do marcador e licença.                                                                        |
| `imagens/`, `videos/` | Mídias locais da entrega original.                                                                                       |

**Referências** · [ViaCEP](https://viacep.com.br/) · [Leaflet](https://leafletjs.com/) · [Créditos do OpenStreetMap](https://www.openstreetmap.org/copyright)
