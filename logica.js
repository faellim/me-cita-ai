// Regras sem tela: perguntas, comparação de nomes, limites e textos da página.
(function (raiz) {
  const CONFIG = typeof module !== "undefined" ? require("./config.js") : raiz.CONFIG;
  const LIGACAO = new Set(["a", "o", "as", "os", "e", "de", "da", "do", "das", "dos", "em"]);
  const COMUNS = new Set(["ltda", "me", "mei", "eireli", "salao", "loja", "atelie", "studio", "espaco", "servicos"]);

  const normalizar = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const singular = (p) => (p.length > 3 ? p.replace(/s$/, "") : p);
  const palavrasDe = (t) => normalizar(t).split(" ").filter(Boolean);
  const nucleo = (t) => {
    const todas = palavrasDe(t).filter((p) => !LIGACAO.has(p));
    const fortes = todas.filter((p) => !COMUNS.has(p));
    return [...new Set((fortes.length ? fortes : todas).map(singular))];
  };
  const digitos = (t) => String(t || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  const arroba = (t) => String(t || "").trim().toLowerCase()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/^@/, "").replace(/[/?].*$/, "");

  function separarLocal(texto) {
    const partes = String(texto || "").split(/,|\s-\s/).map((p) => p.trim()).filter(Boolean);
    return { cidade: partes[0] || "", bairro: partes[1] || "" };
  }
  const nomeDoLocal = ({ cidade, bairro }) => (bairro ? `${bairro}, ${cidade}` : cidade);
  const emLocal = ({ cidade, bairro }) => (bairro ? `no bairro ${bairro}, em ${cidade}` : `em ${cidade}`);

  function criarPerguntas({ servico, cidade, bairro }) {
    const s = servico.trim().toLowerCase();
    const local = nomeDoLocal({ cidade, bairro });
    return [
      `Quem faz ${s} ${emLocal({ cidade, bairro })}?`,
      `Me indique alguém que faça ${s} em ${cidade} e atenda pelo WhatsApp.`,
      `Quem é bem avaliado para ${s} perto de ${local}?`
    ];
  }
  // O nome do negócio não pode ir na pergunta: isso falsearia o teste.
  function perguntaContemNome(perguntas, nome) {
    const alvo = normalizar(nome);
    return !!alvo && perguntas.some((p) => ` ${normalizar(p)} `.includes(` ${alvo} `));
  }

  function acharCategoria(servico) {
    const frase = ` ${palavrasDe(servico).map(singular).join(" ")} `;
    const tem = (p) => frase.includes(` ${palavrasDe(p).map(singular).join(" ")} `);
    if (CONFIG.bloqueadas.some(tem)) return "bloqueada";
    return Object.keys(CONFIG.categorias).find((c) => CONFIG.categorias[c].palavras.some(tem)) || "outra";
  }

  function compararNegocio(meu, citado) {
    const contatos = [[digitos(meu.whatsapp), digitos(citado.telefone)], [arroba(meu.instagram), arroba(citado.instagram)]];
    if (contatos.some(([a, b]) => a && a === b)) return "apareceu";
    const a = nucleo(meu.nome), b = nucleo(citado.nome);
    if (!a.length || !b.length) return "nao_apareceu";
    const iguais = a.filter((p) => b.includes(p)).length;
    if (iguais === a.length && iguais === b.length) {
      return a.length > 1 || normalizar(meu.nome) === normalizar(citado.nome) ? "apareceu" : "talvez";
    }
    const abreviado = a.length === b.length && a.length > 1 && iguais > 0 && a.every((p) =>
      b.some((q) => p === q || (Math.min(p.length, q.length) === 1 && p[0] === q[0])));
    return abreviado || iguais / new Set([...a, ...b]).size >= 0.5 ? "talvez" : "nao_apareceu";
  }

  // resposta = { citados: [...] } ou { erro: true }. O texto da IA é só dado: nunca é interpretado.
  function classificar(meu, resposta) {
    if (!resposta || resposta.erro || !Array.isArray(resposta.citados)) return { situacao: "erro", citados: [] };
    const citados = resposta.citados.filter((c) => c && typeof c.nome === "string").slice(0, 10);
    let situacao = "nao_apareceu", parecido = null;
    for (const c of citados) {
      const r = compararNegocio(meu, c);
      if (r === "apareceu") return { situacao: r, citados, parecido: null };
      if (r === "talvez") { situacao = r; parecido = parecido || c.nome; }
    }
    return { situacao, citados, parecido };
  }

  function podeTestar({ testesHoje, gastoHojeCentavos, custoCentavos }) {
    const l = CONFIG.limites, custo = custoCentavos ?? 3 * l.custoSimuladoPorPerguntaCentavos;
    if (testesHoje >= l.testesPorDia) return "limite_pessoa";
    if (gastoHojeCentavos + custo > l.gastoDiarioCentavos) return "limite_gasto";
    return "ok";
  }

  function lerPreco(texto) {
    const t = String(texto || "").replace(/r\$|\s/gi, "");
    if (!t) return null;
    if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(t)) return NaN;
    return Math.round(parseFloat(t.replace(/\./g, "").replace(",", ".")) * 100);
  }
  const mostrarPreco = (c) => "R$ " + (c / 100).toFixed(c % 100 ? 2 : 0).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const whatsappValido = (t) => /^[1-9]{2}9\d{8}$/.test(digitos(t));
  const mostrarWhatsapp = (t) => digitos(t).replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");

  const DIAS = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];
  const juntar = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " e " + l[l.length - 1]);
  function mostrarHorario({ dias, abre, fecha }) {
    const d = [...dias].sort((x, y) => x - y);
    const seguidos = d.length > 2 && d[d.length - 1] - d[0] === d.length - 1;
    return `${seguidos ? `${DIAS[d[0]]} a ${DIAS[d[d.length - 1]]}` : juntar(d.map((i) => DIAS[i]))}, das ${abre} às ${fecha}`;
  }
  const ATENDIMENTO = {
    endereco: "no nosso endereço", casa: "na casa do cliente", entrega: "com entrega", online: "pela internet"
  };

  // Texto simples montado só com o que o dono informou.
  function criarTextos(f) {
    const local = emLocal(f);
    const servicos = juntar(f.servicos.map((s) => s.nome.toLowerCase()));
    const modo = juntar(f.atendimento.map((a) => ATENDIMENTO[a]));
    const perguntas = [
      { p: "Onde vocês atendem?", r: `${local[0].toUpperCase()}${local.slice(1)}, ${modo}.` },
      { p: "Quais são os dias e horários?", r: `De ${mostrarHorario(f.horario)}.`.replace("De sábado", "Sábado").replace("De domingo", "Domingo") },
      { p: "Como faço um pedido?", r: "Chame no WhatsApp e conte o que você precisa." }
    ];
    return { titulo: `${f.servicos[0].nome} em ${f.cidade}`, resumo: `${f.nome} faz ${servicos}. Atendimento ${modo}.`, perguntas };
  }
  // Todo número do texto precisa existir nos dados informados.
  function numerosInventados(textos, fatos) {
    const achar = (x) => JSON.stringify(x).match(/\d+/g) || [];
    const conhecidos = new Set(achar(fatos));
    return achar(textos).filter((n) => !conhecidos.has(n));
  }

  // Copia só as partes da foto que formam a imagem. Localização, câmera e comentários ficam de fora.
  function limparJpeg(b) {
    if (tipoDaImagem(b) !== "jpg") return null;
    const partes = [b.subarray(0, 2)];
    let i = 2, largura = 0, altura = 0;
    while (i + 4 <= b.length) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      const n = (b[i + 2] << 8) | b[i + 3], fim = i + 2 + n;
      if (n < 2 || fim > b.length) return null;
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { altura = (b[i + 5] << 8) | b[i + 6]; largura = (b[i + 7] << 8) | b[i + 8]; }
      if (m === 0xda) {
        const ultimo = b.lastIndexOf(0xd9);
        if (!largura || !altura || largura > 8000 || altura > 8000 || ultimo < fim || b[ultimo - 1] !== 0xff) return null;
        partes.push(b.subarray(i, ultimo + 1));
        const saida = new Uint8Array(partes.reduce((s, p) => s + p.length, 0)); let o = 0;
        for (const p of partes) { saida.set(p, o); o += p.length; }
        return { dados: saida, largura, altura };
      }
      if (!((m >= 0xe1 && m <= 0xef && m !== 0xee) || m === 0xfe)) partes.push(b.subarray(i, fim));
      i = fim;
    }
    return null;
  }

  // Assinaturas reais do arquivo, e não a extensão.
  function tipoDaImagem(b) {
    const txt = (i, n) => String.fromCharCode(...b.slice(i, i + n));
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
    if (b[0] === 0x89 && txt(1, 3) === "PNG") return "png";
    if (txt(0, 4) === "RIFF" && txt(8, 4) === "WEBP") return "webp";
    if (txt(4, 4) === "ftyp" && /^(heic|heix|mif1|hevc)/.test(txt(8, 4))) return "heic";
    return null;
  }

  // IA falsa: negócios inventados, sem rede e sem custo.
  const FICTICIOS = {
    doces: ["Forno da Praça (fictício)", "Açúcar e Prosa (fictício)", "Dona Farinha (fictício)", "Cobertura Doce (fictício)"],
    beleza: ["Tesoura Azul (fictício)", "Espelho da Vila (fictício)", "Pente e Prosa (fictício)", "Esmalte Bonito (fictício)"],
    casa: ["Chave na Mão Reparos (fictício)", "Casa em Ordem (fictício)", "Seu Reparo (fictício)", "Tudo Certo em Casa (fictício)"],
    outra: ["Negócio Exemplo Um (fictício)", "Negócio Exemplo Dois (fictício)", "Negócio Exemplo Três (fictício)", "Negócio Exemplo Quatro (fictício)"]
  };
  function iaFalsa({ indice, cenario, categoria, nome }) {
    if (cenario === "erro" && indice === 1) return { erro: true };
    const base = FICTICIOS[categoria] || FICTICIOS.outra;
    const citados = [base[indice % 4], base[(indice + 1) % 4]].map((n) => ({ nome: n }));
    if (cenario === "todas" || (cenario === "uma" && indice === 0)) citados.unshift({ nome });
    if (cenario === "talvez" && indice === 0) citados.unshift({ nome: `${nome} Oliveira` });
    return { citados };
  }

  // Mesmo dia no próximo mês ou ano. Dia 31 vira o último dia quando o mês é mais curto.
  function proximoCiclo(dia, plano) {
    const [a, m, d] = dia.split("-").map(Number), alvo = new Date(Date.UTC(a, m - 1 + (plano === "anual" ? 12 : 1), 1));
    alvo.setUTCDate(Math.min(d, new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate()));
    return alvo.toISOString().slice(0, 10);
  }
  // CPF ou CNPJ, inclusive o CNPJ com letras. Devolve só o documento limpo, ou null.
  function lerDocumento(texto) {
    const x = String(texto || "").toUpperCase().replace(/[.\-/\s]/g, "");
    const digito = (base, pesos) => { const r = [...base].reduce((n, c, i) => n + (c.charCodeAt(0) - 48) * pesos[i], 0) % 11; return r < 2 ? 0 : 11 - r; };
    if (/^\d{11}$/.test(x) && !/^(\d)\1+$/.test(x)) { const p = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2], a = digito(x.slice(0, 9), p.slice(1)), b = digito(x.slice(0, 9) + a, p); return x.endsWith("" + a + b) ? x : null; }
    if (/^[0-9A-Z]{12}\d{2}$/.test(x) && !/^(\d)\1+$/.test(x)) { const p = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2], a = digito(x.slice(0, 12), p.slice(1)), b = digito(x.slice(0, 12) + a, p); return x.endsWith("" + a + b) ? x : null; }
    return null;
  }
  const arrobaValido = (a) => /^(?!.*\.\.)[a-z0-9_](?:[a-z0-9._]{0,28}[a-z0-9_])?$/.test(a);
  // O mesmo campo aceita @ ou site. É site quando tem http, www ou um final de endereço conhecido.
  function siteNoTexto(t) {
    const x = String(t || "").trim().toLowerCase(), h = x.replace(/^https?:\/\//, "").replace(/[/?#].*$/, "");
    if (!h || x.startsWith("@") || /(^|\.)instagram\.com$/.test(h) || !/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(h)) return "";
    return /^https?:\/\//.test(x) || h.startsWith("www.") || /\.(com|net|org|app|site|online|store|shop|[a-z]{3,}\.br)$/.test(h) ? h : "";
  }
  const nomeDoSite = (s) => nomeDoArroba(String(s || "").replace(/^www\./, "").split(".")[0].replace(/-/g, "."));
  // Do @ para um palpite de nome: "bolosdacida" vira "Bolos da Cida". A pessoa sempre confere depois.
  const CONHECIDAS = ["confeitaria", "doceria", "docinhos", "docinho", "doces", "doce", "bolos", "bolo", "salgados", "salgado", "brigadeiros", "brigadeiro", "tortas", "torta", "brownies", "brownie", "delicias", "delicia", "sabores", "sabor", "cozinha", "cantinho", "casa", "atelie", "studio", "estudio", "espaco", "salao", "barbearia", "barbeiro", "barber", "cabelos", "cabelo", "cabeleireira", "cabeleireiro", "hair", "beauty", "beleza", "unhas", "unha", "nails", "nail", "manicure", "sobrancelhas", "sobrancelha", "estetica", "clinica", "depilacao", "cilios", "limpeza", "faxina", "eletricista", "encanador", "pinturas", "pintura", "pintor", "montador", "reformas", "loja", "artesanato", "arte", "festas", "festa", "gourmet", "caseiros", "caseiro"].sort((a, b) => b.length - a.length);
  const DE = ["das", "dos", "da", "do", "de"], ACENTO = { estetica: "estética", clinica: "clínica", depilacao: "depilação", cilios: "cílios", delicias: "delícias", delicia: "delícia", atelie: "ateliê", estudio: "estúdio", espaco: "espaço", salao: "salão" };
  function partir(p) {
    const ini = CONHECIDAS.find((c) => p.startsWith(c)), resto = ini ? p.slice(ini.length) : "";
    if (ini && !resto) return [p];
    if (ini) { const des = DE.filter((d) => resto.startsWith(d) && resto.length - d.length >= 3), de = des.find((d) => CONHECIDAS.some((c) => resto.slice(d.length).startsWith(c))) || des[0]; return de ? [ini, de, ...partir(resto.slice(de.length))] : resto.length >= 3 ? [ini, ...partir(resto)] : [p]; }
    const fim = CONHECIDAS.find((c) => c.length > 3 && p.endsWith(c) && p.length - c.length >= 3);
    return fim ? [p.slice(0, -fim.length), fim] : [p];
  }
  const nomeDoArroba = (a) => arroba(a).split(/[._]+/).filter((p) => p && !/^(oficial|ofc|br|\d+)$/.test(p)).flatMap((p) => partir(p.replace(/(oficial|\d+)$/, "") || p))
    .map((p, i) => (i && DE.includes(p) ? p : (ACENTO[p] || p).replace(/^./, (x) => x.toUpperCase()))).join(" ");
  const SERVICOS = [[/bolo|cake/, "Bolo de aniversário"], [/doce|docinho|brigadeiro|confeit/, "Doces para festa"], [/salgad|coxinha/, "Salgados para festa"], [/torta/, "Tortas"], [/brownie/, "Brownie"], [/unha|nail|manicure/, "Manicure"], [/sobrancelha/, "Design de sobrancelha"], [/depila/, "Depilação"], [/cilio|lash/, "Extensão de cílios"], [/maquia|makeup/, "Maquiagem"], [/barbe|barba/, "Barba"], [/cabel|hair/, "Corte de cabelo"], [/eletric/, "Instalação elétrica"], [/encanad/, "Conserto de vazamento"], [/faxina|limpeza/, "Limpeza"], [/pintor|pintura/, "Pintura"], [/montador/, "Montagem de móveis"]];
  const servicoDoTexto = (t) => (SERVICOS.find(([r]) => r.test(normalizar(t))) || [])[1] || "";
  const celularNoTexto = (t) => (String(t || "").match(/(?:\+?55\s?)?\(?\d{2}\)?[\s.-]?9[\s.]?\d{4}[\s.-]?\d{4}/g) || []).map(digitos).find(whatsappValido) || "";
  // Procura o negócio numa resposta que a pessoa colou.
  const citadoNoTexto = (texto, { nome, instagram }) => (!!normalizar(nome) && ` ${normalizar(texto)} `.includes(` ${normalizar(nome)} `)) || (!!instagram && new RegExp("(^|[^a-z0-9._])" + instagram.replace(/[.]/g, "\\.") + "(?![a-z0-9_])").test(String(texto).toLowerCase()));
  const enderecoDoArroba = (a) => { const d = arroba(a).replace(/[^a-z0-9]/g, ""); return d.length >= 2 && !/^\d+$/.test(d) ? d + ".com.br" : ""; };

  const apelido = (t) => normalizar(t).replace(/ /g, "-").slice(0, 40).replace(/-+$/, "") || "negocio";
  const contem = (lista, texto) => { const f = ` ${palavrasDe(texto).map(singular).join(" ")} `; return lista.some((p) => f.includes(` ${palavrasDe(p).map(singular).join(" ")} `)); };

  const L = { arrobaValido, siteNoTexto, nomeDoSite, nomeDoArroba, servicoDoTexto, celularNoTexto, citadoNoTexto, enderecoDoArroba, proximoCiclo, lerDocumento, limparJpeg, apelido, contem, normalizar, separarLocal, nomeDoLocal, criarPerguntas, perguntaContemNome, acharCategoria, compararNegocio, classificar, podeTestar, lerPreco, mostrarPreco, whatsappValido, mostrarWhatsapp, digitos, arroba, mostrarHorario, criarTextos, numerosInventados, tipoDaImagem, iaFalsa, DIAS, ATENDIMENTO };
  if (typeof module !== "undefined") module.exports = L; else raiz.LOGICA = L;
})(this);
