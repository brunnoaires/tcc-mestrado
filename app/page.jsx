import Link from "next/link";

export default function Home() {
  return (
    <div>
      <header className="cabecalho">
        <div style={{ maxWidth: 860, margin: "0 auto" }}>
          <div className="cabecalho-titulo">Triagem Psicológica</div>
          <div className="cabecalho-sub">Triagem inicial digital · ferramenta de apoio à decisão, não substitui avaliação clínica</div>
        </div>
      </header>
      <main className="container" style={{ display: "grid", gap: 20, maxWidth: 560, paddingTop: 48 }}>
        <Link href="/triagem" className="cartao" style={{ textDecoration: "none", color: "inherit" }}>
          <h2 className="titulo-secao">Sou paciente</h2>
          <p className="texto-sub" style={{ margin: 0 }}>
            Preencha a ficha de triagem inicial de onde você estiver — a mesma que preencheria
            presencialmente no consultório. O profissional entrará em contato para agendar seu atendimento.
          </p>
        </Link>
        <Link href="/login" className="cartao" style={{ textDecoration: "none", color: "inherit" }}>
          <h2 className="titulo-secao">Sou profissional 🔒</h2>
          <p className="texto-sub" style={{ margin: 0 }}>
            Acesse o painel de triagens priorizadas, configure os critérios de classificação
            e acompanhe a qualidade das análises. Acesso restrito com login e senha.
          </p>
        </Link>
      </main>
    </div>
  );
}
