<div align="center">

# BioWeave

### Um mundo pequeno, em mutação.

**Vida sintética · genomas legíveis · evolução em tempo real**

![JavaScript](https://img.shields.io/badge/JavaScript-Canvas_2D-495c43?style=flat-square&logo=javascript&logoColor=white)
![Sem dependências](https://img.shields.io/badge/dependências-zero-a75e46?style=flat-square)
![Licença](https://img.shields.io/badge/licença-MIT-b68c4a?style=flat-square)

</div>

> **Um minuto no campo:** veja a reserva mudar ao longo das gerações. O GIF é uma prévia ilustrativa da interface e da progressão, não uma gravação de navegador.

![Demonstração ilustrativa de evolução no BioWeave](docs/previews/bioweave-evolution-v2.gif)

BioWeave é um laboratório interativo de vida artificial. Cada organismo carrega um genoma próprio, sensores e uma pequena rede neural. No campo, procura frutos, evita ameaças, consome energia, envelhece e pode deixar descendentes com mutações.

## A interface

A bancada combina um campo ecológico central, um caderno lateral e uma lupa de espécime. A paleta vem de musgo, argila e papel de herbário; os organismos são desenhados diretamente no Canvas 2D. Ajustei a tipografia e o espaçamento do caderno lateral para que a frase caiba no cartão sem inclinação ou transbordamento. As prévias e o GIF abaixo foram gerados novamente com a correção.

| Reserva de musgo | Linhagens registradas |
| --- | --- |
| ![Campo BioWeave com população de criaturas](docs/previews/bioweave-lab-v2.png) | ![Painel de linhagens com organismos exportáveis](docs/previews/bioweave-lineages-v2.png) |

### Arena de comparação

![Prévia da arena local comparando dois genomas](docs/previews/bioweave-arena-v2.png)

> As imagens de `docs/previews` são composições ilustrativas da interface e do conceito. O campo real é gerado proceduralmente a cada sessão; o GIF mostra a direção visual da progressão.

## O que dá para fazer

- Observar uma população com organismos de morfologia, velocidade, visão, metabolismo, dieta e longevidade diferentes.
- Ver o cérebro de uma criatura selecionada: rede neural feed-forward **6 → 8 → 4**, com pesos incluídos no genoma.
- Acompanhar alimentação, movimento, fuga, predação simplificada, reprodução, envelhecimento e mutação.
- Pausar, avançar um passo ou escolher velocidade de simulação de 1×, 2× ou 4×.
- Inspecionar indivíduos no campo e consultar uma lista de linhagens mais persistentes.
- Exportar o melhor DNA ou salvar o genoma selecionado como JSON.
- Importar um arquivo de genoma e colocá-lo numa arena local contra uma linhagem da sessão.
- Acompanhar população, gerações, longevidade e pulso populacional num gráfico simples.
- Rodar localmente, sem conta, backend, chamada de IA ou serviço externo.

## Começar

O app é estático e não tem dependências de execução. Abra o `index.html` ou sirva a pasta por HTTP:

```bash
cd bioweave
python -m http.server 8000
```

Acesse `http://localhost:8000`. Também funciona em qualquer hospedagem de site estático.

## Como funciona o modelo

### Genoma

Cada criatura tem uma estrutura de DNA serializável em JSON:

```json
{
  "version": 1,
  "name": "Mossback",
  "morphology": { "size": 6.2, "speed": 1.7, "vision": 142, "color": 0, "pattern": 0.7 },
  "physiology": { "metabolism": 0.9, "efficiency": 1.1, "longevity": 1.4 },
  "diet": { "aggression": 0.24, "forage": 0.72 },
  "brain": {
    "input": 6, "hidden": 8, "output": 4,
    "w1": [/* 48 valores numéricos */], "b1": [/* 8 valores */],
    "w2": [/* 32 valores numéricos */], "b2": [/* 4 valores */]
  }
}
```

O arquivo exportado inclui o genoma completo e alguns dados de sessão (geração, idade e descendentes). Ele não contém código executável. Ao reproduzir, o sistema copia o genoma e aplica pequenas mudanças aleatórias em características e pesos neurais.

### Cérebro e sensores

A rede recebe seis valores normalizados: energia, direção do fruto mais próximo, direção da ameaça mais próxima e idade relativa. Uma camada oculta de oito neurônios e uma camada de saída com quatro sinais determinam direção, busca de alimento e impulso social. Percepção e custo metabólico também dependem de genes morfológicos e fisiológicos.

### Campo e arena

O ecossistema usa coordenadas próprias e um ciclo de atualização independente do tamanho da tela. Frutos reaparecem, organismos gastam energia e os descendentes herdam características dos progenitores. A arena constrói duas cópias e compara os genomas num cenário local comum, usando uma pontuação heurística de sobrevivência, energia, alimento e descendentes.

## Importar e exportar

1. Use **Exportar melhor DNA** para salvar o organismo mais bem pontuado da sessão, ou selecione uma criatura e escolha **Salvar esta criatura**.
2. Em outra sessão, use **Importar DNA** e escolha o arquivo `.json`.
3. BioWeave valida o formato e a estrutura da rede neural e abre a página Arena.
4. Clique em **Rodar comparação local** para comparar os dois genomas no mesmo cenário.

O trecho de JSON acima é esquemático; os arquivos exportados incluem todos os pesos numéricos. Os arquivos usam o identificador `format: "bioweave-genome"` e `version: 1`. A importação não envia o arquivo a um servidor.

## Limites do simulador

BioWeave é uma experiência didática de vida artificial, não uma simulação biológica validada. A rede neural e as regras ecológicas são simplificadas. “Adaptação”, “melhor” e as pontuações são indicadores internos deste modelo; não significam inteligência, consciência ou aptidão no mundo real. A arena é local e não cria partidas online nem sincroniza usuários.

A renderização usa Canvas 2D com `requestAnimationFrame`. O projeto não exige WebAssembly, WebGL ou GPU; essa escolha mantém a instalação simples e o código da simulação fácil de ler e modificar.

## Estrutura do projeto

```text
bioweave/
├── index.html                   # bancada e páginas de campo, linhagens e arena
├── styles.css                   # identidade visual responsiva
├── app.js                       # genomas, rede neural, ecossistema e renderização
├── assets/mark.svg              # símbolo do laboratório
├── docs/previews/               # imagens e GIF ilustrativos para o README
└── scripts/create_previews.py   # recria os previews com Pillow
```

Para recriar as composições ilustrativas:

```bash
python -m pip install Pillow
python scripts/create_previews.py
```

## Licença

MIT. Consulte [LICENSE](LICENSE).
