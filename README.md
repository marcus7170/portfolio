# Portfólio — Marcus Soares

Site pessoal de Marcus Vinícius Soares da Silva, desenvolvedor backend e de engenharia de IA.

**Ao vivo:** https://marcus7170.github.io/portfolio/

## O que tem

- Página única em HTML, CSS e JavaScript puro, com animação 3D no topo (Three.js), em português e inglês.
- Projetos com capturas de tela reais: SaaS BSL (agentes de IA), BSL.LAT, SantosFC, PharmaStock e EcoDrop.
- Trechos de código do próprio projeto, mostrados em um terminal interativo.
- Currículo em PDF para baixar (`assets/curriculo-marcus-soares.pdf`).

## Avisos por Telegram

Visitas, downloads do currículo e mensagens do formulário chegam no Telegram por um Cloudflare Worker (`worker/portfolio-notifier.js`):

- Cada aviso traz cidade aproximada e provedor, origem do link, tipo de aparelho e resolução, idioma e horário.
- Limite por visitante (cerca de 3 mensagens, 4 visitas e 5 downloads por hora), com o IP usado apenas embaralhado.
- Só aceita requisições vindas deste site, filtra robôs e tem um campo-isca contra spam.
- Resumo diário às 23h55 (Brasília) por Cron Trigger.
- O token do bot e o ID do chat ficam como secrets do Worker, nunca no código.

## Estrutura

```
index.html  style.css  app.js  hero3d.js
assets/     avatar, capturas de tela (shots/) e currículo em PDF
worker/     código do Cloudflare Worker
```

## Contato

[LinkedIn](https://www.linkedin.com/in/marcus7170/) · [GitHub](https://github.com/marcus7170) · marcussoares527@gmail.com
