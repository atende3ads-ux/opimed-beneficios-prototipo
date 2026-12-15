const app = document.querySelector("#app");
const plans = {
  Bronze: { price: 4990, accessory: 10, repair: 25 },
  Prata: { price: 5990, accessory: 15, repair: 50 },
  Ouro: { price: 6990, accessory: 20, repair: 100 },
};
const lines = {
  Essencial: 30,
  Intermediária: 60,
  Superior: 90,
  Exclusiva: 120,
};
const stores = [
  {
    name: "Goiânia · Setor Oeste",
    address: "Av. República do Líbano, 1775",
    phone: "(62) 3996-7700",
  },
  {
    name: "Goiânia · Setor Marista",
    address: "Av. Mutirão, 2653, térreo do Órion",
    phone: "(62) 3996-7789",
  },
];
const states = {
  waiting: ["Aguardando vistoria", "Ver orientação", "vistoria"],
  blocked: ["Vistoria com impedimento", "Falar com a unidade", "unidades"],
  approved: ["Vistoria aprovada", "Retomar pedido", "condicoes"],
  free: ["Período gratuito", "Ver como continuar", "gratuidade"],
  pending: ["Pagamento pendente", "Acompanhar pagamento", "pendente"],
  failed: ["Falha no pagamento", "Tentar novamente", "checkout"],
  processing: [
    "Pago · ativação em processamento",
    "Acompanhar ativação",
    "ativacao",
  ],
  active: ["Proteção ativa", "Usar benefícios", "beneficios"],
  late: ["Em atraso há 5 dias", "Regularizar", "pagamentos"],
  overdue: ["Em atraso há 12 dias", "Iniciar nova vistoria", "pagamentos"],
  ended: ["Garantia encerrada", "Consultar saldo", "cashback"],
};
const storageKey = "opimed-clube-v2";
const money = (cents) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const defaultDraft = () => ({
  plan: "Prata",
  count: 1,
  line: "Intermediária",
  store: 0,
  origin: "site",
});
function sample(status = "active") {
  const history = ["late", "overdue", "ended", "active"].includes(status);
  return {
    ...defaultDraft(),
    billingDay: status === "late" ? "10" : status === "overdue" ? "03" : "15",
    count: history ? 2 : 1,
    status,
    paid: history ? 3 : status === "processing" ? 1 : 0,
    method: "Cartão recorrente",
    accepted: status !== "approved",
  };
}
function initial() {
  return { draft: defaultDraft(), order: null, logged: false };
}
let state = initial();
try {
  state = JSON.parse(localStorage.getItem(storageKey)) || initial();
} catch {}
const preview = new URLSearchParams(location.search).get("cenario");
if (Object.hasOwn(states, preview)) {
  state.example = sample(preview);
  if (preview === "free") state.example.origin = "loja";
  if (location.hash === "#reserva") state.example.plan = "Ouro";
  if (location.hash === "#checkout" && preview === "approved") {
    state.example.accepted = true;
  }
  history.replaceState(null, "", location.pathname + location.hash);
  save();
}

let role = "Consulta";
let recordOpen = false;
let route = "";
let order;
const total = (item) => plans[item.plan].price * item.count;
const devices = (item) =>
  item.count === 2 ? ["Direito", "Esquerdo"] : ["Direito"];
const button = (text, href, secondary = false) =>
  `<a class="btn ${secondary ? "secondary" : ""}" href="#${href}">${text}</a>`;
const action = (text, id, secondary = false) =>
  `<button class="btn ${secondary ? "secondary" : ""}" data-action="${id}">${text}</button>`;
const title = (area, heading, body = "") =>
  `<span class="kicker">${area}</span><h1 tabindex="-1">${heading}</h1>${body ? `<p>${body}</p>` : ""}`;
const detail = (heading, body, style = "") =>
  `<details class="${style}"><summary>${heading}</summary>${body}</details>`;
const note = (text) => detail("Para validação da Opimed", text, "review");
const row = (label, value) =>
  `<div class="line"><span>${label}</span><strong>${value}</strong></div>`;
const choices = (values, value) =>
  Object.entries(values)
    .map(
      ([id, name]) =>
        `<option value="${id}" ${String(value) === id ? "selected" : ""}>${name}</option>`,
    )
    .join("");
const select = (name, label, values, value) =>
  `<label>${label}<select name="${name}">${choices(values, value)}</select></label>`;
const storeSelect = (item) =>
  select(
    "store",
    "Unidade de atendimento",
    stores.map((s) => s.name),
    item.store,
  );
const lineSelect = (item) =>
  select(
    "line",
    "Linha do aparelho",
    Object.keys(lines).reduce((acc, line) => ({ ...acc, [line]: line }), {}),
    item.line,
  );
const quantity = (item) =>
  select(
    "count",
    "Quantos aparelhos no mesmo plano?",
    { 1: "1 aparelho", 2: "2 aparelhos" },
    item.count,
  );
