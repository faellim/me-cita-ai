// Página inicial: as aspas que se fecham no nome, os posts que viram página, as frentes, o número do mês e o preço.
window.INICIO = function (K) {
  "use strict";
  const { h, botao, falha, mostrar, entrar, entrarSite } = K, C = window.CONFIG, L = window.LOGICA;
  const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), suave = (k) => { k = lim(k); return k * k * (3 - 2 * k); }, entre = (a, b, k) => a + (b - a) * k;
  const calma = matchMedia("(prefers-reduced-motion: reduce)");
  const titulo = (t, tag = "h2") => h(tag, { class: "sobe", "aria-label": t }, t.split(" ").map((p, i) => [h("span", { "aria-hidden": "true", style: `--i:${i}` }, h("span", null, p)), " "]));

  return function inicio() {
    // ---------- 1. Entre aspas ----------
    const erro = falha(), limpo = (c) => L.siteNoTexto(c.value) || L.arroba(c.value);
    // Um campo só, para @ ou site. O resto a próxima tela já traz preenchido.
    const entrada = (id, aviso) => {
      const campo = h("input", { id, name: id, type: "text", inputmode: "email", placeholder: "@voce ou site.com.br", maxlength: "200", autocomplete: "off", autocapitalize: "none", spellcheck: "false", enterkeyhint: "go" });
      const form = h("form", { class: "busca", novalidate: "", onsubmit: (e) => {
        e.preventDefault(); const site = L.siteNoTexto(campo.value), a = L.arroba(campo.value); aviso.textContent = "";
        if (site) return entrarSite(site);
        if (!L.arrobaValido(a)) { aviso.textContent = a ? "Não reconhecemos. Escreva o @ do Instagram ou o endereço do site, como seusite.com.br." : "Digite o seu @ do Instagram ou o endereço do seu site."; campo.focus(); return; }
        entrar(a);
      } }, h("div", { class: "parte" }, h("label", { for: id }, "Seu @ ou seu site"), h("div", { class: "com-arroba" }, campo)), h("button", { class: "botao cor", type: "submit" }, "Testar grátis"));
      return { form, campo };
    };
    const topo = entrada("arroba", erro), form = topo.form;
    const sem = h("button", { class: "sem-insta", type: "button", onclick: () => entrar("") }, "Não tenho nenhum dos dois");
    const tela = h("canvas", { class: "liquido", "aria-hidden": "true" }), dito = h("span", null, "seu negócio"), citado = h("p", { class: "citado vazio", "aria-hidden": "true" }, dito);
    const fala = h("div", { class: "abre-fala" }, h("h1", null, "Quando perguntam pra IA, ela cita você?"), form, erro, sem);
    const legenda = h("p", { class: "abre-fim" }, "Ser indicado é aparecer entre aspas na resposta. Para isso, a IA precisa achar uma página sua. Quem só tem Instagram dá pouco para ela ler.");
    const palco = h("div", { class: "palco" }, tela, fala, citado, legenda), abre = h("section", { class: "abre" }, palco);

    // ---------- 2. O post vira página ----------
    // Cada foto: onde está na grade do Instagram e onde vai parar na página. x, y, largura, altura em 560 x 720.
    const FOTOS = ["serum", "blush", "toalhas", "rolo", "creme", "esmaltes", "cera", "espelho", "pedras"], FIM = { 4: [0, 0, 560, 262] }; let g = 0;
    const pecas = FOTOS.map((f, i) => {
      const de = [6 + (i % 3) * 184, 96 + Math.floor(i / 3) * 184, 180, 180], para = FIM[i] || ((n) => [24 + (n % 4) * 130, 520 + Math.floor(n / 4) * 130, 122, 122])(g++);
      return { de, para, atraso: i === 4 ? 0 : .12 + ((i * 5) % 9) / 9 * .3, el: h("img", { src: `fotos/${f}.jpg`, alt: "", width: "900", height: "900", loading: "lazy" }) };
    });
    const perfilNome = h("b", null, "esteticalia"), paginaNome = h("b", { class: "pronta-nome" }, "Estética Lia");
    const perfil = h("div", { class: "perfil" }, h("i"), h("div", null, perfilNome, h("span", null, "Agenda no direct")));
    const pagina = h("div", { class: "pronta" }, paginaNome, h("span", null, "Clínica de estética em Campinas, Cambuí"), h("div", { class: "pronta-linha" }, h("span", null, "Design de sobrancelha"), h("b", null, "a partir de R$ 45")), h("div", { class: "pronta-linha" }, h("span", null, "Segunda a sábado"), h("b", null, "9h às 18h")), h("em", null, "Chamar no WhatsApp"));
    const folha = h("div", { class: "folha", role: "img", "aria-label": "Uma grade de fotos do Instagram se transforma em uma página com nome, preço, horário e botão de WhatsApp" }, perfil, pagina, pecas.map((p) => p.el));
    const moldura = h("div", { class: "folha-moldura" }, folha), CENAS = [["Suas fotos já estão prontas.", "Elas só estão presas no Instagram, onde o Google e as IAs quase não entram."], ["Você responde sete perguntas.", "Serviços, preço, horário, bairro, WhatsApp. Quase tudo é só tocar."], ["Pronto. Isso é uma página.", "Com nome, endereço próprio e botão de WhatsApp. Você não escreve texto nem mexe em site."]];
    const falas = CENAS.map(([a, b]) => h("div", { class: "vira-fala" }, h("h2", null, a), h("p", null, b)));
    const vira = h("section", { class: "vira", id: "vira" }, h("div", { class: "vira-palco" }, h("div", { class: "vira-falas" }, falas), moldura));

    // ---------- 2b. Já tem site: cada conserto muda o que dá para entender dele ----------
    const FALTAS = [
      ["Título", "Home", "Estética Lia, sobrancelha e depilação em Campinas", 21],
      ["Contato", "Fale conosco", "Cambuí, Campinas. Chamar no WhatsApp", 17],
      ["Serviços", "Confira nossos tratamentos", "Design de sobrancelha R$ 45. Depilação R$ 60.", 14]
    ], feitos = [false, false, false], notaLer = h("b", { class: "gigante" }), entende = h("p", { class: "entende" }); let notaVista = 0, notaIndo = 0;
    const consertos = FALTAS.map(([nome, antes, depois], i) => h("button", { type: "button", role: "switch", "aria-checked": "false", "aria-label": `${nome}: ${antes}. Corrigir`, onclick: () => consertar(i, !feitos[i]) }, h("span", null, h("s", null, antes), h("b", null, depois)), h("i", { "aria-hidden": "true" })));
    const consertar = (i, sim) => {
      if (i >= 0) { feitos[i] = sim; consertos[i].setAttribute("aria-checked", String(sim)); }
      const [a, b, c] = feitos, alvo = 38 + FALTAS.reduce((n, f, k) => n + (feitos[k] ? f[3] : 0), 0), de = notaVista, t0 = performance.now();
      entende.textContent = !a && !b && !c ? "É um site. Não dá para saber de quem é, o que faz nem onde fica." : `${a ? "A Estética Lia" : "Um negócio"} ${c ? "faz sobrancelha a R$ 45 e depilação a R$ 60" : a ? "faz sobrancelha e depilação" : "que não diz o que faz"}${b ? `${c || a ? "," : " fica"} no Cambuí, em Campinas, e atende pelo WhatsApp` : a ? ", em Campinas" : ""}.`;
      cancelAnimationFrame(notaIndo); const passo = (t) => { const k = calma.matches ? 1 : lim((t - t0) / 600); notaVista = Math.round(entre(de, alvo, 1 - (1 - k) ** 3)); notaLer.textContent = notaVista; if (k < 1) notaIndo = requestAnimationFrame(passo); }; notaLer.textContent = alvo; notaIndo = requestAnimationFrame(passo);
    };
    const ler = h("section", { class: "ler", id: "ler" }, h("div", { class: "ler-topo" }, titulo("Já tem site? Toque no que falta."), h("p", null, "Lemos o seu como uma busca lê, tiramos nome, serviços, contato e fotos e mostramos o que corrigir primeiro.")),
      h("div", { class: "ler-palco" }, h("div", { class: "navegador" }, h("p", { class: "navegador-barra" }, "esteticalia.com.br"), h("img", { src: "fotos/espelho.jpg", alt: "", loading: "lazy", width: "900", height: "900" }), consertos),
        h("div", { class: "ler-lado", "aria-live": "polite" }, notaLer, h("span", { class: "numero-de" }, "de 100 na leitura do exemplo"), h("p", { class: "ler-rotulo" }, "O que dá para entender desse site:"), entende)));
    consertar(-1);

    // ---------- 3. O que faz ----------
    const citou = h("span", null, "você");
    const balao = (t, s) => h("div", { class: "balao" }, h("span", null, t), h("b", { class: s ? "sim" : "" }, s ? ["Citou ", citou] : "Não citou"));
    const FRENTES = [
      ["Teste", "Fazemos à IA as três perguntas que o seu cliente faria e mostramos quem ela citou.", h("div", { class: "baloes" }, balao("Qual a melhor clínica de estética em Campinas?", 0), balao("Quem faz sobrancelha no Cambuí?", 0), balao("Depilação perto de mim?", 1))],
      ["Página", "Montada com as suas respostas e fotos, no jeito do seu tipo de negócio. Você troca tudo pelo celular.", h("img", { src: "fotos/pedras.jpg", alt: "", loading: "lazy", width: "900", height: "900" })],
      ["Google", "Mostramos passo a passo como criar o seu perfil no Google e pedir avaliação com um QR Code.", h("ol", { class: "checados" }, ["Perfil criado", "Endereço confirmado", "Fotos e horário", "Primeira avaliação"].map((x, i) => h("li", { class: i < 3 ? "ok" : "" }, x)))],
      ["Resumo", "Todo mês, um e-mail curto: quantas pessoas chamaram, o que a IA respondeu e um próximo passo.", h("div", { class: "resumo" }, h("b", null, "23"), h("span", null, "pessoas clicaram no seu WhatsApp"))]
    ];
    const abas = FRENTES.map(([t, d, fig], i) => { const a = h("article", { class: "frente" }, h("button", { type: "button", "aria-expanded": String(i === 0), onclick: () => abrir(i) }, t), h("div", { class: "frente-corpo" }, h("div", { class: "frente-figura" }, fig), h("p", null, d))); a.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && innerWidth > 900) abrir(i); }); return a; });
    const abrir = (n) => abas.forEach((a, i) => { a.classList.toggle("aberta", i === n); a.firstChild.setAttribute("aria-expanded", String(i === n)); }); abrir(0);
    const faz = h("section", { class: "faz", id: "faz" }, titulo("Quatro coisas. Você só aprova."), h("div", { class: "frentes" }, abas));

    // ---------- 4. O número do mês ----------
    const MESES = [["Março", 4, "Página nova. O primeiro mês costuma ser parado mesmo."], ["Abril", 11, "O link na bio do Instagram trouxe quase todo mundo."], ["Maio", 19, "Dia das Mães. O dia de cuidados foi para o topo da página."], ["Junho", 9, "Caiu. A gente avisa quando cai e mostra o que mudar."], ["Julho", 16, "O perfil no Google começou a mandar gente."], ["Agosto", 23, "Primeira vez que a IA citou o negócio no teste do mês."]];
    const X = (i) => 40 + i * 184, Y = (n) => 250 - n * 9, pts = MESES.map((m, i) => [X(i), Y(m[1])]);
    const curva = pts.map((p, i) => (i ? `C${pts[i - 1][0] + 80} ${pts[i - 1][1]} ${p[0] - 80} ${p[1]} ${p[0]} ${p[1]}` : `M${p[0]} ${p[1]}`)).join("");
    const graf = h("div", { class: "curva", "aria-hidden": "true" }); graf.innerHTML = `<svg viewBox="0 0 1000 290" preserveAspectRatio="none"><path d="${curva}L960 290L40 290Z" class="area"/><path d="${curva}" class="traco" vector-effect="non-scaling-stroke"/></svg><i></i>`;
    const numero = h("b", { class: "gigante" }), mes = h("p", { class: "mes" }), recado = h("p", { class: "recado" }), ponto = graf.lastChild; let mostrado = 0, contando = 0;
    const reguaMes = h("input", { type: "range", min: "0", max: "5", step: "1", value: "5", "aria-label": "Mês do exemplo", oninput: () => irMes(+reguaMes.value) });
    const irMes = (i) => {
      const [m, n, r] = MESES[i], de = mostrado, t0 = performance.now(); mes.textContent = `${m}, no exemplo`; recado.textContent = r; reguaMes.setAttribute("aria-valuetext", `${m}: ${n} pessoas`);
      ponto.style.left = pts[i][0] / 10 + "%"; ponto.style.top = pts[i][1] / 2.9 + "%"; graf.style.setProperty("--ate", pts[i][0] / 10 + "%"); cancelAnimationFrame(contando);
      const passo = (t) => { const k = calma.matches ? 1 : lim((t - t0) / 500); mostrado = Math.round(entre(de, n, 1 - (1 - k) ** 3)); numero.textContent = mostrado; if (k < 1) contando = requestAnimationFrame(passo); }; numero.textContent = n; contando = requestAnimationFrame(passo);
    };
    const mesSec = h("section", { class: "numero" }, h("div", { class: "numero-topo" }, titulo("O que conta é gente chamando."), h("div", { class: "numero-lado" }, mes, recado)), h("div", { class: "numero-palco" }, h("div", null, numero, h("span", { class: "numero-de" }, "pessoas clicaram no seu WhatsApp")), h("div", { class: "regua" }, graf, reguaMes, h("div", { class: "meses", "aria-hidden": "true" }, MESES.map((m) => h("span", null, m[0].slice(0, 3)))))));
    irMes(5);

    // ---------- 5. Preço ----------
    const valor = h("b", { class: "gigante" }), porque = h("p", { class: "preco-por" }), chave = (anual) => { valor.textContent = L.mostrarPreco(anual ? C.precoAnualCentavos : C.precoMensalCentavos); porque.textContent = anual ? `por ano. Dá ${L.mostrarPreco(Math.round(C.precoAnualCentavos / 12))} por mês.` : "por mês. Cancele quando quiser."; };
    const planos = h("div", { class: "chave", role: "radiogroup", "aria-label": "Plano" }, [["Mensal", false], ["Anual, 2 meses grátis", true]].map(([t, a]) => h("label", null, h("input", { type: "radio", name: "plano-ver", checked: !a, onchange: () => chave(a) }), h("span", null, t)))); chave(false);
    const preco = h("section", { class: "preco", id: "preco" }, h("div", { class: "preco-lado" }, titulo("Um plano só."), planos, valor, porque, botao("Começar pelo teste grátis", () => subir(), "cor")),
      h("ul", { class: "inclui" }, ["Página no ar, com as suas fotos", "Troca de texto, foto e preço pelo celular", "Guia do perfil no Google", "QR Code para pedir avaliação", "Contagem de quem clica no WhatsApp", "Resumo todo mês por e-mail", "Seu próprio domínio, se você tiver", "Tudo de volta em até 7 dias"].map((x) => h("li", null, x))));

    // ---------- 6. Dúvidas e fim ----------
    const duvida = (p, r) => h("details", null, h("summary", null, p), h("p", null, r));
    const duvidas = h("section", { class: "duvidas", id: "duvidas" }, titulo("Antes de você perguntar."), h("div", null,
      duvida("Preciso ter site?", "Não. A página é montada com o que você contar e com as suas fotos. E se você já tem site, lemos o seu, damos uma nota e mostramos o que corrigir primeiro."),
      duvida("Vocês garantem que a IA vai me citar?", "Não, e ninguém pode garantir. A IA decide sozinha. O que fazemos é deixar o seu negócio pronto para ser encontrado e mostrar, todo mês, o que mudou."),
      duvida("Vocês pedem a senha do meu Instagram?", "Nunca. Você só escreve o seu @ ou o seu site e escolhe as fotos."),
      duvida("E se eu cancelar?", "A página fica no ar até o fim do período pago. Nos primeiros 7 dias, devolvemos tudo."),
      duvida("Para quais negócios serve?", "Hoje, para beleza e estética, comida por encomenda e serviços na casa do cliente. Procedimento de saúde, como botox e preenchimento, tem regra própria de propaganda e ainda não atendemos. A leitura do site serve para qualquer negócio.")));
    const tela2 = h("canvas", { class: "liquido", "aria-hidden": "true" }), voce = h("p", { class: "citado", "aria-hidden": "true" }, h("span", null, "você")), erro2 = falha(), base = entrada("arroba-fim", erro2);
    const fim = h("section", { class: "fim-cena" }, tela2, voce, h("div", { class: "fim-fala" }, titulo("Coloca o seu @ ou site aí."), base.form, erro2));

    mostrar("Teste grátis", abre, vira, ler, faz, mesSec, preco, duvidas, fim);
    document.title = "MeCitaAí: quando perguntam pra IA, ela cita você?";
    const subir = () => { scrollTo({ top: 0, behavior: calma.matches ? "auto" : "smooth" }); topo.campo.focus({ preventScroll: true }); };
    K.testar = subir;

    // ---------- Movimento ----------
    const mouse = [0, 0]; let vivo = true, a1 = null, a2 = null, comecou = performance.now(), larguraTexto = 0;
    const nova = (c, o) => { try { const a = new window.Aspas(c, o); return a.ok ? a : null; } catch { return null; } };
    a1 = nova(tela, {}); document.body.classList.toggle("sem-3d", !a1);
    const medida = document.createElement("canvas").getContext("2d");
    const medirTexto = (t) => { medida.font = '600 100px "Instrument Sans", Arial'; return medida.measureText(t).width * .955 / 100; };
    // O nome aparece entre as aspas e no resto da página. No celular, nome comprido ocupa duas linhas.
    const linhas = (x) => { const w = x.split(" "); if (palco.clientWidth >= 760 || w.length < 2) return [x]; let m = [x], menor = Infinity; for (let i = 1; i < w.length; i++) { const d = [w.slice(0, i).join(" "), w.slice(i).join(" ")], l = Math.max(...d.map(medirTexto)); if (l < menor) { menor = l; m = d; } } return m; };
    let larguraFim = 0, duas = 1, duasFim = 1;
    const medirNomes = () => { const a = linhas(visto || "seu negócio"), b = linhas(visto || "você"); dito.textContent = a.join("\n"); voce.firstChild.textContent = b.join("\n"); duas = a.length; duasFim = b.length; larguraTexto = Math.max(...a.map(medirTexto)); larguraFim = Math.max(...b.map(medirTexto)); };
    let visto = "";
    const escrever = (de, para) => {
      const a = limpo(de); para.value = de.value; erro.textContent = ""; erro2.textContent = ""; visto = (L.siteNoTexto(a) ? L.nomeDoSite(a) : L.nomeDoArroba(a)).slice(0, 34); citado.classList.toggle("vazio", !visto); medirNomes();
      citou.textContent = visto || "você"; const bela = !visto || L.acharCategoria(L.servicoDoTexto(a) || a) === "beleza" || /estetic|beleza|beauty/.test(a); perfilNome.textContent = visto && bela ? a : "esteticalia"; paginaNome.textContent = visto && bela ? visto : "Estética Lia";
      for (const x of [a1, a2]) if (x) x.onda = Math.min(1, x.onda + .45); for (const f of [topo.form, base.form]) f.classList.toggle("cheio", !!L.siteNoTexto(a) || L.arrobaValido(a));
    };
    topo.campo.addEventListener("input", () => escrever(topo.campo, base.campo)); base.campo.addEventListener("input", () => escrever(base.campo, topo.campo)); medirNomes();
    document.fonts?.ready.then(() => { if (vivo) medirNomes(); });
    // Encaixa o texto entre as aspas e diz onde cada par fica.
    const encaixar = (el, W, cx, cy, teto, prop, larg, n = 1) => {
      const util = Math.min(W - (W < 760 ? 28 : 120), 1320), q = 1.36 * (prop += (n - 1) * .62), folga = .14, fs = Math.min(teto, util / (larg + 2 * (q + folga)));
      el.style.fontSize = fs + "px"; el.style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%)`;
      const d = (larg / 2 + folga + q / 2) * fs; return { esq: [cx - d, cy], dir: [cx + d, cy], alt: fs * prop };
    };
    const quadro = (t) => {
      if (!vivo) return; requestAnimationFrame(quadro);
      const H = innerHeight, r = abre.getBoundingClientRect(), par = calma.matches, m = par ? [0, 0] : mouse;
      if (r.bottom > 0) {
        const W = palco.clientWidth, alto = palco.clientHeight, p = lim(-r.top / Math.max(1, r.height - alto)), s = suave(p / .5), base = fala.offsetTop + fala.offsetHeight, livre = alto - base;
        fala.style.opacity = 1 - lim(p / .26); fala.style.transform = `translateY(${-p * 190}px)`; fala.style.visibility = p > .27 ? "hidden" : "";
        const cy = entre(base + livre * .5, alto * .42, s), pe = W < 760, prop = pe ? 1.15 : 1.4, e = encaixar(citado, W, W / 2, cy, entre(Math.min(livre * (duas > 1 ? .26 : .52), pe ? 84 : 150), pe ? 96 : 210, s), prop, larguraTexto, duas);
        const l = suave((p - .42) / .2); legenda.style.opacity = l; legenda.style.transform = `translateY(${(1 - l) * 40}px)`;
        if (a1) a1.quadro(par ? 0 : t, { ...e, forma: par ? 1 : suave((t - comecou - 150) / 1500) * (1 - suave((p - .86) / .3) * .5), mouse: m });
      }
      const q = vira.getBoundingClientRect();
      if (q.top < H && q.bottom > 0) {
        const p = lim(-q.top / Math.max(1, q.height - H)), k = lim((p - .12) / .62), W = moldura.clientWidth, esc = Math.min(W / 560, moldura.clientHeight / 850), cresce = suave((k - .1) / .5);
        folha.style.height = entre(654, 796, cresce) + "px";
        folha.style.transform = `translate(-50%,-50%) scale(${esc}) rotateY(${entre(-24, 0, suave(k)) + m[0] * 5}deg) rotateX(${entre(10, 0, suave(k)) - m[1] * 4}deg)`;
        for (const x of pecas) { const f = suave((k - x.atraso) / .55), [a, b, c, d] = x.de.map((n, i) => entre(n, x.para[i], f)), alto = Math.sin(f * Math.PI); x.el.style.cssText = `left:${a}px;top:${b}px;width:${c}px;height:${d}px;transform:translateZ(${alto * 150}px) rotate(${alto * (x.atraso * 40 - 9)}deg);border-radius:${entre(3, x === pecas[4] ? 0 : 14, f)}px;z-index:${alto > .02 ? 3 : 1}`; }
        perfil.style.opacity = 1 - lim(k / .25); const f = suave((k - .62) / .3); pagina.style.opacity = f; pagina.style.transform = `translateY(${(1 - f) * 26}px)`;
        const n = p < .3 ? 0 : p < .66 ? 1 : 2; falas.forEach((x, i) => x.classList.toggle("on", i === n));
      }
      const z = fim.getBoundingClientRect();
      if (z.top < H && z.bottom > 0) {
        if (!a2 && a2 !== false) a2 = nova(tela2, { cor: [.17, .07, .22], fundo: [1, .42, .16], luz: [1, .38, .30] }) || false;
        const W = fim.clientWidth, alto = fim.clientHeight, pe = W < 760, e = encaixar(voce, W, W / 2, alto * .36, Math.min(alto * .26, pe ? 100 : 230), 1.05, larguraFim, duasFim);
        if (a2) a2.quadro(par ? 0 : t, { ...e, forma: par ? 1 : suave((H - z.top) / z.height * 1.5 - .35), mouse: m });
      }
    };
    const mexer = (e) => { if (e.pointerType === "mouse") { mouse[0] = e.clientX / innerWidth * 2 - 1; mouse[1] = e.clientY / innerHeight * 2 - 1; } };
    const tocar = () => { if (a1) a1.onda = 1; }; palco.addEventListener("pointerdown", (e) => { if (!e.target.closest("form")) tocar(); });
    const girar = (e) => { if (e.gamma == null) return; mouse[0] = lim(e.gamma / 35, -1, 1); mouse[1] = lim((e.beta - 45) / 45, -1, 1); };
    const medir = new ResizeObserver(() => { medirNomes(); a1?.medir(); a2 && a2.medir(); }); medir.observe(palco); medir.observe(fim);
    const olho = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("on"); olho.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" }); document.querySelectorAll(".sobe").forEach((x) => olho.observe(x));
    const rolar = () => document.body.classList.toggle("rolou", scrollY > abre.offsetHeight - innerHeight * .9);
    addEventListener("pointermove", mexer, { passive: true }); addEventListener("scroll", rolar, { passive: true }); addEventListener("deviceorientation", girar); rolar();
    document.body.classList.add("capa"); requestAnimationFrame(quadro);
    return () => { vivo = false; medir.disconnect(); olho.disconnect(); a1?.soltar(); a2 && a2.soltar(); removeEventListener("pointermove", mexer); removeEventListener("scroll", rolar); removeEventListener("deviceorientation", girar); document.body.classList.remove("capa", "rolou"); };
  };
};
