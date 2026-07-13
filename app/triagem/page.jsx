"use client";

import { useState, useEffect, useRef } from "react";
import { PERGUNTAS } from "../../lib/triagemConfig";
import { FUNCAO_ANALISE } from "../../lib/supabaseClient";

export default function Triagem() {
  const [mensagens, setMensagens] = useState([{ de: "ia", texto: PERGUNTAS[0].texto }]);
  const [etapa, setEtapa] = useState(0);
  const [respostas, setRespostas] = useState({});
  const [input, setInput] = useState("");
  const [multi, setMulti] = useState([]);
  const [status, setStatus] = useState("consentimento");
  const fimRef = useRef(null);

  useEffect(() => { fimRef.current?.scrollIntoView({ behavior: "smooth" }); }, [mensagens, status]);

  const pergunta = PERGUNTAS[etapa];

  const responder = async (valor) => {
    if (pergunta.id === "queixa" && typeof valor === "string" && valor.trim().length < 10) {
      setMensagens((m) => [...m, { de: "paciente", texto: valor }, {
        de: "ia",
        texto: "Para que o profissional entenda melhor sua situação, descreva com um pouco mais de detalhe o que motivou você a buscar atendimento.",
      }]);
      setInput("");
      return;
    }

    const novasRespostas = { ...respostas, [pergunta.id]: valor };
    setRespostas(novasRespostas);
    const novasMsgs = [...mensagens, { de: "paciente", texto: Array.isArray(valor) ? valor.join(", ") : valor }];

    if (etapa + 1 < PERGUNTAS.length) {
      novasMsgs.push({ de: "ia", texto: PERGUNTAS[etapa + 1].texto });
      setMensagens(novasMsgs);
      setEtapa(etapa + 1);
      setInput("");
      setMulti([]);
      return;
    }

    setMensagens(novasMsgs);
    setStatus("enviando");

    let resultado = null;
    try {
      const resp = await fetch(FUNCAO_ANALISE, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ respostas: novasRespostas }),
      });
      resultado = await resp.json();
    } catch (e) {
      console.error(e);
    }

    let despedida;
    if (!resultado?.ok) {
      despedida = "Tivemos um problema técnico ao registrar suas respostas. Por favor, tente novamente em alguns minutos ou entre em contato diretamente com o consultório.";
    } else if (resultado.risco) {
      despedida = "Obrigado por responder. Suas respostas foram encaminhadas com prioridade e o(a) psicólogo(a) entrará em contato o quanto antes para agendar seu atendimento. Lembrando: esta triagem não é um atendimento — mas você não precisa esperar sozinho(a). Se estiver em sofrimento intenso agora, o CVV atende gratuitamente pelo telefone 188, 24 horas por dia, ou pelo chat em cvv.org.br. Se houver risco imediato, procure o serviço de emergência (SAMU 192) ou a unidade de saúde mais próxima.";
    } else if (resultado.fora_do_escopo) {
      despedida = "Suas respostas foram registradas, mas parte delas parece não estar relacionada à busca de atendimento psicológico. Este canal serve exclusivamente para a triagem inicial — ele não responde perguntas nem conversa sobre outros assuntos. O profissional revisará seu registro; se você realmente busca atendimento, recomendamos refazer a triagem descrevendo sua situação.";
    } else {
      despedida = "Obrigado por responder! Esta triagem substitui apenas o preenchimento presencial do formulário inicial — o atendimento em si será feito pelo(a) psicólogo(a), que avaliará suas respostas e entrará em contato para agendar sua consulta, presencial ou online, conforme sua preferência e disponibilidade.";
    }
    setMensagens((m) => [...m, { de: "ia", texto: despedida }]);
    setStatus("fim");
  };

  if (status === "consentimento") {
    return (
      <main className="container" style={{ maxWidth: 720 }}>
        <div className="cartao">
          <h1 className="titulo-secao" style={{ fontSize: 22 }}>Antes de começar, leia com atenção</h1>
          <div style={{ fontSize: 15, lineHeight: 1.7 }}>
            <p>Esta é a <b>triagem inicial digital</b> — a mesma ficha que você preencheria presencialmente
              no consultório, agora disponível de onde você estiver. Ela serve para que o(a) psicólogo(a)
              conheça sua situação antes do primeiro contato.</p>
            <p><b>Isto não é um atendimento psicológico</b> e não substitui a consulta. Nenhuma resposta
              automática aqui tem valor de avaliação, diagnóstico ou orientação clínica.</p>
            <p>Ao continuar, você concorda que:</p>
            <ul style={{ lineHeight: 1.8, paddingLeft: 20 }}>
              <li>Suas respostas serão lidas e avaliadas <b>exclusivamente por um(a) profissional de psicologia</b>;</li>
              <li>Um sistema automatizado organizará as respostas para apoiar a ordem de atendimento — a decisão final é sempre do(a) profissional;</li>
              <li>Seus dados são sensíveis (Lei 13.709/2018 – LGPD) e serão tratados com sigilo, usados apenas para fins de acolhimento e agendamento;</li>
              <li>Você pode solicitar a exclusão das suas respostas a qualquer momento.</li>
            </ul>
            <p className="texto-sub">Se você estiver em sofrimento intenso neste momento, não precisa esperar
              o contato: o CVV atende gratuitamente pelo telefone <b>188</b>, 24 horas, ou pelo chat em cvv.org.br.</p>
          </div>
          <button className="botao-primario" onClick={() => setStatus("perguntando")}>
            Li, concordo e quero preencher a triagem
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="container" style={{ maxWidth: 720 }}>
      <div className="cartao" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: 20, maxHeight: 480, overflowY: "auto" }}>
          {mensagens.map((m, i) => (
            <div key={i} className={`bolha-linha ${m.de}`}>
              <div className="bolha">{m.texto}</div>
            </div>
          ))}
          {status === "enviando" && (
            <div className="texto-sub" style={{ fontStyle: "italic" }}>Registrando suas respostas…</div>
          )}
          <div ref={fimRef} />
        </div>

        <div style={{ borderTop: "1px solid var(--line)", padding: 16, background: "#fafcfb" }}>
          {status === "fim" ? (
            <button className="botao-primario" style={{ background: "var(--sage)" }} onClick={() => window.location.reload()}>
              Nova triagem
            </button>
          ) : status === "enviando" ? (
            <div className="texto-sub">Aguarde…</div>
          ) : pergunta.tipo === "texto" ? (
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="campo"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && input.trim()) responder(input.trim()); }}
                placeholder="Digite sua resposta…"
              />
              <button className="botao-primario" onClick={() => input.trim() && responder(input.trim())}>Enviar</button>
            </div>
          ) : pergunta.tipo === "opcoes" ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {pergunta.opcoes.map((op) => (
                <button key={op} className="botao-suave" onClick={() => responder(op)}>{op}</button>
              ))}
            </div>
          ) : (
            <div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                {pergunta.opcoes.map((op) => (
                  <button
                    key={op}
                    className={`botao-suave ${multi.includes(op) ? "ativo" : ""}`}
                    onClick={() => setMulti(multi.includes(op) ? multi.filter((x) => x !== op) : [...multi, op])}
                  >{op}</button>
                ))}
              </div>
              <button className="botao-primario" disabled={multi.length === 0} onClick={() => responder(multi)}>
                Confirmar seleção
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
