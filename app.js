(function () {
  "use strict";
  const C = window.CONFIG, L = window.LOGICA, CHAVE = "mecitaai";
  const tela = document.getElementById("tela");
  const vazio = () => ({ teste: null, pagina: null, publicar: false, leitura: null });
  let estado = vazio(), fotos = [], pedido = null, perfil = null, info = { demonstracao: false, estatico: !!window.SEM_SERVIDOR }, parar = null;
  try { estado = { ...estado, ...JSON.parse(localStorage.getItem(CHAVE) || "{}") }; } catch { /* começa do zero */ }
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { /* segue só na memória */ } };
  async function api(rota, dados) {
    let r;
    try { r = await fetch("/api/" + rota, dados ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(dados) } : {}); }
    catch { throw new Error("Sem conexão com o servidor. Tente de novo."); }
    const corpo = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(corpo.erro || "Algo falhou. Tente de novo."), { status: r.status, dados: corpo });
    return corpo;
  }
  const contar = (nome) => { if (!info.estatico) api("eventos", { nome }).catch(() => {}); };
  // Trava o botão enquanto o servidor responde e mostra a falha no lugar certo.
  async function enviando(b, erro, f) {
    if (b.disabled) return;
    b.disabled = true; erro.textContent = "";
    try { await f(); } catch (e) { erro.textContent = e.message; } finally { b.disabled = false; }
  }
  const ir = (r) => { if (location.hash === "#" + r) desenhar(); else location.hash = r; };

  // Todo texto entra como texto, nunca como HTML.
  function h(tag, props, ...filhos) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === false || v == null) continue;
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k in el && typeof v !== "string") el[k] = v;
      else if (k === "value") el.value = v;
      else el.setAttribute(k, v);
    }
    el.append(...filhos.flat(Infinity).filter((f) => f != null && f !== false));
    return el;
  }
  const botao = (t, f, classe) => h("button", { type: "button", class: "botao " + (classe || ""), onclick: f }, t);
  const falha = () => h("p", { class: "falha", role: "alert" });
  const campo = (id, rotulo, props, dica) => h("div", { class: "campo" }, h("label", { for: id }, rotulo),
    dica && h("p", { class: "dica", id: id + "-dica" }, dica), h("input", { id, name: id, type: "text", "aria-describedby": dica ? id + "-dica" : null, ...props }));
  const placa = (t) => h("div", { class: "placa" }, h("div", null, h("p", null, t)));
  const data = (d) => new Date(d).toLocaleDateString("pt-BR");
  function mostrar(titulo, ...nos) {
    if (parar) { parar(); parar = null; }
    tela.replaceChildren(...nos.flat());
    document.title = `${titulo} | ${C.marca}`;
    window.scrollTo(0, 0);
    const t = tela.querySelector("h1");
    if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
  }

  // Três marcas de aspas: cheias quando a IA citou o negócio.
  const marcas = (l) => { const d = h("div", { class: "marcas", role: "img", "aria-label": l.map((x, i) => `Pergunta ${i + 1}: ${x === "apareceu" ? "citou você" : x === "nao_apareceu" ? "não citou" : "sem resposta certa"}`).join(". ") }); d.innerHTML = l.map((x) => `<svg viewBox="0 0 44 32" class="${x === "apareceu" ? "sim" : ""}"><path d="M10 0a10 10 0 0 1 10 10c0 10-5 17-14 20l-2-4c5-2 8-5 8.500-6.300A10 10 0 1 1 10 0zM33 0a10 10 0 0 1 10 10c0 10-5 17-14 20l-2-4c5-2 8-5 8.500-6.300A10 10 0 1 1 33 0z"/></svg>`).join(""); return d; };
  let turnstilePronto = null;
  const carregarTurnstile = () => (turnstilePronto = turnstilePronto || new Promise((ok, nao) => { const s = h("script", { src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" }); s.onload = ok; s.onerror = nao; document.head.append(s); }));

  // ---------- Primeiro passo: o @ ou o site ----------
  const novoPerfil = (x) => ({ arroba: "", site: "", nome: "", servico: "", cidade: "", bairro: "", whatsapp: "", fotos: [], disponiveis: [], servicos: [], rua: "", endereco: null, ...x });
  const comSite = (site) => { if (estado.leitura?.site !== site) estado.leitura = null; perfil = novoPerfil({ site, nome: L.nomeDoSite(site), servico: L.servicoDoTexto(site) }); salvar(); ir(info.estatico ? "perfil" : "site"); };
  // O que a leitura achou preenche o formulário. A pessoa confere tudo antes do teste.
  function usarLeitura(r) { const a = r.achado; perfil = novoPerfil({ site: r.site, arroba: a.instagram, nome: a.nome, servico: a.servico, cidade: a.cidade, whatsapp: a.whatsapp, servicos: a.servicos, rua: a.rua, disponiveis: a.fotos }); }
  function telaSite() {
    const site = perfil?.site || estado.leitura?.site; if (!site) return ir("inicio");
    if (estado.leitura) return mostrarLeitura(estado.leitura);
    const erro = falha(), voltas = ["Abrindo a página inicial", "Vendo se o Google e as IAs podem entrar", "Procurando nome, cidade, serviços e WhatsApp", "Separando as fotos"], lista = h("ol", { class: "andamento" }, voltas.map((x) => h("li", { "data-estado": "espera" }, x))); let n = 0;
    const tela1 = h("div", { class: "miolo estreito pilha" }, h("h1", null, "Lendo o seu site"), h("p", { class: "dominio menor" }, site), lista, erro), marcar = () => [...lista.children].forEach((x, i) => { x.dataset.estado = i < n ? "feita" : i === n ? "agora" : "espera"; });
    mostrar("Lendo o seu site", tela1); marcar();
    const relogio = setInterval(() => { if (n < voltas.length - 1) { n++; marcar(); } }, 1300); parar = () => clearInterval(relogio);
    api("site", { site }).then((r) => { estado.leitura = r; salvar(); if (tela1.isConnected) { usarLeitura(r); mostrarLeitura(r); } }).catch((e) => {
      clearInterval(relogio); if (!tela1.isConnected) return; lista.remove(); tela1.querySelector("h1").textContent = "Não deu para ler o seu site"; erro.textContent = e.message;
      tela1.append(h("div", { class: "acoes" }, botao("Tentar de novo", () => telaSite(), "cor"), botao("Continuar sem o site", () => ir("perfil"), "claro"), botao("Trocar o endereço", () => ir("inicio"), "claro")));
    });
  }
  function mostrarLeitura(r) {
    const faltam = r.itens.filter((i) => !i.ok), primeiro = r.primeiro.map((n) => r.itens.find((i) => i.nome === n)).filter(Boolean), a = r.achado;
    const frase = r.nota >= 80 ? "Seu site está bem preparado para ser achado." : r.nota >= 50 ? "Dá para achar o seu site, mas falta contar melhor o que você faz." : "Hoje o seu site quase não ajuda quem procura por você.";
    const achados = [["Nome", a.nome], ["O que faz", a.servicos.join(", ")], ["Cidade", a.cidade], ["Endereço", a.rua], ["WhatsApp", a.whatsapp && L.mostrarWhatsapp(a.whatsapp)], ["Instagram", a.instagram && "@" + a.instagram], ["Fotos", a.fotos.length ? "prontas para você escolher" : ""]];
    const seguir = () => { if (perfil?.site !== r.site) usarLeitura(r); ir("perfil"); };
    mostrar("Leitura do site", h("div", { class: "miolo leitura-tela" },
      h("div", { class: "leitura-nota" }, h("h1", null, h("span", { class: "dominio menor" }, r.site), h("b", { class: "gigante" }, String(r.nota)), h("span", { class: "numero-de" }, "de 100 na nossa leitura")), h("p", { class: "leitura-frase" }, frase),
        h("ul", { class: "areas" }, r.areas.map((x) => h("li", null, h("span", null, x.nome), h("b", null, String(x.nota)), h("i", { "aria-hidden": "true", style: `--v:${x.nota}%` }), h("small", null, `${x.certos} de ${x.total} certos`))))),
      h("div", { class: "pilha-larga" },
        h("section", { class: "leitura-ia" }, h("h2", null, "Falta ver o principal: a IA cita você?"), h("p", null, "Já preenchemos o teste com o que achamos no seu site."), botao("Fazer o teste com a IA", seguir, "cor")),
        primeiro.length > 0 && h("section", { class: "pilha" }, h("h2", null, "Comece por aqui"), h("ol", { class: "corrigir" }, primeiro.map((x) => h("li", null, h("h3", null, x.nome), h("p", null, x.visto), h("p", null, h("b", null, "Como corrigir: "), x.corrigir))))),
        h("section", { class: "pilha" }, h("h2", null, "O que achamos sobre você"), h("table", { class: "tabela" }, h("tbody", null, achados.map(([k, v]) => h("tr", null, h("th", { scope: "row" }, k), h("td", { class: v ? "" : "nada" }, v || "não achamos")))))),
        h("section", null, h("details", null, h("summary", null, `Ver os ${r.itens.length} pontos conferidos`), r.areas.map((x) => h("div", { class: "pontos" }, h("h3", null, x.nome), h("ul", null, r.itens.filter((i) => i.area === x.nome).map((i) => h("li", { class: i.ok ? "ok" : "" }, h("b", null, i.nome), h("span", { class: "vh" }, i.ok ? " (certo)" : " (falta)"), h("p", null, i.visto), !i.ok && h("p", null, i.corrigir)))))))),
        h("p", { class: "dica" }, `${faltam.length ? `${faltam.length} de ${r.itens.length} pontos para melhorar. ` : ""}Lemos ${r.lidas === 1 ? "a página inicial" : `a página inicial e mais ${r.lidas - 1}`} agora. A nota é nossa, não é do Google nem das IAs, e nota alta não garante que você apareça.`),
        h("div", { class: "acoes" }, botao("Ler de novo", () => { estado.leitura = null; perfil = novoPerfil({ site: r.site }); salvar(); telaSite(); }, "claro"), botao("Trocar o endereço", () => ir("inicio"), "claro")))));
  }
  // Toque para escolher. A foto só é trazida e guardada quando a pessoa marca.
  const prontas = new Map();
  function escolherFotos(disponiveis, escolhidas, mudou = () => {}) {
    const aviso = h("p", { class: "dica", role: "status" }), contarFotos = () => { const n = escolhidas.length; aviso.textContent = n ? `${n} ${n === 1 ? "foto escolhida" : "fotos escolhidas"}. Cabem até ${C.fotos.maximo}.` : `Toque nas fotos que quer usar. São de ${C.fotos.minimo} a ${C.fotos.maximo}.`; };
    const grade = h("div", { class: "escolha" }, disponiveis.map((f, i) => {
      const b = h("button", { type: "button", "aria-pressed": String(escolhidas.includes(prontas.get(f.src))), "aria-label": f.alt || `Foto ${i + 1}` }, h("img", { src: f.src, alt: "", loading: "lazy", onerror: () => { b.remove(); if (!grade.children.length) aviso.textContent = "As fotos não abriram. Escolha do seu aparelho mais adiante."; }, onload: (e) => { if (e.target.naturalWidth < 200 || e.target.naturalHeight < 200) b.remove(); } }));
      b.addEventListener("click", async () => {
        if (b.disabled) return; const ja = escolhidas.indexOf(prontas.get(f.src));
        if (ja >= 0) { escolhidas.splice(ja, 1); b.setAttribute("aria-pressed", "false"); contarFotos(); return mudou(); }
        if (escolhidas.length >= C.fotos.maximo) { aviso.textContent = `O limite é ${C.fotos.maximo} fotos. Tire uma para trocar.`; return; }
        b.disabled = true;
        try { if (!prontas.has(f.src)) prontas.set(f.src, await prepararFoto(await (await fetch(f.src)).blob())); if (escolhidas.length < C.fotos.maximo) { escolhidas.push(prontas.get(f.src)); b.setAttribute("aria-pressed", "true"); } contarFotos(); mudou(); }
        catch { aviso.textContent = "Esta foto não abriu. Tente outra."; } finally { b.disabled = false; }
      }); return b;
    })); contarFotos();
    return h("div", { class: "pilha" }, grade, aviso);
  }
  const comArroba = (a) => { if (!perfil || perfil.arroba !== a || perfil.site) perfil = novoPerfil({ arroba: a, nome: L.nomeDoArroba(a), servico: L.servicoDoTexto(a) }); ir("perfil"); };
  // Consulta pública do Registro.br: 404 quer dizer que ninguém registrou.
  async function conferirEndereco(a) {
    const nome = L.enderecoDoArroba(a); if (!nome) return null;
    try { const r = await fetch("https://rdap.registro.br/domain/" + nome, { signal: AbortSignal.timeout(10000) }); return r.status === 404 ? { nome, livre: true } : r.ok ? { nome, livre: false } : null; } catch { return null; }
  }
  const carregarCidades = () => (window.CIDADES ? Promise.resolve() : new Promise((ok) => { const s = h("script", { src: "cidades.js" }); s.onload = s.onerror = ok; document.head.append(s); }));
  const cidades = () => (window.CIDADES || []).map((x) => x.split("|"));
  function telaPerfil() {
    if (!perfil) return ir("inicio");
    const p = perfil, erro = falha(), robo = h("div"), estado2 = h("p", { class: "dica", role: "status" }), lista = h("datalist", { id: "cidades" }), servicos = h("datalist", { id: "servicos-lista" }, Object.values(C.categorias).flatMap((c) => c.sugestoes).map((x) => h("option", { value: x })));
    const guarda = (k) => ({ value: p[k], oninput: (e) => { p[k] = e.target.value; } });
    const c = { nome: campo("nome", "Nome do negócio", { ...guarda("nome"), maxlength: "80", autocomplete: "organization" }), servico: campo("servico", "O que você faz", { ...guarda("servico"), maxlength: "80", list: "servicos-lista", placeholder: "Design de sobrancelha" }), cidade: campo("cidade", "Cidade", { ...guarda("cidade"), maxlength: "60", list: "cidades", autocomplete: "address-level2" }), bairro: campo("bairro", "Bairro (opcional)", { ...guarda("bairro"), maxlength: "38" }) };
    const enviar = h("button", { class: "botao cor", type: "submit" }, p.arroba && !p.site ? "É meu, fazer o teste" : "Fazer o teste"), v = (k) => c[k].querySelector("input").value.trim();
    const form = h("form", { class: "pilha", novalidate: "", onsubmit: (e) => {
      e.preventDefault(); const d = { nome: v("nome"), servico: v("servico"), cidade: v("cidade").replace(/,/g, " "), bairro: v("bairro").replace(/,/g, " ") }, falta = ["nome", "servico", "cidade"].find((k) => !d[k]);
      if (falta) { erro.textContent = "Preencha o nome, o que você faz e a cidade."; c[falta].querySelector("input").focus(); return; }
      if (L.perguntaContemNome(L.criarPerguntas(d), d.nome)) { erro.textContent = "Em “O que você faz”, escreva só o serviço, sem o nome do negócio."; return; }
      enviando(enviar, erro, () => comecar({ ...d, instagram: p.arroba, local: d.cidade + (d.bairro ? ", " + d.bairro : ""), robo: form.querySelector("[name=cf-turnstile-response]")?.value }).catch((x) => { if (window.turnstile && robo.firstChild) window.turnstile.reset(robo); throw x; }));
    } }, estado2, c.nome, c.servico, h("div", { class: "lado" }, c.cidade, c.bairro), servicos, lista, robo, erro, h("div", { class: "acoes" }, enviar, botao(p.arroba && !p.site ? "Não é este" : "Voltar", () => ir(p.site && estado.leitura ? "site" : "inicio"), "claro")));
    const cabeca = h("div", { class: "pilha perfil-topo" }, h("h1", null, p.site ? "É este o seu negócio?" : p.arroba ? "É este o seu Instagram?" : "Conte do seu negócio"), (p.site || p.arroba) && h("p", null, p.site ? (estado.leitura ? `Preenchemos com o que achamos em ${p.site}. Confira e complete.` : info.estatico ? "Esta é uma demonstração e não lê sites. Preencha os dados para seguir." : `Não lemos ${p.site}. Preencha os dados para seguir.`) : "Já preenchemos o que deu para entender pelo @. Confira e complete."));
    const link = "https://www.instagram.com/" + encodeURIComponent(p.arroba) + "/";
    const vitrine = h("div", { class: "vitrine" }), mostrarVitrine = () => { if (p.disponiveis.length) vitrine.replaceChildren(h("h2", null, p.site ? "Fotos do seu site" : "Fotos do seu Instagram"), escolherFotos(p.disponiveis, p.fotos)); }; mostrarVitrine();
    const quadro = p.arroba && !p.site && h("iframe", { src: link + "embed/", title: "Perfil @" + p.arroba + " no Instagram", scrolling: "no", referrerpolicy: "no-referrer", sandbox: "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" });
    const espera = h("p", { class: "insta-espera", role: "status" }, "Abrindo @" + p.arroba + "…");
    const janela = p.site ? p.disponiveis.length > 0 && vitrine : p.arroba && h("figure", { class: "insta" }, h("div", { class: "insta-quadro" }, quadro, espera), h("figcaption", { class: "dica" }, "O quadro vem do próprio Instagram. Se aparecer um aviso de link quebrado, confira o @. Perfil fechado também não aparece, mas o teste funciona igual."));
    mostrar(p.site ? "Seu negócio" : "Seu perfil", h("div", { class: "miolo perfil-tela" + (janela ? "" : " so-form") }, cabeca, janela, form, !p.site && vitrine));
    if (quadro) {
      // O quadro do Instagram avisa a própria altura. Sem aviso, oferecemos o link direto.
      const ouvir = (e) => {
        if (e.origin !== "https://www.instagram.com" || e.source !== quadro.contentWindow) return;
        let m; try { m = JSON.parse(e.data); } catch { return; }
        const alto = m && m.type === "MEASURE" && Number(m.details?.height);
        if (alto > 0) { clearTimeout(tarde); espera.remove(); quadro.style.height = Math.min(Math.max(alto, 240), 720) + "px"; }
      };
      const tarde = setTimeout(() => espera.replaceChildren("O Instagram não abriu aqui. ", h("a", { href: link, target: "_blank", rel: "noopener" }, "Ver @" + p.arroba + " no Instagram")), 12000);
      addEventListener("message", ouvir); parar = () => { clearTimeout(tarde); removeEventListener("message", ouvir); };
    }
    const aqui = () => form.isConnected, por = (k, valor) => { if (valor && !p[k]) { p[k] = valor; if (aqui()) c[k].querySelector("input").value = valor; } };
    carregarCidades().then(() => { if (aqui()) lista.append(...cidades().map(([n, u]) => h("option", { value: n, label: u }))); });
    if (p.arroba && !p.site && !p.endereco) conferirEndereco(p.arroba).then((x) => { p.endereco = x; });
    if (p.arroba && !p.site && info.leitor && !p.lido) {
      estado2.textContent = "Lendo o seu perfil…";
      api("perfil", { arroba: p.arroba }).then(async (x) => {
        p.lido = true; if (!x.lido) { if (aqui()) estado2.textContent = ""; return; }
        p.disponiveis = x.fotos.map((src) => ({ src, alt: "" })); mostrarVitrine(); p.whatsapp = L.celularNoTexto(x.bio); por("servico", L.servicoDoTexto(x.bio)); await carregarCidades();
        const bio = ` ${L.normalizar(x.bio)} `; por("cidade", (cidades().map(([n]) => n).filter((n) => n.length > 3 && bio.includes(` ${L.normalizar(n)} `)).sort((a, b) => b.length - a.length)[0]));
        if (aqui()) estado2.textContent = `Lemos o seu perfil${x.fotos.length ? `. Escolha abaixo as fotos para a sua página` : ""}.`;
      }).catch(() => { if (aqui()) estado2.textContent = ""; });
    }
    if (info.turnstile) carregarTurnstile().then(() => { if (robo.isConnected) window.turnstile.render(robo, { sitekey: info.turnstile, language: "pt-br" }); }).catch(() => { erro.textContent = "A verificação de segurança não abriu. Recarregue a página."; });
  }
  // O que veio do @ acompanha o teste até a página.
  const juntar = (t) => ({ ...t, instagram: perfil?.arroba || t.instagram || "", whatsapp: perfil?.whatsapp || "", endereco: perfil?.endereco || null, site: perfil?.site || "", rua: perfil?.rua || "", servicos: perfil?.servicos || [], disponiveis: (perfil?.disponiveis || []).filter((f) => f.src.startsWith("/")) });

  let motivo = "";
  async function comecar(d) {
    if (info.estatico) return comecarAqui(d);
    // O mesmo pedido enviado duas vezes, até depois de cair a conexão, gera um teste só.
    const assinatura = JSON.stringify([d.nome, d.servico, d.local, d.instagram]);
    if (!pedido || pedido.assinatura !== assinatura) pedido = { assinatura, id: Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("") };
    const r = await api("testes", { pedido: pedido.id, nome: d.nome, servico: d.servico, local: d.local, instagram: d.instagram, robo: d.robo }).catch((e) => { if (!e.dados?.assistido) throw e; motivo = e.message; });
    if (!r) return comecarAqui(d);
    pedido = null;
    if (r.bloqueada) return ir("bloqueada");
    if (!estado.teste || estado.teste.token !== r.token) { estado.pagina = null; fotos = [...(perfil?.fotos || [])]; }
    estado.teste = juntar({ ...(await api("testes/" + r.token)), repetido: !!r.repetido }); salvar();
    ir(estado.teste.estado === "pronto" ? "resultado" : "teste");
  }

  // Sem servidor, a própria pessoa pergunta no ChatGPT e marca o que viu. Nada é inventado.
  function comecarAqui(d) {
    const categoria = L.acharCategoria(d.servico);
    if (categoria === "bloqueada") return ir("bloqueada");
    const perguntas = L.criarPerguntas(d);
    estado = { ...vazio(), leitura: estado.leitura, teste: { ...juntar({}), motivo, token: "aqui", aqui: true, nome: d.nome, servico: d.servico, cidade: d.cidade, bairro: d.bairro, categoria, perguntas, respostas: perguntas.map((pergunta) => ({ pergunta, situacao: "", citados: [] })), data: Date.now(), estado: "perguntando" } };
    motivo = ""; fotos = [...(perfil?.fotos || [])]; salvar(); ir("perguntar");
  }
  function colar(t, r, i) {
    const aviso = h("p", { class: "situacao", role: "status" });
    return h("div", { class: "campo" }, h("label", { for: "colou" + i }, "Cole a resposta aqui"), h("textarea", { id: "colou" + i, rows: "2", oninput: (e) => {
      const x = e.target.value.trim(); if (x.length < 20) { aviso.textContent = ""; return; }
      r.situacao = L.citadoNoTexto(x, t) ? "apareceu" : "nao_apareceu"; salvar(); aviso.textContent = r.situacao === "apareceu" ? "Achamos o seu negócio na resposta." : "O seu negócio não está nesta resposta.";
      e.target.form.querySelector(`[name=viu${i}][value=${r.situacao}]`).checked = true;
    } }), aviso);
  }
  function enderecoNaInternet(t) {
    const e = t.endereco; if (!e) return null;
    return h("section", { class: "faixa pilha" }, h("h2", null, "Seu endereço na internet"), h("p", { class: "dominio" }, e.nome), h("p", null, e.livre ? "Ninguém registrou esse endereço ainda. Dá para usar na sua página e ficar com o mesmo nome do Instagram." : "Esse endereço já tem dono. Se for seu, dá para ligar na sua página. Se não for, sua página usa outro."), h("p", { class: "dica" }, "Consultamos agora no Registro.br."));
  }
  function perguntar() {
    const t = estado.teste; if (!t || !t.aqui) return ir("inicio");
    const erro = falha();
    mostrar("Pergunte à IA", h("form", { class: "miolo estreito pilha-larga", novalidate: "", onsubmit: (e) => {
      e.preventDefault(); const r = t.respostas.map((_, i) => marcados(e.target, "viu" + i)[0]);
      if (r.some((x) => !x)) { erro.textContent = "Marque o que você viu nas três perguntas."; return; }
      r.forEach((x, i) => { t.respostas[i].situacao = x; }); t.estado = "pronto"; t.data = Date.now(); salvar(); ir("resultado");
    } }, h("div", { class: "pilha" }, h("h1", null, "Pergunte e veja quem ela cita"), !info.estatico && h("p", null, `${t.motivo || "O teste automático não está disponível agora."} Dá para fazer você mesmo, em poucos minutos.`), h("p", null, "São as três perguntas que o seu cliente faria. Abra cada uma, copie a resposta inteira e cole aqui. Nós procuramos o seu nome.")),
      t.respostas.map((r, i) => h("article", { class: "pergunta-feita" }, placa(r.pergunta), h("div", { class: "corpo pilha" }, h("div", { class: "acoes" }, h("a", { class: "botao cor", target: "_blank", rel: "noopener", href: "https://chatgpt.com/?hints=search&q=" + encodeURIComponent(r.pergunta) }, "Perguntar no ChatGPT"), h("a", { class: "botao claro", target: "_blank", rel: "noopener", href: "https://www.google.com/search?q=" + encodeURIComponent(r.pergunta) }, "Ver no Google")), colar(t, r, i),
        h("fieldset", { onchange: (e) => { r.situacao = e.target.value; salvar(); } }, h("legend", { class: "vh" }, "O que você viu na pergunta " + (i + 1)), h("div", { class: "opcoes" }, opcao("radio", "viu" + i, "apareceu", "Citou o meu negócio", r.situacao === "apareceu"), opcao("radio", "viu" + i, "nao_apareceu", "Não citou", r.situacao === "nao_apareceu")))))),
      h("div", { class: "pilha" }, erro, h("div", { class: "acoes" }, h("button", { class: "botao", type: "submit" }, "Ver o resultado"), botao("Voltar", () => ir("inicio"), "claro")))));
  }
  const emBreve = () => mostrar("Assinaturas", h("div", { class: "miolo estreito pilha" }, h("h1", null, "As assinaturas ainda não abriram"), h("p", null, "Sua página ficou salva neste aparelho. As fotos precisam ser escolhidas de novo se você fechar esta tela."), h("div", { class: "acoes" }, !info.estatico && estado.teste?.token && botao("Me avise quando abrir", () => ir("interesse")), botao("Voltar à página", () => ir("previa"), "claro"))));

  let acompanhando = false;
  async function acompanhar() {
    if (acompanhando) return;
    acompanhando = true;
    let falhas = 0; const comeco = Date.now();
    try {
      while (location.hash === "#teste") {
        try { estado.teste = { ...estado.teste, ...(await api("testes/" + estado.teste.token)) }; falhas = 0; salvar(); }
        catch (e) {
          if (e.status === 404 || ++falhas > 5) return mostrar("Teste interrompido", h("div", { class: "miolo estreito pilha" }, h("h1", null, "O teste foi interrompido"), h("p", null, e.message), botao("Voltar ao início", () => ir("inicio"), "claro")));
        }
        if (location.hash !== "#teste") return;
        if (estado.teste.estado === "pronto") return ir("resultado");
        andamento(estado.teste.perguntas, estado.teste.respostas.length);
        if (info.comEmail && Date.now() - comeco > 90000) oferecerEmail();
        await new Promise((r) => setTimeout(r, 500));
      }
    } finally { acompanhando = false; }
  }
  function oferecerEmail() {
    const lugar = tela.querySelector(".miolo"); if (!lugar || lugar.querySelector("form")) return;
    const erro = falha(), c = campo("aviso-email", "Seu e-mail", { type: "email" }), b = h("button", { class: "botao claro", type: "submit" }, "Receber por e-mail");
    const f = h("form", { class: "pilha", novalidate: "", onsubmit: (e) => { e.preventDefault(); enviando(b, erro, async () => { await api(`testes/${estado.teste.token}/email`, { email: c.querySelector("input").value }); f.replaceChildren(h("p", { role: "status" }, "Enviamos o link. Você já pode fechar esta tela.")); }); } }, h("p", null, "Está demorando mais que o normal. Quer receber o link do resultado?"), c, erro, b);
    lugar.append(f);
  }
  function andamento(perguntas, i) {
    if (location.hash !== "#teste") return;
    i = Math.min(i, 2);
    const atual = tela.querySelector(".andamento");
    if (atual) {
      const aviso = tela.querySelector("[role=status]"), frase = `Perguntando à IA ${i + 1} de 3`;
      if (aviso.textContent !== frase) { aviso.textContent = frase; [...atual.children].forEach((li, n) => { li.dataset.estado = n < i ? "feita" : n === i ? "agora" : "espera"; li.textContent = perguntas[n] + (n < i ? " Respondida." : ""); }); }
      return;
    }
    const no = [h("h1", null, "Perguntando às IAs"), h("p", { role: "status" }, `Perguntando à IA ${i + 1} de 3`),
      h("ol", { class: "andamento" }, perguntas.map((p, n) => h("li", { "data-estado": n < i ? "feita" : n === i ? "agora" : "espera" }, p, n < i ? " Respondida." : "")))];
    mostrar("Teste em andamento", h("div", { class: "miolo estreito pilha" }, no));
  }

  function resultado() {
    const t = estado.teste;
    if (!t || !t.respostas || t.respostas.length < 3) return ir(t && t.token ? "teste" : "inicio");
    if (t.aqui && t.estado !== "pronto") return ir("perguntar");
    const erro = falha();
    const n = (s) => t.respostas.filter((r) => r.situacao === s).length;
    const sim = n("apareceu"), erros = n("erro"), validas = 3 - erros;
    const titulo = sim === 3 ? "Boa notícia: você já aparece." : validas ? `Você apareceu em ${sim} de ${validas} ${validas === 1 ? "pergunta" : "perguntas"}` : "Não deu para verificar agora";
    const texto = { apareceu: "Você: apareceu", nao_apareceu: "Você: não apareceu", erro: "Não deu para verificar esta pergunta." };
    const decidir = (e, ordem, sou) => enviando(e.target, erro, async () => { estado.teste = { ...t, ...(await api(`testes/${t.token}/confirmar`, { ordem, sou })) }; salvar(); resultado(); });
    mostrar("Resultado", h("div", { class: "miolo estreito pilha-larga" },
      h("div", { class: "pilha" }, h("h1", null, titulo), marcas(t.respostas.map((r) => r.situacao)), erros > 0 && validas > 0 && h("p", null, `${erros === 1 ? "Uma pergunta não pôde ser verificada e não entra" : erros + " perguntas não puderam ser verificadas e não entram"} na conta.`)),
      t.respostas.map((r, i) => h("article", { class: "pergunta-feita" }, placa(r.pergunta),
        r.situacao === "apareceu" && h("div", { class: "resposta chegou" }, "Você apareceu", h("strong", null, t.nome)),
        h("div", { class: "corpo pilha" }, r.citados.length > 0 && h("p", null, "A IA citou: " + r.citados.map((c) => c.nome).join(", ")),
          r.situacao === "talvez" ? [h("p", { class: "situacao" }, `“${r.parecido}” talvez seja você. É o seu negócio?`),
            h("div", { class: "acoes" }, botao("Sim, sou eu", (e) => decidir(e, i, true), "claro"), botao("Não sou eu", (e) => decidir(e, i, false), "claro"))]
            : r.situacao !== "apareceu" && h("p", { class: "situacao" }, texto[r.situacao])))), erro,
      !validas && !t.aqui && botao("Perguntar eu mesmo no ChatGPT", () => comecarAqui(t)),
      h("div", { class: "pilha" },
        t.categoria === "outra"
          ? [h("p", null, "Ainda não montamos página para esse tipo de negócio. " + (info.estatico ? "" : "Deixe seu e-mail e avisamos quando abrir.")), !info.estatico && botao("Entrar na lista de espera", () => ir("interesse"))]
          : botao("Montar minha página", () => ir("montar-1")),
        h("p", { class: "dica" }, `Teste feito em ${data(t.data)}. ${t.aqui ? "Feito com as respostas que você colou ou marcou. As respostas mudam de uma hora para outra." : t.simulado ? "Este computador está sem a chave da IA, então estas respostas são simuladas." : "As respostas das IAs mudam de uma hora para outra."}`),
        !t.aqui && h("p", { class: "dica" }, t.motor ? `Quem respondeu foi ${t.motor}. O ChatGPT e o Google podem responder diferente.` : "Usamos a versão da IA para sistemas, então o aplicativo do ChatGPT pode responder diferente.")), enderecoNaInternet(t), !t.aqui && verificacao(t)));
  }

  function verificacao(t) {
    if (info.estatico) return null;
    if (estado.leitura) return h("section", { class: "faixa pilha" }, h("h2", null, "O que dá para melhorar no seu site"), h("p", null, `Lemos ${estado.leitura.site} e a nota foi ${estado.leitura.nota} de 100.`), h("div", { class: "acoes" }, botao("Ver o que corrigir", () => ir("site"), "claro")));
    const erro = falha(), c = campo("site", "Endereço do site", { inputmode: "url", autocapitalize: "none", spellcheck: "false", maxlength: "200", placeholder: "seunegocio.com.br" });
    return h("section", { class: "faixa" }, h("form", { class: "pilha", novalidate: "", onsubmit: (e) => { e.preventDefault(); const site = L.siteNoTexto(c.querySelector("input").value); if (!site) { erro.textContent = "Digite só o endereço do site, como seunegocio.com.br."; return; } comSite(site); } },
      h("h2", null, "Já tem um site?"), h("p", null, "Lemos o seu site como uma busca lê, damos uma nota e mostramos o que corrigir primeiro."), c, erro, h("button", { type: "submit", class: "botao claro" }, "Ler meu site")));
  }

  function bloqueada() {
    mostrar("Categoria não atendida", h("div", { class: "miolo estreito pilha" }, h("h1", null, "Ainda não atendemos esse tipo de negócio"),
      h("p", null, "Saúde, advocacia, serviços financeiros, bebidas e algumas outras áreas têm regras próprias de propaganda. Por isso não fazemos o teste nem a página para elas."),
      botao("Testar outro serviço", () => ir("inicio"), "claro")));
  }

  // ---------- Perguntas para montar a página ----------
  function pagina() {
    if (!estado.pagina) {
      const t = estado.teste;
      estado.pagina = { nome: t.nome, cidade: t.cidade, bairro: t.bairro, categoria: t.categoria, servicos: [t.servico, ...(t.servicos || []).filter((x) => L.normalizar(x) !== L.normalizar(t.servico))].slice(0, 5).map((nome) => ({ nome, preco: null })), atendimento: [], endereco: t.rua || "", horario: { dias: [0, 1, 2, 3, 4], abre: "09:00", fecha: "18:00" }, whatsapp: t.whatsapp || "", confirmado: false, instagram: t.instagram || "", elogio: "", cor: "azul", principal: 0, textos: null };
      contar("Prévia iniciada");
    }
    return estado.pagina;
  }
  const opcao = (tipo, nome, valor, rotulo, marcado) => h("label", { class: "opcao" }, h("input", { type: tipo, name: nome, value: String(valor), checked: marcado }), h("span", null, rotulo));
  const LUGARES = [["endereco", "No meu endereço"], ["casa", "Na casa do cliente"], ["entrega", "Faço entrega"], ["online", "Só online"]];
  const CORES = [["azul", "Azul"], ["vinho", "Vinho"], ["mata", "Verde"], ["sol", "Amarelo"]];
  const marcados = (f, nome) => [...f.querySelectorAll(`input[name=${nome}]:checked`)].map((i) => i.value);

  function montar(n) {
    const t = estado.teste;
    if (!t || !t.respostas || !C.categorias[t.categoria]) return ir("inicio");
    const p = pagina(), erro = falha();
    const passos = [
      { titulo: "Quais serviços você faz?", corpo: () => {
        const nomes = [...new Set([...p.servicos.map((s) => s.nome), ...C.categorias[p.categoria].sugestoes])];
        return [h("div", { class: "opcoes" }, nomes.map((s) => opcao("checkbox", "servicos", s, s, p.servicos.some((x) => x.nome === s)))),
          campo("outro", "Outro serviço", { maxlength: "60" }, "Pode usar o ditado do teclado do celular.")];
      }, guardar: (f) => {
        const nomes = marcados(f, "servicos"), outro = f.outro.value.trim();
        if (outro) nomes.push(outro);
        if (!nomes.length) return "Escolha pelo menos um serviço.";
        if (nomes.some((s) => L.acharCategoria(s) === "bloqueada")) return "Um desses serviços é de uma área que ainda não atendemos.";
        p.servicos = [...new Set(nomes)].map((s) => ({ nome: s, preco: (p.servicos.find((x) => x.nome === s) || {}).preco ?? null }));
      } },
      { titulo: "Onde você atende?", corpo: () => [h("div", { class: "opcoes" }, LUGARES.map(([v, r]) => opcao("checkbox", "atendimento", v, r, p.atendimento.includes(v)))),
        campo("endereco", "Endereço para mostrar na página", { value: p.endereco, maxlength: "120" }, "Preencha só se você atende no seu endereço e quer mostrar. Senão, deixe vazio.")],
      guardar: (f) => {
        const a = marcados(f, "atendimento");
        if (!a.length) return "Escolha pelo menos uma opção.";
        if (a.includes("online") && a.length > 1) return "“Só online” não combina com as outras opções.";
        p.atendimento = a; p.endereco = a.includes("endereco") ? f.endereco.value.trim() : "";
      } },
      { titulo: "Quais são seus dias e horários?", corpo: () => [h("div", { class: "opcoes" }, L.DIAS.map((d, i) => opcao("checkbox", "dias", i, d, p.horario.dias.includes(i)))),
        h("div", { class: "lado" }, campo("abre", "Abre", { type: "time", value: p.horario.abre }), campo("fecha", "Fecha", { type: "time", value: p.horario.fecha }))],
      guardar: (f) => {
        const dias = marcados(f, "dias").map(Number);
        if (!dias.length || !f.abre.value || !f.fecha.value) return "Escolha os dias e os dois horários.";
        if (f.abre.value >= f.fecha.value) return "O horário de fechar precisa ser depois do de abrir.";
        p.horario = { dias, abre: f.abre.value, fecha: f.fecha.value };
      } },
      { titulo: "Como o cliente fala com você?", corpo: () => {
        const ver = h("span", null), caixa = h("input", { type: "checkbox", id: "confirmo", checked: p.confirmado });
        const zap = campo("whatsapp", "WhatsApp com DDD", { type: "tel", inputmode: "tel", autocomplete: "tel-national", value: p.whatsapp, placeholder: "11 91234-5678" });
        const entrada = zap.querySelector("input");
        const mostra = () => { ver.textContent = L.whatsappValido(entrada.value) ? `${L.mostrarWhatsapp(entrada.value)} está certo` : "O número está certo"; };
        entrada.addEventListener("input", () => { caixa.checked = false; mostra(); }); mostra();
        return [zap, h("label", { class: "confere" }, caixa, ver), campo("instagram", "@ do Instagram", { value: p.instagram, autocapitalize: "none", maxlength: "60" }, "Vira só um link. Nunca pedimos sua senha.")];
      }, guardar: (f) => {
        if (!L.whatsappValido(f.whatsapp.value)) return "Confira o número: DDD e 9 dígitos, começando com 9.";
        if (!f.confirmo.checked) return "Marque a caixa para confirmar que o número está certo.";
        const ig = L.arroba(f.instagram.value);
        if (ig && !/^[a-z0-9._]{1,30}$/.test(ig)) return "O @ só pode ter letras, números, ponto e sublinhado.";
        p.whatsapp = L.digitos(f.whatsapp.value); p.confirmado = true; p.instagram = ig;
      } },
      { titulo: "Escolha fotos do seu trabalho", corpo: () => {
        const lista = h("div", { class: "miniaturas" });
        const ver = () => lista.replaceChildren(...fotos.map((s, i) => h("div", null, h("img", { src: s, alt: `Foto ${i + 1}` }), h("button", { type: "button", "aria-label": `Tirar foto ${i + 1}`, onclick: () => { fotos.splice(i, 1); p.principal = 0; ver(); doPerfil && doPerfil.lastChild.replaceWith(escolherFotos(trazidas, fotos, () => { p.principal = 0; ver(); })); } }, "Tirar"))));
        ver();
        const trazidas = perfil?.disponiveis?.length ? perfil.disponiveis : t.disponiveis || [], doPerfil = trazidas.length > 0 && h("div", { class: "pilha" }, h("h2", null, t.site ? "Do seu site" : "Do seu Instagram"), escolherFotos(trazidas, fotos, () => { p.principal = 0; ver(); }));
        const arquivo = campo("arquivos", trazidas.length ? "Ou do seu aparelho" : "Fotos", { type: "file", accept: "image/jpeg,image/png,image/webp,image/heic", multiple: true, onchange: async (e) => {
          erro.textContent = ""; const problemas = [];
          for (const a of [...e.target.files]) {
            if (fotos.length >= C.fotos.maximo) { problemas.push(`O limite é ${C.fotos.maximo} fotos.`); break; }
            try { fotos.push(await prepararFoto(a)); } catch (x) { problemas.push(`${a.name}: ${x.message}`); }
          }
          e.target.value = ""; erro.textContent = problemas.join(" "); ver();
        } }, `De ${C.fotos.minimo} a ${C.fotos.maximo} fotos. A localização é removida. Ao recarregar esta tela, escolha as fotos de novo.`);
        return [doPerfil, arquivo, lista, EXEMPLOS[p.categoria] && (info.demonstracao || info.estatico) && botao("Usar fotos de exemplo", async () => { erro.textContent = ""; try { fotos = await Promise.all(EXEMPLOS[p.categoria].map(fotoExemplo)); ver(); } catch { erro.textContent = "As fotos de exemplo não abriram. Tente de novo."; } }, "claro")];
      }, guardar: () => (fotos.length < C.fotos.minimo ? `Escolha pelo menos ${C.fotos.minimo} fotos.` : null) },
      { titulo: "Quer mostrar o preço inicial?", opcional: true, corpo: () => p.servicos.map((s, i) => campo("preco" + i, s.nome, { inputmode: "decimal", placeholder: "R$", value: s.preco == null ? "" : L.mostrarPreco(s.preco) })),
        guardar: (f) => {
          const v = p.servicos.map((_, i) => L.lerPreco(f["preco" + i].value));
          if (v.some(Number.isNaN)) return "Escreva o preço só com números, como 80 ou 80,50.";
          p.servicos.forEach((s, i) => { s.preco = v[i]; });
        } },
      { titulo: "O que seus clientes sempre elogiam?", opcional: true, corpo: () => [campo("elogio", "Conte com suas palavras", { value: p.elogio, maxlength: "160" })], guardar: (f) => { p.elogio = f.elogio.value.trim(); } }
    ];
    const passo = passos[n - 1];
    if (!passo) return ir("montar-1");
    mostrar(passo.titulo, h("form", { class: "miolo estreito pilha", novalidate: "", onsubmit: (e) => {
      e.preventDefault();
      const problema = passo.guardar(e.target);
      if (problema) { erro.textContent = problema; return; }
      p.textos = null; salvar();
      ir(n < 7 ? `montar-${n + 1}` : "previa");
    } }, h("p", { class: "progresso" }, `Pergunta ${n} de 7${passo.opcional ? " (opcional)" : ""}`), h("h1", null, passo.titulo), passo.corpo(), erro,
      h("div", { class: "acoes" }, h("button", { class: "botao", type: "submit" }, n < 7 ? "Continuar" : "Ver minha página"),
        botao("Voltar", () => ir(n > 1 ? `montar-${n - 1}` : "resultado"), "claro"))));
  }

  // Redesenhar a imagem gera um arquivo novo, sem GPS nem outros dados da câmera.
  async function prepararFoto(arquivo) {
    if (arquivo.size > C.fotos.tamanhoMaximo) throw new Error("passa de 10 MB.");
    const tipo = L.tipoDaImagem([...new Uint8Array(await arquivo.slice(0, 16).arrayBuffer())]);
    if (!tipo) throw new Error("não é JPG, PNG, WebP ou HEIC.");
    let img;
    try { img = await createImageBitmap(arquivo, { imageOrientation: "from-image" }); }
    catch { throw new Error(tipo === "heic" ? "este navegador não abre HEIC. Envie em JPG." : "a imagem está com defeito."); }
    const k = Math.min(1, 1200 / Math.max(img.width, img.height));
    const c = h("canvas", { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.82);
  }
  const EXEMPLOS = { beleza: ["creme", "serum", "toalhas", "pedras", "esmaltes"] };
  async function fotoExemplo(nome) {
    const img = new Image(); img.src = `fotos/${nome}.jpg`; await img.decode();
    const c = h("canvas", { width: 900, height: 900 }); c.getContext("2d").drawImage(img, 0, 0, 900, 900); return c.toDataURL("image/jpeg", 0.85);
  }

  function previa() {
    const p = estado.pagina;
    if (!p || !p.confirmado) return ir(estado.teste ? "montar-1" : "inicio");
    if (fotos.length < C.fotos.minimo) return ir("montar-5");
    const fatos = { ...p, textos: null };
    if (!p.textos) {
      p.textos = L.criarTextos(fatos);
      if (L.numerosInventados(p.textos, fatos).length) p.textos.resumo = "";
      contar("Prévia concluída");
    }
    const T = p.textos, aviso = h("p", { role: "status", class: "dica" });
    const editavel = (tag, obj, chave, nome) => h(tag, { contenteditable: "plaintext-only", role: "textbox", "aria-label": nome, spellcheck: "true",
      onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } },
      onblur: (e) => { const v = e.target.textContent.trim(); if (v) { obj[chave] = v; salvar(); } else e.target.textContent = obj[chave]; } }, obj[chave]);
    const principal = h("img", { class: "principal", src: fotos[p.principal] || fotos[0], alt: `Trabalho de ${p.nome}` });
    const galeria = h("div", { class: "galeria" });
    const encher = () => { principal.src = fotos[p.principal] || fotos[0]; galeria.replaceChildren(...fotos.filter((_, i) => i !== p.principal).map((s) => h("img", { src: s, alt: `Trabalho de ${p.nome}`, loading: "lazy" }))); };
    encher();
    const site = h("article", { class: "site", "data-tipo": p.categoria, "data-cor": p.cor }, h("p", { class: "faixa-previa" }, "Prévia"),
      h("div", { class: "site-dentro" },
        h("section", { class: "cabeca" }, editavel("h1", p, "nome", "Nome do negócio"), editavel("p", T, "titulo", "O que faz e onde"), T.resumo && editavel("p", T, "resumo", "Resumo"),
          botao("Chamar no WhatsApp", () => { aviso.textContent = `Na página publicada, o botão abre a conversa com ${L.mostrarWhatsapp(p.whatsapp)}.`; }, "zap"), aviso),
        h("section", { class: "foto" }, principal),
        h("section", { class: "servicos-bloco" }, h("h2", null, "Serviços"), h("ul", { class: "servicos" }, p.servicos.map((s) => h("li", null, editavel("span", s, "nome", "Serviço"), s.preco != null && h("b", null, "a partir de " + L.mostrarPreco(s.preco))))),
          p.elogio && h("p", { style: "margin-top:1rem" }, "O que os clientes elogiam, segundo o próprio negócio: ", editavel("span", p, "elogio", "Elogio"))),
        h("section", { class: "galeria-bloco" }, h("h2", null, "Fotos"), galeria),
        h("section", { class: "regiao" }, h("h2", null, "Região e horários"), h("p", null, L.nomeDoLocal(p)), p.endereco && h("p", null, p.endereco), h("p", null, L.mostrarHorario(p.horario))),
        h("section", { class: "perguntas" }, h("h2", null, "Perguntas frequentes"), h("dl", null, T.perguntas.map((q) => [h("dt", null, q.p), editavel("dd", q, "r", q.p)]))),
        h("section", { class: "fim dica" }, p.instagram && h("p", null, "Instagram: @" + p.instagram), h("p", null, "Atualizada em " + data(Date.now())), h("p", null, `Feito com ${C.marca}`))));
    mostrar("Prévia da página",
      h("div", { class: "miolo estreito ajustes pilha" }, h("h2", null, "Confira sua página"), h("p", null, "Toque em um texto para corrigir."),
        h("fieldset", { onchange: (e) => { p.cor = e.target.value; site.dataset.cor = p.cor; salvar(); } }, h("legend", { class: "rotulo" }, "Cor"), h("div", { class: "opcoes" }, CORES.map(([v, r]) => opcao("radio", "cor", v, r, p.cor === v)))),
        h("fieldset", { onchange: (e) => { p.principal = Number(e.target.value); salvar(); encher(); } }, h("legend", { class: "rotulo" }, "Foto principal"), h("div", { class: "opcoes" }, fotos.map((_, i) => opcao("radio", "principal", i, `Foto ${i + 1}`, p.principal === i)))),
        botao("Mudar as respostas", () => ir("montar-1"), "claro")),
      site, h("div", { class: "barra" }, botao(`Publicar por ${L.mostrarPreco(C.precoMensalCentavos)} por mês`, () => { if (info.estatico || info.assinaturas === false) return ir("breve"); estado.publicar = true; salvar(); ir("guardar"); })));
  }

  function interesse() {
    const t = estado.teste;
    if (!t || !t.token) return ir("inicio");
    const erro = falha(), email = campo("email", "Seu e-mail", { type: "email", autocomplete: "email" }), aceito = h("input", { type: "checkbox" }), b = h("button", { class: "botao", type: "submit" }, "Entrar na lista");
    mostrar("Lista de espera", h("form", { class: "miolo estreito pilha", novalidate: "", onsubmit: (e) => { e.preventDefault(); enviando(b, erro, async () => {
      await api("interesses", { token: t.token, nome: t.nome, email: email.querySelector("input").value, aceito: aceito.checked });
      mostrar("Lista de espera", h("div", { class: "miolo estreito pilha" }, h("h1", null, "Você está na lista"), h("p", null, t.categoria === "outra" ? "Vamos escrever quando esse tipo de negócio puder montar página." : "Vamos escrever quando as assinaturas abrirem."), botao("Voltar ao início", () => ir("inicio"), "claro")));
    }); } }, h("h1", null, "Entre na lista de espera"), h("p", null, t.categoria === "outra" ? "Avisaremos quando esse tipo de negócio puder montar página." : "Avisaremos quando as assinaturas abrirem."), email, h("label", { class: "confere" }, aceito, h("span", null, "Aceito receber esse aviso por e-mail.")), erro, b));
  }

  // ---------- Conta, publicação e pagamento ----------
  function entrarConta(depois) {
    const erro = falha(), email = campo("email", "Seu e-mail", { type: "email", autocomplete: "email" }), b = h("button", { class: "botao", type: "submit" }, "Receber código");
    const pedirCodigo = (para) => {
      const e2 = falha(), c = campo("codigo", "Código de 6 números", { inputmode: "numeric", autocomplete: "one-time-code", maxlength: "6" }), b2 = h("button", { class: "botao", type: "submit" }, "Entrar");
      mostrar("Código", h("form", { class: "miolo estreito pilha", novalidate: "", onsubmit: (e) => { e.preventDefault(); enviando(b2, e2, async () => { await api("conta/entrar", { email: para, codigo: c.querySelector("input").value }); topo(true); depois(); }); } },
        h("h1", null, "Digite o código"), h("p", null, `Enviamos para ${para}. Ele vale por 10 minutos.`), info.demonstracao && h("p", { class: "dica" }, "Sem o envio de e-mail ligado, o código aparece na administração, em “E-mails”, quando o envio está desligado."), c, e2, h("div", { class: "acoes" }, b2, botao("Usar outro e-mail", () => entrarConta(depois), "claro"))));
    };
    mostrar("Entrar", h("form", { class: "miolo estreito pilha", novalidate: "", onsubmit: (e) => { e.preventDefault(); const para = email.querySelector("input").value.trim().toLowerCase(); enviando(b, erro, async () => { await api("conta/codigo", { email: para }); pedirCodigo(para); }); } },
      h("h1", null, location.hash === "#guardar" ? "Guarde sua página" : "Entre na sua conta"), h("p", null, "Não tem senha. Enviamos um código para o seu e-mail."), email, erro, b));
  }
  const topo = (dentro) => { document.getElementById("entrar").textContent = dentro ? "Meu painel" : "Entrar"; };
  // Leva a prévia feita sem conta para o servidor. Uma foto que falhar não perde as outras.
  async function guardar() {
    const p = estado.pagina;
    if (!estado.publicar || !p) return ir("painel");
    let n; try { n = await api("painel"); } catch (e) { if (e.status === 401) return entrarConta(() => ir("guardar")); return problema(e); }
    if (location.hash !== "#guardar") return;
    if (!n.vazio) { estado.publicar = false; salvar(); return mostrar("Você já tem página", h("div", { class: "miolo estreito pilha" }, h("h1", null, "Você já tem uma página"), h("p", null, "Cada conta tem uma página. Para mudar textos e fotos, use o painel."), botao("Abrir o painel", () => ir("painel")))); }
    if (fotos.length < C.fotos.minimo) return ir("montar-5");
    const st = h("p", { role: "status" }, "Guardando os textos"); mostrar("Guardando", h("div", { class: "miolo estreito pilha" }, h("h1", null, "Guardando sua página"), st));
    try {
      await api("pagina", { token: estado.teste.token, pagina: p });
      let falhou = 0; for (let i = 0; i < fotos.length; i++) { st.textContent = `Guardando a foto ${i + 1} de ${fotos.length}`; try { await api("foto", { foto: fotos[i] }); } catch { falhou++; } }
      estado.publicar = false; estado.pagina = null; fotos = []; salvar(); ir(falhou ? "pagina" : "assinar");
    } catch (e) { problema(e); }
  }
  const problema = (e) => mostrar("Algo falhou", h("div", { class: "miolo estreito pilha" }, h("h1", null, "Não deu certo agora"), h("p", null, e.message), botao("Tentar de novo", desenhar), botao("Voltar à prévia", () => ir("previa"), "claro")));

  function assinar() {
    const erro = falha(), b = h("button", { class: "botao", type: "submit" }, "Continuar"), cx = (id, ...t) => h("label", { class: "confere" }, h("input", { type: "checkbox", id }), h("span", null, t));
    const dados = h("div", { class: "pilha" }, h("p", null, "Você paga o primeiro período e autoriza os próximos uma vez só, no aplicativo do banco. Dá para desligar quando quiser."),
      campo("pagador", "Nome de quem vai pagar", { autocomplete: "name", maxlength: "100" }), campo("documento", "CPF ou CNPJ de quem vai pagar", { maxlength: "20", autocomplete: "off" }, "O Pix Automático exige. Enviamos ao Asaas e não guardamos."));
    const cartao = h("p", { hidden: true }, "O pagamento acontece na tela do Asaas. Não vemos os dados do seu cartão.");
    const trocar = (f) => { dados.hidden = f !== "pix"; cartao.hidden = f === "pix"; }; trocar(info.pix ? "pix" : "cartao");
    mostrar("Assinar", h("form", { class: "miolo estreito pilha", novalidate: "", onsubmit: (e) => { e.preventDefault(); const f = e.target; enviando(b, erro, async () => {
      const forma = info.pix ? marcados(f, "forma")[0] : "cartao";
      const r = await api("assinar", { plano: marcados(f, "plano")[0], forma, ...(forma === "pix" && { pagador: f.pagador.value, documento: f.documento.value }), termos: f.termos.checked, represento: f.represento.checked });
      forma === "pix" ? ir("pix") : r.url.startsWith(location.origin) ? ir("pagar") : location.assign(r.url);
    }); } },
      h("h1", null, "Coloque sua página no ar"), h("fieldset", null, h("legend", { class: "rotulo" }, "Plano"), h("div", { class: "opcoes" }, opcao("radio", "plano", "mensal", `${L.mostrarPreco(C.precoMensalCentavos)} por mês`, true), opcao("radio", "plano", "anual", `${L.mostrarPreco(C.precoAnualCentavos)} por ano`, false))),
      info.pix && h("fieldset", { onchange: (e) => trocar(e.target.value) }, h("legend", { class: "rotulo" }, "Como você quer pagar"), h("div", { class: "opcoes" }, opcao("radio", "forma", "pix", "Pix Automático", true), opcao("radio", "forma", "cartao", "Cartão", false))),
      dados, cartao, h("p", null, "Renova até você cancelar. Nos primeiros 7 dias, devolvemos tudo se você pedir."), cx("represento", "Eu represento este negócio e posso usar estas fotos."), cx("termos", "Li e aceito os ", h("a", { href: "/termos", target: "_blank" }, "termos"), " e a ", h("a", { href: "/privacidade", target: "_blank" }, "política de privacidade"), "."), erro, b));
  }
  async function telaPix() {
    const p = await api("pix");
    if (p.pago) return ir("painel");
    if (!p.copia) return mostrar("Pix", h("div", { class: "miolo estreito pilha" }, h("h1", null, p.expirado ? "Este Pix venceu" : "Nenhum Pix esperando"), h("p", null, "Se você acabou de pagar, espere um minuto e abra o painel."), botao("Gerar outro", () => ir("assinar")), botao("Abrir o painel", () => ir("painel"), "claro")));
    const quadro = h("div", { class: "qr" }), erro = falha(), espera = h("p", { role: "status" }, "Esperando o pagamento. Esta tela muda sozinha.");
    quadro.append(document.importNode(new DOMParser().parseFromString(p.svg, "image/svg+xml").documentElement, true)); quadro.firstChild.setAttribute("role", "img"); quadro.firstChild.setAttribute("aria-label", "QR Code do Pix");
    const vence = new Date(p.expira).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    mostrar("Pague com Pix", h("div", { class: "miolo estreito pilha" }, h("h1", null, "Pague e autorize no seu banco"), h("p", null, `${L.mostrarPreco(p.plano === "anual" ? C.precoAnualCentavos : C.precoMensalCentavos)}. Vale até ${vence}.`),
      h("h2", null, "Pagando neste celular"), h("p", null, "Copie o código e abra o Pix Copia e Cola no aplicativo do banco. Confira o valor e aceite os pagamentos automáticos."), kit.copiar(p.copia), h("h2", null, "Pagando em outro aparelho"), quadro, espera, erro,
      info.demonstracao && botao("Simular Pix pago", (e) => enviando(e.target, erro, async () => { await api("pagar-demonstracao", {}); ir("painel"); }), "claro")));
    while (location.hash === "#pix" && quadro.isConnected) {
      await new Promise((r) => setTimeout(r, 4000));
      if (location.hash !== "#pix" || !quadro.isConnected) return;
      try { const x = await api("pix"); erro.textContent = ""; if (x.pago) return ir("painel"); if (!x.copia) return telaPix(); }
      catch (e) { if (e.status === 401) return desenhar(); erro.textContent = "Sem conexão. Tentando de novo."; }
    }
  }
  function pagar() {
    const erro = falha();
    mostrar("Pagamento de teste", h("div", { class: "miolo estreito pilha" }, h("h1", null, "Pagamento de teste"), h("p", null, "Aqui abriria a tela do Asaas. Nenhum dinheiro é cobrado."), erro, botao("Simular pagamento aprovado", (e) => enviando(e.target, erro, async () => { await api("pagar-demonstracao", {}); ir("painel"); }))));
  }

  async function admin() {
    let d;
    try { d = await api("admin/painel"); } catch (e) { if (location.hash === "#admin") entrar(e.status === 401 ? "" : e.message); return; }
    if (location.hash === "#admin") painel(d);
  }
  function entrar(m) {
    const erro = falha(), c = campo("senha", "Senha", { type: "password", autocomplete: "current-password" }), b = h("button", { class: "botao", type: "submit" }, "Entrar");
    erro.textContent = m;
    mostrar("Administração", h("form", { class: "miolo estreito pilha", onsubmit: (e) => { e.preventDefault(); enviando(b, erro, async () => { await api("admin/entrar", { senha: c.querySelector("input").value }); await admin(); }); } },
      h("h1", null, "Administração"), h("p", null, "A senha aparece na janela do servidor quando ele liga."), c, erro, b));
  }
  function painel(d) {
    const erro = falha(), linha = (a, b) => h("tr", null, h("th", { scope: "row" }, a), h("td", null, b));
    const mudar = async (rota, x) => { try { painel(await api("admin/" + rota, x)); } catch (e) { if (e.status === 401) entrar(e.message); else erro.textContent = e.message; } };
    const cenarios = [["nenhuma", "Não aparece"], ["uma", "Aparece em uma"], ["todas", "Aparece em todas"], ["talvez", "Nome parecido"], ["erro", "Uma pergunta falha"]];
    mostrar("Administração", h("div", { class: "miolo estreito pilha-larga" }, h("h1", null, "Administração"), erro,
      h("div", { class: "pilha" }, h("h2", null, d.pausado ? "Testes pausados" : "Testes ligados"), botao(d.pausado ? "Ligar os testes" : "Pausar os testes", () => mudar("ajustes", { pausado: !d.pausado }), "claro")),
      d.cenario && h("fieldset", { onchange: (e) => mudar("ajustes", { cenario: e.target.value }) }, h("legend", { class: "rotulo" }, "O que a IA falsa responde no próximo teste"), h("div", { class: "opcoes" }, cenarios.map(([v, r]) => opcao("radio", "cenario", v, r, d.cenario === v)))),
      d.problemas.length > 0 && h("div", null, h("h2", null, "Precisa de atenção"), h("ul", { class: "andamento" }, d.problemas.map((x) => h("li", null, x)))),
      d.mensagens.length > 0 && h("div", null, h("h2", null, "Mensagens"), d.mensagens.map((x) => h("div", { class: "passo pilha" }, h("h3", null, x.resposta), h("p", { style: "white-space:pre-line" }, `${data(x.criado_em)}\n${x.texto}`), h("div", { class: "acoes" }, botao("Apagar mensagem", () => { if (confirm("Apagar esta mensagem? Não dá para desfazer.")) mudar("apagar-mensagem", { id: x.id }); }, "claro"))))),
      d.denuncias.length > 0 && h("div", null, h("h2", null, "Denúncias"), d.denuncias.map((x) => h("div", { class: "passo pilha" }, h("p", null, `${x.slug}: ${x.motivo}. ${x.texto}`), h("div", { class: "acoes" }, botao("Suspender página", () => mudar("suspender", { id: x.negocio, suspenso: true }), "claro"), botao("Marcar como resolvida", () => mudar("resolver", { id: x.id }), "claro"))))),
      h("div", null, h("h2", null, "Clientes"), d.clientes.length ? d.clientes.map((x) => h("div", { class: "passo pilha" }, h("h3", null, x.nome), h("p", null, `${x.email}. ${x.suspenso ? "Suspensa" : x.revisao ? "Em revisão" : x.noAr ? "No ar" : "Fora do ar"} (${x.estado.replace("_", " ")})`), h("div", { class: "acoes" }, h("a", { class: "botao claro", href: x.noAr ? x.endereco : x.previa, target: "_blank", rel: "noopener" }, "Ver página"), x.revisao && botao("Aprovar", () => mudar("aprovar", { id: x.id })), botao(x.suspenso ? "Liberar" : "Suspender", () => mudar("suspender", { id: x.id, suspenso: !x.suspenso }), "claro")))) : h("p", null, "Nenhum cliente ainda.")),
      d.emails && h("div", null, h("h2", null, "E-mails"), h("p", null, "O envio está desligado. As mensagens ficam só aqui."), d.emails.map((x) => h("details", null, h("summary", null, `${x.assunto} (${x.para})`), h("p", { style: "white-space:pre-line" }, x.texto)))),
      h("div", null, h("h2", null, "Funil"), h("table", { class: "tabela" }, h("tbody", null, d.funil.map(([n, x]) => linha(n, String(x)))))),
      h("div", null, h("h2", null, "Custo das últimas 24 horas"), h("p", null, `${L.mostrarPreco(d.gasto)} de ${L.mostrarPreco(d.limite)}, ${d.cenario ? "valor simulado" : "estimativa pelos preços da OpenAI"}.${d.gasto >= d.limite * 0.8 ? " Já passou de 80% do limite." : ""}`)),
      h("div", null, h("h2", null, "Lista de espera"), d.interesses.length ? h("table", { class: "tabela" }, h("tbody", null, d.interesses.map((i) => linha(`${i.negocio}: ${i.email} (${i.tipo})`, botao("Apagar", () => { if (confirm("Apagar este pedido? Não dá para desfazer.")) mudar("apagar-pedido", { id: i.id }); }, "claro"))))) : h("p", null, "Nenhum pedido ainda.")),
      botao("Sair", async () => { await api("admin/sair", {}).catch(() => {}); ir("inicio"); }, "claro")));
  }

  const kit = { h, api, botao, campo, falha, mostrar, ir, enviando, opcao, marcados, prepararFoto, LUGARES, CORES, esquecer: () => { estado = vazio(); fotos = []; salvar(); topo(false); } }, telas = window.PAINEL(kit);
  async function doPainel(r) {
    try { const n = await api("painel"); if (location.hash === "#" + r) telas[r](n); }
    catch (e) { if (location.hash === "#" + r) e.status === 401 ? entrarConta(() => ir(r)) : problema(e); }
  }
  async function abrirTeste(token) {
    try { estado.teste = await api("testes/" + token); salvar(); ir(estado.teste.estado === "pronto" ? "resultado" : "teste"); }
    catch (e) { mostrar("Teste não encontrado", h("div", { class: "miolo estreito pilha" }, h("h1", null, "Não achamos este teste"), h("p", null, e.message), botao("Fazer um teste novo", () => ir("inicio")))); }
  }
  const cena = window.INICIO({ h, botao, falha, mostrar, entrar: comArroba, entrarSite: comSite });
  const inicio = () => { parar = cena(); };
  function desenhar() {
    const r = location.hash.slice(1) || "inicio";
    if (r.startsWith("montar-")) return montar(Number(r.slice(7)));
    if (!info.estatico && r.startsWith("teste-")) return abrirTeste(r.slice(6));
    if (!info.estatico && r === "teste") { if (!estado.teste || !estado.teste.token) return ir("inicio"); andamento(estado.teste.perguntas, estado.teste.respostas.length); return acompanhar(); }
    if (info.estatico && (Object.hasOwn(telas, r) || ["pix", "assinar", "pagar", "guardar", "admin", "interesse", "teste"].includes(r) || r.startsWith("teste-"))) return ir("inicio");
    if (info.assinaturas === false && (Object.hasOwn(telas, r) || ["pix", "assinar", "pagar", "guardar"].includes(r))) return ir("breve");
    if (Object.hasOwn(telas, r)) return doPainel(r);
    if (r === "pix") return telaPix().catch((e) => (e.status === 401 ? entrarConta(() => ir(r)) : problema(e)));
    if (["assinar", "pagar"].includes(r)) return api("painel").then((n) => (n.vazio ? ir("painel") : location.hash === "#" + r && (r === "assinar" ? assinar() : pagar()))).catch((e) => (e.status === 401 ? entrarConta(() => ir(r)) : problema(e)));
    const f = { inicio, perfil: telaPerfil, site: telaSite, perguntar, breve: emBreve, resultado, bloqueada, previa, interesse, admin, guardar };
    (Object.hasOwn(f, r) ? f[r] : inicio)();
  }
  document.getElementById("marca").textContent = C.marca;
  window.addEventListener("hashchange", desenhar);
  if (estado.teste && !estado.teste.token) estado = vazio();
  contar("Visita");
  document.querySelectorAll("[data-ir]").forEach((b) => b.addEventListener("click", () => document.getElementById(b.dataset.ir)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })));
  document.getElementById("testar").addEventListener("click", () => { if (document.body.classList.contains("capa")) { scrollTo({ top: 0, behavior: "smooth" }); document.getElementById("arroba").focus({ preventScroll: true }); } else ir("inicio"); });
  if (info.estatico) { document.getElementById("entrar").hidden = true; document.getElementById("rodape").hidden = true; desenhar(); }
  else api("inicio").then((x) => { info = { ...x, estatico: false }; topo(x.conta); document.getElementById("entrar").hidden = x.assinaturas === false; }).catch(() => {}).finally(desenhar);
})();