const storeCard = (item) => {
  const shop = stores[item.store];
  return `<section class="card"><h2>${shop.name}</h2><p>${shop.address} · ${shop.phone}</p><div class="buttons"><a class="btn" href="tel:+55${shop.phone.replace(/\D/g, "")}">Ligar para a unidade</a><a href="https://aparelhosauditivos.opimed.com.br/unidades/" target="_blank" rel="noopener">Todas as unidades ↗</a>${button("Apoio pelo WhatsApp", "whatsapp", true)}</div></section>`;
};
const member = () =>
  `<nav class="member">${Object.entries({
    painel: "Resumo",
    beneficios: "Benefícios",
    cashback: "Cashback",
    pagamentos: "Pagamentos",
    perfil: "Perfil",
  })
    .map(
      ([id, label]) =>
        `<a href="#${id}" ${route === id ? 'aria-current="page"' : ""}>${label}</a>`,
    )
    .join("")}</nav>`;
const summary = (item) =>
  `<section class="card"><h2>${item.plan} · ${item.count === 1 ? "1 aparelho" : "2 aparelhos"}</h2>${devices(
    item,
  )
    .map((side) => row(side + " · " + item.line, money(plans[item.plan].price)))
    .join(
      "",
    )}${row("Total mensal", money(total(item)))}<p>A primeira cobrança corresponde à primeira mensalidade.</p></section>`;
const trialInfo = () =>
  `<section class="card"><h2>Na compra, o Clube começa grátis</h2><p>Toda compra de aparelho inclui um período de proteção. A duração depende da linha adquirida.</p>${Object.entries(
    lines,
  )
    .map(([name, days]) => row(name, days + " dias"))
    .join(
      "",
    )}<p>Durante esse período, a reposição tem franquia e os dias gratuitos não geram cashback.</p>${button("Ver como funciona na loja", "loja", true)}</section>`;
const trialNote =
  "Confirmar plano concedido, início da contagem, aviso de término e autorização da cobrança recorrente.";
const integration =
  "A Opimed e a Sansix vão definir como o Protheus informa a compra, a garantia, o resultado da vistoria e a ativação por aparelho. Os retornos aqui são simulados.";
const termsNote =
  "Validar termos, registros de aceite e modalidades do Asaas, inclusive Pix e Pix recorrente.";
const repairNote =
  "A Assistência Técnica vai definir serviços elegíveis, frequência, limpeza, revisão e procedimento de empréstimo. Validar teto e progressão da franquia, modelos descontinuados, vigência após reposição e viabilidade do bloqueio por perda.";
const accessNote =
  "A Opimed vai definir como familiares e responsáveis poderão contratar, pagar e consultar os dados do titular.";
const lateNote =
  "Confirmar avisos e momentos de suspensão, cancelamento e retomada, além das regras de troca de plano e cancelamento voluntário.";
