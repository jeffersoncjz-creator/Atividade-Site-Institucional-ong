# Patinhas do Bem de Cajazeiras

Site acadêmico de uma ONG fictícia de proteção animal em Cajazeiras (PB), desenvolvido por Jefferson. A versão `v2-javascript` mantém o conteúdo institucional, os perfis dos animais, o carrossel e o vídeo da primeira entrega. A página permite simular uma doação, experimentar o cadastro de voluntário e explorar a cidade no mapa.

## Executar no Windows

Abra a pasta que contém `index.html` no IntelliJ IDEA ou no VS Code. No terminal PowerShell dessa pasta, com Python 3 instalado, execute o comando abaixo.

```powershell
py -m http.server 8000
```

Acesse [localhost na porta 8000](http://localhost:8000/) e use **Ctrl+C** para encerrar o servidor. Também é possível usar o Live Server do VS Code. O projeto usa HTML, CSS e JavaScript e dispensa instalação de pacotes. A consulta do CEP e o carregamento das ruas no mapa dependem de internet.

## Como experimentar

| Recurso | O que fazer | O que acontece |
| --- | --- | --- |
| Impacto da doação | Em **Como ajudar**, escolha R$ 25, R$ 50 ou R$ 100, ou digite um valor. | O texto e o botão selecionado mudam imediatamente. R$ 25 equivalem a uma semana de alimentação para um filhote. R$ 50 equivalem a duas semanas. |
| Validação do voluntário | Em **Voluntariado**, use dados fictícios. Experimente um e-mail incompleto ou uma senha curta. | Os eventos de digitação e saída do campo atualizam a borda, a mensagem e o estado de acessibilidade. Ao validar a inscrição, o foco vai ao primeiro campo com erro. |
| Endereço pelo CEP | Digite, por exemplo, `01001-000` ou `01001000`. | O navegador consulta o ViaCEP e distribui a resposta em rua, bairro, cidade e UF. Nesse exemplo, aparecem Praça da Sé, Sé, São Paulo e SP. Os campos continuam editáveis. |
| Mapa interativo | Em **Contato**, clique em **Ver mapa**. Use os controles de zoom, arraste o mapa e clique no marcador. | O Leaflet exibe a cidade de Cajazeiras sobre o mapa do OpenStreetMap. O marcador representa a cidade. A ONG é fictícia. |
| Rolagem | Role a página por pelo menos uma altura de tela e clique em **↑ Topo**. | O JavaScript exibe o atalho e a âncora leva ao início. A navegação respeita a preferência de movimento reduzido do navegador. |

### Regras da calculadora

A simulação usa R$ 25 por sete dias para um filhote. O valor é convertido em centavos antes do cálculo. A página apresenta semanas e dias completos e, quando o valor cobre menos de um dia, indica “parte de um dia”. A regra de referência está em `custoSemanalCentavos`, em `js/script.js`. O projeto não processa pagamentos.

### Validação e integração com o ViaCEP

Todos os campos são obrigatórios. O formulário verifica o formato do e-mail, o mínimo de oito caracteres da senha, os oito dígitos do CEP e a sigla da UF. Use uma senha inventada para o teste.

Ao completar o CEP, `fetch` consulta `https://viacep.com.br/ws/{cep}/json/`. O código lê os campos JSON `logradouro`, `bairro`, `localidade` e `uf`. Uma mudança de CEP cancela a consulta anterior. Se o serviço devolver um CEP inexistente, a página pede a correção. Em caso de falha de rede ou demora superior a oito segundos, permite o preenchimento manual. CEPs gerais podem exigir que rua e bairro sejam completados.

O envio do formulário é tratado no navegador com `preventDefault()`. Após a validação, a página confirma a simulação e limpa os campos. Não há servidor de cadastro, conta criada ou armazenamento de dados pessoais. Apenas o CEP é enviado ao serviço de endereço.

### Mapa

A biblioteca Leaflet é distribuída localmente com seus ícones e licença. As imagens das ruas são carregadas do OpenStreetMap. A página mantém um link para consultar a cidade caso essas imagens estejam indisponíveis.

## Organização do repositório

| Caminho | Conteúdo |
| --- | --- |
| `index.html` | Seções, formulário, controles da calculadora e área do mapa. Os scripts são carregados por arquivo externo. |
| `stylle.css` | Estilos originais e estados de seleção, validação, foco e responsividade. |
| `js/script.js` | Calculadora, eventos dos botões e atalho de rolagem. |
| `js/voluntariado.js` | Validação, envio demonstrativo e consulta ao ViaCEP. |
| `js/mapa.js` | Mapa, camada de ruas e marcador municipal. |
| `vendor/leaflet/` | Biblioteca Leaflet, CSS, ícones e licença. |
| `imagens/`, `videos/` | Mídias locais da entrega original. |

## Publicar a branch no mesmo repositório

Após extrair o projeto em uma pasta nova, abra o terminal na pasta que contém `index.html` e `.git`. A branch `v2-javascript` já contém o commit desta versão.

```powershell
git status -sb
git remote -v
git log -1 --oneline
git push -u origin v2-javascript
```

No GitHub, selecione a branch **v2-javascript** para conferir a entrega. Para propor a integração à versão principal, abra um pull request de `v2-javascript` para `main`.

**Referências** · [ViaCEP](https://viacep.com.br/) · [Leaflet](https://leafletjs.com/) · [Créditos do OpenStreetMap](https://www.openstreetmap.org/copyright)
