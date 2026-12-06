# Módulo Praias — Rota do Sol Saquarema

## 1. Objetivo

O módulo Praias apresenta informações turísticas sobre seis praias de Saquarema/RJ, permitindo ao visitante conhecer características dos locais, visualizar fotografias e acessar orientações de localização por meio do Google Maps.

## 2. Praias cadastradas

O conteúdo é composto pelas seguintes praias:

- Praia de Itaúna;
- Praia da Vila;
- Prainha;
- Praia da Barrinha;
- Praia de Vilatur;
- Praia de Jaconé.

Cada registro apresenta nome, localização, descrição turística, fotografia e consulta de localização no mapa.

## 3. Arquivos relacionados

| Arquivo ou diretório | Responsabilidade |
|---|---|
| `dist/beaches-data.js` | Armazena os dados das praias e os créditos das fotografias. |
| `dist/beaches.js` | Controla a abertura do módulo, a apresentação dos registros e a ampliação das fotos. |
| `dist/beaches.css` | Contém os estilos visuais do módulo. |
| `dist/assets/beaches/` | Armazena as fotografias utilizadas na apresentação. |

## 4. Funcionamento

Ao abrir o módulo, a função `openBeaches()` percorre os registros de `curatedBeaches` e constrói a apresentação das praias.

Cada praia é exibida em um cartão com:

- Fotografia e texto alternativo;
- Nome do local;
- Descrição turística;
- Informação de localização;
- Link “Como chegar”, direcionando para uma pesquisa no Google Maps.

O primeiro registro utiliza carregamento prioritário da imagem. As demais fotografias utilizam carregamento sob demanda (`lazy loading`).

## 5. Ampliação das fotografias

Cada fotografia possui um botão que permite alternar entre os estados de ampliação e redução.

O comportamento é controlado pelo atributo `aria-expanded`, pela classe CSS `expanded` e pela atualização do texto e da identificação acessível do botão.

## 6. Créditos e referências

O módulo apresenta uma seção expansível intitulada “Fontes e créditos das fotos”.

Essa seção informa que os textos foram preparados para revisão da equipe Rota do Sol, apresenta uma referência ao portal de Turismo de Saquarema e identifica os créditos das fotografias selecionadas pela equipe.

Os registros também preservam o nome dos arquivos originais enviados, por meio do campo `credit.uploadedFile` em `beaches-data.js`.

## 7. Cuidados na manutenção

Ao atualizar o módulo:

- Preserve a correspondência entre cada praia e sua fotografia.
- Confira os caminhos dos arquivos de imagem.
- Mantenha os campos `name`, `location`, `photo`, `description`, `credit` e `mapQuery`.
- Verifique se os links do Google Maps direcionam para o local correto.
- Revise os textos e os créditos antes de publicar alterações.
- Teste a ampliação e a redução das fotografias.
- Confira a apresentação em diferentes tamanhos de tela.
- Valide a sintaxe dos arquivos JavaScript após alterações.
- Confira o funcionamento do módulo nos idiomas português e inglês (PT/EN).
- Teste a apresentação e as funcionalidades nos temas claro e escuro.

## 8. Orientação ao visitante

O módulo informa que as condições do mar variam e orienta o visitante a observar a sinalização e as recomendações locais.

Essa orientação não substitui informações oficiais sobre condições de banho, segurança ou previsão marítima.

## 9. Situação da documentação

Esta documentação descreve o funcionamento identificado nos arquivos atuais do módulo Praias. A integração com os demais capítulos e documentos oficiais do projeto deve ser conferida pela equipe.