const views = {
  inicio:
    () => `<div class="hero"><div>${title("Clube Opimed", "Mais proteção para o seu aparelho auditivo.", "Cuide do seu aparelho, economize em reparos e acessórios e transforme suas mensalidades em crédito para a próxima compra.")}<div class="buttons">${button("Comparar planos", "planos")}${button("Já sou cliente", "acesso", true)}</div></div><img src="foto-abertura.webp" alt="Cliente sorrindo"></div>
 <div class="grid">
 <article class="card benefit"><h2>Proteção no dia a dia</h2><p>Para aparelhos Opimed na garantia. Inclui perda, roubo, furto e danos acidentais, conforme as condições do Clube.</p><a href="#protecao">Como acionar a proteção</a></article>
 <article class="card benefit"><h2>Descontos na unidade</h2><p>O plano dá desconto em acessórios e pequenos reparos elegíveis. No Ouro, há também empréstimo de aparelho reserva.</p><a href="#planos">Ver os descontos</a></article>
 <article class="card benefit"><h2>Crédito para a próxima compra</h2><p>100% das mensalidades pagas viram cashback para comprar outro aparelho da mesma linha ou superior.</p><a href="#uso">Como usar o crédito</a></article></div>
 ${trialInfo()}${note("Clube Opimed é o nome de trabalho. " + trialNote)}`,
  planos:
    () => `${title("Escolha do plano", "Compare os planos", "A mensalidade é por aparelho. A assinatura e a proteção terminam com a garantia de cada um.")}${quantity(state.draft)}
 <div class="grid">${Object.entries(plans)
   .map(
     ([
       name,
       p,
     ]) => `<article class="card ${name}"><h2>${name}</h2><div class="price">${money(p.price * state.draft.count)}/mês</div><p>${money(p.price)} por aparelho</p>
 <ul><li>Proteção com franquia de reposição</li><li>Até ${p.accessory}% em acessórios elegíveis</li><li>${p.repair}% em pequenos reparos elegíveis</li><li>100% das mensalidades pagas em cashback</li><li>${name === "Ouro" ? "Reserva durante atendimento coberto" : "Sem aparelho reserva"}</li></ul>${action("Escolher " + name, "plan-" + name)}</article>`,
   )
   .join("")}</div>
 <div class="notice">Já comprou o aparelho? Você precisará levá-lo à loja antes do pagamento, mesmo se a compra for recente. <a href="#protecao">Entenda a franquia de reposição</a>.</div>${trialInfo()}`,
  elegibilidade:
    () => `${title("Contratação após a compra", "Seu aparelho está na garantia?", "Antes de pagar, você precisa levar os aparelhos à unidade para vistoria. A consulta de garantia é só a primeira etapa.")}
 <form id="eligibility" class="card">${select("warranty", "Situação de exemplo", { yes: "Dentro da garantia", no: "Garantia vencida", unknown: "Cadastro não localizado ou em dúvida" }, "yes")}<button class="btn">Continuar</button><div id="answer" aria-live="polite"></div></form>
 ${summary(state.draft)}<div class="buttons">${button("Trocar plano", "planos", true)}<a href="#loja">Estou comprando agora na loja</a></div>`,
  dados: () => registration(false),
  loja: () => registration(true),
  vistoria:
    () => `${title("Cadastro recebido", "Aguardando vistoria", "Seu pedido está salvo neste navegador. Leve os aparelhos à unidade. A proteção ainda não começou e a cobrança aguarda aprovação.")}${summary(order)}${storeCard(order)}
 <div class="notice">A equipe confere a compra e a garantia, avalia o funcionamento e registra a condição de cada aparelho.</div>
 <div class="buttons">${button("Simular vistoria na loja", "admin")}${button("Acompanhar meu pedido", "painel", true)}</div>${note(integration)}`,
  impedimento: () =>
    `${title("Resultado da vistoria", "Fale com a unidade", "A equipe identificou um impedimento. Consulte a loja para saber como resolver antes de continuar.")}${storeCard(order)}<div class="buttons">${button("Revisar na loja · simulação", "admin")}</div>`,
  gratuidade:
    () => `${title("Compra em loja", lines[order.line] + " dias de Clube grátis", "Seu aparelho da linha " + order.line + " tem proteção durante a gratuidade. Em reposição coberta, há franquia. Esse período não gera cashback.")}
 <div class="notice warn"><strong>Aviso de exemplo · faltam 5 dias</strong><p>Quer continuar? Confira o valor mensal e autorize a cobrança ao escolher seu plano.</p>${button("Escolher plano para continuar", "continuar")}</div><div class="buttons">${button("Acompanhar na minha conta", "painel", true)}</div>${note(trialNote)}`,
  continuar: () =>
    `${title("Fim da gratuidade", "Escolha como continuar", "Simulação da passagem para a fase paga ao fim da gratuidade. A avaliação já ocorreu na compra.")}<div class="grid">${Object.keys(
      plans,
    )
      .map(
        (name) =>
          `<article class="card ${name}"><h2>${name}</h2><p>${money(plans[name].price * order.count)} por mês para ${order.count} aparelho(s)</p>${action("Continuar com " + name, "continue-" + name)}</article>`,
      )
      .join("")}</div>${note(trialNote)}`,
  condicoes:
    () => `${title("Revisão e aceite", "Confira antes de pagar", order.origin === "loja" ? "Avaliação concluída na compra." : "Vistoria aprovada. Seu pedido já está preenchido.")}${summary(order)}
 <form id="terms" class="card"><h2>Condições do Clube</h2><p>Vigência até o fim da garantia de cada aparelho, em 15/12/2027 neste exemplo. Após o pagamento, aguarde a confirmação da ativação, sem carência adicional.</p>
 <p>Na reposição, a referência de franquia é 50% do valor efetivamente pago pelo aparelho na nota fiscal, inclusive no Ouro.</p><p>100% das mensalidades pagas viram crédito para outra compra da mesma linha ou superior até seis meses após a garantia.</p>
 <label><input type="checkbox" required> Li as condições e autorizo a cobrança mensal de ${money(total(order))} nesta simulação.</label><button class="btn">Ir para pagamento</button></form>${note(termsNote)}`,
  checkout:
    () => `${title("Pagamento", "Escolha como pagar", "Você pode sair e retomar o pedido pela área do cliente.")}${summary(order)}
 <form id="payment" class="card">${select("method", "Forma de pagamento", ["Cartão recorrente", "Boleto"], order.method === "Boleto" ? 1 : 0)}<p>Simule o retorno do Asaas. Nenhum dado bancário é necessário.</p><div class="buttons"><button class="btn" value="processing">Confirmar pagamento</button><button class="btn secondary" value="pending">Simular pendência</button><button class="btn secondary" value="failed">Simular falha</button></div></form>${note(termsNote)}`,
  pendente: () =>
    `${title("Pagamento pendente", "Aguardando confirmação", order.method === "Boleto" ? "Conclua o pagamento do boleto e acompanhe a compensação por aqui." : "Confira a autorização do cartão e acompanhe o retorno por aqui.")}${summary(order)}<div class="buttons">${action("Simular confirmação recebida", "paid")}${button("Rever pagamento", "checkout", true)}${button("Acompanhar", "painel", true)}</div>`,
  erro: () =>
    `${title("Falha no pagamento", "Tente novamente", "Seu pedido está salvo. Confira o meio escolhido ou fale com a unidade.")}<div class="buttons">${button("Tentar novamente", "checkout")}${button("Pedir ajuda", "ajuda", true)}</div>`,
  ativacao: () =>
    `${title("Pagamento confirmado", "Ativação em processamento", "Recebemos " + money(total(order)) + " por " + order.method + ". Aguarde a confirmação da proteção de cada aparelho.")}<div class="buttons">${action("Simular ativação pelo Protheus", "activate")}${button("Acompanhar na conta", "painel", true)}</div>${note(integration)}`,
  sucesso: () =>
    `${title("Ativação confirmada", "Proteção ativa", "Início em 15/12/2026 · " + devices(order).join(" e ") + " · " + order.line)}<div class="buttons">${button("Ver meus benefícios", "beneficios")}${button("Minha conta", "painel", true)}</div>`,

  acesso: () =>
    `${title("Área do cliente", "Entre pelo celular", "Use o número de exemplo para acessar seu pedido, seus benefícios e seu saldo.")}<form class="card" id="login"><label>Celular de demonstração<input type="tel" readonly value="(62) 9••••-0012"></label><button class="btn">Receber código de exemplo</button></form><div class="buttons"><a href="#recuperar">Preciso recuperar meu acesso</a><a href="#ajuda">Ajuda</a></div>${note(accessNote + " O código por celular é uma proposta de acesso.")}`,
  recuperar: () =>
    `${title("Recuperar acesso", "Você ainda usa o celular cadastrado?", "Se tiver acesso ao número, solicite um novo código. Se mudou de número, a unidade pode orientar a atualização dos dados.")}<div class="buttons">${button("Gerar código de exemplo", "codigo")}${button("Mudei de número", "unidades", true)}</div>`,
  codigo: () =>
    `${title("Acesso de demonstração", "Digite o código", "Use 1234 para testar. O envio é simulado.")}<form class="card" id="code"><label>Código de quatro dígitos<input required inputmode="numeric" maxlength="4" autocomplete="one-time-code" pattern="1234" title="Use 1234 nesta simulação"></label><button class="btn">Entrar</button></form><div class="buttons"><a href="#recuperar">Não recebi o código</a></div>`,
  painel:
    () => `${member()}${title("Minha conta", "Olá, Maria.")}${scenario()}${nextAction()}
 <div class="grid">${devices(order)
   .map(
     (side) =>
       `<article class="card"><span class="kicker">Aparelho ${side.toLowerCase()}</span><h2>${order.line} · ${planLabel()}</h2>${row("Situação", states[order.status][0])}${row("Fim da garantia", warrantyEnd())}${row("Cobrança", billing())}${row("Cashback", money(balance()))}${balance() ? row("Usar até", expiry()) : ""}</article>`,
   )
   .join("")}</div>
 <div class="buttons">${button("Ver saldo e histórico", "cashback", true)}${button("Pedir atendimento", "unidades", true)}</div>`,
  beneficios:
    () => `${member()}${title("Meus benefícios", planLabel(), states[order.status][0])}${!["active", "free"].includes(order.status) ? nextAction() : ""}
 <div class="grid">${benefits()
   .map(
     ([name, desc, id]) =>
       `<article class="card"><h2>${name}</h2><p>${desc}</p>${button("Como usar", "" + id, true)}</article>`,
   )
   .join("")}</div>${note(repairNote)}`,
  protecao:
    () => `${title("Proteção do aparelho", "Como solicitar atendimento")}<div class="grid"><article class="card"><h2>Perda simples, roubo ou furto</h2><p>Apresente o boletim de ocorrência à unidade para análise.</p></article><article class="card"><h2>Dano acidental</h2><p>A Assistência Técnica avalia se o aparelho precisa de reparo ou reposição.</p></article><article class="card"><h2>Defeito de fabricação</h2><p>Procure a unidade para atendimento pela garantia do fabricante.</p></article></div>
 <section class="card"><h2>Quanto custa a reposição?</h2><p>A franquia é a sua parte no custo de substituir o aparelho. A referência é 50% do valor efetivamente pago por ele na nota fiscal. A unidade confirma o cálculo final. O aparelho de reposição será igual ou superior dentro da mesma linha.</p><p>O desconto de 100% do Ouro vale apenas para pequenos reparos elegíveis. A franquia de reposição também se aplica ao Ouro e durante a gratuidade.</p></section>${storeCard(order)}${note(repairNote)}`,
  reparos: () =>
    benefitDetail(
      "Pequenos reparos",
      "Consulte os serviços elegíveis na unidade e peça o desconto do seu plano. " +
        (order.status === "free"
          ? "Confirme seu plano com a equipe."
          : `Em um reparo elegível de R$ 100,00, o Clube assume ${money(plans[order.plan].repair * 100)} e sua parte fica em ${money((100 - plans[order.plan].repair) * 100)}.`),
    ),
  acessorios: () =>
    benefitDetail(
      "Acessórios",
      "Consulte os itens elegíveis e solicite o desconto na unidade. " +
        (order.status === "free"
          ? "Confirme seu plano com a equipe."
          : `O ${order.plan} oferece até ${plans[order.plan].accessory}% de desconto.`),
    ),
  reserva: () =>
    benefitDetail(
      "Aparelho reserva",
      "O Ouro inclui empréstimo temporário durante reparo ou reposição coberta. Consulte a disponibilidade na unidade e combine a retirada e a devolução.",
    ),
  cashback:
    () => `${member()}${title("Cashback", "Seu crédito para a próxima compra", "Cada mensalidade paga vira crédito integral. Acompanhe o saldo de cada aparelho.")}
 <div class="notice"><strong class="price">${money(balance() * order.count)}</strong> de saldo total</div>
 <div class="grid">${devices(order)
   .map(
     (side) =>
       `<article class="card"><h2>${side} · ${order.line}</h2>${row("Acumulado", money(balance()))}${row("Fim da garantia", warrantyEnd())}${balance() ? row("Usar até", expiry()) : ""}<h3>Histórico</h3>${historyRows(false)}</article>`,
   )
   .join("")}</div>
 <div class="buttons">${button("Como usar meu saldo", "uso")}</div>${note("A transferência a outra pessoa está prevista. Falta definir condições, identificação do destinatário e procedimento.")}`,
  uso: () => `${title("Cashback", "Como usar meu saldo", "Peça à unidade para aplicar o saldo como desconto na compra de outro aparelho Opimed da mesma linha ou de uma linha superior.")}<section class="card"><h2>Linhas permitidas</h2><p>Para um crédito da linha ${order.line}, você pode escolher ${Object.keys(lines).slice(Object.keys(lines).indexOf(order.line)).join(", ")}. A combinação com campanhas depende do regulamento da oferta.</p>
 <p>O crédito vale até seis meses após o fim da garantia do aparelho de origem, inclusive depois de encerrada a assinatura. Reparos, reposição e atraso preservam o saldo até o vencimento.</p><p>Franquia, meses sem pagamento e períodos gratuitos não geram crédito.</p></section>${storeCard(order)}`,
  pagamentos:
    () => `${member()}${title("Minha conta", "Pagamentos", states[order.status][0])}
 <section class="card"><h2>${planLabel()}</h2>${row("Próxima cobrança", billing())}${order.method && order.paid ? row("Forma de pagamento", order.method) : ""}${historyRows(true)}</section>
 ${paymentAction()}<div class="buttons">${button("Ajuda com cobrança", "unidades", true)}</div>${note(lateNote)}`,
  perfil: () =>
    `${member()}${title("Perfil e assinatura", "Maria de Exemplo")}<section class="card">${row("Plano", planLabel())}${row("Situação", states[order.status][0])}${row("Unidade", stores[order.store].name)}${order.paid ? row("Primeiro pagamento", paymentDates()[0]) : ""}<p>Para mudar de plano, atualizar seus dados ou pedir cancelamento, fale com a equipe da unidade.</p><div class="buttons">${button("Solicitar orientação", "unidades")}${action("Sair da conta", "logout", true)}</div></section>${note(lateNote + " " + accessNote)}`,
  ajuda: () => `${title("Central de ajuda", "Como podemos ajudar?")}
 ${detail("Preciso levar o aparelho à loja?", 'Sim. Na compra, a equipe avalia o aparelho no mesmo atendimento. Se você já comprou, leve-o à unidade mesmo que a compra seja recente. <a href="#unidades">Localizar unidade</a>.')}
 ${detail("Quando começa a proteção?", 'Na fase paga, aguarde a vistoria aprovada, o pagamento e a confirmação da ativação. Não há carência adicional. Durante a gratuidade, a proteção está incluída. <a href="#acesso">Acompanhar pedido</a>.')}
 ${detail("Como acionar a proteção?", '<a href="#protecao">Veja as orientações para perda, roubo, furto, dano ou defeito</a>.')}
 ${detail("Onde uso o cashback?", 'O saldo vira desconto em uma próxima compra na unidade. <a href="#uso">Consulte as regras</a>.')}
 ${detail("Como resolver uma cobrança?", 'Entre na área do cliente e abra Pagamentos. Após o prazo de referência de dez dias, a reativação exige nova verificação, vistoria e pagamento. <a href="#acesso">Entrar na conta</a>.')}
 <div class="buttons">${button("Localizar unidade", "unidades")}${button("WhatsApp", "whatsapp", true)}${button("Recuperar acesso", "recuperar", true)}</div>`,
  unidades: () =>
    `${title("Atendimento", "Encontre sua unidade", "Duas unidades de exemplo em Goiânia. Para outras cidades, consulte a lista oficial.")}${stores.map((shop, store) => storeCard({ store })).join("")}`,
  whatsapp: () =>
    `${title("WhatsApp · simulação", "Escolha o assunto", "O canal de apoio orienta sobre o Clube. Esta demonstração mostra o encaminhamento sem enviar mensagens.")}<div class="buttons">${button("Vistoria ou ativação", "ajuda")}${button("Uso de benefícios", "protecao", true)}${button("Saldo e cobrança", "acesso", true)}</div>${note("Confirmar contratação pelo WhatsApp, responsabilidades do canal e encaminhamento para cada unidade.")}`,
  admin: () => admin(),
  revisao:
    () => `${title("3ADS · Revisão V2", "Pontos para validação", "Base de 8 de dezembro de 2026. As ações neste protótipo usam exemplos locais. A página de unidades contém contatos oficiais.")}
 <div class="buttons"><a class="btn" href="sitemap.html">Abrir sitemap</a>${button("Simular compra em loja", "loja", true)}${button("Testar pedido online", "planos", true)}${button("Explorar cenários", "painel", true)}</div>
 <section class="card">${Object.entries({
   Oferta: "Nome comercial em definição. " + trialNote,
   "Vistoria e ativação": integration,
   "Pagamentos e perfil": termsNote + " " + lateNote,
   Serviços: repairNote,
   "Acesso e saldo":
     accessNote +
     " Definir transferência de crédito e contratação pelo WhatsApp.",
   Operação:
     "Definir permissões, lançamentos da Assistência Técnica, tratamento fiscal, vínculo da receita e atribuição da unidade quando a contratação começa online.",
 })
   .map(([key, value]) => `<h3>${key}</h3><p>${value}</p>`)
   .join("")}</section>`,
};
function registration(inStore) {
  const draft = state.draft;
  return `${title(inStore ? "Compra em loja" : "Pedido online", inStore ? "Avaliação no ato da compra" : "Confira os dados do pedido", inStore ? "A equipe avalia o aparelho neste atendimento. Você recebe o período gratuito sem precisar voltar para outra vistoria." : "Seu cadastro ficará salvo para a vistoria. Leve os aparelhos à unidade antes de pagar.")}
 <form class="card" id="${inStore ? "store" : "register"}"><label>Titular de exemplo<input readonly value="Maria de Exemplo"></label><label>Celular<input readonly value="(62) 9••••-0012"></label>
 ${inStore ? quantity(draft) : ""}${lineSelect(draft)}${storeSelect(draft)}<div id="review">${registrationInfo(inStore)}</div>
 <button class="btn">${inStore ? "Simular avaliação e iniciar gratuidade" : "Salvar pedido e ver orientação"}</button></form>${note(inStore ? trialNote : accessNote)}`;
}
function registrationInfo(inStore) {
  const draft = state.draft;
  return `<p>Aparelhos de exemplo · ${devices(draft).join(" e ")}</p><p><strong>${inStore ? lines[draft.line] + " dias grátis" : draft.plan + " · " + money(total(draft)) + " por mês"}</strong></p>`;
}
function planLabel() {
  return order.status === "free" ? "Clube gratuito" : "Plano " + order.plan;
}
function warrantyEnd() {
  return order.status === "ended" ? "15/10/2026" : "15/12/2027";
}
function expiry() {
  return order.status === "ended" ? "15/04/2027" : "15/06/2028";
}
function balance() {
  return order.paid * plans[order.plan].price;
}
function billing() {
  if (order.status === "free") return "Grátis até 20/12/2026";
  if (["active", "processing"].includes(order.status))
    return (order.billingDay || "15") + "/01/2027";
  if (["late", "overdue"].includes(order.status))
    return "Venceu em " + (order.status === "late" ? "10" : "03") + "/12/2026";
  if (order.status === "ended") return "Encerrada";
  return order.status === "pending" ? "15/12/2026" : "Aguardando conclusão";
}
function paymentDates() {
  const day = order.billingDay || "15";
  const last =
    order.status === "ended"
      ? 9
      : order.billingDay && order.billingDay !== "15" && order.paid === 3
        ? 11
        : 12;
  return Array.from(
    { length: order.paid },
    (_, i) =>
      day + "/" + String(last - order.paid + 1 + i).padStart(2, "0") + "/2026",
  );
}
function historyRows(all) {
  const value = all ? total(order) : plans[order.plan].price;
  return (
    paymentDates()
      .map((date) => row(date + (all ? " · Pago" : " · Crédito"), money(value)))
      .join("") || "<p>Nenhuma mensalidade paga até o momento.</p>"
  );
}
function scenario() {
  return detail(
    "Explorar cenários · controle do protótipo",
    select(
      "scenario",
      "Conta de exemplo",
      Object.fromEntries(
        Object.entries(states).map(([id, [label]]) => [id, label]),
      ),
      order.status,
    ) +
      "<p>Os exemplos usam datas de dezembro de 2026.</p>" +
      action("Carregar exemplo", "sample", true) +
      (state.example && state.order
        ? action("Voltar ao meu pedido", "resume", true)
        : ""),
    "review",
  );
}
function nextAction() {
  const [status, label, page] = states[order.status];
  return `<div class="notice ${order.status === "active" ? "good" : "warn"} row"><strong>${status}</strong>${button(label, page)}</div>`;
}
function paymentAction() {
  if (order.status === "late")
    return `<div class="notice warn">Mensalidade em aberto de ${money(total(order))}. A proteção depende de pagamento em dia. O prazo de referência para regularização é de dez dias.<div class="buttons">${action("Regularizar pagamento", "regularize")}</div></div>`;
  if (order.status === "overdue")
    return `<div class="notice warn">Mensalidade em aberto de ${money(total(order))}. Passaram mais de dez dias. A reativação exige elegibilidade, nova vistoria e pagamento.<div class="buttons">${action("Verificar elegibilidade", "reapply")}</div></div>`;
  return nextAction();
}
function benefits() {
  const p = plans[order.plan];
  const items = [
    [
      "Proteção",
      "Orientações em caso de perda, roubo, furto ou dano acidental.",
      "protecao",
    ],
  ];
  if (order.status !== "free") {
    items.push(
      [
        "Acessórios",
        "Até " + p.accessory + "% de desconto nos itens elegíveis.",
        "acessorios",
      ],
      [
        "Pequenos reparos",
        p.repair + "% de desconto nos serviços elegíveis.",
        "reparos",
      ],
      ["Cashback", "Crédito para outra compra na Opimed.", "cashback"],
    );
    if (order.plan === "Ouro")
      items.push([
        "Aparelho reserva",
        "Empréstimo durante reparo ou reposição coberta.",
        "reserva",
      ]);
  }
  return items;
}
function benefitDetail(name, body) {
  return title("Benefícios", name, body) + storeCard(order) + note(repairNote);
}

