// Telas do dono: página, Google, avaliações, assinatura e conta.
window.PAINEL = function (K) { // K também recebe copiar, usado na tela do Pix
  "use strict";
  const { h, api, botao, campo, falha, mostrar, ir, enviando, opcao, marcados, prepararFoto } = K, C = window.CONFIG, L = window.LOGICA;
  const data = (d) => new Date(d).toLocaleDateString("pt-BR"), pes = (n) => (n === 1 ? "pessoa clicou" : "pessoas clicaram");
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const MENU = [["painel", "Início"], ["pagina", "Minha página"], ["google", "Google"], ["avaliacoes", "Avaliações"], ["assinatura", "Assinatura"], ["conta", "Conta"]];
  const ESTADO = { previa: "Ainda não publicada", aguardando_pagamento: "Esperando o pagamento", ativa: "No ar", atrasada: "No ar, com pagamento atrasado", pausada: "Fora do ar por falta de pagamento", cancelada: "Cancelada" };
  const ORIGEM = { google: "Google", chatgpt: "ChatGPT", instagram: "Instagram", direto: "Direto", outra: "Outros lugares" };
  const copiar = (t) => { const b = botao("Copiar", async () => { try { await navigator.clipboard.writeText(t); b.textContent = "Copiado"; } catch { b.textContent = "Segure o texto para copiar"; } }, "claro"); return h("div", { class: "copiar" }, h("span", null, t), b); };
  const situacao = (n) => (n.suspenso ? "Suspensa para análise" : n.revisao ? "Em revisão por uma pessoa" : n.estado === "cancelada" && n.noAr ? `Cancelada, no ar até ${data(n.periodoFim)}` : ESTADO[n.estado]);
  const moldura = (rota, titulo, ...nos) => mostrar(titulo, h("div", { class: "miolo painel" }, h("nav", { class: "menu", "aria-label": "Painel" }, MENU.map(([r, t]) => h("a", { href: "#" + r, "aria-current": r === rota ? "page" : null }, t))), h("div", { class: "estreito pilha-larga" }, nos)));
  const agir = (rota, dados, tela, erro) => async (e) => enviando(e.currentTarget || e.target, erro, async () => tela(await api(rota, dados)));

  function inicio(n) {
    if (n.vazio) return moldura("painel", "Painel", h("h1", null, "Sua página ainda não existe"), h("p", null, "Faça o teste grátis e responda sete perguntas curtas para montá-la."), botao("Fazer o teste grátis", () => ir("inicio")));
    const antes = n.relatorios[0], anterior = n.relatorios[1] || n.primeiroTeste;
    moldura("painel", "Painel",
      h("div", null, h("h1", null, "Este mês"), h("p", { class: "numerao" }, String(n.cliques)), h("p", { class: "rotulo" }, `${pes(n.cliques)} no seu WhatsApp`),
        n.origens.length > 0 && h("p", null, "De onde vieram: " + n.origens.map((o) => `${ORIGEM[o.origem]} ${o.n}`).join(", ")),
        !n.cliques && n.noAr && h("p", null, "Ninguém clicou ainda. Coloque o link da página no seu Instagram.")),
      h("div", { class: "pilha" }, h("h2", null, "Sua página"), h("p", null, situacao(n)), n.noAr ? copiar(n.endereco) : ["previa", "aguardando_pagamento", "pausada"].includes(n.estado) && botao("Colocar no ar", () => ir("assinar"))),
      h("div", { class: "pilha" }, h("h2", null, "Nas IAs"), antes ? [h("p", null, `Último teste: apareceu em ${antes.apareceu} de ${antes.validas} perguntas.`), h("p", null, `Antes: ${anterior.apareceu} de ${anterior.validas}.`)] : h("p", null, `No primeiro teste, você apareceu em ${n.primeiroTeste.apareceu} de ${n.primeiroTeste.validas}. Repetimos as mesmas perguntas todo mês.`), h("p", { class: "dica" }, "São só três perguntas, e as respostas mudam. Use como sinal, não como nota.")),
      n.relatorios.length > 0 && h("div", null, h("h2", null, "Meses anteriores"), h("table", { class: "tabela" }, h("tbody", null, n.relatorios.map((r) => h("tr", null, h("th", { scope: "row" }, `${MESES[r.mes.slice(5) - 1]} de ${r.mes.slice(0, 4)}`), h("td", null, `${r.cliques} no WhatsApp, IAs ${r.apareceu} de ${r.validas}`)))))),
      h("div", { class: "pilha" }, h("h2", null, "Próximo passo"), botao(n.sugestao.texto, () => ir(n.sugestao.rota))));
  }

  function pagina(n) {
    if (n.vazio) return inicio(n);
    const d = n.dados, erro = falha(), erroFoto = falha(), aviso = h("p", { role: "status" });
    const servicos = h("div", { class: "pilha" });
    const linha = (s) => h("div", { class: "lado" }, h("div", { class: "campo" }, h("input", { type: "text", "aria-label": "Serviço", class: "s-nome", maxlength: "60", value: s.nome })), h("div", { class: "campo" }, h("input", { type: "text", "aria-label": "Preço inicial", class: "s-preco", inputmode: "decimal", placeholder: "R$ (opcional)", value: s.preco == null ? "" : L.mostrarPreco(s.preco) })));
    servicos.append(...d.servicos.map(linha));
    const area = (id, r, v, max) => h("div", { class: "campo" }, h("label", { for: id }, r), h("textarea", { id, name: id, rows: "3", maxlength: max }, v));
    const codigo = h("div", { hidden: true }, campo("codigo", "Código do e-mail", { inputmode: "numeric", autocomplete: "one-time-code", maxlength: "6" }));
    const salvar = h("button", { class: "botao", type: "submit" }, "Salvar página");
    const form = h("form", { class: "pilha", novalidate: "", onsubmit: (e) => { e.preventDefault(); const f = e.target; enviando(salvar, erro, async () => {
      aviso.textContent = "";
      const lista = [...servicos.children].map((x) => ({ nome: x.querySelector(".s-nome").value.trim(), preco: L.lerPreco(x.querySelector(".s-preco").value) })).filter((s) => s.nome);
      if (lista.some((s) => Number.isNaN(s.preco))) throw new Error("Escreva o preço só com números, como 80 ou 80,50.");
      const p = { ...d, nome: f.p_nome.value, cidade: f.cidade.value, bairro: f.bairro.value, servicos: lista, atendimento: marcados(f, "atendimento"), endereco: f.endereco.value, horario: { dias: marcados(f, "dias").map(Number), abre: f.abre.value, fecha: f.fecha.value }, whatsapp: f.whatsapp.value, instagram: f.instagram.value, elogio: f.elogio.value, cor: marcados(f, "cor")[0], principal: Number(marcados(f, "principal")[0] || 0) };
      const auto = L.criarTextos({ ...d }), novo = L.criarTextos({ ...p, servicos: lista.length ? lista : d.servicos });
      // Texto que o dono nunca mudou acompanha os novos dados; texto corrigido por ele fica.
      p.textos = { titulo: f.titulo.value === auto.titulo ? novo.titulo : f.titulo.value, resumo: f.resumo.value === auto.resumo ? novo.resumo : f.resumo.value, perguntas: d.textos.perguntas.map((x, i) => (f["r" + i].value === auto.perguntas[i].r ? novo.perguntas[i] : { p: x.p, r: f["r" + i].value })) };
      try { const r = await api("pagina", { pagina: p, codigo: codigo.hidden ? undefined : f.codigo.value }); pagina(r); const st = document.querySelector("[data-salvo]"); st.textContent = r.revisao ? "Salvo. Uma pessoa vai revisar antes de ir ao ar." : r.noAr ? "Salvo e publicado." : "Salvo."; st.scrollIntoView({ block: "center" }); }
      catch (x) { if (x.dados?.codigo) codigo.hidden = false; throw x; }
    }); } },
      campo("p_nome", "Nome do negócio", { value: d.nome, maxlength: "80" }), h("p", { class: "rotulo" }, "Serviços e preço inicial"), servicos, botao("Colocar outro serviço", () => servicos.append(linha({ nome: "", preco: null })), "claro"),
      h("div", { class: "lado" }, campo("cidade", "Cidade", { value: d.cidade }), campo("bairro", "Bairro", { value: d.bairro })),
      h("fieldset", null, h("legend", { class: "rotulo" }, "Onde você atende"), h("div", { class: "opcoes" }, K.LUGARES.map(([v, r]) => opcao("checkbox", "atendimento", v, r, d.atendimento.includes(v))))),
      campo("endereco", "Endereço para mostrar", { value: d.endereco, maxlength: "120" }, "Deixe vazio para não mostrar."),
      h("fieldset", null, h("legend", { class: "rotulo" }, "Dias"), h("div", { class: "opcoes" }, L.DIAS.map((x, i) => opcao("checkbox", "dias", i, x, d.horario.dias.includes(i))))),
      h("div", { class: "lado" }, campo("abre", "Abre", { type: "time", value: d.horario.abre }), campo("fecha", "Fecha", { type: "time", value: d.horario.fecha })),
      campo("whatsapp", "WhatsApp com DDD", { type: "tel", value: L.mostrarWhatsapp(d.whatsapp) }, "Se a página já está no ar, pedimos um código por e-mail para trocar."), campo("instagram", "@ do Instagram", { value: d.instagram, autocapitalize: "none" }), campo("elogio", "O que os clientes elogiam", { value: d.elogio, maxlength: "160" }),
      campo("titulo", "Frase principal", { value: d.textos.titulo, maxlength: "100" }), area("resumo", "Resumo", d.textos.resumo, "300"), d.textos.perguntas.map((q, i) => area("r" + i, q.p, q.r, "300")),
      h("fieldset", null, h("legend", { class: "rotulo" }, "Cor"), h("div", { class: "opcoes" }, K.CORES.map(([v, r]) => opcao("radio", "cor", v, r, d.cor === v)))),
      n.fotos.length > 0 && h("fieldset", null, h("legend", { class: "rotulo" }, "Foto principal"), h("div", { class: "opcoes" }, n.fotos.map((_, i) => opcao("radio", "principal", i, `Foto ${i + 1}`, (n.fotos[d.principal] ? d.principal : 0) === i)))),
      codigo, erro, salvar);
    const lista = h("div", { class: "miniaturas" }, n.fotos.map((f, i) => h("div", null, h("img", { src: `/f/${f.chave}.jpg`, width: String(f.largura), height: String(f.altura), alt: `Foto ${i + 1}` }), h("button", { type: "button", "aria-label": `Apagar foto ${i + 1}`, onclick: agir("foto/apagar", { chave: f.chave }, pagina, erroFoto) }, "Apagar"))));
    const enviar = campo("fotos", "Enviar fotos", { type: "file", accept: "image/jpeg,image/png,image/webp,image/heic", multiple: true, onchange: async (e) => {
      const arquivos = [...e.target.files], problemas = []; let r = null; e.target.disabled = true; erroFoto.textContent = "";
      for (const a of arquivos) { try { r = await api("foto", { foto: await prepararFoto(a) }); } catch (x) { problemas.push(`${a.name}: ${x.message}`); } }
      if (r) pagina(r); (r ? document.querySelector("[data-erro-foto]") : erroFoto).textContent = problemas.join(" "); e.target.disabled = false; e.target.value = "";
    } }, `Até ${C.fotos.maximo} fotos. A localização é removida.`);
    erroFoto.dataset.erroFoto = ""; aviso.dataset.salvo = "";
    moldura("pagina", "Minha página", h("div", { class: "pilha" }, h("h1", null, "Minha página"), h("p", null, situacao(n)), h("a", { class: "botao claro", href: n.noAr ? n.endereco : "/ver", target: "_blank", rel: "noopener" }, n.noAr ? "Abrir a página" : "Ver a prévia"), aviso),
      h("div", { class: "pilha" }, h("h2", null, "Fotos"), lista, enviar, erroFoto, n.instagram && h("a", { class: "botao claro", href: "/instagram/conectar" }, "Trazer fotos do Instagram")), h("div", { class: "pilha" }, h("h2", null, "Informações"), form), dominio(n));
  }
  function dominio(n) {
    const erro = falha(), c = campo("dominio", "Seu domínio", { placeholder: "www.seunegocio.com.br", autocapitalize: "none", value: n.dominio?.nome || "" }), b = botao("Guardar domínio", (e) => agir("dominio", { dominio: c.querySelector("input").value }, pagina, erro)(e), "claro");
    return h("div", { class: "pilha" }, h("h2", null, "Domínio próprio"), h("p", null, "Opcional. Se você já comprou um domínio, a página pode abrir nele."), c, erro, h("div", { class: "acoes" }, b, n.dominio && botao("Tirar domínio", agir("dominio", {}, pagina, erro), "claro")),
      n.dominio && (n.dominio.ok ? h("p", { class: "situacao" }, "Domínio ligado.") : [h("p", null, "No site onde você comprou o domínio, crie estes dois registros:"), h("p", null, "Tipo CNAME, nome ", h("code", null, n.dominio.nome), ", apontando para:"), copiar(location.hostname), h("p", null, "Tipo TXT, nome ", h("code", null, "_mecitaai." + n.dominio.nome), ", com o valor:"), copiar(n.dominio.token), botao("Verificar domínio", agir("dominio/verificar", {}, pagina, erro))]));
  }

  function google(n) {
    if (n.vazio) return inicio(n);
    const g = n.google, erro = falha(), d = n.dados;
    if (g.pode === undefined) {
      const par = (nome, p) => h("fieldset", null, h("legend", { class: "rotulo" }, p), h("div", { class: "opcoes" }, opcao("radio", nome, "sim", "Sim", false), opcao("radio", nome, "nao", "Não", false)));
      const b = h("button", { class: "botao", type: "submit" }, "Continuar");
      return moldura("google", "Google", h("form", { class: "pilha-larga", onsubmit: (e) => { e.preventDefault(); const r = ["pessoa", "recebe", "seu"].map((x) => marcados(e.target, x)[0]); enviando(b, erro, async () => { if (r.some((x) => !x)) throw new Error("Responda as três perguntas."); google(await api("google", { pode: r[0] === "sim" && r[2] === "sim", ocultar: r[1] === "nao" })); }); } },
        h("h1", null, "Seu negócio pode ter perfil no Google?"), par("pessoa", "Você encontra os clientes pessoalmente, no seu endereço ou no deles?"), par("recebe", "Os clientes vão até o seu endereço?"), par("seu", "O negócio é seu ou você tem autorização para cuidar dele?"), erro, b));
    }
    const refazer = botao("Responder de novo", () => google({ ...n, google: {} }), "claro");
    if (!g.pode) return moldura("google", "Google", h("h1", null, "O perfil no Google não serve para este caso"), h("p", null, "O Google só aceita negócios que encontram o cliente pessoalmente, cadastrados por quem é responsável. Sua página continua podendo aparecer nas buscas."), refazer);
    const feitos = g.passos || [], onde = L.nomeDoLocal(d);
    const passos = [
      ["conta", "Abra o cadastro", [h("p", null, "Entre com a sua conta do Google. O perfil fica no seu nome, e nós não temos acesso."), h("a", { class: "botao claro", href: "https://business.google.com/create", target: "_blank", rel: "noopener" }, "Abrir o Google")]],
      ["nome", "Nome e categoria", [h("p", null, "Use o nome real, sem colocar cidade ou serviço junto."), copiar(d.nome), h("p", null, "Procure uma categoria parecida com:"), copiar(d.servicos[0].nome)]],
      ["local", g.ocultar ? "Área atendida, sem endereço" : "Endereço", g.ocultar ? [h("p", null, "Como os clientes não vão até você, diga que não quer mostrar o endereço. Coloque só a área que você atende."), copiar(onde)] : [h("p", null, "Coloque o endereço igual ao da placa ou da conta de luz."), copiar(d.endereco || onde)]],
      ["contato", "Telefone e site", [copiar(L.mostrarWhatsapp(d.whatsapp)), n.noAr ? copiar(n.endereco) : h("p", null, "O endereço do site aparece aqui quando sua página estiver no ar.")]],
      ["verificar", "Confirme que o negócio é seu", [h("p", null, "O Google escolhe a forma: vídeo, telefone, e-mail ou carta. Pode levar alguns dias. Nunca passe esse código para ninguém.")]],
      ["fotos", "Descrição, horários e fotos", [copiar(d.textos.resumo), copiar(L.mostrarHorario(d.horario)), h("p", null, "Envie as mesmas fotos da sua página.")]]
    ];
    const atual = passos.findIndex(([k]) => !feitos.includes(k));
    moldura("google", "Google", h("div", { class: "pilha" }, h("h1", null, atual < 0 ? "Seu perfil está pronto" : "Seu perfil no Google"), h("p", null, atual < 0 ? "Agora prepare seu link de avaliações." : `Passo ${atual + 1} de ${passos.length}`), atual < 0 && botao("Ir para avaliações", () => ir("avaliacoes"))), erro,
      h("div", null, passos.map(([k, t, corpo], i) => feitos.includes(k) ? h("section", { class: "passo feito" }, h("h3", null, t), botao("Desfazer", agir("google", { passos: feitos.filter((x) => x !== k) }, google, erro), "claro")) : i === atual && h("section", { class: "passo pilha" }, h("h2", null, t), corpo, botao("Já fiz", agir("google", { passos: [...feitos, k] }, google, erro))))), refazer);
  }

  async function avaliacoes(n) {
    if (n.vazio) return inicio(n);
    const erro = falha(), c = campo("link", "Link de avaliação do Google", { value: n.avaliacao || "", inputmode: "url", autocapitalize: "none" }, "No seu perfil do Google, toque em “Pedir avaliações” e copie o link."), b = h("button", { class: "botao", type: "submit" }, "Guardar link"), quadro = h("div", { class: "qr" });
    const texto = `Oi! Obrigado por escolher ${n.dados.nome}. Se puder, conte como foi, do jeito que você achou: ${n.avaliacao}`;
    moldura("avaliacoes", "Avaliações", h("h1", null, "Avaliações no Google"), h("p", null, "Peça a todos os clientes, não só aos satisfeitos. Não ofereça brinde em troca: o Google proíbe."),
      h("form", { class: "pilha", novalidate: "", onsubmit: (e) => { e.preventDefault(); enviando(b, erro, async () => avaliacoes(await api("avaliacao", { link: c.querySelector("input").value }))); } }, c, erro, b),
      n.avaliacao && [h("div", { class: "pilha" }, h("h2", null, "Mensagem para enviar"), copiar(texto), h("a", { class: "botao claro", href: "https://wa.me/?text=" + encodeURIComponent(texto), target: "_blank", rel: "noopener" }, "Abrir no WhatsApp")), h("div", { class: "pilha" }, h("h2", null, "QR Code para o balcão"), quadro)]);
    if (n.avaliacao) try { const { svg } = await api("qr"), x = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement; quadro.append(document.importNode(x, true)); quadro.append(h("a", { class: "botao claro", download: "avaliacoes.svg", href: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) }, "Baixar QR Code")); } catch (e) { erro.textContent = e.message; }
  }

  function assinatura(n) {
    if (n.vazio) return inicio(n);
    const erro = falha(), ativa = ["ativa", "atrasada"].includes(n.estado), confirma = h("div", { class: "pilha", hidden: true }, h("p", null, `A página fica no ar até ${n.periodoFim ? data(n.periodoFim) : "o fim do período pago"}.`), h("div", { class: "acoes" }, botao("Confirmar cancelamento", agir("cancelar", {}, assinatura, erro)), n.podeReembolso && botao("Cancelar e receber tudo de volta", agir("cancelar", { reembolso: true }, assinatura, erro), "claro")), n.podeReembolso && h("p", { class: "dica" }, "Com a devolução, a página sai do ar na hora."));
    moldura("assinatura", "Assinatura", h("div", { class: "pilha" }, h("h1", null, "Assinatura"), h("p", { class: "rotulo" }, situacao(n)), n.plano && h("p", null, `Plano ${n.plano}: ${L.mostrarPreco(n.plano === "anual" ? C.precoAnualCentavos : C.precoMensalCentavos)}, ${n.forma === "pix" ? "no Pix Automático" : "no cartão"}`), n.periodoFim && ativa && h("p", null, `Pago até ${data(n.periodoFim)}`)), erro,
      (!ativa || n.estado === "atrasada") && botao(n.estado === "atrasada" ? "Pagar de novo" : "Assinar", () => ir("assinar")), ativa && h("div", { class: "pilha" }, botao("Cancelar assinatura", (e) => { confirma.hidden = false; e.target.hidden = true; }, "claro"), confirma),
      n.dadosAte && h("p", null, `Seus dados ficam guardados até ${data(n.dadosAte)}.`), h("p", null, h("a", { href: "/reembolso" }, "Regras de cancelamento e reembolso")));
  }

  function conta(n) {
    const erro = falha(), c = campo("cod", "Código do e-mail", { inputmode: "numeric", maxlength: "6" });
    const apagar = h("div", { class: "pilha", hidden: true }, h("p", null, "Enviamos um código ao seu e-mail. Ao confirmar, a assinatura é cancelada e a página, as fotos e a conta são apagadas para sempre."), c, botao("Apagar tudo para sempre", (e) => enviando(e.target, erro, async () => { await api("conta/apagar", { codigo: c.querySelector("input").value }); K.esquecer(); ir("inicio"); })));
    const liga = (rota, chave, valor, texto) => h("label", { class: "confere" }, h("input", { type: "checkbox", checked: valor, onchange: (e) => { const i = e.target; api(rota, { [chave]: i.checked }).catch((x) => { i.checked = !i.checked; erro.textContent = x.message; }); } }), h("span", null, texto));
    moldura("conta", "Conta", h("div", { class: "pilha" }, h("h1", null, "Conta"), h("p", null, n.email)), erro, !n.vazio && h("div", null, liga("conta/resumo", "resumo", n.resumo, "Receber o resumo mensal por e-mail"), liga("treino", "treino", n.treino, "Deixar a OpenAI usar minha página para treinar IAs")),
      h("div", { class: "acoes" }, h("a", { class: "botao claro", href: "/api/conta/dados", download: "meus-dados.json" }, "Baixar meus dados"), botao("Sair", async () => { await api("conta/sair", {}).catch(() => {}); K.esquecer(); ir("inicio"); }, "claro")),
      h("div", { class: "pilha" }, h("h2", null, "Apagar a conta"), botao("Quero apagar", (e) => { const b = e.target; enviando(b, erro, async () => { await api("conta/codigo", {}); apagar.hidden = false; b.hidden = true; }); }, "claro"), apagar));
  }
  K.copiar = copiar;
  return { painel: inicio, pagina, google, avaliacoes, assinatura, conta };
};