function admin() {
  const canInspect =
    role === "Loja" && ["waiting", "blocked"].includes(order.status);
  return `${title("Operação interna · simulação", "Consulta de cliente", "Perfis de exemplo para validar permissões. Só há dados fictícios.")}
 ${select("role", "Perfil da equipe", { Consulta: "Consulta", Loja: "Loja · vistoria", Gestão: "Gestão · editar unidade" }, role)}
 <form class="card" id="search"><label>Buscar por CPF de demonstração<input readonly value="•••.•••.•••-00"></label><button class="btn">Consultar Maria de Exemplo</button></form>
 <section class="card" id="record" ${recordOpen ? "" : "hidden"}><h2>Maria de Exemplo · ${planLabel()}</h2>${row("Unidade", stores[order.store].name)}
 ${devices(order)
   .map(
     (side) =>
       `<h3>${side} · ${order.line}</h3>${row("Garantia · Protheus", warrantyEnd())}${row("Vistoria", order.status === "waiting" ? "Pendente" : order.status === "blocked" ? "Impedimento" : "Avaliado")}${row("Ativação", states[order.status][0])}${row("Crédito", money(balance()))}`,
   )
   .join("")}
 ${historyRows(true)}
 ${
   canInspect
     ? `<form id="inspect"><label><input type="checkbox" required> Compra e garantia conferidas no Protheus</label>${devices(
         order,
       )
         .map(
           (side) =>
             `<label><input type="checkbox" required> ${side} em funcionamento e condição registrada no termo anexo ao prontuário</label>`,
         )
         .join(
           "",
         )}<div class="buttons"><button class="btn">Aprovar vistoria</button>${action("Registrar impedimento", "block", true)}</div></form>`
     : ""
 }
 ${role === "Gestão" ? `<form id="edit">${storeSelect(order)}<button class="btn">Salvar unidade de exemplo</button></form>` : ""}
 <div class="buttons">${button("Abrir visão do cliente", "painel", true)}</div></section>
 ${detail("Permissões e faturamento", "Consulta permite leitura. Loja registra a vistoria. Gestão edita a unidade vinculada à assinatura. Mensalidades pagas compõem a receita da unidade. A gratuidade não gera receita. A Assistência Técnica registra o total do serviço, a parte do cliente e a do Clube por cupom interno.")}
 ${note(integration + " Validar perfis, edição de assinatura, vínculo da receita à loja no pedido online e lançamentos fiscais da assistência.")}`;
}
const requiredStatus = {
  vistoria: ["waiting"],
  impedimento: ["blocked"],
  gratuidade: ["free"],
  continuar: ["free"],
  condicoes: ["approved"],
  checkout: ["approved", "failed", "pending", "late"],
  pendente: ["pending"],
  erro: ["failed"],
  ativacao: ["processing"],
  sucesso: ["active"],
};
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    document.querySelector(".lab span").textContent =
      "Dados fictícios · Salvamento local indisponível";
  }
}
function go(id) {
  save();
  if (location.hash === "#" + id) render();
  else location.hash = id;
}
function changeStatus(status, page) {
  order.status = status;
  if (state.example) state.example = order;
  else state.order = order;
  go(page);
}
function paid() {
  order.paid++;
  changeStatus("processing", "ativacao");
}
function render() {
  route = location.hash.slice(1) || "inicio";
  if (!Object.hasOwn(views, route)) route = "inicio";
  if (route === "acesso" && state.logged) route = "painel";
  if (route !== "admin") recordOpen = false;
  order =
    state.example ||
    state.order ||
    sample(route === "admin" ? "waiting" : "active");
  if (
    !state.example &&
    !state.order &&
    [
      "admin",
      "painel",
      "pagamentos",
      "perfil",
      "beneficios",
      "cashback",
    ].includes(route)
  ) {
    state.example = order;
    save();
  }
  if (requiredStatus[route] && !requiredStatus[route].includes(order.status))
    route = "painel";
  if (route === "checkout" && !order.accepted) route = "condicoes";
  if (route === "reserva" && (order.plan !== "Ouro" || order.status === "free"))
    route = "beneficios";
  app.innerHTML = views[route]();
  const heading = app.querySelector("h1");
  document.title = heading.textContent + " · Clube Opimed V2";
  heading.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
app.addEventListener("change", (event) => {
  const { name, value } = event.target;
  if (name === "role") {
    role = value;
    render();
    return;
  }
  if (
    ["count", "line", "store"].includes(name) &&
    event.target.form?.id !== "edit"
  ) {
    state.draft[name] = name === "line" ? value : Number(value);
    save();
    if (route === "planos") {
      render();
      app.querySelector("[name=count]").focus();
    } else
      document.querySelector("#review").innerHTML = registrationInfo(
        route === "loja",
      );
  }
});
document.addEventListener("click", (event) => {
  if (event.target.closest('a[href="#admin"]')) {
    recordOpen = ["vistoria", "impedimento"].includes(route);
    role = recordOpen ? "Loja" : "Consulta";
  }
  const control = event.target.closest("[data-action]");
  if (!control) return;
  event.preventDefault();
  const id = control.dataset.action;
  if (id.startsWith("plan-")) {
    state.draft.plan = id.slice(5);
    state.reapply = false;
    go("elegibilidade");
    return;
  }
  if (id.startsWith("continue-")) {
    order.plan = id.slice(9);
    order.accepted = false;
    changeStatus("approved", "condicoes");
    return;
  }
  switch (id) {
    case "reset":
      state = initial();
      role = "Consulta";
      go("inicio");
      break;
    case "sample":
      state.example = sample(app.querySelector("[name=scenario]").value);
      go("painel");
      break;
    case "resume":
      delete state.example;
      go("painel");
      break;
    case "logout":
      state.logged = false;
      go("acesso");
      break;
    case "block":
      if (role === "Loja") changeStatus("blocked", "impedimento");
      break;
    case "paid":
      paid();
      break;
    case "activate":
      changeStatus("active", "sucesso");
      break;
    case "regularize":
      go("checkout");
      break;
    case "reapply":
      state.draft = { ...order, origin: "site" };
      state.reapply = true;
      go("elegibilidade");
      break;
  }
});
app.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  switch (form.id) {
    case "login":
      go("codigo");
      break;
    case "code":
      state.logged = true;
      go("painel");
      break;
    case "eligibility":
      if (data.get("warranty") === "yes") go("dados");
      else
        document.querySelector("#answer").innerHTML =
          `<div class="notice warn"><p>${data.get("warranty") === "no" ? "A garantia terminou. Só é possível contratar durante a garantia do aparelho." : "A unidade precisa confirmar os dados da compra."}</p>${button("Falar com a unidade", "unidades")}</div>`;
      break;
    case "store":
    case "register": {
      const shop = form.id === "store";
      const renewed = !shop && state.reapply;
      const newOrder = {
        ...state.draft,
        origin: shop ? "loja" : "site",
        paid: renewed ? state.draft.paid : 0,
        accepted: false,
        status: shop ? "free" : "waiting",
        billingDay: renewed ? state.draft.billingDay : "15",
      };
      if (renewed && state.example) state.example = newOrder;
      else {
        delete state.example;
        state.order = newOrder;
      }
      state.reapply = false;
      state.draft = defaultDraft();
      state.logged = true;
      go(shop ? "gratuidade" : "vistoria");
      break;
    }
    case "search":
      recordOpen = true;
      document.querySelector("#record").hidden = false;
      document.querySelector("#record").scrollIntoView();
      break;
    case "inspect":
      if (role === "Loja") {
        order.accepted = false;
        changeStatus("approved", "condicoes");
      }
      break;
    case "edit":
      if (role === "Gestão") {
        order.store = Number(data.get("store"));
        changeStatus(order.status, "perfil");
      }
      break;
    case "terms":
      order.accepted = true;
      changeStatus("approved", "checkout");
      break;
    case "payment": {
      order.method =
        data.get("method") === "1" ? "Boleto" : "Cartão recorrente";
      const status = event.submitter.value;
      if (status === "processing") paid();
      else changeStatus(status, status === "failed" ? "erro" : "pendente");
      break;
    }
  }
});
window.addEventListener("hashchange", render);
render();
